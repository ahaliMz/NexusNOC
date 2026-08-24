import asyncio
try:
    import nmap
except Exception:
    nmap = None
import socket
from typing import Dict, List, Optional, Tuple
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

class VendorFingerprint:
    """Vendor detection based on port/banner patterns"""
    
    VENDOR_PATTERNS = {
        "cisco": {
            "banners": ["Cisco IOS", "Cisco ASA", "IOS XE", "IOS XR"],
            "ports": [22, 23, 80, 443, 8443],
            "snmp_pattern": "Cisco"
        },
        "mikrotik": {
            "banners": ["RouterOS", "MikroTik"],
            "ports": [22, 8728],
            "snmp_pattern": "MikroTik"
        },
        "juniper": {
            "banners": ["Juniper", "Junos", "J-Web"],
            "ports": [22, 830, 443],
            "snmp_pattern": "Juniper"
        },
        "fortinet": {
            "banners": ["FortiOS", "FortiGate"],
            "ports": [22, 443, 8443],
            "snmp_pattern": "Fortinet"
        },
        "huawei": {
            "banners": ["Huawei", "VRP"],
            "ports": [22, 443],
            "snmp_pattern": "Huawei"
        },
        "ubiquiti": {
            "banners": ["EdgeOS", "EdgeRouter"],
            "ports": [22, 443],
            "snmp_pattern": "Ubiquiti"
        },
        "tplink": {
            "banners": ["TP-LINK", "T-LINK"],
            "ports": [22, 443],
            "snmp_pattern": "TP-LINK"
        },
    }

class DiscoveryEngine:
    """Network discovery engine using NMAP"""
    
    def __init__(self):
        self.nm = nmap.PortScanner()
        self.timeout = settings.DISCOVERY_TIMEOUT
        self.port_timeout = settings.PORT_SCAN_TIMEOUT
    
    async def ping_scan(self, subnet: str) -> List[str]:
        """Perform ping scan to find active hosts"""
        try:
            logger.info(f"Starting ping scan on {subnet}")
            await asyncio.to_thread(
                self.nm.scan,
                subnet,
                arguments="-sn -T5",
                timeout=self.timeout
            )
            
            active_hosts = []
            for host in self.nm.all_hosts():
                if self.nm[host].state() == 'up':
                    active_hosts.append(host)
            
            logger.info(f"Found {len(active_hosts)} active hosts")
            return active_hosts
        
        except Exception as e:
            logger.error(f"Ping scan failed: {str(e)}")
            return []
    
    async def port_scan(self, host: str, ports: str = "22,23,80,443,161,8728,8080,9000") -> Dict:
        """Perform port scan on a host"""
        try:
            await asyncio.to_thread(
                self.nm.scan,
                host,
                arguments=f"-p {ports} -T4 --open",
                timeout=self.port_timeout
            )
            
            open_ports = []
            for port in self.nm[host]['tcp'].keys():
                if self.nm[host]['tcp'][port]['state'] == 'open':
                    open_ports.append(port)
            
            return {
                "host": host,
                "open_ports": open_ports,
                "status": "up"
            }
        
        except Exception as e:
            logger.error(f"Port scan failed for {host}: {str(e)}")
            return {"host": host, "open_ports": [], "status": "error"}
    
    async def get_ssh_banner(self, host: str, port: int = 22) -> Optional[str]:
        """Get SSH banner from host"""
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(5)
            sock.connect((host, port))
            banner = sock.recv(1024).decode('utf-8', errors='ignore').strip()
            sock.close()
            return banner
        except Exception as e:
            logger.debug(f"Could not get SSH banner from {host}: {str(e)}")
            return None
    
    def fingerprint_vendor(self, host: str, open_ports: List[int], ssh_banner: Optional[str] = None) -> Tuple[str, float]:
        """Detect vendor based on ports and banners"""
        
        if ssh_banner:
            for vendor, patterns in VendorFingerprint.VENDOR_PATTERNS.items():
                for banner_pattern in patterns["banners"]:
                    if banner_pattern.lower() in ssh_banner.lower():
                        logger.info(f"Detected {vendor} based on SSH banner")
                        return vendor, 0.95
        
        # Port-based detection
        for vendor, patterns in VendorFingerprint.VENDOR_PATTERNS.items():
            matching_ports = [p for p in open_ports if p in patterns["ports"]]
            if matching_ports:
                confidence = len(matching_ports) / len(patterns["ports"])
                if confidence > 0.5:
                    logger.info(f"Detected {vendor} based on ports: {matching_ports}")
                    return vendor, confidence
        
        return "unknown", 0.0
    
    async def scan_network(self, subnet: str) -> List[Dict]:
        """Complete network discovery"""
        logger.info(f"Starting network discovery on {subnet}")
        
        # Step 1: Ping scan
        active_hosts = await self.ping_scan(subnet)
        results = []
        
        if not active_hosts:
            logger.warning(f"No active hosts found in {subnet}")
            return results
        
        # Step 2: Port scan and fingerprinting for each host
        for host in active_hosts:
            logger.info(f"Scanning {host}")
            
            port_result = await self.port_scan(host)
            ssh_banner = None
            vendor = "unknown"
            
            if port_result["open_ports"]:
                # Get SSH banner if SSH is open
                if 22 in port_result["open_ports"]:
                    ssh_banner = await asyncio.to_thread(self.get_ssh_banner, host)
                
                # Fingerprint vendor
                vendor, confidence = self.fingerprint_vendor(host, port_result["open_ports"], ssh_banner)
                
                results.append({
                    "ip": host,
                    "vendor": vendor,
                    "confidence": confidence,
                    "open_ports": port_result["open_ports"],
                    "ssh_banner": ssh_banner,
                    "status": "identified"
                })
            else:
                results.append({
                    "ip": host,
                    "vendor": "unknown",
                    "confidence": 0.0,
                    "open_ports": [],
                    "status": "found_but_not_identified"
                })
        
        logger.info(f"Discovery complete. Found {len(results)} devices")
        return results

# Lazy-loaded singleton instance - initialize on first use
_discovery_engine = None

def get_discovery_engine():
    """Get or create the discovery engine"""
    global _discovery_engine
    if _discovery_engine is None:
        try:
            _discovery_engine = DiscoveryEngine()
        except Exception as e:
            logger.warning(f"Failed to initialize DiscoveryEngine: {e}. NMAP may not be installed.")
            return None
    return _discovery_engine

discovery_engine = property(lambda self: get_discovery_engine())
