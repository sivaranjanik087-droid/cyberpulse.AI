# CyberPulse AI - API Reference

Base URL: `http://localhost:3001/api`

All endpoints require JWT Bearer token in Authorization header except `/health` and `/api/auth/login`.

## Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login with email/password |
| POST | /api/auth/refresh | Refresh access token |
| POST | /api/auth/logout | Revoke refresh tokens |
| GET | /api/auth/me | Get current user profile |

## Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/analytics/dashboard | Dashboard metrics (KPIs, threat level) |
| GET | /api/analytics/top-risky | Top risky entities (users + devices) |
| GET | /api/analytics/ai-summary | AI-generated security summary |
| GET | /api/analytics/soc-metrics | SOC metrics (MTTD, MTTR, containment) |
| GET | /api/analytics/ai-metrics | AI model evaluation metrics |
| GET | /api/analytics/event-trends?days=7 | Event trends over time |
| GET | /api/analytics/risk-distribution | Risk score distribution |

## Events

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/events | List events (paginated, filterable) |
| GET | /api/events/stats | Event rate statistics |
| GET | /api/events/:id | Get single event |
| POST | /api/events/ingest | Ingest a new event |

## Incidents

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/incidents | List incidents |
| GET | /api/incidents/metrics | Incident metrics |
| GET | /api/incidents/:id | Get incident detail with timeline |
| PATCH | /api/incidents/:id/status | Update incident status |
| PATCH | /api/incidents/:id/assign | Assign incident |
| POST | /api/incidents/:id/notes | Add investigation note |

## Anomalies

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/anomalies | List anomalies |

## Correlation

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/correlation/rules | List detection rules |

## Response

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/response/execute | Execute response action |
| GET | /api/response/actions | List response actions |
| GET | /api/response/policies | List response policies |
| POST | /api/response/policies | Create response policy |

## Simulation

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/simulation/scenarios | List available scenarios |
| GET | /api/simulation/status | Get current simulation status |
| POST | /api/simulation/start/:scenarioId | Start simulation |
| POST | /api/simulation/pause | Pause simulation |
| POST | /api/simulation/stop | Stop simulation |

## Other

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/users | List users |
| GET | /api/users/risk-top | Top risky users |
| GET | /api/devices | List devices |
| GET | /api/audit | Audit logs |
| GET | /api/intel | Threat intelligence records |
| GET | /api/notifications | Notifications |
| POST | /api/copilot/query | Ask AI copilot |
| GET | /health | Health check |

## WebSocket Events

Connect with Socket.io to `/` namespace with JWT token in auth.

| Event | Direction | Description |
|-------|-----------|-------------|
| security:event | Server→Client | New security event |
| anomaly:created | Server→Client | Anomaly detected |
| incident:created | Server→Client | New incident created |
| incident:updated | Server→Client | Incident status changed |
| risk:update | Server→Client | Risk score updated |
| response:action | Server→Client | Response action executed |
| simulation:progress | Server→Client | Simulation stage progress |
| notification:new | Server→Client | New notification |
