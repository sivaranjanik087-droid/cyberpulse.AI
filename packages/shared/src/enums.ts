/**
 * CyberPulse AI - Shared domain enums.
 * Stored as strings in the database (portable across SQLite and PostgreSQL).
 */

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  SECURITY_ADMIN = 'SECURITY_ADMIN',
  SOC_ANALYST = 'SOC_ANALYST',
  INCIDENT_RESPONDER = 'INCIDENT_RESPONDER',
  VIEWER = 'VIEWER',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  LOCKED = 'LOCKED',
  DISABLED = 'DISABLED',
}

export enum DeviceStatus {
  MANAGED = 'MANAGED',
  UNMANAGED = 'UNMANAGED',
  ISOLATED = 'ISOLATED',
}

export enum SecurityEventType {
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILURE = 'LOGIN_FAILURE',
  NEW_DEVICE = 'NEW_DEVICE',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  PRIVILEGE_CHANGE = 'PRIVILEGE_CHANGE',
  FILE_ACCESS = 'FILE_ACCESS',
  MASS_FILE_ACCESS = 'MASS_FILE_ACCESS',
  API_REQUEST = 'API_REQUEST',
  UNUSUAL_API_VOLUME = 'UNUSUAL_API_VOLUME',
  DATA_TRANSFER = 'DATA_TRANSFER',
  LOCATION_CHANGE = 'LOCATION_CHANGE',
  SESSION_CREATED = 'SESSION_CREATED',
  SESSION_TERMINATED = 'SESSION_TERMINATED',
  MFA_FAILURE = 'MFA_FAILURE',
  ADMIN_ACTION = 'ADMIN_ACTION',
}

export enum Severity {
  INFO = 'INFO',
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum RiskBand {
  LOW = 'LOW', // 0-24
  MEDIUM = 'MEDIUM', // 25-49
  HIGH = 'HIGH', // 50-74
  CRITICAL = 'CRITICAL', // 75-100
}

export enum IncidentStatus {
  OPEN = 'OPEN',
  INVESTIGATING = 'INVESTIGATING',
  CONTAINED = 'CONTAINED',
  RESOLVED = 'RESOLVED',
  FALSE_POSITIVE = 'FALSE_POSITIVE',
}

export enum IncidentClassification {
  ACCOUNT_COMPROMISE = 'Account Compromise',
  INSIDER_RISK = 'Insider Risk',
  CREDENTIAL_ABUSE = 'Credential Abuse',
  PRIVILEGE_ESCALATION = 'Privilege Escalation',
  DATA_EXFILTRATION_PATTERN = 'Data Exfiltration Pattern',
  BRUTE_FORCE_PATTERN = 'Brute Force Pattern',
  SUSPICIOUS_DEVICE = 'Suspicious Device',
  API_ABUSE = 'API Abuse',
  LATERAL_MOVEMENT_PATTERN = 'Lateral Movement Pattern',
  UNKNOWN_ANOMALY = 'Unknown Anomaly',
}

export enum AnomalyStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  DISMISSED = 'DISMISSED',
}

export enum ResponseActionType {
  TERMINATE_SESSION = 'TERMINATE_SESSION',
  LOCK_ACCOUNT = 'LOCK_ACCOUNT',
  REQUIRE_MFA = 'REQUIRE_MFA',
  REVOKE_TOKEN = 'REVOKE_TOKEN',
  ISOLATE_DEVICE = 'ISOLATE_DEVICE',
  NOTIFY_TEAM = 'NOTIFY_TEAM',
  CREATE_TICKET = 'CREATE_TICKET',
  ESCALATE_ADMIN = 'ESCALATE_ADMIN',
}

export enum ResponseActionStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  EXECUTED = 'EXECUTED',
  FAILED = 'FAILED',
  REJECTED = 'REJECTED',
}

export enum AuditResult {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  DENIED = 'DENIED',
}

export enum ThreatLevel {
  NORMAL = 'NORMAL',
  ELEVATED = 'ELEVATED',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum SimulationScenario {
  BRUTE_FORCE_ACCOUNT_COMPROMISE = 'BRUTE_FORCE_ACCOUNT_COMPROMISE',
  COMPROMISED_DEVICE = 'COMPROMISED_DEVICE',
  PRIVILEGE_ESCALATION = 'PRIVILEGE_ESCALATION',
  INSIDER_ABUSE = 'INSIDER_ABUSE',
  DATA_EXFILTRATION = 'DATA_EXFILTRATION',
  MULTI_STAGE_ATTACK = 'MULTI_STAGE_ATTACK',
}

export enum SimulationState {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  STOPPED = 'STOPPED',
}

export enum NotificationCategory {
  CRITICAL_INCIDENT = 'CRITICAL_INCIDENT',
  SUSPICIOUS_BEHAVIOR = 'SUSPICIOUS_BEHAVIOR',
  NEW_ANOMALY = 'NEW_ANOMALY',
  INCIDENT_CONTAINED = 'INCIDENT_CONTAINED',
  RESPONSE_EXECUTED = 'RESPONSE_EXECUTED',
  SYSTEM = 'SYSTEM',
}

/** WebSocket channel names */
export const WS_EVENTS = {
  SECURITY_EVENT: 'security:event',
  ANOMALY: 'anomaly:created',
  INCIDENT: 'incident:created',
  INCIDENT_UPDATED: 'incident:updated',
  RISK_UPDATE: 'risk:update',
  RESPONSE_ACTION: 'response:action',
  SIMULATION_PROGRESS: 'simulation:progress',
  METRICS_UPDATE: 'metrics:update',
  NOTIFICATION: 'notification:new',
} as const;

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  [Severity.INFO]: 2,
  [Severity.LOW]: 6,
  [Severity.MEDIUM]: 14,
  [Severity.HIGH]: 26,
  [Severity.CRITICAL]: 40,
};

export const RISK_BAND_RANGES: Record<RiskBand, [number, number]> = {
  [RiskBand.LOW]: [0, 24],
  [RiskBand.MEDIUM]: [25, 49],
  [RiskBand.HIGH]: [50, 74],
  [RiskBand.CRITICAL]: [75, 100],
};
