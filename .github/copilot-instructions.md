# NexusNOC - Copilot Instructions

## Project Overview
NexusNOC is an Enterprise-Level AI Network Engineer Platform with multi-vendor support for network automation and management.

## Tech Stack
- **Backend**: Python FastAPI
- **Frontend**: React + TypeScript
- **Database**: PostgreSQL
- **Realtime**: WebSocket
- **Discovery**: Multi-vendor device fingerprinting

## Key Features
- Auto-discovery engine (ping scan → port scan → fingerprinting)
- Multi-vendor support (Cisco, MikroTik, Juniper, Fortinet, Huawei, Ubiquiti, TP-Link)
- Wizard-based UI (no CLI required)
- Dynamic menus based on device type
- AI-powered config generation
- Monitoring, troubleshooting, automation

## Project Structure
```
NexusNOC/
├── backend/              # FastAPI backend
├── frontend/             # React + TypeScript frontend
├── docs/                 # Documentation
├── docker-compose.yml    # Container orchestration
├── README.md            # Project documentation
└── .env.example         # Environment template
```

## Development Guidelines
- Follow PEP 8 for Python code
- Use TypeScript strict mode
- Implement wizard-based flows (no CLI)
- Add vendor-specific command database entries
- Test multi-vendor compatibility
