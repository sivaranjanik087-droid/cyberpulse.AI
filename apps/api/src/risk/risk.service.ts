import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventBusService } from '../event-bus/event-bus.service';
import { RISK_CONFIG, RiskBand, WS_EVENTS, ContributingFactor } from '@cyberpulse/shared';

/**
 * Deterministic Risk Scoring Engine
 *
 * RISK FORMULA (v1):
 * risk = clamp( Σ weighted contributions, 0, 100 )
 *
 * Inputs:
 *   - anomaly score (behavioral deviation strength)
 *   - event severity (weight map)
 *   - correlation confidence (multi-signal corroboration)
 *   - asset criticality (privilege level, device type)
 *   - data sensitivity (volume of data accessed)
 *   - attack velocity (events per minute rate)
 *   - threat intel match (known-bad indicator hit)
 *
 * Bands: 0-24 LOW, 25-49 MEDIUM, 50-74 HIGH, 75-100 CRITICAL
 */
@Injectable()
export class RiskEngine {
  constructor(
    private prisma: PrismaService,
    private eventBus: EventBusService,
  ) {}

  async computeForIncident(incidentId: string) {
    const incident = await this.prisma.incident.findUnique({
      where: { id: incidentId },
      include: {
        events: { include: { event: true } },
        riskAssessments: { orderBy: { computedAt: 'desc' }, take: 1 },
      },
    });
    if (!incident) return null;

    const events = incident.events.map(ie => ie.event);
    if (events.length === 0) return { score: 0, band: RiskBand.LOW };

    const factors: ContributingFactor[] = [];
    let totalScore = 0;
    const W = RISK_CONFIG.weights;

    // 1. Anomaly score: use the max anomaly score from events
    const maxAnomaly = Math.max(...events.map(e => e.anomalyScore || 0));
    const anomalyContrib = maxAnomaly * W.anomaly;
    factors.push({ factor: 'Behavioral anomaly', detail: `Peak anomaly score: ${(maxAnomaly * 100).toFixed(0)}%`, weight: anomalyContrib });
    totalScore += anomalyContrib;

    // 2. Severity: map max severity to weight
    const sevMap: Record<string, number> = { INFO: 0.1, LOW: 0.25, MEDIUM: 0.5, HIGH: 0.75, CRITICAL: 1.0 };
    const maxSev = Math.max(...events.map(e => sevMap[e.severity] || 0));
    const sevContrib = maxSev * W.severity;
    factors.push({ factor: 'Event severity', detail: `Peak severity: ${(maxSev * 100).toFixed(0)}%`, weight: sevContrib });
    totalScore += sevContrib;

    // 3. Correlation confidence
    const corrContrib = incident.confidence * W.correlation;
    factors.push({ factor: 'Event correlation', detail: `Correlation confidence: ${(incident.confidence * 100).toFixed(0)}%`, weight: corrContrib });
    totalScore += corrContrib;

    // 4. Asset criticality (user privilege + device status)
    let assetCrit = 0.3; // baseline
    if (incident.userId) {
      const user = await this.prisma.user.findUnique({ where: { id: incident.userId } });
      if (user?.role === 'SUPER_ADMIN') assetCrit = 0.9;
      else if (user?.role === 'SECURITY_ADMIN') assetCrit = 0.7;
      else if (user?.jobTitle?.toLowerCase().includes('admin')) assetCrit = 0.6;
    }
    const assetContrib = assetCrit * W.asset;
    factors.push({ factor: 'Asset criticality', detail: `Asset risk level: ${(assetCrit * 100).toFixed(0)}%`, weight: assetContrib });
    totalScore += assetContrib;

    // 5. Data sensitivity: based on event types indicating data access
    const dataEvents = events.filter(e => ['MASS_FILE_ACCESS', 'DATA_TRANSFER'].includes(e.eventType));
    const dataSensitivity = Math.min(dataEvents.length / events.length + 0.2, 1.0);
    const dataContrib = dataSensitivity * W.data;
    factors.push({ factor: 'Data sensitivity', detail: `${dataEvents.length} data-access events (${(dataSensitivity * 100).toFixed(0)}%)`, weight: dataContrib });
    totalScore += dataContrib;

    // 6. Attack velocity: events per minute
    const timestamps = events.map(e => new Date(e.timestamp).getTime()).sort();
    const timeSpanMin = Math.max((timestamps[timestamps.length - 1] - timestamps[0]) / 60000, 0.1);
    const velocity = Math.min(events.length / timeSpanMin / RISK_CONFIG.velocityNormalizationPerMinute, 1.0);
    const velContrib = velocity * W.velocity;
    factors.push({ factor: 'Attack velocity', detail: `${(events.length / timeSpanMin).toFixed(1)} events/min`, weight: velContrib });
    totalScore += velContrib;

    // 7. Intel hit (placeholder - would check against intel DB)
    let intelContrib = 0;
    const metadata = events.map(e => e.metadata ? JSON.parse(e.metadata) : {});
    const hasIntelHit = metadata.some(m => m?.intelHit);
    if (hasIntelHit) {
      intelContrib = W.intel;
      factors.push({ factor: 'Threat intel match', detail: 'Event matches known threat indicators', weight: intelContrib });
    }
    totalScore += intelContrib;

    const score = Math.min(Math.max(totalScore, 0), 100);
    const band = this.scoreToBand(score);
    const confidence = incident.confidence;

    // Compute escalation prediction
    const prediction = this.computePrediction(score, events, factors);

    // Persist
    const assessment = await this.prisma.riskAssessment.create({
      data: {
        incidentId,
        organizationId: incident.organizationId,
        score,
        band,
        factors: JSON.stringify(factors),
        confidence,
        formulaVersion: RISK_CONFIG.version,
        predictedRisk: prediction.predictedRisk,
        predictionDrivers: JSON.stringify(prediction.drivers),
        predictionNarrative: prediction.narrative,
      },
    });

    // Update incident risk score
    await this.prisma.incident.update({
      where: { id: incidentId },
      data: { riskScore: score },
    });

    // Update user behavior profile risk
    if (incident.userId) {
      await this.prisma.behaviorProfile.updateMany({
        where: { userId: incident.userId },
        data: { riskScore: Math.max(score, 0) },
      });
    }

    this.eventBus.emit({
      type: WS_EVENTS.RISK_UPDATE,
      organizationId: incident.organizationId,
      payload: {
        incidentId,
        score,
        band,
        factors,
        prediction,
        assessmentId: assessment.id,
      },
    });

    return {
      score,
      band,
      factors,
      confidence,
      formulaVersion: RISK_CONFIG.version,
      computedAt: assessment.computedAt.toISOString(),
      prediction,
    };
  }

  computePrediction(currentRisk: number, events: any[], factors: ContributingFactor[]) {
    const horizonMinutes = RISK_CONFIG.escalationHorizonMinutes;

    // Trend: count high-severity events in last few events
    const recentSeverities = events.slice(-5).map(e => {
      const m: Record<string, number> = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1, INFO: 0 };
      return m[e.severity] || 0;
    });
    const trendSlope = recentSeverities.length > 1
      ? (recentSeverities[recentSeverities.length - 1] - recentSeverities[0]) / recentSeverities.length
      : 0;

    const momentum = Math.max(trendSlope * 15, 0);
    const velocityContrib = factors.find(f => f.factor === 'Attack velocity')?.weight || 0;
    const predictedRisk = Math.min(currentRisk + momentum + velocityContrib * 10, 100);

    const probability = Math.min(0.3 + (currentRisk / 100) * 0.5 + (momentum > 0 ? 0.15 : 0), 0.98);

    const drivers = factors
      .filter(f => f.weight > 5)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 4)
      .map(f => ({ driver: f.factor, impact: Math.round(f.weight) }));

    const narrative = `Based on ${events.length} correlated events, risk is projected to increase from ${Math.round(currentRisk)} to ${Math.round(predictedRisk)} ` +
      `within ${horizonMinutes} minutes (${(probability * 100).toFixed(0)}% probability). ` +
      `Key drivers: ${drivers.map(d => d.driver).join(', ')}.`;

    return { probability, predictedRisk, horizonMinutes, drivers, narrative };
  }

  private scoreToBand(score: number): RiskBand {
    if (score >= 75) return RiskBand.CRITICAL;
    if (score >= 50) return RiskBand.HIGH;
    if (score >= 25) return RiskBand.MEDIUM;
    return RiskBand.LOW;
  }
}
