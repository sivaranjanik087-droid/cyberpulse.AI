import {
  AnomalyStatus,
  AuditResult,
  DeviceStatus,
  IncidentClassification,
  IncidentStatus,
  ResponseActionStatus,
  ResponseActionType,
  RiskBand,
  Severity,
  SimulationScenario,
  SimulationState,
  ThreatLevel,
  UserRole,
} from './enums';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  organizationId: string;
  sessionId?: string;
  iat?: number;
  exp?: number;
}

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: string;
  organizationId: string;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: SafeUser;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

/* ---------- Security events ---------- */

export interface NormalizedPayload {
  [key: string]: string | number | boolean | null;
}

export interface SecurityEventDto {
  id: string;
  timestamp: string;
  organizationId: string;
  userId: string | null;
  deviceId: string | null;
  eventType: string;
  source: string;
  ip: string | null;
  location: string | null;
  metadata: Record<string, unknown> | null;
  severity: Severity;
  anomalyScore: number | null;
  riskContribution: number | null;
}

/* ---------- Incidents ---------- */

export interface TimelineEntry {
  timestamp: string;
  eventType: string;
  severity: Severity;
  description: string;
  anomalyScore?: number | null;
  eventId?: string;
}

export interface ContributingFactor {
  factor: string;
  detail: string;
  weight: number; // 0-100 contribution to final risk
}

export interface RiskAssessmentDto {
  score: number; // 0-100
  band: RiskBand;
  factors: ContributingFactor[];
  confidence: number; // 0-1
  formulaVersion: string;
  computedAt: string;
}

export interface EscalationPrediction {
  probability: number; // 0-1 escalation probability
  predictedRisk: number; // projected 0-100
  horizonMinutes: number;
  drivers: { driver: string; impact: number }[];
  narrative: string;
}

export interface ExplanationDto {
  headline: string;
  whyFlagged: string[];
  baselineComparison: { metric: string; baseline: string; observed: string; deviation: string }[];
  correlatedEvents: number;
  confidence: number;
  recommendedAction: string;
}

export interface IncidentDto {
  id: string;
  code: string;
  organizationId: string;
  title: string;
  classification: IncidentClassification;
  severity: Severity;
  status: IncidentStatus;
  riskScore: number;
  confidence: number;
  userId: string | null;
  deviceId: string | null;
  detectedAt: string;
  containedAt: string | null;
  resolvedAt: string | null;
  assignedToId: string | null;
  summary: string;
  aiInterpretation: string;
  timeline: TimelineEntry[];
  explanation: ExplanationDto | null;
  prediction: EscalationPrediction | null;
  eventCount: number;
}

/* ---------- Behavior / anomalies ---------- */

export interface BehaviorProfileDto {
  userId: string;
  loginHoursHistogram: number[]; // 24 buckets
  knownLocations: string[];
  knownDevices: string[];
  avgSessionMinutes: number;
  avgApiPerMinute: [number, number]; // range low/high
  avgFileAccessPerHour: [number, number];
  typicalPrivilegeLevel: string;
  updatedAt: string;
}

export interface AnomalyDto {
  id: string;
  eventId: string;
  userId: string | null;
  deviceId: string | null;
  eventType: string;
  score: number; // 0-1
  confidence: number;
  status: AnomalyStatus;
  factors: ContributingFactor[];
  baselineComparison: Record<string, unknown>;
  createdAt: string;
}

/* ---------- Response ---------- */

export interface ResponseActionDto {
  id: string;
  incidentId: string | null;
  type: ResponseActionType;
  status: ResponseActionStatus;
  initiatedById: string;
  targetEntity: string;
  result: string | null;
  requiresApproval: boolean;
  executedAt: string | null;
  createdAt: string;
}

export interface ResponsePolicyCondition {
  minRisk?: number;
  classifications?: IncidentClassification[];
  severities?: Severity[];
  minAnomalyConfidence?: number;
}

export interface ResponsePolicyDto {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  condition: ResponsePolicyCondition;
  actions: ResponseActionType[];
  requireApproval: boolean;
  priority: number;
}

/* ---------- Dashboard ---------- */

export interface DashboardMetrics {
  activeIncidents: number;
  criticalIncidents: number;
  suspiciousUsers: number;
  suspiciousDevices: number;
  eventsPerMinute: number;
  avgRiskScore: number;
  mttdMinutes: number | null;
  mttrMinutes: number | null;
  incidentsContained: number;
  threatLevel: ThreatLevel;
}

export interface TopRiskyEntity {
  id: string;
  kind: 'USER' | 'DEVICE';
  label: string;
  subtitle: string;
  riskScore: number;
  band: RiskBand;
  anomalyCount: number;
  openIncidentIds: string[];
}

export interface AiSecuritySummary {
  level: ThreatLevel;
  narrative: string;
  highlights: string[];
  generatedAt: string;
}

export interface RiskDistributionPoint {
  band: RiskBand;
  count: number;
}

/* ---------- Analytics ---------- */

export interface SocMetrics {
  mttdMinutes: number | null;
  mttrMinutes: number | null;
  incidentsPerDay: { date: string; count: number }[];
  containmentRate: number;
  criticalIncidentCount: number;
  falsePositiveRate: number;
  evaluationLabel: string;
}

export interface AiModelMetrics {
  precision: number;
  recall: number;
  f1: number;
  confidenceDistribution: { bucket: string; count: number }[];
  evaluationLabel: string;
}

/* ---------- Simulation ---------- */

export interface ScenarioMeta {
  id: SimulationScenario;
  name: string;
  description: string;
  expectedClassification: IncidentClassification;
  stages: { at: string; label: string; description: string }[];
}

export interface SimulationProgress {
  simulationId: string;
  scenario: SimulationScenario;
  state: SimulationState;
  stageIndex: number;
  totalStages: number;
  stageLabel: string;
  incidentCode: string | null;
  message: string;
}

/* ---------- Notifications ---------- */

export interface NotificationDto {
  id: string;
  category: string;
  severity: Severity;
  title: string;
  body: string;
  read: boolean;
  link: string | null;
  createdAt: string;
}

/* ---------- Audit ---------- */

export interface AuditLogDto {
  id: string;
  timestamp: string;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  result: AuditResult;
  ip: string | null;
  metadata: Record<string, unknown> | null;
}

/* ---------- Threat intel ---------- */

export interface IntelRecord {
  ip: string;
  reputation: 'MALICIOUS' | 'SUSPICIOUS' | 'CLEAN' | 'UNKNOWN';
  categories: string[];
  country: string | null;
  asn: string | null;
  firstSeen: string | null;
  sources: string[];
  note: string;
}
