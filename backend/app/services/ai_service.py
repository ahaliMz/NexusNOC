import json
import logging
from typing import Dict, Any, List, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

# Try importing OpenAI if available
try:
    from openai import AsyncOpenAI
    openai_client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None
except Exception as e:
    openai_client = None

class AIService:
    """Enterprise AI Network Engineer Service for Config Generation, Troubleshooting, and Advisory."""

    def __init__(self):
        self.client = openai_client

    async def generate_configuration(self, prompt: str, vendor: str = "Cisco", device_type: str = "router", context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Generate vendor-specific network configuration from natural language prompt."""
        vendor_normalized = vendor.strip().title()

        if self.client and settings.OPENAI_API_KEY:
            try:
                system_prompt = f"""You are NexusNOC AI, an expert Network Engineer specializing in {vendor_normalized} {device_type} configuration.
Generate syntax-accurate, production-ready configuration commands based on the user's requirement.
Format your response as a JSON object with keys:
- "commands": list of CLI strings (or syntax blocks)
- "vendor": "{vendor_normalized}"
- "summary": brief explanation of what the configuration does
- "verification_commands": list of verification commands (e.g., show commands)
- "rollback_commands": list of commands to undo this change
Only output valid JSON."""

                response = await self.client.chat.completions.create(
                    model=settings.AI_MODEL if hasattr(settings, "AI_MODEL") else "gpt-4-turbo",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": f"Requirement: {prompt}\nContext: {json.dumps(context or {})}"}
                    ],
                    response_format={"type": "json_object"}
                )
                content = response.choices[0].message.content
                return json.loads(content)
            except Exception as e:
                logger.warning(f"AI API generation failed, falling back to rule-based engine: {e}")

        # Intelligent Rule-Based Engine fallback when API Key is not set or offline
        return self._generate_rule_based_config(prompt, vendor_normalized)

    def _generate_rule_based_config(self, prompt: str, vendor: str) -> Dict[str, Any]:
        prompt_lower = prompt.lower()
        commands: List[str] = []
        verify_cmds: List[str] = []
        rollback_cmds: List[str] = []
        summary = f"Generated {vendor} configuration based on request: {prompt}"

        # 1. VLAN Configuration
        if "vlan" in prompt_lower:
            import re
            vlan_match = re.search(r'vlan\s*(\d+)', prompt_lower)
            vlan_id = vlan_match.group(1) if vlan_match else "10"
            name_match = re.search(r'name\s*([a-zA-Z0-9_-]+)', prompt_lower)
            vlan_name = name_match.group(1) if name_match else f"DATA_VLAN_{vlan_id}"

            if vendor in ["Cisco", "Huawei"]:
                commands = [
                    "configure terminal",
                    f"vlan {vlan_id}",
                    f" name {vlan_name}",
                    " exit",
                    f"interface vlan {vlan_id}",
                    f" description {vlan_name} Gateway",
                    " no shutdown",
                    "end"
                ]
                verify_cmds = [f"show vlan id {vlan_id}", f"show ip interface brief | include Vlan{vlan_id}"]
                rollback_cmds = ["configure terminal", f"no vlan {vlan_id}", f"no interface vlan {vlan_id}", "end"]
            elif vendor == "Mikrotik":
                commands = [
                    f"/interface vlan add name={vlan_name} vlan-id={vlan_id} interface=bridge",
                    f"/ip address add address=192.168.{vlan_id}.1/24 interface={vlan_name} network=192.168.{vlan_id}.0",
                    f"/ip pool add name=pool_vlan_{vlan_id} ranges=192.168.{vlan_id}.10-192.168.{vlan_id}.254",
                    f"/ip dhcp-server add name=dhcp_vlan_{vlan_id} interface={vlan_name} address-pool=pool_vlan_{vlan_id} disabled=no"
                ]
                verify_cmds = ["/interface vlan print", f"/ip address print where interface={vlan_name}"]
                rollback_cmds = [f"/interface vlan remove [find name={vlan_name}]"]
            elif vendor == "Juniper":
                commands = [
                    "configure",
                    f"set vlans {vlan_name} vlan-id {vlan_id}",
                    f"set interfaces irb unit {vlan_id} family inet address 192.168.{vlan_id}.1/24",
                    f"set vlans {vlan_name} l3-interface irb.{vlan_id}",
                    "commit check",
                    "commit comment \"Add VLAN " + vlan_id + "\""
                ]
                verify_cmds = [f"show vlans {vlan_name}", "show interfaces terse irb*"]
                rollback_cmds = ["rollback 1", "commit"]
            else:
                commands = [f"# Generic VLAN {vlan_id} ({vlan_name})", f"vlan {vlan_id}", f"name {vlan_name}"]

        # 2. OSPF Routing Configuration
        elif "ospf" in prompt_lower:
            if vendor in ["Cisco", "Huawei"]:
                commands = [
                    "configure terminal",
                    "router ospf 1",
                    " router-id 1.1.1.1",
                    " network 192.168.0.0 0.0.255.255 area 0",
                    " network 10.0.0.0 0.255.255.255 area 0",
                    " passive-interface default",
                    " no passive-interface GigabitEthernet0/1",
                    "end"
                ]
                verify_cmds = ["show ip ospf neighbor", "show ip route ospf", "show ip ospf interface brief"]
                rollback_cmds = ["configure terminal", "no router ospf 1", "end"]
            elif vendor == "Mikrotik":
                commands = [
                    "/routing ospf instance add name=default router-id=1.1.1.1",
                    "/routing ospf area add name=backbone area-id=0.0.0.0 instance=default",
                    "/routing ospf network add network=192.168.0.0/16 area=backbone",
                    "/routing ospf network add network=10.0.0.0/8 area=backbone"
                ]
                verify_cmds = ["/routing ospf neighbor print", "/ip route print where ospf"]
                rollback_cmds = ["/routing ospf instance remove [find name=default]"]
            elif vendor == "Juniper":
                commands = [
                    "configure",
                    "set protocols ospf area 0.0.0.0 interface ge-0/0/0.0",
                    "set protocols ospf area 0.0.0.0 interface lo0.0 passive",
                    "commit"
                ]
                verify_cmds = ["show ospf neighbor", "show route protocol ospf"]
                rollback_cmds = ["rollback 1", "commit"]

        # 3. BGP Configuration
        elif "bgp" in prompt_lower:
            if vendor == "Cisco":
                commands = [
                    "configure terminal",
                    "router bgp 65001",
                    " bgp router-id 10.255.255.1",
                    " bgp log-neighbor-changes",
                    " neighbor 10.0.0.2 remote-as 65002",
                    " neighbor 10.0.0.2 description Peer-ISP",
                    " address-family ipv4",
                    "  network 192.168.1.0 mask 255.255.255.0",
                    "  neighbor 10.0.0.2 activate",
                    " exit-address-family",
                    "end"
                ]
                verify_cmds = ["show ip bgp summary", "show ip bgp neighbors 10.0.0.2"]
                rollback_cmds = ["configure terminal", "no router bgp 65001", "end"]
            elif vendor == "Mikrotik":
                commands = [
                    "/routing bgp instance set default as=65001 router-id=10.255.255.1",
                    "/routing bgp peer add name=Peer-ISP remote-address=10.0.0.2 remote-as=65002",
                    "/routing bgp network add network=192.168.1.0/24"
                ]
                verify_cmds = ["/routing bgp peer print status", "/ip route print where bgp"]
                rollback_cmds = ["/routing bgp peer remove [find name=Peer-ISP]"]

        # 4. Firewall / Security ACL
        elif "firewall" in prompt_lower or "acl" in prompt_lower or "security" in prompt_lower:
            if vendor == "Cisco":
                commands = [
                    "configure terminal",
                    "ip access-list extended NEXUS_SEC_IN",
                    " permit tcp any any established",
                    " permit udp any any eq domain",
                    " permit icmp any any echo",
                    " permit icmp any any echo-reply",
                    " deny ip any any log",
                    "interface GigabitEthernet0/0",
                    " ip access-group NEXUS_SEC_IN in",
                    "end"
                ]
                verify_cmds = ["show ip access-lists NEXUS_SEC_IN"]
                rollback_cmds = ["configure terminal", "interface GigabitEthernet0/0", " no ip access-group NEXUS_SEC_IN in", "no ip access-list extended NEXUS_SEC_IN", "end"]
            elif vendor == "Mikrotik":
                commands = [
                    "/ip firewall filter add chain=input connection-state=established,related action=accept comment=\"Accept Established\"",
                    "/ip firewall filter add chain=input connection-state=invalid action=drop comment=\"Drop Invalid\"",
                    "/ip firewall filter add chain=input protocol=icmp action=accept comment=\"Allow ICMP Ping\"",
                    "/ip firewall filter add chain=input in-interface=ether1 action=drop comment=\"Drop all other WAN input\""
                ]
                verify_cmds = ["/ip firewall filter print"]
                rollback_cmds = ["/ip firewall filter remove [find comment~\"Drop\"]"]
        else:
            commands = [
                f"# Configuration for {vendor} based on request",
                f"# Intent: {prompt}",
                "description Configured by NexusNOC AI Engine",
                "system status active"
            ]
            verify_cmds = ["show running-config" if vendor == "Cisco" else "/export"]
            rollback_cmds = ["# Revert to last checkpoint"]

        return {
            "commands": commands,
            "vendor": vendor,
            "summary": summary,
            "verification_commands": verify_cmds,
            "rollback_commands": rollback_cmds
        }

    async def troubleshoot(self, issue_description: str, logs: Optional[str] = None, device_info: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Perform AI root-cause analysis and automated troubleshooting recommendations."""
        if self.client and settings.OPENAI_API_KEY:
            try:
                system_prompt = """You are NexusNOC AI Root Cause Analyzer. Analyze network issues and return JSON with:
- "issue": original issue
- "severity": "High" | "Medium" | "Low"
- "root_cause": detailed explanation of probable root cause
- "symptoms_detected": list of identified anomalies
- "diagnostic_commands": list of commands to run to confirm
- "remediation_steps": step-by-step resolution plan
- "preventative_measures": suggestions to prevent future occurrences"""

                response = await self.client.chat.completions.create(
                    model=settings.AI_MODEL if hasattr(settings, "AI_MODEL") else "gpt-4-turbo",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": f"Issue: {issue_description}\nLogs:\n{logs or 'No logs provided'}\nDevice: {json.dumps(device_info or {})}"}
                    ],
                    response_format={"type": "json_object"}
                )
                return json.loads(response.choices[0].message.content)
            except Exception as e:
                logger.warning(f"AI API troubleshooting failed: {e}")

        # Intelligent Built-in Diagnostic Matrix
        desc_lower = issue_description.lower()
        severity = "Medium"
        root_cause = "General network anomaly or configuration mismatch."
        symptoms = ["Observed packet drops or protocol state transition failures."]
        diagnostics = ["ping 8.8.8.8", "traceroute 8.8.8.8", "show interfaces status"]
        remediation = ["Inspect interface error counters", "Verify physical cabling and transceiver health", "Review recent configuration changes in audit log"]

        if "bgp" in desc_lower or "peer" in desc_lower:
            severity = "High"
            root_cause = "BGP Peer in Active/Idle state due to TCP port 179 block, MTU mismatch, or AS number discrepancy."
            symptoms = ["BGP Neighbor not reaching ESTABLISHED state", "Prefixes not received"]
            diagnostics = ["show ip bgp summary", "show ip bgp neighbors", "ping <neighbor_ip> source <local_interface>"]
            remediation = [
                "Verify ACLs are permitting TCP port 179 bi-directionally",
                "Ensure local-as and remote-as parameters match both peers",
                "Check MTU settings across transit links or enable 'ip tcp adjust-mss'"
            ]
        elif "vlan" in desc_lower or "broadcast" in desc_lower:
            severity = "Medium"
            root_cause = "VLAN tagging mismatch on 802.1Q trunk port or missing VLAN in switch database."
            symptoms = ["Hosts in same VLAN unable to ping default gateway", "Trunk port dropping tagged frames"]
            diagnostics = ["show interfaces trunk", "show vlan brief", "show spanning-tree"]
            remediation = [
                "Ensure VLAN is added to 'allowed vlan list' on trunk link",
                "Verify native VLAN matches on both ends of the trunk",
                "Check Spanning-Tree state to ensure port is not in Blocking/Discarding state"
            ]
        elif "latency" in desc_lower or "slow" in desc_lower or "packet loss" in desc_lower:
            severity = "High"
            root_cause = "High CPU utilization, duplex mismatch on interface, or bandwidth saturation."
            symptoms = ["Intermittent ping spikes", "Output drops / CRC errors on interface counters"]
            diagnostics = ["show processes cpu sorted", "show interfaces counters errors", "show policy-map interface"]
            remediation = [
                "Investigate top CPU-consuming processes (e.g., ARP storms, rogue routing loops)",
                "Set interface speed and duplex explicitly to 1000/Full",
                "Apply QoS traffic shaping to prioritize critical business traffic"
            ]

        return {
            "issue": issue_description,
            "severity": severity,
            "root_cause": root_cause,
            "symptoms_detected": symptoms,
            "diagnostic_commands": diagnostics,
            "remediation_steps": remediation,
            "preventative_measures": [
                "Enable proactive SNMP polling alerts on CPU > 80%",
                "Maintain automated hourly configuration backups with NexusNOC"
            ]
        }

    async def chat(self, message: str, chat_history: Optional[List[Dict[str, str]]] = None) -> str:
        """Interactive Chat with AI Network Engineer."""
        if self.client and settings.OPENAI_API_KEY:
            try:
                messages = [
                    {"role": "system", "content": "You are NexusNOC AI Network Engineer. Provide precise, expert, and actionable advice on routing, switching, firewalls, and network automation."}
                ]
                if chat_history:
                    messages.extend(chat_history[-6:])
                messages.append({"role": "user", "content": message})

                response = await self.client.chat.completions.create(
                    model=settings.AI_MODEL if hasattr(settings, "AI_MODEL") else "gpt-4-turbo",
                    messages=messages,
                    max_tokens=600
                )
                return response.choices[0].message.content
            except Exception as e:
                logger.warning(f"AI API chat failed: {e}")

        # Intelligent Fallback
        msg = message.lower()
        if "hello" in msg or "hi" in msg:
            return "👋 Hello! I am your NexusNOC AI Network Engineer. I can help you generate multi-vendor configurations (Cisco, MikroTik, Juniper), troubleshoot routing/VLAN issues, or analyze network topologies. How can I assist you today?"
        elif "vlan" in msg:
            return "To configure a VLAN, you can tell me something like: 'Create VLAN 20 named Sales with IP 192.168.20.1/24 on Cisco and MikroTik'. I'll generate full CLI configs and rollback commands for you."
        elif "ospf" in msg:
            return "For OSPF setups, remember to specify the Area ID (e.g. Area 0 Backbone), router-id, and network subnets. I can generate complete single-area or multi-area OSPF configurations."
        elif "bgp" in msg:
            return "BGP requires Autonomous System Numbers (ASN), neighbor peering IPs, and network advertisements. Let me know your ASNs and I will generate the complete eBGP/iBGP config."
        else:
            return f"I analyzed your query: '{message}'. NexusNOC can generate automated multi-vendor configurations, test SSH/SNMP connectivity, or execute automated rollback deployments for this setup. Use the Config Generator or Troubleshooting tab for instant execution."

ai_service = AIService()
