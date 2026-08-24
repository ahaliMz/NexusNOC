from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
import uuid

class DeviceStatusEnum(str, Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    UNKNOWN = "unknown"

class DeviceBase(BaseModel):
    ip: str
    hostname: Optional[str] = None
    vendor: Optional[str] = None
    model: Optional[str] = None
    version: Optional[str] = None
    mac_address: Optional[str] = None
    serial_number: Optional[str] = None

class DeviceCreate(DeviceBase):
    username: Optional[str] = None
    password: Optional[str] = None
    ssh_port: int = 22
    snmp_community: str = "public"

class DeviceUpdate(BaseModel):
    hostname: Optional[str] = None
    vendor: Optional[str] = None
    model: Optional[str] = None
    version: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    ssh_port: Optional[int] = None
    snmp_community: Optional[str] = None

class DeviceResponse(DeviceBase):
    id: uuid.UUID
    status: DeviceStatusEnum
    is_active: bool
    created_at: datetime
    updated_at: datetime
    last_seen: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class ConfigBase(BaseModel):
    config_type: str
    name: str
    description: Optional[str] = None

class ConfigCreate(ConfigBase):
    device_id: uuid.UUID
    commands: List[str] | Dict[str, Any]

class ConfigResponse(ConfigBase):
    id: uuid.UUID
    device_id: uuid.UUID
    commands: List[str] | Dict[str, Any]
    status: str
    created_at: datetime
    deployed_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class ScanRequest(BaseModel):
    subnet: str = Field(..., description="Subnet in CIDR format (e.g., 192.168.1.0/24)")

class ScanResponse(BaseModel):
    scan_id: str
    subnet: str
    status: str
    progress: int = 0
    message: str

class ScanResultResponse(BaseModel):
    scan_id: str
    status: str
    total_hosts: int
    hosts_found: int
    devices_identified: int
    results: Optional[List[Dict[str, Any]]] = None
    completed_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class DiscoveredDevice(BaseModel):
    ip: str
    vendor: str
    model: str
    version: str
    hostname: Optional[str] = None
    mac_address: Optional[str] = None
    open_ports: List[int]
