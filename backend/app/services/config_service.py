import logging
from typing import Dict, Any, List, Optional
import uuid
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.device import Device, Config, AuditLog
from app.services.connection_handler import ConnectionHandler

logger = logging.getLogger(__name__)

class ConfigService:
    """Universal Enterprise Multi-Vendor Router Configuration, Validation, and Safe Deployment Engine."""

    # 1. Basic System & Identity
    def generate_basic_system(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        hostname = params.get("hostname", "Router-01")
        dns_primary = params.get("dns_primary", "8.8.8.8")
        dns_secondary = params.get("dns_secondary", "1.1.1.1")
        ntp_server = params.get("ntp_server", "pool.ntp.org")
        ssh_port = params.get("ssh_port", "22")
        banner = params.get("banner", "Authorized Access Only - NexusNOC")
        admin_user = params.get("admin_user", "admin")
        admin_pass = params.get("admin_pass", "")

        commands, rollback = [], []

        if "cisco" in vendor or "huawei" in vendor:
            commands = [
                "configure terminal",
                f"hostname {hostname}",
                f"ip name-server {dns_primary} {dns_secondary}",
                f"ntp server {ntp_server}",
                f"banner motd ^{banner}^",
                f"ip ssh port {ssh_port} rotary 1" if ssh_port != "22" else "# Standard SSH Port 22",
                "no ip http server",
                "no ip http secure-server"
            ]
            if admin_pass:
                commands.append(f"username {admin_user} privilege 15 secret {admin_pass}")
            commands.append("end")
            rollback = ["configure terminal", "hostname Router", "no ip name-server", "no ntp server", "end"]

        elif "mikrotik" in vendor:
            commands = [
                f"/system identity set name={hostname}",
                f"/ip dns set servers={dns_primary},{dns_secondary} allow-remote-requests=yes",
                f"/system ntp client set enabled=yes",
                f"/system ntp client servers add address={ntp_server}",
                f"/ip service set ssh port={ssh_port}",
                f"/ip service set telnet disabled=yes",
                f"/ip service set ftp disabled=yes"
            ]
            if admin_pass:
                commands.append(f"/user set [find name={admin_user}] password=\"{admin_pass}\"")
            rollback = ["/system identity set name=MikroTik", "/ip dns set servers=\"\""]

        elif "juniper" in vendor:
            commands = [
                "configure",
                f"set system host-name {hostname}",
                f"set system name-server {dns_primary}",
                f"set system name-server {dns_secondary}",
                f"set system ntp server {ntp_server}",
                f"set system services ssh port {ssh_port}",
                f"set system login message \"{banner}\"",
                "commit"
            ]
            rollback = ["rollback 1", "commit"]
        else:
            commands = [f"hostname {hostname}", f"dns {dns_primary}"]
            rollback = ["# Revert system"]

        return {"commands": commands, "rollback": rollback}

    # 2. WAN Interface (Static, DHCP, PPPoE)
    def generate_wan_interface(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        interface = params.get("interface", "GigabitEthernet0/0" if "cisco" in vendor else "ether1")
        mode = params.get("mode", "static").lower()
        ip = params.get("ip", "203.0.113.10")
        mask = params.get("mask", "255.255.255.0")
        gateway = params.get("gateway", "203.0.113.1")
        pppoe_user = params.get("pppoe_user", "isp_user")
        pppoe_pass = params.get("pppoe_pass", "isp_pass")
        mtu = params.get("mtu", "1500")

        commands, rollback = [], []

        if "cisco" in vendor:
            commands = ["configure terminal", f"interface {interface}", " description WAN-Internet"]
            if mode == "static":
                commands.extend([f" ip address {ip} {mask}", f" mtu {mtu}", " no shutdown", "exit", f"ip route 0.0.0.0 0.0.0.0 {gateway}"])
                rollback = ["configure terminal", f"interface {interface}", " no ip address", " shutdown", "exit", f"no ip route 0.0.0.0 0.0.0.0 {gateway}", "end"]
            elif mode == "dhcp":
                commands.extend([" ip address dhcp", " no shutdown", "exit"])
                rollback = ["configure terminal", f"interface {interface}", " no ip address dhcp", "end"]
            elif mode == "pppoe":
                commands.extend([
                    " no ip address",
                    " pppoe enable group global",
                    " pppoe-client dial-pool-number 1",
                    " no shutdown",
                    "exit",
                    "interface Dialer1",
                    " ip address negotiated",
                    " ip mtu 1492",
                    " ip nat outside",
                    " encapsulation ppp",
                    " dialer pool 1",
                    f" ppp pap sent-username {pppoe_user} password {pppoe_pass}",
                    "exit",
                    "ip route 0.0.0.0 0.0.0.0 Dialer1"
                ])
                rollback = ["configure terminal", "no interface Dialer1", "end"]
            commands.append("end")

        elif "mikrotik" in vendor:
            if mode == "static":
                commands = [
                    f"/ip address add address={ip}/{mask} interface={interface} comment=\"WAN Static IP\"",
                    f"/ip route add dst-address=0.0.0.0/0 gateway={gateway} comment=\"Default WAN Route\""
                ]
                rollback = [f"/ip address remove [find interface={interface}]", f"/ip route remove [find gateway={gateway}]"]
            elif mode == "dhcp":
                commands = [f"/ip dhcp-client add interface={interface} disabled=no add-default-route=yes use-peer-dns=yes comment=\"WAN DHCP\""]
                rollback = [f"/ip dhcp-client remove [find interface={interface}]"]
            elif mode == "pppoe":
                commands = [
                    f"/interface pppoe-client add name=pppoe-out1 interface={interface} user=\"{pppoe_user}\" password=\"{pppoe_pass}\" add-default-route=yes disabled=no"
                ]
                rollback = [f"/interface pppoe-client remove [find name=pppoe-out1]"]

        elif "juniper" in vendor:
            commands = ["configure"]
            if mode == "static":
                commands.extend([
                    f"set interfaces {interface} unit 0 family inet address {ip}/{mask}",
                    f"set routing-options static route 0.0.0.0/0 next-hop {gateway}",
                    "commit"
                ])
                rollback = ["rollback 1", "commit"]
            elif mode == "dhcp":
                commands.extend([f"set interfaces {interface} unit 0 family inet dhcp", "commit"])
                rollback = ["rollback 1", "commit"]

        return {"commands": commands, "rollback": rollback}

    # 3. LAN, VLAN & Inter-VLAN Sub-Interfaces
    def generate_lan_vlan(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        vlan_id = params.get("vlan_id", 10)
        vlan_name = params.get("vlan_name", "DATA_VLAN")
        gateway_ip = params.get("gateway_ip", "192.168.10.1")
        subnet_mask = params.get("subnet_mask", "255.255.255.0")
        physical_port = params.get("physical_port", "GigabitEthernet0/1" if "cisco" in vendor else "ether2")
        is_trunk = params.get("is_trunk", False)

        commands, rollback = [], []

        if "cisco" in vendor:
            commands = ["configure terminal", f"vlan {vlan_id}", f" name {vlan_name}", " exit"]
            if is_trunk:
                commands.extend([
                    f"interface {physical_port}.{vlan_id}",
                    f" description 802.1Q Inter-VLAN {vlan_name}",
                    f" encapsulation dot1Q {vlan_id}",
                    f" ip address {gateway_ip} {subnet_mask}",
                    " no shutdown",
                    " exit"
                ])
                rollback = ["configure terminal", f"no interface {physical_port}.{vlan_id}", f"no vlan {vlan_id}", "end"]
            else:
                commands.extend([
                    f"interface Vlan{vlan_id}",
                    f" description SVI Gateway {vlan_name}",
                    f" ip address {gateway_ip} {subnet_mask}",
                    " no shutdown",
                    " exit",
                    f"interface {physical_port}",
                    " switchport mode access",
                    f" switchport access vlan {vlan_id}",
                    " exit"
                ])
                rollback = ["configure terminal", f"no interface Vlan{vlan_id}", f"no vlan {vlan_id}", "end"]
            commands.append("end")

        elif "mikrotik" in vendor:
            commands = [
                f"/interface vlan add name=vlan_{vlan_id}_{vlan_name} vlan-id={vlan_id} interface={physical_port} comment=\"{vlan_name}\"",
                f"/ip address add address={gateway_ip}/{subnet_mask or '24'} interface=vlan_{vlan_id}_{vlan_name} comment=\"VLAN {vlan_id} Gateway\""
            ]
            rollback = [f"/interface vlan remove [find vlan-id={vlan_id}]", f"/ip address remove [find comment~\"{vlan_name}\"]"]

        elif "juniper" in vendor:
            commands = [
                "configure",
                f"set vlans {vlan_name} vlan-id {vlan_id}",
                f"set interfaces irb unit {vlan_id} family inet address {gateway_ip}/{subnet_mask or '24'}",
                f"set vlans {vlan_name} l3-interface irb.{vlan_id}",
                "commit"
            ]
            rollback = ["rollback 1", "commit"]

        return {"commands": commands, "rollback": rollback}

    # 4. DHCP Server & Static IP Leases
    def generate_dhcp_server(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        pool_name = params.get("pool_name", "DHCP_POOL_LAN")
        network = params.get("network", "192.168.10.0")
        mask = params.get("mask", "255.255.255.0")
        gateway = params.get("gateway", "192.168.10.1")
        dns_servers = params.get("dns_servers", "8.8.8.8 1.1.1.1")
        lease_days = params.get("lease_days", 3)
        interface = params.get("interface", "ether2" if "mikrotik" in vendor else "GigabitEthernet0/1")
        pool_start = params.get("pool_start", "192.168.10.50")
        pool_end = params.get("pool_end", "192.168.10.200")

        commands, rollback = [], []

        if "cisco" in vendor:
            commands = [
                "configure terminal",
                f"ip dhcp excluded-address {gateway}",
                f"ip dhcp pool {pool_name}",
                f" network {network} {mask}",
                f" default-router {gateway}",
                f" dns-server {dns_servers}",
                f" lease {lease_days}",
                " exit",
                "service dhcp",
                "end"
            ]
            rollback = ["configure terminal", f"no ip dhcp pool {pool_name}", "end"]

        elif "mikrotik" in vendor:
            commands = [
                f"/ip pool add name=pool_{pool_name} ranges={pool_start}-{pool_end}",
                f"/ip dhcp-server add name={pool_name} interface={interface} address-pool=pool_{pool_name} lease-time={lease_days}d disabled=no",
                f"/ip dhcp-server network add address={network}/{mask or '24'} gateway={gateway} dns-server={dns_servers.replace(' ', ',')}"
            ]
            rollback = [
                f"/ip dhcp-server remove [find name={pool_name}]",
                f"/ip pool remove [find name=pool_{pool_name}]"
            ]

        elif "juniper" in vendor:
            commands = [
                "configure",
                f"set system services dhcp-local-server group {pool_name} interface {interface}.0",
                f"set access address-assignment pool {pool_name} family inet network {network}/{mask or '24'}",
                f"set access address-assignment pool {pool_name} family inet range r1 low {pool_start} high {pool_end}",
                f"set access address-assignment pool {pool_name} family inet dhcp-attributes router {gateway}",
                f"set access address-assignment pool {pool_name} family inet dhcp-attributes name-server {dns_servers}",
                "commit"
            ]
            rollback = ["rollback 1", "commit"]

        return {"commands": commands, "rollback": rollback}

    # 5. NAT & Port Forwarding
    def generate_nat_port_forward(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        nat_type = params.get("nat_type", "masquerade").lower()  # masquerade | port_forward | 1to1
        wan_intf = params.get("wan_intf", "GigabitEthernet0/0" if "cisco" in vendor else "ether1")
        lan_subnet = params.get("lan_subnet", "192.168.0.0/16")
        ext_port = params.get("ext_port", "8080")
        int_ip = params.get("int_ip", "192.168.10.50")
        int_port = params.get("int_port", "80")
        protocol = params.get("protocol", "tcp")

        commands, rollback = [], []

        if "cisco" in vendor:
            commands = ["configure terminal"]
            if nat_type == "masquerade":
                commands.extend([
                    "ip access-list standard NAT_LAN_ACL",
                    f" permit {lan_subnet.split('/')[0]} 0.0.255.255",
                    " exit",
                    f"interface {wan_intf}",
                    " ip nat outside",
                    " exit",
                    f"ip nat inside source list NAT_LAN_ACL interface {wan_intf} overload"
                ])
                rollback = ["configure terminal", f"no ip nat inside source list NAT_LAN_ACL interface {wan_intf} overload", "end"]
            elif nat_type == "port_forward":
                commands.extend([
                    f"ip nat inside source static {protocol} {int_ip} {int_port} interface {wan_intf} {ext_port}"
                ])
                rollback = ["configure terminal", f"no ip nat inside source static {protocol} {int_ip} {int_port} interface {wan_intf} {ext_port}", "end"]
            commands.append("end")

        elif "mikrotik" in vendor:
            if nat_type == "masquerade":
                commands = [
                    f"/ip firewall nat add chain=srcnat out-interface={wan_intf} action=masquerade comment=\"NexusNOC WAN Masquerade\""
                ]
                rollback = [f"/ip firewall nat remove [find comment=\"NexusNOC WAN Masquerade\"]"]
            elif nat_type == "port_forward":
                commands = [
                    f"/ip firewall nat add chain=dstnat out-interface={wan_intf} protocol={protocol} dst-port={ext_port} action=dst-nat to-addresses={int_ip} to-ports={int_port} comment=\"PortForward_{ext_port}_to_{int_port}\""
                ]
                rollback = [f"/ip firewall nat remove [find comment=\"PortForward_{ext_port}_to_{int_port}\"]"]

        elif "juniper" in vendor:
            commands = [
                "configure",
                "set security nat source rule-set nats-wan from zone trust",
                "set security nat source rule-set nats-wan to zone untrust",
                "set security nat source rule-set nats-wan rule r1 match source-address 0.0.0.0/0",
                "set security nat source rule-set nats-wan rule r1 then source-nat interface",
                "commit"
            ]
            rollback = ["rollback 1", "commit"]

        return {"commands": commands, "rollback": rollback}

    # 6. Routing Protocols (Static, OSPF, BGP, RIP, EIGRP)
    def generate_routing(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        protocol = params.get("protocol", "ospf").lower()
        commands, rollback = [], []

        if protocol == "static":
            dest = params.get("dest", "10.0.0.0/8")
            next_hop = params.get("next_hop", "192.168.1.1")
            distance = params.get("distance", "1")
            if "cisco" in vendor:
                commands = ["configure terminal", f"ip route {dest.split('/')[0]} 255.0.0.0 {next_hop} {distance}", "end"]
                rollback = ["configure terminal", f"no ip route {dest.split('/')[0]} 255.0.0.0 {next_hop}", "end"]
            elif "mikrotik" in vendor:
                commands = [f"/ip route add dst-address={dest} gateway={next_hop} distance={distance} comment=\"NexusNOC Static Route\""]
                rollback = [f"/ip route remove [find dst-address={dest}]"]
            elif "juniper" in vendor:
                commands = ["configure", f"set routing-options static route {dest} next-hop {next_hop} metric {distance}", "commit"]
                rollback = ["rollback 1", "commit"]

        elif protocol == "ospf":
            router_id = params.get("router_id", "1.1.1.1")
            area = params.get("area", "0")
            network = params.get("network", "192.168.0.0/16")
            process_id = params.get("process_id", "1")
            if "cisco" in vendor:
                commands = [
                    "configure terminal",
                    f"router ospf {process_id}",
                    f" router-id {router_id}",
                    f" network {network.split('/')[0]} 0.0.255.255 area {area}",
                    " exit",
                    "end"
                ]
                rollback = ["configure terminal", f"no router ospf {process_id}", "end"]
            elif "mikrotik" in vendor:
                commands = [
                    f"/routing ospf instance add name=ospf-inst router-id={router_id} disabled=no",
                    f"/routing ospf area add name=area_{area} area-id={area}.0.0.0 instance=ospf-inst",
                    f"/routing ospf interface-template add area=area_{area} networks={network}"
                ]
                rollback = [f"/routing ospf instance remove [find name=ospf-inst]"]
            elif "juniper" in vendor:
                commands = [
                    "configure",
                    f"set routing-options router-id {router_id}",
                    f"set protocols ospf area {area}.0.0.0 interface all",
                    "commit"
                ]
                rollback = ["rollback 1", "commit"]

        elif protocol == "bgp":
            local_as = params.get("local_as", "65001")
            remote_as = params.get("remote_as", "65002")
            peer_ip = params.get("peer_ip", "10.0.0.2")
            router_id = params.get("router_id", "10.255.255.1")
            prefix = params.get("prefix", "192.168.10.0/24")

            if "cisco" in vendor:
                commands = [
                    "configure terminal",
                    f"router bgp {local_as}",
                    f" bgp router-id {router_id}",
                    f" neighbor {peer_ip} remote-as {remote_as}",
                    f" neighbor {peer_ip} description BGP-Peer-{remote_as}",
                    " address-family ipv4",
                    f"  network {prefix.split('/')[0]} mask 255.255.255.0",
                    f"  neighbor {peer_ip} activate",
                    " exit-address-family",
                    "end"
                ]
                rollback = ["configure terminal", f"no router bgp {local_as}", "end"]
            elif "mikrotik" in vendor:
                commands = [
                    f"/routing bgp template add name=bgp-tpl as={local_as} router-id={router_id}",
                    f"/routing bgp connection add name=peer_{peer_ip} remote.address={peer_ip} remote.as={remote_as} template=bgp-tpl",
                    f"/ip firewall address-list add list=bgp-networks address={prefix}"
                ]
                rollback = [f"/routing bgp connection remove [find name=peer_{peer_ip}]"]

        return {"commands": commands, "rollback": rollback}

    # 7. Firewall, Security & Access Control (ACL)
    def generate_firewall(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        rule_name = params.get("rule_name", "SEC_POLICY_IN")
        action = params.get("action", "deny").lower()  # permit / deny
        protocol = params.get("protocol", "tcp")
        src_ip = params.get("src_ip", "any")
        dst_ip = params.get("dst_ip", "192.168.10.0/24")
        port = params.get("port", "23")
        apply_interface = params.get("interface", "GigabitEthernet0/0" if "cisco" in vendor else "ether1")

        commands, rollback = [], []

        if "cisco" in vendor:
            action_cisco = "permit" if action in ["permit", "allow", "accept"] else "deny"
            port_str = f" eq {port}" if port else ""
            commands = [
                "configure terminal",
                f"ip access-list extended {rule_name}",
                " remark Created by NexusNOC Security Center",
                f" {action_cisco} {protocol} {src_ip} {dst_ip}{port_str}",
                " exit",
                f"interface {apply_interface}",
                f" ip access-group {rule_name} in",
                " exit",
                "end"
            ]
            rollback = ["configure terminal", f"interface {apply_interface}", f" no ip access-group {rule_name} in", f"no ip access-list extended {rule_name}", "end"]

        elif "mikrotik" in vendor:
            action_mt = "accept" if action in ["permit", "allow", "accept"] else "drop"
            port_str = f" dst-port={port}" if port else ""
            commands = [
                f"/ip firewall filter add chain=forward action={action_mt} protocol={protocol} src-address={src_ip} dst-address={dst_ip}{port_str} in-interface={apply_interface} comment=\"{rule_name}\""
            ]
            rollback = [f"/ip firewall filter remove [find comment=\"{rule_name}\"]"]

        elif "juniper" in vendor:
            action_jn = "accept" if action in ["permit", "allow", "accept"] else "reject"
            commands = [
                "configure",
                f"set firewall family inet filter {rule_name} term 1 from protocol {protocol}",
                f"set firewall family inet filter {rule_name} term 1 then {action_jn}",
                f"set interfaces {apply_interface} unit 0 family inet filter input {rule_name}",
                "commit"
            ]
            rollback = ["rollback 1", "commit"]

        return {"commands": commands, "rollback": rollback}

    # 8. Bandwidth Limit, QoS & Queues
    def generate_bandwidth_qos(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        queue_name = params.get("queue_name", "Limit_Executive_LAN")
        target_ip = params.get("target_ip", "192.168.10.50")
        max_upload = params.get("max_upload", "10M")
        max_download = params.get("max_download", "20M")
        priority = params.get("priority", "8")  # 1 (Highest) to 8 (Lowest)

        commands, rollback = [], []

        if "cisco" in vendor:
            commands = [
                "configure terminal",
                f"access-list 105 permit ip host {target_ip} any",
                f"class-map match-all CLASS_{queue_name}",
                " match access-group 105",
                " exit",
                f"policy-map POLICY_{queue_name}",
                f" class CLASS_{queue_name}",
                f"  police 20000000 conform-action transmit exceed-action drop",
                " exit",
                "end"
            ]
            rollback = ["configure terminal", f"no policy-map POLICY_{queue_name}", f"no class-map CLASS_{queue_name}", "end"]

        elif "mikrotik" in vendor:
            commands = [
                f"/queue simple add name=\"{queue_name}\" target=\"{target_ip}\" max-limit=\"{max_upload}/{max_download}\" priority=\"{priority}/{priority}\" comment=\"NexusNOC QoS\""
            ]
            rollback = [f"/queue simple remove [find name=\"{queue_name}\"]"]

        return {"commands": commands, "rollback": rollback}

    # 9. VPN & Tunnels (IPsec, WireGuard, OpenVPN)
    def generate_vpn(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        vpn_type = params.get("vpn_type", "ipsec").lower()
        peer_ip = params.get("peer_ip", "198.51.100.1")
        psk = params.get("psk", "SecretKey123456")
        local_subnet = params.get("local_subnet", "192.168.10.0/24")
        remote_subnet = params.get("remote_subnet", "192.168.20.0/24")
        wg_port = params.get("wg_port", "51820")

        commands, rollback = [], []

        if vpn_type == "ipsec":
            if "cisco" in vendor:
                commands = [
                    "configure terminal",
                    "crypto isakmp policy 10",
                    " encr aes 256",
                    " hash sha256",
                    " authentication pre-share",
                    " group 14",
                    " exit",
                    f"crypto isakmp key {psk} address {peer_ip}",
                    "crypto ipsec transform-set TSET_AES_SHA esp-aes 256 esp-sha256-hmac",
                    " exit",
                    f"ip access-list extended VPN_ACL_{peer_ip.replace('.', '_')}",
                    f" permit ip {local_subnet.split('/')[0]} 0.0.0.255 {remote_subnet.split('/')[0]} 0.0.0.255",
                    " exit",
                    "crypto map CRYPTO_MAP 10 ipsec-isakmp",
                    f" set peer {peer_ip}",
                    " set transform-set TSET_AES_SHA",
                    f" match address VPN_ACL_{peer_ip.replace('.', '_')}",
                    " exit",
                    "end"
                ]
                rollback = ["configure terminal", "no crypto map CRYPTO_MAP 10", "end"]
            elif "mikrotik" in vendor:
                commands = [
                    f"/ip ipsec profile add name=profile_site1 enc-algorithm=aes-256 hash-algorithm=sha256 dh-group=modp2048",
                    f"/ip ipsec peer add name=peer_site1 address={peer_ip} profile=profile_site1 exchange-mode=ike2",
                    f"/ip ipsec identity add peer=peer_site1 secret=\"{psk}\"",
                    f"/ip ipsec proposal add name=prop_site1 enc-algorithms=aes-256-cbc auth-algorithms=sha256",
                    f"/ip ipsec policy add src-address={local_subnet} dst-address={remote_subnet} peer=peer_site1 proposal=prop_site1 tunnel=yes"
                ]
                rollback = [f"/ip ipsec peer remove [find name=peer_site1]"]

        elif vpn_type == "wireguard" and "mikrotik" in vendor:
            commands = [
                f"/interface wireguard add name=wg-nexus listen-port={wg_port} comment=\"NexusNOC WireGuard\"",
                f"/ip address add address=10.100.0.1/24 interface=wg-nexus",
                f"/interface wireguard peers add interface=wg-nexus allowed-address=10.100.0.2/32 public-key=\"<CLIENT_PUBLIC_KEY>\""
            ]
            rollback = ["/interface wireguard remove [find name=wg-nexus]"]

        return {"commands": commands, "rollback": rollback}

    # 10. Dual-WAN Failover & VRRP Redundancy
    def generate_failover_vrrp(self, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        vendor = vendor.lower()
        feature = params.get("feature", "failover").lower()  # failover | vrrp
        commands, rollback = [], []

        if feature == "failover" and "mikrotik" in vendor:
            gw1 = params.get("gw1", "192.168.1.1")
            gw2 = params.get("gw2", "192.168.2.1")
            commands = [
                f"/ip route add dst-address=0.0.0.0/0 gateway={gw1} distance=1 check-gateway=ping comment=\"Primary ISP\"",
                f"/ip route add dst-address=0.0.0.0/0 gateway={gw2} distance=2 comment=\"Backup ISP Failover\""
            ]
            rollback = [f"/ip route remove [find comment~\"ISP\"]"]

        elif feature == "vrrp":
            vrid = params.get("vrid", "10")
            vip = params.get("vip", "192.168.10.254")
            priority = params.get("priority", "150")
            intf = params.get("interface", "GigabitEthernet0/1" if "cisco" in vendor else "ether2")

            if "cisco" in vendor:
                commands = [
                    "configure terminal",
                    f"interface {intf}",
                    f" vrrp {vrid} ip {vip}",
                    f" vrrp {vrid} priority {priority}",
                    f" vrrp {vrid} preempt",
                    " exit",
                    "end"
                ]
                rollback = ["configure terminal", f"interface {intf}", f" no vrrp {vrid}", "end"]
            elif "mikrotik" in vendor:
                commands = [
                    f"/interface vrrp add name=vrrp{vrid} interface={intf} vrid={vrid} priority={priority}",
                    f"/ip address add address={vip}/24 interface=vrrp{vrid}"
                ]
                rollback = [f"/interface vrrp remove [find name=vrrp{vrid}]"]

        return {"commands": commands, "rollback": rollback}

    # Universal Dispatcher
    def generate_module_commands(self, module: str, vendor: str, params: Dict[str, Any]) -> Dict[str, List[str]]:
        module = module.lower()
        if module == "basic":
            return self.generate_basic_system(vendor, params)
        elif module == "wan":
            return self.generate_wan_interface(vendor, params)
        elif module == "vlan":
            return self.generate_lan_vlan(vendor, params)
        elif module == "dhcp":
            return self.generate_dhcp_server(vendor, params)
        elif module == "nat":
            return self.generate_nat_port_forward(vendor, params)
        elif module == "routing":
            return self.generate_routing(vendor, params)
        elif module == "firewall":
            return self.generate_firewall(vendor, params)
        elif module == "qos":
            return self.generate_bandwidth_qos(vendor, params)
        elif module == "vpn":
            return self.generate_vpn(vendor, params)
        elif module == "failover":
            return self.generate_failover_vrrp(vendor, params)
        else:
            return {
                "commands": [f"# Generic {module.upper()} configuration for {vendor}", f"system {module} active"],
                "rollback": [f"# Revert {module}"]
            }

    async def deploy_config(self, db: Session, config_id: uuid.UUID, user: str = "admin") -> Dict[str, Any]:
        config_record = db.query(Config).filter(Config.id == config_id).first()
        if not config_record:
            raise ValueError("Configuration record not found")

        device = db.query(Device).filter(Device.id == config_record.device_id).first()
        if not device:
            raise ValueError("Target device not found")

        handler = ConnectionHandler(
            host=device.ip,
            vendor=device.vendor or "cisco",
            port=device.ssh_port or 22,
            username=device.username or "",
            password=device.password or "",
            snmp_community=device.snmp_community or "public"
        )

        try:
            backup_cmd = "show running-config" if "cisco" in (device.vendor or "").lower() else "/export"
            backup_output = await handler.execute_ssh_command(backup_cmd)
            config_record.backup_config = {"raw": backup_output} if backup_output else {"note": "Pre-deployment state"}
        except Exception as e:
            logger.warning(f"Could not capture running config: {e}")

        cmd_list = config_record.commands if isinstance(config_record.commands, list) else [str(config_record.commands)]
        deploy_res = await handler.send_config(cmd_list)

        if deploy_res.get("status") == "success":
            config_record.status = "deployed"
            config_record.deployed_at = datetime.utcnow()
            db.commit()

            audit = AuditLog(
                action=f"DEPLOY_{config_record.config_type.upper()}",
                device_id=device.id,
                config_id=config_record.id,
                user=user,
                details={"commands": cmd_list, "output": deploy_res.get("output")},
                status="success"
            )
            db.add(audit)
            db.commit()
            return {"status": "success", "message": "Configuration deployed successfully", "output": deploy_res.get("output")}
        else:
            config_record.status = "failed"
            db.commit()
            return {"status": "failed", "error": deploy_res.get("error", "SSH Deployment failed")}

    async def rollback_config(self, db: Session, config_id: uuid.UUID, user: str = "admin") -> Dict[str, Any]:
        config_record = db.query(Config).filter(Config.id == config_id).first()
        if not config_record or not config_record.rollback_commands:
            raise ValueError("No rollback record found")

        device = db.query(Device).filter(Device.id == config_record.device_id).first()
        if not device:
            raise ValueError("Target device not found")

        handler = ConnectionHandler(
            host=device.ip,
            vendor=device.vendor or "cisco",
            port=device.ssh_port or 22,
            username=device.username or "",
            password=device.password or ""
        )

        rollback_cmds = config_record.rollback_commands if isinstance(config_record.rollback_commands, list) else [str(config_record.rollback_commands)]
        res = await handler.send_config(rollback_cmds)

        if res.get("status") == "success":
            config_record.status = "rollback"
            db.commit()
            return {"status": "success", "message": "Rollback completed", "output": res.get("output")}
        else:
            return {"status": "failed", "error": res.get("error", "Rollback failed")}

config_service = ConfigService()
