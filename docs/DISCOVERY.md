# Discovery Engine

## Overview
The Discovery Engine automatically scans networks and identifies devices, their vendors, models, and versions.

## Discovery Process

### 1. Ping Scan
- Scans the specified subnet
- Identifies active hosts
- Returns list of live IP addresses

### 2. Port Scan
Checks for common network service ports:
- 22 (SSH)
- 23 (Telnet)
- 80 (HTTP)
- 443 (HTTPS)
- 161 (SNMP)
- 8728 (RouterOS API)
- 8080 (HTTP Alt)
- 9000 (Custom)

### 3. Fingerprinting
Identifies device vendor based on:
- SSH Banner
- HTTP Headers
- SNMP Information
- Port Combinations

### 4. Model Detection
Queries device for:
- Exact model number
- OS version
- Serial number
- Hostname

## Supported Vendors

### Cisco
- Query: `show version` (SSH)
- Banner: "Cisco IOS"
- Ports: 22, 443, 8443

### MikroTik
- Query: `/system resource print` (RouterOS API)
- Banner: "RouterOS"
- Ports: 22, 8728

### Juniper
- Query: `show version` (SSH)
- Banner: "Juniper Networks"
- Ports: 22, 830

### Fortinet
- Query: `get system status` (SSH)
- Banner: "FortiOS"
- Ports: 22, 443

### Huawei
- Query: `display version` (SSH)
- Banner: "Huawei"
- Ports: 22, 443

### Ubiquiti
- Query: SSH command
- Banner: "EdgeOS"
- Ports: 22

### TP-Link Enterprise
- Query: SNMP
- Banner: "TP-LINK"
- Ports: 161, 443

## Database Schema

```
devices
├─ id (UUID)
├─ ip (String)
├─ vendor (String)
├─ model (String)
├─ version (String)
├─ hostname (String)
├─ serial_number (String)
├─ mac_address (String)
├─ status (online|offline)
├─ last_seen (DateTime)
└─ metadata (JSON)
```

## API Usage

### Start Discovery
```bash
POST /api/v1/discovery/scan
{
  "subnet": "192.168.1.0/24"
}
```

### Check Status
```bash
GET /api/v1/discovery/scan/{scan_id}
```

### Get Results
```bash
GET /api/v1/discovery/results/{scan_id}
```

Response:
```json
{
  "scan_id": "scan_001",
  "devices": [
    {
      "ip": "192.168.1.1",
      "vendor": "Cisco",
      "model": "C9300",
      "version": "17.9.1",
      "hostname": "router-01"
    }
  ],
  "total": 1
}
```

## Performance
- Ping scan: ~10 seconds for /24 subnet
- Port scan: ~5 seconds per device
- Fingerprinting: ~2 seconds per device
- Total: ~2-3 minutes for typical network

## Configuration

Environment variables:
```
DISCOVERY_TIMEOUT=30
PORT_SCAN_TIMEOUT=5
SNMP_COMMUNITY=public
```
