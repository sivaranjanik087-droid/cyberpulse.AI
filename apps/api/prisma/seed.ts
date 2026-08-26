import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';

const prisma = new PrismaClient();

const ORG_ID = 'org-demo-001';
const ADMIN_EMAIL = 'admin@cyberpulse.dev';
const ADMIN_PASSWORD = 'admin123456';

const DEPARTMENTS = ['Engineering', 'Finance', 'HR', 'Marketing', 'Legal', 'Operations', 'Security', 'Sales'];
const LOCATIONS = ['New York, US', 'London, UK', 'San Francisco, US', 'Berlin, Germany', 'Tokyo, Japan', 'Sydney, AU', 'Toronto, CA', 'Singapore, SG', 'Mumbai, IN', 'Lagos, Nigeria'];
const IPS = ['10.0.0.' + String(Math.floor(Math.random() * 200) + 1), '192.168.1.' + String(Math.floor(Math.random() * 200) + 1), '203.0.113.' + String(Math.floor(Math.random() * 200) + 1)];
const DEVICES = ['Windows Desktop', 'macOS Laptop', 'Linux Server', 'iOS Mobile', 'Android Tablet'];
const OS_NAMES = ['Windows 11', 'macOS Sonoma', 'Ubuntu 22.04', 'iOS 17', 'Android 14'];

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function randomBetween(a: number, b: number): number { return a + Math.random() * (b - a); }
function randomDate(daysAgo: number): Date {
  return new Date(Date.now() - Math.random() * daysAgo * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log('Seeding CyberPulse AI database...');

  // Organization
  await prisma.organization.create({
    data: { id: ORG_ID, name: 'CyberPulse Demo Corp', slug: 'cyberpulse-demo' },
  });
  console.log('  Organization created');

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

  // Users
  const roles = ['SUPER_ADMIN', 'SECURITY_ADMIN', 'SOC_ANALYST', 'SOC_ANALYST', 'SOC_ANALYST', 'INCIDENT_RESPONDER', 'INCIDENT_RESPONDER', 'VIEWER', 'VIEWER', 'VIEWER'];
  const users: any[] = [];
  for (let i = 0; i < 32; i++) {
    const isDemoAdmin = i === 0;
    const user = await prisma.user.create({
      data: {
        email: isDemoAdmin ? ADMIN_EMAIL : `user${i}@cyberpulse-demo.com`,
        passwordHash: isDemoAdmin ? passwordHash : await bcrypt.hash('password123', 10),
        name: isDemoAdmin ? 'Admin User' : `Employee ${i}`,
        role: i < roles.length ? roles[i] : 'VIEWER',
        department: pick(DEPARTMENTS),
        jobTitle: i < 5 ? 'Administrator' : i < 15 ? 'Analyst' : 'Staff',
        status: i === 15 ? 'SUSPENDED' : 'ACTIVE',
        organizationId: ORG_ID,
        lastLoginAt: randomDate(7),
      },
    });
    users.push(user);
  }
  console.log(`  ${users.length} users created`);

  // Devices
  const devices: any[] = [];
  for (let i = 0; i < 24; i++) {
    const device = await prisma.device.create({
      data: {
        name: `DEVICE-${String(i + 1).padStart(3, '0')}`,
        os: pick(OS_NAMES),
        status: i === 20 ? 'ISOLATED' : i > 18 ? 'UNMANAGED' : 'MANAGED',
        ownerUserId: pick(users.slice(1, 20)).id,
        organizationId: ORG_ID,
        riskScore: Math.random() * 30,
        lastSeenAt: randomDate(3),
      },
    });
    devices.push(device);
  }
  console.log(`  ${devices.length} devices created`);

  // Behavior profiles for monitored users
  for (let i = 1; i < 28; i++) {
    const user = users[i];
    if (!user) continue;
    const hist = new Array(24).fill(0);
    for (let h = 8; h < 18; h++) hist[h] = Math.floor(Math.random() * 10 + 5);
    const knownLocs = [pick(LOCATIONS), pick(LOCATIONS)];
    const knownDevs = [pick(devices).id];
    const riskScore = i <= 3 ? randomBetween(60, 95) : i <= 8 ? randomBetween(25, 55) : randomBetween(0, 20);

    await prisma.behaviorProfile.create({
      data: {
        userId: user.id,
        organizationId: ORG_ID,
        loginHoursHistogram: JSON.stringify(hist),
        knownLocations: JSON.stringify(knownLocs),
        knownDeviceIds: JSON.stringify(knownDevs),
        avgSessionMinutes: randomBetween(300, 600),
        avgApiPerMinuteLow: 10,
        avgApiPerMinuteHigh: 50,
        avgFileAccessPerHour: 20,
        typicalPrivilegeLevel: i < 5 ? 'ADMIN' : 'STANDARD',
        riskScore,
      },
    });
  }
  console.log('  Behavior profiles created');

  // Security events - normal traffic (past 14 days)
  console.log('  Generating normal event traffic...');
  const eventTypes = ['LOGIN_SUCCESS', 'SESSION_CREATED', 'API_REQUEST', 'FILE_ACCESS', 'SESSION_TERMINATED', 'LOGIN_FAILURE', 'LOCATION_CHANGE'];

  for (let day = 14; day >= 0; day--) {
    const count = Math.floor(Math.random() * 40 + 20);
    for (let j = 0; j < count; j++) {
      const user = pick(users.slice(1, 25));
      const device = pick(devices.slice(0, 20));
      const eventType = pick(eventTypes);
      const hour = Math.floor(randomBetween(8, 19));

      await prisma.securityEvent.create({
        data: {
          timestamp: new Date(Date.now() - day * 24 * 60 * 60 * 1000 + hour * 60 * 60 * 1000 + Math.random() * 3600000),
          organizationId: ORG_ID,
          userId: user.id,
          deviceId: device.id,
          eventType,
          source: 'seed-generator',
          ip: pick(IPS),
          location: pick(LOCATIONS.slice(0, 5)),
          metadata: JSON.stringify({
            requestsPerMinute: eventType === 'API_REQUEST' ? Math.floor(randomBetween(5, 40)) : undefined,
            filesAccessed: eventType === 'FILE_ACCESS' ? Math.floor(randomBetween(1, 8)) : undefined,
          }),
          severity: eventType === 'LOGIN_FAILURE' ? 'MEDIUM' : eventType === 'API_REQUEST' ? 'INFO' : 'LOW',
          anomalyScore: Math.random() * 0.15,
        },
      });
    }
  }
  console.log('  Normal events generated');

  // Suspicious events
  console.log('  Generating suspicious events...');
  const suspiciousUser = users[4];
  const suspiciousDevice = devices[18];

  const suspiciousEvents = [
    { eventType: 'LOGIN_FAILURE', severity: 'HIGH', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.65, metadata: { reason: 'Invalid password', attempt: 1 } },
    { eventType: 'LOGIN_FAILURE', severity: 'HIGH', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.72, metadata: { reason: 'Invalid password', attempt: 2 } },
    { eventType: 'LOGIN_FAILURE', severity: 'HIGH', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.78, metadata: { reason: 'Invalid password', attempt: 3 } },
    { eventType: 'LOGIN_FAILURE', severity: 'HIGH', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.82, metadata: { reason: 'Invalid password', attempt: 4 } },
    { eventType: 'LOGIN_SUCCESS', severity: 'INFO', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.85, metadata: { method: 'password', bruteForce: true } },
    { eventType: 'NEW_DEVICE', severity: 'MEDIUM', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.7, metadata: { deviceName: 'Unknown Chrome/Linux' } },
    { eventType: 'PRIVILEGE_CHANGE', severity: 'CRITICAL', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.95, metadata: { from: 'STANDARD', to: 'ADMIN' } },
    { eventType: 'MASS_FILE_ACCESS', severity: 'CRITICAL', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.92, metadata: { filesAccessed: 247, folder: '/confidential' } },
    { eventType: 'DATA_TRANSFER', severity: 'CRITICAL', ip: '203.0.113.42', location: 'Lagos, Nigeria', anomalyScore: 0.97, metadata: { bytesTransferred: 15728640, destination: 'external' } },
  ];

  for (let i = 0; i < suspiciousEvents.length; i++) {
    const evt = suspiciousEvents[i];
    await prisma.securityEvent.create({
      data: {
        timestamp: new Date(Date.now() - 2 * 60 * 60 + i * 120000),
        organizationId: ORG_ID,
        userId: suspiciousUser.id,
        deviceId: suspiciousDevice.id,
        eventType: evt.eventType,
        source: 'seed-generator',
        ip: evt.ip,
        location: evt.location,
        metadata: JSON.stringify(evt.metadata),
        severity: evt.severity,
        anomalyScore: evt.anomalyScore,
      },
    });
  }

  // Create anomaly records for suspicious events
  const recentSuspicious = await prisma.securityEvent.findMany({
    where: { organizationId: ORG_ID, userId: suspiciousUser.id, anomalyScore: { gte: 0.5 } },
  });
  for (const evt of recentSuspicious) {
    await prisma.anomaly.create({
      data: {
        eventId: evt.id,
        userId: evt.userId,
        organizationId: ORG_ID,
        eventType: evt.eventType,
        score: evt.anomalyScore || 0.5,
        confidence: 0.7 + Math.random() * 0.25,
        factors: JSON.stringify([
          { factor: 'Unusual location', detail: 'Login from Lagos, Nigeria - not in known locations', weight: 0.25 },
          { factor: 'Unusual time', detail: 'Activity outside normal working hours', weight: 0.2 },
          { factor: 'Known-bad IP', detail: 'Source IP has prior threat intelligence hits', weight: 0.3 },
        ]),
        baselineComparison: JSON.stringify({ location: { baseline: 'New York, US', observed: 'Lagos, Nigeria' } }),
      },
    });
  }
  console.log('  Suspicious events and anomalies created');

  // Create existing incidents
  const inc1 = await prisma.incident.create({
    data: {
      code: 'INC-2041',
      title: 'Brute Force Pattern Detected',
      classification: 'Brute Force Pattern',
      severity: 'HIGH',
      status: 'INVESTIGATING',
      organizationId: ORG_ID,
      riskScore: 72,
      confidence: 0.87,
      userId: suspiciousUser.id,
      deviceId: suspiciousDevice.id,
      summary: 'Multiple failed logins followed by successful authentication from unknown device and location.',
      aiInterpretation: 'CyberPulse correlated 5 login failure events followed by a successful login, new device registration, and privileged access from an unusual geographic location. The pattern is consistent with credential brute-force attack leading to initial compromise.',
    },
  });

  const inc2 = await prisma.incident.create({
    data: {
      code: 'INC-2042',
      title: 'Possible Account Compromise',
      classification: 'Account Compromise',
      severity: 'CRITICAL',
      status: 'OPEN',
      organizationId: ORG_ID,
      riskScore: 94,
      confidence: 0.93,
      userId: suspiciousUser.id,
      summary: 'Privilege escalation and mass file access detected after credential compromise.',
      aiInterpretation: 'Five correlated behavioral anomalies indicate a likely account compromise. After brute-force authentication success, the attacker escalated privileges, accessed restricted files at 12x the normal volume, and initiated outbound data transfer. Immediate containment is recommended.',
    },
  });

  // Attach events to incidents
  const incEvents = await prisma.securityEvent.findMany({
    where: { organizationId: ORG_ID, userId: suspiciousUser.id },
    orderBy: { timestamp: 'asc' },
  });
  for (let i = 0; i < Math.min(incEvents.length, 9); i++) {
    await prisma.incidentEvent.create({
      data: { incidentId: inc2.id, eventId: incEvents[i].id, sequenceNum: i },
    });
  }

  // Risk assessments
  await prisma.riskAssessment.create({
    data: {
      incidentId: inc2.id,
      organizationId: ORG_ID,
      score: 94,
      band: 'CRITICAL',
      factors: JSON.stringify([
        { factor: 'Behavioral anomaly', detail: 'Peak anomaly score: 97%', weight: 29.1 },
        { factor: 'Event severity', detail: 'Peak severity: 100%', weight: 20 },
        { factor: 'Event correlation', detail: 'Correlation confidence: 93%', weight: 18.6 },
        { factor: 'Attack velocity', detail: '5.0 events/min', weight: 3.0 },
        { factor: 'Data sensitivity', detail: '3 data-access events (52%)', weight: 5.2 },
      ]),
      confidence: 0.93,
      predictedRisk: 98,
      predictionDrivers: JSON.stringify([
        { driver: 'Behavioral anomaly', impact: 29 },
        { driver: 'Event severity', impact: 20 },
        { driver: 'Event correlation', impact: 19 },
      ]),
      predictionNarrative: 'Based on 9 correlated events, risk is projected to increase from 94 to 98 within 15 minutes (93% probability). Key drivers: behavioral anomaly, event severity, event correlation.',
    },
  });

  // Response actions
  await prisma.responseAction.create({
    data: {
      incidentId: inc2.id,
      type: 'TERMINATE_SESSION',
      status: 'EXECUTED',
      initiatedById: users[2].id,
      targetEntity: `session:${suspiciousUser.id}`,
      result: 'Session terminated successfully',
      organizationId: ORG_ID,
      executedAt: new Date(),
    },
  });
  await prisma.responseAction.create({
    data: {
      incidentId: inc2.id,
      type: 'REQUIRE_MFA',
      status: 'EXECUTED',
      initiatedById: users[2].id,
      targetEntity: `user:${suspiciousUser.id}`,
      result: 'MFA enforcement enabled',
      organizationId: ORG_ID,
      executedAt: new Date(),
    },
  });
  await prisma.responseAction.create({
    data: {
      incidentId: inc2.id,
      type: 'NOTIFY_TEAM',
      status: 'EXECUTED',
      initiatedById: users[2].id,
      targetEntity: `incident:${inc2.id}`,
      result: 'SOC team notified via Slack and email',
      organizationId: ORG_ID,
      executedAt: new Date(),
    },
  });
  console.log('  Incidents, risk assessments, and response actions created');

  // Audit logs
  const auditActions = [
    { action: 'LOGIN', resourceType: 'Auth', result: 'SUCCESS' },
    { action: 'LOGIN', resourceType: 'Auth', result: 'SUCCESS' },
    { action: 'VIEW_INCIDENT', resourceType: 'Incident', result: 'SUCCESS' },
    { action: 'EXECUTE_RESPONSE:TERMINATE_SESSION', resourceType: 'ResponseAction', result: 'SUCCESS' },
    { action: 'EXECUTE_RESPONSE:REQUIRE_MFA', resourceType: 'ResponseAction', result: 'SUCCESS' },
    { action: 'UPDATE_STATUS', resourceType: 'Incident', result: 'SUCCESS' },
    { action: 'LOGIN', resourceType: 'Auth', result: 'FAILURE' },
    { action: 'EXECUTE_RESPONSE:NOTIFY_TEAM', resourceType: 'ResponseAction', result: 'SUCCESS' },
  ];
  for (let i = 0; i < auditActions.length; i++) {
    const a = auditActions[i];
    await prisma.auditLog.create({
      data: {
        timestamp: new Date(Date.now() - (auditActions.length - i) * 300000),
        organizationId: ORG_ID,
        actorUserId: pick(users.slice(1, 5)).id,
        actorEmail: pick(users.slice(1, 5)).email,
        actorRole: pick(['SOC_ANALYST', 'SECURITY_ADMIN']),
        action: a.action,
        resourceType: a.resourceType,
        resourceId: a.resourceType === 'Incident' ? inc2.id : undefined,
        result: a.result,
        ip: pick(IPS),
      },
    });
  }
  console.log('  Audit logs created');

  // Threat intel records
  const intelData = [
    { ip: '203.0.113.42', reputation: 'MALICIOUS', categories: '["brute-force", "c2"]', country: 'Nigeria', note: 'Known brute-force source' },
    { ip: '198.51.100.23', reputation: 'SUSPICIOUS', categories: '["scanning"]', country: 'Germany', note: 'Port scanning activity detected' },
    { ip: '192.0.2.55', reputation: 'CLEAN', categories: '[]', country: 'US', note: 'Known good IP range' },
    { ip: '10.0.0.88', reputation: 'UNKNOWN', categories: '[]', country: 'UK', note: 'Internal IP with unusual behavior' },
  ];
  for (const intel of intelData) {
    await prisma.intelRecord.create({
      data: {
        organizationId: ORG_ID,
        ip: intel.ip,
        reputation: intel.reputation,
        categories: intel.categories,
        country: intel.country,
        firstSeen: randomDate(30),
        sources: JSON.stringify(['seed-data']),
        note: intel.note,
      },
    });
  }
  console.log('  Threat intel records created');

  // Correlation rules
  const rules = [
    { name: 'Brute Force Detection', description: 'Multiple failed logins in short window', eventSequence: JSON.stringify(['LOGIN_FAILURE', 'LOGIN_FAILURE', 'LOGIN_FAILURE']), timeWindowSec: 60, minEventCount: 3, classification: 'Brute Force Pattern' },
    { name: 'Account Compromise', description: 'Compromised account behavioral pattern', eventSequence: JSON.stringify(['LOGIN_FAILURE', 'NEW_DEVICE', 'PRIVILEGE_CHANGE']), timeWindowSec: 180, minEventCount: 3, classification: 'Account Compromise' },
    { name: 'Data Exfiltration', description: 'File access followed by data transfer', eventSequence: JSON.stringify(['MASS_FILE_ACCESS', 'DATA_TRANSFER']), timeWindowSec: 120, minEventCount: 2, classification: 'Data Exfiltration Pattern' },
    { name: 'Privilege Escalation', description: 'Unauthorized privilege change', eventSequence: JSON.stringify(['PRIVILEGE_CHANGE', 'ADMIN_ACTION', 'FILE_ACCESS']), timeWindowSec: 120, minEventCount: 3, classification: 'Privilege Escalation' },
  ];
  for (const r of rules) {
    await prisma.correlationRule.create({
      data: {
        name: r.name,
        description: r.description,
        eventSequence: r.eventSequence,
        timeWindowSec: r.timeWindowSec,
        minEventCount: r.minEventCount,
        classification: r.classification,
        organizationId: ORG_ID,
        priority: 100,
      },
    });
  }
  console.log('  Correlation rules created');

  // Notifications
  const notifications = [
    { category: 'CRITICAL_INCIDENT', severity: 'CRITICAL', title: 'Critical Incident Detected', body: 'INC-2042: Possible Account Compromise detected with risk score 94/100' },
    { category: 'NEW_ANOMALY', severity: 'HIGH', title: 'High Anomaly Score', body: 'Behavioral anomaly detected for Employee 4 (score: 0.97)' },
    { category: 'RESPONSE_EXECUTED', severity: 'MEDIUM', title: 'Response Action Executed', body: 'Session terminated for compromised account' },
    { category: 'INCIDENT_CONTAINED', severity: 'INFO', title: 'Incident Contained', body: 'INC-2041: Brute force incident successfully contained' },
  ];

  // Response Policies
  const policies = [
    { name: 'Auto-Contain Brute Force', description: 'Automatically terminate sessions and notify team when brute force pattern is detected with risk >= 50', condition: JSON.stringify({ classification: 'BRUTE_FORCE_PATTERN', minRisk: 50 }), actions: JSON.stringify(['TERMINATE_SESSION', 'NOTIFY_TEAM']), requireApproval: false, priority: 1 },
    { name: 'Escalate Critical Incidents', description: 'Escalate to admin and create ticket for critical risk incidents (>= 90)', condition: JSON.stringify({ minRisk: 90, severity: 'CRITICAL' }), actions: JSON.stringify(['NOTIFY_TEAM', 'CREATE_TICKET', 'ESCALATE_ADMIN']), requireApproval: false, priority: 2 },
    { name: 'Isolate Compromised Devices', description: 'Lock account and isolate device for data exfiltration patterns', condition: JSON.stringify({ classification: 'DATA_EXFILTRATION_PATTERN', minRisk: 70 }), actions: JSON.stringify(['LOCK_ACCOUNT', 'ISOLATE_DEVICE', 'NOTIFY_TEAM']), requireApproval: true, priority: 3 },
    { name: 'Require MFA on Privilege Escalation', description: 'Enforce MFA and revoke tokens when privilege escalation is detected', condition: JSON.stringify({ classification: 'PRIVILEGE_ESCALATION', minRisk: 40 }), actions: JSON.stringify(['REQUIRE_MFA', 'REVOKE_TOKEN']), requireApproval: false, priority: 4 },
  ];
  for (const p of policies) {
    await prisma.responsePolicy.create({
      data: { organizationId: ORG_ID, ...p },
    });
  }
  console.log('  Response policies created');
  for (const n of notifications) {
    await prisma.notification.create({
      data: {
        organizationId: ORG_ID,
        category: n.category,
        severity: n.severity,
        title: n.title,
        body: n.body,
        read: Math.random() > 0.5,
      },
    });
  }
  console.log('  Notifications created');

  console.log('\nSeed complete!');
  console.log(`  Demo login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
