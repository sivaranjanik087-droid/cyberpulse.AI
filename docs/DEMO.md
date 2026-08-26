# CyberPulse AI - Demo Guide

## Competition Demo Flow (15 minutes)

### Step 1: Login (30s)
- Navigate to http://localhost:5173
- Login: admin@cyberpulse.dev / admin123456
- Show the professional SOC interface

### Step 2: Executive Overview (2 min)
- Point out the threat level banner (LOW/NORMAL initially)
- Show the KPI cards: Active Incidents, Critical, Suspicious Users/Devices, Events/Min
- Show the AI Security Summary explaining system state
- Show the Risk Distribution chart
- Show the Top Risky Entities table
- Show the Recent Incidents list

### Step 3: Live Monitor (1 min)
- Navigate to Live Monitor
- Show the event stream with filtering capabilities
- Point out the real-time update mechanism (WebSocket)
- Filter by severity to demonstrate

### Step 4: Simulation Lab (5 min - CORE DEMO)
- Navigate to Simulation Lab
- Show the 6 available attack scenarios
- Select **Multi-Stage Attack** (flagship scenario)
- Click **START SIMULATION**

**As the simulation runs, narrate:**

1. "Events are arriving in real-time through our ingestion pipeline"
2. "Our behavioral engine is checking each event against baselines"
3. "The correlation engine is grouping related events"
4. **When incident is created:** "CyberPulse has detected an incident! Risk score 94/100, classified as Account Compromise"

### Step 5: Incident Investigation (2 min)
- Navigate to the newly created incident
- Show the **Attack Timeline** (chronological event sequence)
- Show the **Explainable AI** panel (why was this flagged)
- Show the **Escalation Prediction** (what happens next)
- Show the **AI Interpretation** (natural language explanation)

### Step 6: Response Actions (1 min)
- From the incident detail page, execute response actions:
  - Terminate Session
  - Require MFA
  - Notify Security Team
- Show each action executing and being recorded

### Step 7: Audit Trail (30s)
- Navigate to Audit Logs
- Show every action recorded with timestamps, actors, and results
- Point out the immutable nature of audit logs

### Step 8: Analytics (1 min)
- Navigate to Analytics
- Show SOC Metrics (MTTD, MTTR, containment rate)
- Show AI Model Metrics (precision, recall, F1)
- Show evaluation labels clearly marked as simulation data

### Step 9: AI Copilot (30s)
- Navigate to AI Copilot
- Ask: "What are the most critical incidents right now?"
- Show context-aware response from actual system data

## Key Talking Points

1. **CyberPulse doesn't just alert - it understands** - behavioral context, correlation, explanation
2. **Detect → Understand → Predict → Respond → Learn** pipeline
3. **Explainable AI** - every alert has reasoning
4. **Controlled response** - RBAC-protected, audit-logged
5. **Real-time** - WebSocket-driven, no page refreshes needed

## Technical Highlights for Judges

- Statistical anomaly detection (not random scores)
- Event correlation engine (grouping 5+ alerts into 1 incident)
- Deterministic risk scoring formula (documented, configurable)
- Full RBAC with 5 roles
- Immutable audit trail
- Multi-tenant architecture
- Professional SOC-style UI (dark theme, severity indicators, responsive)
