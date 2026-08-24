# System Architecture

## High-Level Overview

```
┌─────────────────────────────────────────┐
│         Frontend (React + TS)           │
│  ┌────────────────────────────────────┐ │
│  │ Dashboard | Devices | Config       │ │
│  │ Security | Monitoring | AI | Auto  │ │
│  └────────────────────────────────────┘ │
└──────────────────────────────────────────┘
              ↓ HTTP/REST ↓
┌──────────────────────────────────────────┐
│       API Gateway (FastAPI)              │
│  ┌────────────────────────────────────┐ │
│  │ /devices  /discovery  /config      │ │
│  │ /monitoring  /ai  /automation      │ │
│  └────────────────────────────────────┘ │
└──────────────────────────────────────────┘
         ↓              ↓              ↓
    ┌─────────┐  ┌──────────┐  ┌────────────┐
    │Database │  │  Redis   │  │Network Dev │
    │(PgSQL)  │  │ (Cache)  │  │(SSH,SNMP)  │
    └─────────┘  └──────────┘  └────────────┘
```

## Components

### Frontend Layer
- **React Components**: Dashboard, Device Management, Network Config, etc.
- **State Management**: Zustand for app state
- **API Client**: Axios with service layer
- **UI Framework**: Tailwind CSS
- **Real-time**: WebSocket (future)

### API Layer (FastAPI)
- **Health**: Health check endpoints
- **Devices**: CRUD operations for network devices
- **Discovery**: Auto-discovery engine
- **Config**: Network configuration management
- **Monitoring**: Metrics and alerts
- **AI**: Configuration generation and troubleshooting
- **Automation**: Scheduled tasks and workflows

### Services Layer
- **DeviceService**: Device management logic
- **DiscoveryService**: Scan and fingerprinting logic
- **ConfigService**: Configuration deployment
- **AIService**: LLM integration for config generation
- **MonitoringService**: Metrics collection

### Data Layer
- **PostgreSQL**: Primary data store
  - Devices table
  - Configurations table
  - Scan results table
  - Audit logs
- **Redis**: Caching and session management

### External Integrations
- **Network Devices**: SSH, SNMP, APIs
- **AI Models**: OpenAI API
- **Notifications**: Email, Slack, Telegram

## Data Flow

### Discovery Flow
1. User initiates scan from Frontend
2. API receives subnet parameter
3. DiscoveryService starts background task
4. Ping scan → Active hosts
5. Port scan on each host
6. Fingerprinting based on ports/banners
7. Query device for model/version
8. Store results in PostgreSQL
9. Cache in Redis
10. Return results to Frontend

### Configuration Deployment Flow
1. User selects device and config type from UI
2. Frontend sends wizard form data to API
3. AI service generates vendor-specific commands
4. Validation and impact analysis
5. Backup current config
6. Deploy new config via SSH/API
7. Verify success
8. Rollback if failed

### Monitoring Flow
1. Periodic collection of metrics from devices
2. Store in time-series format (PostgreSQL)
3. Cache recent metrics in Redis
4. Alert if thresholds exceeded
5. Push to frontend via WebSocket

## Security

### Authentication
- JWT tokens (future implementation)
- Per-user permissions and roles

### Authorization
- Role-based access control
- Device-level permissions

### Network Security
- SSH key management
- Encrypted credential storage
- SNMP community strings in .env

## Scalability

### Horizontal Scaling
- API servers behind load balancer
- Multiple worker processes
- Redis cluster for caching

### Vertical Scaling
- Database indexing on frequently queried fields
- Connection pooling
- Query optimization

## Deployment

### Container Strategy
- Docker containers for all services
- Docker Compose for development
- Kubernetes manifests (future)

### Configuration
- Environment variables via .env
- Secrets management
- Health checks on all containers

## Monitoring & Logging
- FastAPI logging
- Application error tracking
- Audit logs for all changes
- Metrics collection (Prometheus ready)

## Future Enhancements
- WebSocket for real-time updates
- Message queue (RabbitMQ/Kafka) for async tasks
- Multi-tenancy support
- Advanced RBAC
- Compliance reporting
- Cost analytics
