import asyncio
from typing import Optional, Dict, List
import paramiko
import logging
import time

try:
    from pysnmp.hlapi import *
except Exception:
    pass

try:
    from netmiko import ConnectHandler
except Exception:
    ConnectHandler = None

logger = logging.getLogger(__name__)

class ConnectionHandler:
    """Enterprise SSH, Netmiko, and Paramiko Hardware Handler for Cisco, MikroTik, Juniper, Huawei."""
    
    def __init__(self, host: str, vendor: str, port: int = 22, 
                 username: str = "", password: str = "", 
                 snmp_community: str = "public"):
        self.host = host
        self.vendor = vendor.lower()
        self.port = port or 22
        self.username = username
        self.password = password
        self.snmp_community = snmp_community
    
    async def test_ssh_connection(self) -> bool:
        """Test SSH connectivity with timeout."""
        try:
            ssh = paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            
            await asyncio.to_thread(
                ssh.connect,
                self.host,
                port=self.port,
                username=self.username,
                password=self.password,
                timeout=6,
                auth_timeout=6,
                look_for_keys=False,
                allow_agent=False
            )
            ssh.close()
            logger.info(f"SSH connection successful to {self.host}")
            return True
        except Exception as e:
            logger.warning(f"SSH connection test failed to {self.host}: {str(e)}")
            return False
    
    async def execute_ssh_command(self, command: str) -> Optional[str]:
        """Execute show / operational command on physical device."""
        # Try Netmiko first if available
        if ConnectHandler:
            try:
                device_config = {
                    "device_type": self._get_netmiko_device_type(),
                    "host": self.host,
                    "username": self.username,
                    "password": self.password,
                    "port": self.port,
                    "timeout": 12,
                }
                net_connect = await asyncio.to_thread(ConnectHandler, **device_config)
                output = await asyncio.to_thread(net_connect.send_command, command)
                await asyncio.to_thread(net_connect.disconnect)
                return output
            except Exception as e:
                logger.debug(f"Netmiko execute failed, falling back to Paramiko: {e}")

        # Native Paramiko Fallback
        try:
            ssh = paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            await asyncio.to_thread(
                ssh.connect,
                self.host,
                port=self.port,
                username=self.username,
                password=self.password,
                timeout=8,
                look_for_keys=False
            )
            
            chan = ssh.invoke_shell()
            time.sleep(0.5)
            chan.send(command + "\n")
            time.sleep(1.2)
            
            output = ""
            while chan.recv_ready():
                output += chan.recv(65535).decode("utf-8", errors="ignore")
            
            ssh.close()
            return output if output else "Command executed."
        except Exception as e:
            logger.error(f"Paramiko SSH command failed on {self.host}: {e}")
            return None

    async def send_config(self, commands: List[str]) -> Dict:
        """Send and commit configuration commands safely to physical hardware."""
        clean_commands = [c.strip() for c in commands if c.strip() and not c.strip().startswith("#")]
        if not clean_commands:
            return {"status": "success", "output": "No configuration commands to execute."}

        # 1. Try Netmiko if available
        if ConnectHandler:
            try:
                device_config = {
                    "device_type": self._get_netmiko_device_type(),
                    "host": self.host,
                    "username": self.username,
                    "password": self.password,
                    "port": self.port,
                    "timeout": 20,
                }
                net_connect = await asyncio.to_thread(ConnectHandler, **device_config)
                
                output = ""
                if "mikrotik" in self.vendor:
                    # MikroTik RouterOS executes commands directly
                    for cmd in clean_commands:
                        output += await asyncio.to_thread(net_connect.send_command, cmd) + "\n"
                elif "juniper" in self.vendor:
                    output = await asyncio.to_thread(net_connect.send_config_set, clean_commands)
                    await asyncio.to_thread(net_connect.commit)
                else:
                    # Cisco / Huawei
                    output = await asyncio.to_thread(net_connect.send_config_set, clean_commands)
                    try:
                        await asyncio.to_thread(net_connect.save_config)
                    except Exception:
                        pass
                
                await asyncio.to_thread(net_connect.disconnect)
                return {"status": "success", "output": output}
            except Exception as e:
                logger.warning(f"Netmiko send_config failed, falling back to Paramiko: {e}")

        # 2. Native Paramiko Interactive Shell
        try:
            ssh = paramiko.SSHClient()
            ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            await asyncio.to_thread(
                ssh.connect,
                self.host,
                port=self.port,
                username=self.username,
                password=self.password,
                timeout=10,
                look_for_keys=False
            )
            
            chan = ssh.invoke_shell()
            time.sleep(0.5)
            
            # Read initial banner/prompt
            if chan.recv_ready():
                chan.recv(65535)

            full_output = ""
            for cmd in clean_commands:
                chan.send(cmd + "\n")
                time.sleep(0.4)
                while chan.recv_ready():
                    full_output += chan.recv(65535).decode("utf-8", errors="ignore")

            # Final check / commit
            if "cisco" in self.vendor:
                chan.send("end\nwrite memory\n")
                time.sleep(0.8)
            elif "juniper" in self.vendor:
                chan.send("commit and-quit\n")
                time.sleep(1.0)
            
            while chan.recv_ready():
                full_output += chan.recv(65535).decode("utf-8", errors="ignore")

            ssh.close()
            return {"status": "success", "output": full_output}
        except Exception as e:
            logger.error(f"Paramiko send_config failed on {self.host}: {str(e)}")
            return {"status": "failed", "error": f"SSH hardware connection failed: {str(e)}"}
    
    def _get_netmiko_device_type(self) -> str:
        device_map = {
            "cisco": "cisco_ios",
            "mikrotik": "mikrotik_routeros",
            "juniper": "juniper_junos",
            "fortinet": "fortinet",
            "huawei": "huawei",
            "ubiquiti": "ubiquiti_edgeos",
        }
        return device_map.get(self.vendor, "generic_terminalserver")

async def test_device_connection(host: str, vendor: str, username: str = "", password: str = "") -> bool:
    handler = ConnectionHandler(host, vendor, username=username, password=password)
    return await handler.test_ssh_connection()
