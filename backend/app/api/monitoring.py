from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import uuid
from typing import Optional

from app.core.database import get_db
from app.models.device import Device
from app.services.monitoring_service import monitoring_service

router = APIRouter()

@router.get("/overview")
async def get_network_overview(db: Session = Depends(get_db)):
    """Get aggregated network health score, metrics, and alerts."""
    data = await monitoring_service.get_network_overview(db)
    return {"success": True, "data": data}

@router.get("/device/{device_id}")
async def get_device_metrics(device_id: uuid.UUID, db: Session = Depends(get_db)):
    """Get live metrics (CPU, RAM, latency, interfaces) for a specific device."""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    data = await monitoring_service.get_device_telemetry(device)
    return {"success": True, "data": data}

@router.post("/ping/{device_id}")
async def ping_device_endpoint(device_id: uuid.UUID, db: Session = Depends(get_db)):
    """Trigger an instant on-demand ICMP ping against a device."""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    res = await monitoring_service.ping_device(device.ip)
    return {"success": True, "data": res}
