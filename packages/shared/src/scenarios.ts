import { IncidentClassification, SimulationScenario } from './enums';
import { ScenarioMeta } from './types';

/**
 * Catalogue of controlled, synthetic demonstration scenarios.
 * Every scenario only emits simulated events for demo entities inside
 * CyberPulse's own pipeline - no external traffic is generated.
 */
export const SCENARIOS: ScenarioMeta[] = [
  {
    id: SimulationScenario.BRUTE_FORCE_ACCOUNT_COMPROMISE,
    name: 'Brute-Force Account Compromise',
    description:
      'Repeated failed logins against a demo user followed by a successful login from a new device and unusual location, then privilege change and abnormal data access.',
    expectedClassification: IncidentClassification.ACCOUNT_COMPROMISE,
    stages: [
      { at: 'T+0s', label: 'Recon', description: 'Failed login attempts begin against USER account' },
      { at: 'T+8s', label: 'Brute Force', description: 'Multiple rapid LOGIN_FAILURE events' },
      { at: 'T+16s', label: 'Compromise', description: 'LOGIN_SUCCESS from new device + unusual location' },
      { at: 'T+26s', label: 'Escalation', description: 'PRIVILEGE_CHANGE elevates demo account role' },
      { at: 'T+36s', label: 'Collection', description: 'MASS_FILE_ACCESS far above baseline volume' },
      { at: 'T+46s', label: 'Exfiltration', description: 'High-volume DATA_TRANSFER to unknown destination' },
      { at: 'T+56s', label: 'Detection', description: 'Correlation engine raises consolidated incident' },
    ],
  },
  {
    id: SimulationScenario.COMPROMISED_DEVICE,
    name: 'Compromised Device',
    description:
      'A managed device suddenly exhibits beaconing-like API bursts, unusual process/file activity and outbound transfer from an unfamiliar IP.',
    expectedClassification: IncidentClassification.SUSPICIOUS_DEVICE,
    stages: [
      { at: 'T+0s', label: 'Entry', description: 'Device session created from unfamiliar IP' },
      { at: 'T+10s', label: 'Beaconing', description: 'UNUSUAL_API_VOLUME burst detected' },
      { at: 'T+22s', label: 'Discovery', description: 'Elevated FILE_ACCESS enumeration pattern' },
      { at: 'T+34s', label: 'Staging', description: 'MASS_FILE_ACCESS aggregates documents' },
      { at: 'T+46s', label: 'Exfil attempt', description: 'Outbound DATA_TRANSFER spike' },
      { at: 'T+58s', label: 'Detection', description: 'Device-centric incident raised' },
    ],
  },
  {
    id: SimulationScenario.PRIVILEGE_ESCALATION,
    name: 'Privilege Escalation',
    description:
      'Standard demo account performs out-of-hours admin actions, self-grants elevated privileges and touches restricted resources.',
    expectedClassification: IncidentClassification.PRIVILEGE_ESCALATION,
    stages: [
      { at: 'T+0s', label: 'Anomalous hour', description: 'Activity outside normal working hours' },
      { at: 'T+10s', label: 'Probing', description: 'ADMIN_ACTION failures on restricted resources' },
      { at: 'T+20s', label: 'Escalation', description: 'PRIVILEGE_CHANGE grants admin role' },
      { at: 'T+32s', label: 'Abuse', description: 'Restricted file access with new privileges' },
      { at: 'T+44s', label: 'Cover tracks', description: 'PASSWORD_CHANGE + new session anomalies' },
      { at: 'T+54s', label: 'Detection', description: 'Privilege escalation incident raised' },
    ],
  },
  {
    id: SimulationScenario.INSIDER_ABUSE,
    name: 'Insider-Style Abnormal Access',
    description:
      'Trusted insider deviates from behavioral baseline: abnormal hours, bulk document access and personal-device usage.',
    expectedClassification: IncidentClassification.INSIDER_RISK,
    stages: [
      { at: 'T+0s', label: 'Off-hours login', description: 'Login far outside behavioral time window' },
      { at: 'T+12s', label: 'New device', description: 'Unregistered device used for access' },
      { at: 'T+24s', label: 'Bulk access', description: 'File access 15x baseline volume' },
      { at: 'T+38s', label: 'Staging', description: 'Documents copied to personal workspace' },
      { at: 'T+50s', label: 'Detection', description: 'Insider risk incident raised' },
    ],
  },
  {
    id: SimulationScenario.DATA_EXFILTRATION,
    name: 'Data Exfiltration Pattern',
    description:
      'Gradual increase of API volume culminating in large outbound transfers to a blacklisted external IP.',
    expectedClassification: IncidentClassification.DATA_EXFILTRATION_PATTERN,
    stages: [
      { at: 'T+0s', label: 'Low and slow', description: 'Slightly elevated API_REQUEST volume' },
      { at: 'T+12s', label: 'Ramp up', description: 'UNUSUAL_API_VOLUME crosses baseline' },
      { at: 'T+24s', label: 'Access sweep', description: 'MASS_FILE_ACCESS on sensitive folders' },
      { at: 'T+36s', label: 'Transfer', description: 'DATA_TRANSFER to suspicious destination' },
      { at: 'T+48s', label: 'Intel hit', description: 'Destination matches threat intel blacklist' },
      { at: 'T+58s', label: 'Detection', description: 'Exfiltration-pattern incident raised' },
    ],
  },
  {
    id: SimulationScenario.MULTI_STAGE_ATTACK,
    name: 'Multi-Stage Attack (APT-style)',
    description:
      'Full kill-chain rehearsal: brute force → new device → privilege escalation → lateral movement → mass access → exfiltration. The flagship demo scenario.',
    expectedClassification: IncidentClassification.ACCOUNT_COMPROMISE,
    stages: [
      { at: 'T+0s', label: 'Credential attack', description: 'Brute force + MFA failures' },
      { at: 'T+12s', label: 'Initial access', description: 'Success from new device & location' },
      { at: 'T+24s', label: 'Persistence', description: 'PRIVILEGE_CHANGE + PASSWORD_CHANGE' },
      { at: 'T+34s', label: 'Lateral movement', description: 'Second account accessed from same device/IP' },
      { at: 'T+46s', label: 'Collection', description: 'MASS_FILE_ACCESS across departments' },
      { at: 'T+58s', label: 'Exfiltration', description: 'Large DATA_TRANSFER to blacklisted IP' },
      { at: 'T+70s', label: 'Detection & response', description: 'Critical incident + automated containment' },
    ],
  },
];
