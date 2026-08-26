import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Builds and maintains behavioral baselines for users and devices.
 * Uses statistical profiling: hourly login histograms, location sets,
 * rolling EWMAs for request rates, and access-volume ranges.
 */
@Injectable()
export class BehaviorService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string, organizationId?: string) {
    const profile = await this.prisma.behaviorProfile.findUnique({ where: { userId } });
    if (profile) return this.deserializeProfile(profile);

    // Build from event history if no profile exists yet
    return this.buildProfileFromHistory(userId, organizationId);
  }

  async updateProfile(userId: string, organizationId: string, event: {
    eventType: string;
    location?: string;
    deviceId?: string;
    timestamp: Date;
  }) {
    let profile = await this.prisma.behaviorProfile.findUnique({ where: { userId } });
    if (!profile) {
      profile = await this.prisma.behaviorProfile.create({
        data: { userId, organizationId },
      });
    }

    const hist = JSON.parse(profile.loginHoursHistogram || '[]') as number[];
    if (hist.length < 24) {
      for (let i = hist.length; i < 24; i++) hist.push(0);
    }

    const locations: string[] = JSON.parse(profile.knownLocations || '[]');
    const devices: string[] = JSON.parse(profile.knownDeviceIds || '[]');

    if (event.eventType === 'LOGIN_SUCCESS' || event.eventType === 'SESSION_CREATED') {
      const hour = event.timestamp.getHours();
      hist[hour] = (hist[hour] || 0) + 1;
    }

    if (event.location && !locations.includes(event.location)) {
      locations.push(event.location);
    }
    if (event.deviceId && !devices.includes(event.deviceId)) {
      devices.push(event.deviceId);
    }

    await this.prisma.behaviorProfile.update({
      where: { id: profile.id },
      data: {
        loginHoursHistogram: JSON.stringify(hist),
        knownLocations: JSON.stringify(locations),
        knownDeviceIds: JSON.stringify(devices),
      },
    });

    return this.getProfile(userId);
  }

  async computeDeviation(userId: string, event: {
    eventType: string;
    location?: string;
    deviceId?: string;
    timestamp: Date;
    metadata?: Record<string, unknown>;
    organizationId?: string;
  }) {
    const profile = await this.getProfile(userId, event.organizationId);
    if (!profile) return { deviations: [], deviationScore: 0 };

    const deviations: { factor: string; detail: string; weight: number }[] = [];

    // Time deviation
    if (event.eventType === 'LOGIN_SUCCESS' || event.eventType === 'SESSION_CREATED') {
      const hour = event.timestamp.getHours();
      const hist = profile.loginHoursHistogram;
      const total = hist.reduce((a: number, b: number) => a + b, 0);
      if (total > 0) {
        const expectedProb = hist[hour] / total;
        if (expectedProb < 0.01) {
          deviations.push({
            factor: 'Unusual login time',
            detail: `Login at ${hour}:00 has ${(expectedProb * 100).toFixed(1)}% historical probability`,
            weight: 0.25,
          });
        }
      }
    }

    // Location deviation
    if (event.location && !profile.knownLocations.includes(event.location)) {
      deviations.push({
        factor: 'Unknown location',
        detail: `Location "${event.location}" not in ${profile.knownLocations.length} known locations`,
        weight: 0.2,
      });
    }

    // Device deviation
    if (event.deviceId && !profile.knownDeviceIds.includes(event.deviceId)) {
      deviations.push({
        factor: 'Unknown device',
        detail: `Device not in ${profile.knownDeviceIds.length} known devices`,
        weight: 0.2,
      });
    }

    // API volume deviation
    if (event.eventType === 'UNUSUAL_API_VOLUME' || event.eventType === 'API_REQUEST') {
      const rate = (event.metadata?.requestsPerMinute as number) || 0;
      const [low, high] = profile.avgApiPerMinuteRange || [10, 50];
      if (rate > high * 3) {
        deviations.push({
          factor: 'Abnormal API volume',
          detail: `${rate} req/min vs baseline ${low}-${high} req/min (${(rate / high).toFixed(1)}x normal)`,
          weight: 0.3,
        });
      }
    }

    // File access deviation
    if (event.eventType === 'MASS_FILE_ACCESS' || event.eventType === 'FILE_ACCESS') {
      const volume = (event.metadata?.filesAccessed as number) || 0;
      if (volume > profile.avgFileAccessPerHour * 5) {
        deviations.push({
          factor: 'Abnormal file access volume',
          detail: `${volume} files accessed vs baseline avg ${profile.avgFileAccessPerHour}/hr (${(volume / profile.avgFileAccessPerHour).toFixed(1)}x)`,
          weight: 0.25,
        });
      }
    }

    const deviationScore = Math.min(deviations.reduce((sum, d) => sum + d.weight, 0), 1.0);

    return { deviations, deviationScore, profile };
  }

  private async buildProfileFromHistory(userId: string, organizationId?: string) {
    const events = await this.prisma.securityEvent.findMany({
      where: { userId },
      orderBy: { timestamp: 'asc' },
      take: 1000,
    });

    const hist = new Array(24).fill(0);
    const locSet = new Set<string>();
    const devSet = new Set<string>();
    let totalSessionMinutes = 480;
    let apiCounts: number[] = [];
    let fileAccessCounts: number[] = [];

    for (const evt of events) {
      const hour = evt.timestamp.getHours();
      if (['LOGIN_SUCCESS', 'SESSION_CREATED'].includes(evt.eventType)) hist[hour]++;
      if (evt.location) locSet.add(evt.location);
      if (evt.deviceId) devSet.add(evt.deviceId);
      if (evt.eventType === 'API_REQUEST' || evt.eventType === 'UNUSUAL_API_VOLUME') {
        const meta = evt.metadata ? JSON.parse(evt.metadata) : {};
        if (meta.requestsPerMinute) apiCounts.push(meta.requestsPerMinute);
      }
      if (evt.eventType === 'FILE_ACCESS' || evt.eventType === 'MASS_FILE_ACCESS') {
        const meta = evt.metadata ? JSON.parse(evt.metadata) : {};
        if (meta.filesAccessed) fileAccessCounts.push(meta.filesAccessed);
      }
    }

    const avgApi = apiCounts.length ? apiCounts.reduce((a, b) => a + b, 0) / apiCounts.length : 30;
    const avgFile = fileAccessCounts.length ? fileAccessCounts.reduce((a, b) => a + b, 0) / fileAccessCounts.length : 20;

    const profile = await this.prisma.behaviorProfile.create({
      data: {
        userId,
        organizationId: organizationId || '',
        loginHoursHistogram: JSON.stringify(hist),
        knownLocations: JSON.stringify([...locSet]),
        knownDeviceIds: JSON.stringify([...devSet]),
        avgSessionMinutes: totalSessionMinutes,
        avgApiPerMinuteLow: Math.max(avgApi * 0.4, 5),
        avgApiPerMinuteHigh: avgApi * 1.5,
        avgFileAccessPerHour: avgFile || 20,
      },
    });

    return this.deserializeProfile(profile);
  }

  private deserializeProfile(raw: any) {
    return {
      userId: raw.userId,
      loginHoursHistogram: JSON.parse(raw.loginHoursHistogram || '[]'),
      knownLocations: JSON.parse(raw.knownLocations || '[]'),
      knownDeviceIds: JSON.parse(raw.knownDeviceIds || '[]'),
      avgSessionMinutes: raw.avgSessionMinutes,
      avgApiPerMinuteRange: [raw.avgApiPerMinuteLow, raw.avgApiPerMinuteHigh] as [number, number],
      avgFileAccessPerHour: raw.avgFileAccessPerHour,
      typicalPrivilegeLevel: raw.typicalPrivilegeLevel,
      riskScore: raw.riskScore,
      updatedAt: raw.updatedAt,
    };
  }
}
