# NexusNOC API Documentation

## Base URL
```
http://localhost:8000/api/v1
```

## Endpoints

### Health Check
```
GET /health
GET /health/db
```

### Device Management
```
GET    /devices              - Get all devices
GET    /devices/{device_id}  - Get device details
POST   /devices              - Create device
PUT    /devices/{device_id}  - Update device
DELETE /devices/{device_id}  - Delete device
```

### Discovery Engine
```
POST   /discovery/scan               - Start network scan
GET    /discovery/scan/{scan_id}     - Get scan status
GET    /discovery/results/{scan_id}  - Get scan results
```

### Network Configuration
```
GET    /config/vlan           - Get VLANs
POST   /config/vlan           - Create VLAN
GET    /config/routing        - Get routing config
GET    /config/firewall       - Get firewall rules
POST   /config/firewall/rule  - Add firewall rule
```

### Monitoring
```
GET /monitoring/metrics       - Get system metrics
GET /monitoring/traffic       - Get real-time traffic
GET /monitoring/alerts        - Get active alerts
GET /monitoring/graphs/{id}   - Get historical data
```

### AI Assistant
```
POST /ai/generate-config  - Generate network config
POST /ai/troubleshoot     - Troubleshoot issues
POST /ai/design           - Design network
GET  /ai/chat             - Chat with AI
```

## Authentication
Currently not implemented. Will add JWT/OAuth in next phase.

## Response Format
All responses follow this format:
```json
{
  "status": "success|error",
  "data": {},
  "message": "..."
}
```

## Error Handling
- 400: Bad Request
- 401: Unauthorized
- 404: Not Found
- 500: Internal Server Error
