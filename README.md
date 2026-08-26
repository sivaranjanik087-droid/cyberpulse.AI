# CyberPulse AI

**Real-Time Behavioral Cyber Defense & Autonomous Incident Response Platform**

CyberPulse AI detects suspicious user/device behavior, correlates multiple security events, calculates risk, explains why an incident is dangerous, predicts escalation, and executes controlled automated responses.

## Quick Start

```bash
# Install dependencies
cd cyberpulse
npm install

# Build shared types
npm run build -w @cyberpulse/shared

# Initialize database and seed demo data
npm run db:push -w @cyberpulse/api
npm run seed -w @cyberpulse/api

# Start both API and Web in development mode
npm run dev
```

- **Frontend**: http://localhost:5173
- **API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@cyberpulse.dev | admin123456 |
| SOC Analyst | user2@cyberpulse-demo.com | password123 |
| Security Admin | user1@cyberpulse-demo.com | password123 |
| Viewer | user8@cyberpulse-demo.com | password123 |

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, Socket.io-client
- **Backend**: NestJS, TypeScript, Prisma ORM, Socket.io, JWT Auth
- **Database**: SQLite (default, portable) with PostgreSQL support documented
- **Real-Time**: WebSockets via Socket.io
- **AI/ML**: Statistical anomaly detection engine (z-score, baseline deviation, frequency analysis)

## Architecture

See [ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed architecture documentation.

## Demo Flow

1. Login as SOC Analyst (admin@cyberpulse.dev / admin123456)
2. Show the Executive Overview Dashboard with current threat level
3. Open Live Monitor and show normal events
4. Open Simulation Lab → Select "Multi-Stage Attack"
5. Click START SIMULATION
6. Watch events arrive in real-time through Live Monitor
7. Observe the correlation engine group events into an incident
8. View the incident with risk score, AI explanation, and escalation prediction
9. Execute response actions from the Response Center
10. Verify audit logs capture every action

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [API Reference](docs/API.md)
- [Demo Guide](docs/DEMO.md)
- [AI Methodology](docs/AI.md)

## License

Educational / Competition Use Only
