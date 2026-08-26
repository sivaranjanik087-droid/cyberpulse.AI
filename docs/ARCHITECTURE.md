# CyberPulse AI - Architecture

## System Overview

CyberPulse AI follows a modular monorepo architecture with clear separation between the frontend, backend, and shared types.

```
cyberpulse/
├── apps/
│   ├── api/          # NestJS Backend
│   └── web/          # React Frontend (Vite)
├── packages/
│   └── shared/       # Shared TypeScript types and enums
├── docs/             # Documentation
└── scripts/          # Build and deployment scripts
```

## Data Flow

```
Event Source → Ingest → Normalize → Baseline Check → Anomaly Detection
    → Correlation Engine → Risk Scoring → Incident Classification
    → AI Explanation → Escalation Prediction → Response Execution
    → Audit Log → WebSocket → UI Update
```

## Backend Modules

| Module | Responsibility |
|--------|---------------|
| `auth` | JWT authentication, refresh token rotation, RBAC guards |
| `events` | Security event ingestion, normalization, querying |
| `behavior` | User/device behavioral baseline profiling |
| `anomaly` | Statistical anomaly detection engine |
| `correlation` | Multi-event temporal/entity/sequence correlation |
| `risk` | Deterministic risk scoring (0-100) with weighted formula |
| `incidents` | Incident lifecycle management, timeline, classification |
| `response` | Controlled defensive response actions, policy engine |
| `simulation` | Live attack scenario simulation for demo |
| `analytics` | SOC metrics, AI evaluation metrics, trends |
| `audit` | Immutable audit logging for all actions |
| `notifications` | Real-time notification system |
| `copilot` | Context-aware AI security assistant |
| `intel` | Threat intelligence IP lookup |
| `realtime` | WebSocket gateway for live updates |

## AI Engine Design

### Anomaly Detection
Uses statistical methods: behavioral baseline profiling (hourly histograms, location/device sets, rolling averages), z-score-like deviation scoring, and weighted feature combination.

### Correlation Engine
Groups individual events into incidents using:
- Temporal correlation (configurable time windows)
- Entity correlation (same user/device/IP)
- Event sequence matching (configurable pattern rules)
- Frequency-based fallback detection

### Risk Scoring
Deterministic weighted formula:
```
risk = anomaly_weight × anomaly_score + severity_weight × severity_score
     + correlation_weight × confidence + asset_weight × asset_criticality
     + data_weight × data_sensitivity + velocity_weight × event_rate
     + intel_weight × intel_match
```

## Database

SQLite by default (zero-config, portable). PostgreSQL supported via Docker Compose.

### Key Models
- Organization (multi-tenancy)
- User (platform accounts + monitored employees)
- SecurityEvent (normalized events)
- BehaviorProfile (user/device baselines)
- Anomaly (detection results)
- Incident (correlated alerts)
- RiskAssessment (score snapshots)
- ResponseAction (defensive actions)
- AuditLog (immutable audit trail)
- SimulationRun (demo scenarios)

## Security Model

- JWT access tokens (15-minute expiry)
- Refresh token rotation (7-day, single-use)
- bcrypt password hashing (12 rounds)
- RBAC with 5 roles (SUPER_ADMIN → VIEWER)
- Organization-level data isolation
- Rate limiting (100 req/min)
- Helmet security headers
- Input validation (class-validator)
