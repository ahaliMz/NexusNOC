# 🌐 NexusNOC — Autonomous AI Network Engineer & Multi-Vendor Automation Platform

<div align="center">

![NexusNOC Banner](https://img.shields.io/badge/NexusNOC-Enterprise%20v1.0-0ea5e9?style=for-the-badge&logo=cisco&logoColor=white)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

**An enterprise-grade, AI-driven network management & automation platform with multi-vendor support (Cisco, MikroTik, Juniper, Huawei, Fortinet), automated discovery, no-CLI visual configuration suite, real-time telemetry, and safe 1-click rollback deployment.**

[Live Demo](http://localhost:5173) • [API Documentation](http://localhost:8000/docs) • [Architecture](#-architecture) • [Getting Started](#-quick-start)

</div>

---

## 📸 Platform Interface & Live Dashboards

```
+---------------------------------------------------------------------------------------------------------+
|  NexusNOC Operations Center                [AI Agent Active 🟢]                [ Refresh ] [ Ask AI ]  |
+---------------------------------------------------------------------------------------------------------+
|  [ Network Health: 99.4% ]   [ Managed Nodes: 12 Online ]   [ Avg Latency: 4.8 ms ]   [ Alerts: 0 ]    |
+---------------------------------------------------------------------------------------------------------+
|  LIVE TRAFFIC & BANDWIDTH TELEMETRY                          AUTO-DISCOVERY SCANNER                     |
|  100M |      /\  /\                                          Target Subnet: [ 192.168.1.0/24 ]          |
|   50M |  /\ /  \/  \    Ingress (Blue)                       Fingerprint: SSH, SNMP, RouterOS API       |
|    0M +-------------    Egress (Green)                       [ ⚡ Run Multi-Vendor Discovery Scan ]     |
+---------------------------------------------------------------------------------------------------------+
|  UNIVERSAL 12-MODULE CONFIGURATION HUB                       REAL-TIME CLI TRANSLATION                  |
|  [System] [WAN] [VLAN] [DHCP] [NAT] [OSPF/BGP] [QoS]         Cisco IOS / MikroTik RouterOS / Junos      |
|  VLAN ID: [ 20 ]  Name: [ MANAGEMENT_VLAN ]                  $ /interface vlan add vlan-id=20           |
|  Gateway: [ 192.168.20.1 ]  Subnet: [ 255.255.255.0 ]        $ /ip address add address=192.168.20.1/24  |
|  [ ⚡ Deploy Configuration to Router ]                        [ 🔄 Automated Rollback Plan Stored ]     |
+---------------------------------------------------------------------------------------------------------+
```

---

## 🌟 Core Superpowers & Capabilities

### 1. 🔀 Universal 12-Module Router Configuration Suite
Configure physical & virtual enterprise routers without touching the command line:
* **⚙️ System & Identity:** Hostname, DNS servers, NTP synchronization, SSH custom ports, Banner MOTD.
* **🌐 WAN Interface:** Static IP, DHCP Client, PPPoE Client Dialer with credentials and MTU adjustments.
* **🔀 LAN, VLAN & Inter-VLAN:** 802.1Q sub-interfaces, SVI gateways, trunk/access tagging.
* **📡 DHCP Management:** IP Pools, subnet mask, default router, DNS relay, and static IP-to-MAC leases.
* **🔄 NAT & Port Forwarding:** Source NAT (Masquerade for internet sharing), Destination NAT (Port forwarding).
* **🛣️ Core Routing Protocols:** Default gateway (`0.0.0.0/0`), OSPF Area 0 / Multi-Area, BGP AS peering.
* **🛡️ Firewall Filter & ACLs:** Stateful packet inspection (Established/Related), Extended ACLs, and Port blocking.
* **📊 Bandwidth Limit & QoS:** Simple queues, upload/download rate limiting (e.g. 10M/25M), traffic prioritization.
* **🔐 VPN & Tunnels:** IPsec Site-to-Site (AES-256/SHA-256), WireGuard server/client, and OpenVPN.
* **⚡ Dual-WAN Failover & VRRP:** Automated ISP failover with ping check, Virtual Router Redundancy Protocol.
* **📶 Wireless Management:** SSID setup, WPA2/WPA3 pre-shared key, 2.4/5GHz channel selection.
* **💾 Diagnostics & Backups:** 1-Click configuration export and router reachability ping diagnostics.

### 2. 🤖 Autonomous AI Network Engineer
* **Prompt-to-Config Generator:** Type requirements in natural language (e.g., *"Create VLAN 50 named Sales with DHCP on Cisco & MikroTik"*) $\rightarrow$ instant production CLI commands.
* **Root-Cause Troubleshooter:** Paste raw syslogs or issue descriptions for automated severity scoring, root-cause diagnosis, and step-by-step fix plans.
* **Interactive AI Chat:** Real-time multi-turn conversational networking assistant.

### 3. 🛡️ Safe Deployment & Automated Rollback
* Captures a live checkpoint of the running configuration before making changes.
* Pushes commands via SSH / Netmiko.
* **1-Click Rollback:** Automatically undo any configuration change with zero downtime.
* **Audit Trail:** Comprehensive audit log recording user, action, device, and deployment status.

### 4. 📈 Live Telemetry & Monitoring
* Sub-millisecond ICMP ping latency measurement and packet loss calculation.
* Real-time CPU, RAM, and per-interface traffic throughput (Ingress/Egress Mbps).
* Dynamic Global Network Health Score calculation (0–100%).

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Frontend [React 18 + TypeScript + Vite + TailwindCSS]
        UI_Dash[Dashboard & KPI Metrics]
        UI_Dev[Device Inventory & Web CLI]
        UI_Hub[12-Module Configuration Suite]
        UI_AI[Autonomous AI Assistant Console]
        UI_Top[SVG Interactive Topology Viewer]
        UI_Mon[Real-time Telemetry & Health Gauges]
    end

    subgraph Backend [FastAPI Asynchronous Engine]
        API_Auth[JWT Auth & RBAC Security]
        API_Dev[Device CRUD & Connection Handler]
        API_Disc[Subnet Auto-Discovery Engine]
        API_Cfg[Multi-Vendor Config & Rollback Engine]
        API_Mon[ICMP Telemetry & Polling Service]
        API_AI[AI Engine - LLM / Rule Matrix]
    end

    subgraph Hardware [Physical & Virtual Network Infrastructure]
        Cisco[Cisco IOS / IOS-XE / Catalyst]
        Mikrotik[MikroTik RouterOS v6 & v7]
        Juniper[Juniper Junos / SRX / MX]
        Others[Fortinet / Huawei / Ubiquiti]
    end

    Frontend -->|REST API / JSON| Backend
    Backend -->|SSH / Paramiko / Netmiko| Hardware
    Backend -->|SNMP v2c/v3 Polling| Hardware
```

---

## 🚀 Quick Start Guide

### Prerequisites
* **Python 3.10+**
* **Node.js 18+ & npm**
* (Optional) **Docker & Docker Compose**

---

### Option A: Run with Docker Compose (Recommended)

```bash
git clone https://github.com/ahaliMz/NexusNOC.git
cd NexusNOC

docker-compose up --build -d
```

Access the applications:
* **Frontend Web Dashboard:** [http://localhost:3000](http://localhost:3000) (or `http://localhost:5173`)
* **Backend API Swagger:** [http://localhost:8000/docs](http://localhost:8000/docs)

---

### Option B: Run Locally (Development Mode)

#### 1. Backend Setup (FastAPI)
```bash
cd backend
python -m pip install -r requirements.txt

# Start FastAPI server
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Backend API will be live at `http://127.0.0.1:8000/docs`

#### 2. Frontend Setup (React + Vite)
```bash
cd frontend
npm install

# Start Vite dev server
npm run dev
```
Frontend Web App will be live at `http://127.0.0.1:5173/`

---

## 📡 Multi-Vendor Command Translation Matrix

| Feature | Cisco IOS / IOS-XE | MikroTik RouterOS | Juniper Junos |
| :--- | :--- | :--- | :--- |
| **VLAN Creation** | `vlan 10` <br> `name DATA` | `/interface vlan add name=DATA vlan-id=10` | `set vlans DATA vlan-id 10` |
| **Static Route** | `ip route 10.0.0.0 255.0.0.0 192.168.1.1` | `/ip route add dst-address=10.0.0.0/8 gateway=192.168.1.1` | `set routing-options static route 10.0.0.0/8 next-hop 192.168.1.1` |
| **OSPF Area 0** | `router ospf 1` <br> `network 192.168.0.0 0.0.255.255 area 0` | `/routing ospf area add name=area0 area-id=0.0.0.0` | `set protocols ospf area 0.0.0.0 interface all` |
| **Source NAT** | `ip nat inside source list 1 interface Gi0/0 overload` | `/ip firewall nat add chain=srcnat action=masquerade` | `set security nat source rule-set nats then source-nat interface` |
| **Bandwidth Limit** | `policy-map LIMIT_20M ...` | `/queue simple add max-limit=10M/20M target=192.168.1.50` | `set firewall filter RATE_LIMIT ...` |

---

## 🔒 Security & Best Practices
* **Credentials Encryption:** Device credentials (SSH passwords, SNMP community strings, PSK keys) are managed securely.
* **Authentication:** Signed JSON Web Tokens (JWT) using PBKDF2 HMAC-SHA256 password hashing.
* **Role-Based Access (RBAC):** Granular permissions for Administrators, Network Engineers, and Viewers.
* **Safety First:** Automated pre-flight checks and rollback plans prevent network lockouts.

---

## 📄 License
This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <sub>Built with ❤️ for Network Engineers, DevOps Teams, and Sysadmins worldwide.</sub>
</div>
