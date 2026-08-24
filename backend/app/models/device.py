from sqlalchemy import Column, String, Integer, DateTime, JSON, Boolean, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime
import uuid
from enum import Enum
from app.core.database import Base

class DeviceStatus(str, Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    UNKNOWN = "unknown"

class Device(Base):
    __tablename__ = "devices"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ip = Column(String(45), unique=True, index=True, nullable=False)
    hostname = Column(String(255), nullable=True)
    vendor = Column(String(50), nullable=True)
    model = Column(String(100), nullable=True)
    version = Column(String(50), nullable=True)
    mac_address = Column(String(17), nullable=True)
    serial_number = Column(String(100), nullable=True)
    status = Column(SQLEnum(DeviceStatus), default=DeviceStatus.UNKNOWN)
    is_active = Column(Boolean, default=True)
    
    # Credentials
    username = Column(String(100), nullable=True)
    password = Column(String(255), nullable=True)  # Should be encrypted
    ssh_port = Column(Integer, default=22)
    snmp_community = Column(String(100), default="public")
    
    # Metadata
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_seen = Column(DateTime, nullable=True)
    
    def __repr__(self):
        return f"<Device {self.hostname} ({self.ip})>"

class Config(Base):
    __tablename__ = "configs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    device_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    config_type = Column(String(50), nullable=False)  # vlan, ospf, bgp, firewall, etc
    name = Column(String(255), nullable=False)
    description = Column(String(500), nullable=True)
    commands = Column(JSON, nullable=False)  # List of commands
    status = Column(String(20), default="pending")  # pending, deployed, failed, rollback
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    deployed_at = Column(DateTime, nullable=True)
    
    backup_config = Column(JSON, nullable=True)  # Original config before deploy
    rollback_commands = Column(JSON, nullable=True)
    
    def __repr__(self):
        return f"<Config {self.name} on {self.device_id}>"

class ScanResult(Base):
    __tablename__ = "scan_results"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    scan_id = Column(String(100), unique=True, index=True, nullable=False)
    subnet = Column(String(50), nullable=False)
    status = Column(String(20), default="running")  # running, completed, failed
    
    total_hosts = Column(Integer, default=0)
    hosts_found = Column(Integer, default=0)
    devices_identified = Column(Integer, default=0)
    
    results = Column(JSON, nullable=True)  # List of discovered devices
    errors = Column(JSON, nullable=True)  # Any errors during scan
    
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    def __repr__(self):
        return f"<ScanResult {self.scan_id} on {self.subnet}>"

class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    action = Column(String(100), nullable=False)
    device_id = Column(UUID(as_uuid=True), nullable=True, index=True)
    config_id = Column(UUID(as_uuid=True), nullable=True, index=True)
    user = Column(String(100), nullable=True)
    details = Column(JSON, nullable=True)
    status = Column(String(20), nullable=False)  # success, failed, warning
    
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    def __repr__(self):
        return f"<AuditLog {self.action} at {self.created_at}>"
