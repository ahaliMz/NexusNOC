from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from typing import List
import uuid
from app.core.database import get_db
from app.models.device import Device, DeviceStatus
from app.schemas.device import DeviceCreate, DeviceUpdate, DeviceResponse
from app.services.connection_handler import test_device_connection
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get("", response_model=List[DeviceResponse])
async def get_devices(db: Session = Depends(get_db)):
    """Get all devices"""
    devices = db.query(Device).filter(Device.is_active == True).all()
    return devices

@router.get("/{device_id}", response_model=DeviceResponse)
async def get_device(device_id: str, db: Session = Depends(get_db)):
    """Get specific device details"""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return device

@router.post("", response_model=DeviceResponse)
async def create_device(device_data: DeviceCreate, db: Session = Depends(get_db)):
    """Create a new device"""
    try:
        # Check if device already exists
        existing = db.query(Device).filter(Device.ip == device_data.ip).first()
        if existing:
            raise HTTPException(status_code=400, detail="Device with this IP already exists")
        
        new_device = Device(
            id=uuid.uuid4(),
            ip=device_data.ip,
            hostname=device_data.hostname,
            vendor=device_data.vendor,
            model=device_data.model,
            version=device_data.version,
            mac_address=device_data.mac_address,
            serial_number=device_data.serial_number,
            username=device_data.username,
            password=device_data.password,
            ssh_port=device_data.ssh_port,
            snmp_community=device_data.snmp_community
        )
        
        db.add(new_device)
        db.commit()
        db.refresh(new_device)
        
        logger.info(f"Device created: {device_data.ip}")
        return new_device
    
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to create device: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.put("/{device_id}", response_model=DeviceResponse)
async def update_device(device_id: str, device_data: DeviceUpdate, db: Session = Depends(get_db)):
    """Update device configuration"""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    try:
        update_data = device_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(device, field, value)
        
        db.commit()
        db.refresh(device)
        
        logger.info(f"Device updated: {device_id}")
        return device
    
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to update device: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{device_id}")
async def delete_device(device_id: str, db: Session = Depends(get_db)):
    """Delete a device"""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    try:
        device.is_active = False
        db.commit()
        
        logger.info(f"Device deleted: {device_id}")
        return {"id": device_id, "message": "Device deleted successfully"}
    
    except Exception as e:
        db.rollback()
        logger.error(f"Failed to delete device: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{device_id}/test-connection")
async def test_device_conn(device_id: str, db: Session = Depends(get_db)):
    """Test connection to a device"""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    try:
        is_connected = await test_device_connection(
            device.ip,
            device.vendor or "unknown",
            device.username or "",
            device.password or ""
        )
        
        if is_connected:
            device.status = DeviceStatus.ONLINE
        else:
            device.status = DeviceStatus.OFFLINE
        
        db.commit()
        
        return {
            "device_id": device_id,
            "ip": device.ip,
            "status": device.status,
            "message": f"Connection {'successful' if is_connected else 'failed'}"
        }
    
    except Exception as e:
        logger.error(f"Failed to test connection: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
