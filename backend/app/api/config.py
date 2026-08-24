from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uuid

from app.core.database import get_db
from app.models.device import Config, Device, AuditLog
from app.services.config_service import config_service

router = APIRouter()

class UniversalPreviewRequest(BaseModel):
    module: str  # basic, wan, vlan, dhcp, nat, routing, firewall, qos, vpn, failover
    vendor: str = "Cisco"
    params: Dict[str, Any]

class CreateAndDeployConfigRequest(BaseModel):
    device_id: uuid.UUID
    config_type: str
    name: str
    description: Optional[str] = None
    commands: List[str]
    rollback_commands: Optional[List[str]] = None
    auto_deploy: bool = False

@router.post("/preview/module")
def preview_module_config(req: UniversalPreviewRequest):
    """Universal endpoint to preview configuration and rollback commands for any router feature."""
    res = config_service.generate_module_commands(
        module=req.module,
        vendor=req.vendor,
        params=req.params
    )
    return {"success": True, "data": res}

# Compatibility endpoints
@router.post("/preview/vlan")
def preview_vlan(req: UniversalPreviewRequest):
    return preview_module_config(UniversalPreviewRequest(module="vlan", vendor=req.vendor, params=req.params))

@router.post("/preview/routing")
def preview_routing(req: UniversalPreviewRequest):
    return preview_module_config(UniversalPreviewRequest(module="routing", vendor=req.vendor, params=req.params))

@router.post("/preview/firewall")
def preview_firewall(req: UniversalPreviewRequest):
    return preview_module_config(UniversalPreviewRequest(module="firewall", vendor=req.vendor, params=req.params))

@router.get("/list")
def list_configs(device_id: Optional[uuid.UUID] = None, db: Session = Depends(get_db)):
    query = db.query(Config)
    if device_id:
        query = query.filter(Config.device_id == device_id)
    configs = query.order_by(Config.created_at.desc()).all()
    return {"success": True, "data": configs}

@router.post("/save")
async def save_and_deploy_config(req: CreateAndDeployConfigRequest, db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.id == req.device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Target device not found")

    new_config = Config(
        device_id=req.device_id,
        config_type=req.config_type,
        name=req.name,
        description=req.description,
        commands=req.commands,
        rollback_commands=req.rollback_commands,
        status="pending"
    )
    db.add(new_config)
    db.commit()
    db.refresh(new_config)

    deploy_res = None
    if req.auto_deploy:
        try:
            deploy_res = await config_service.deploy_config(db, new_config.id)
        except Exception as e:
            deploy_res = {"status": "failed", "error": str(e)}

    return {
        "success": True,
        "config_id": new_config.id,
        "status": new_config.status,
        "deploy_result": deploy_res
    }

@router.post("/deploy/{config_id}")
async def deploy_config(config_id: uuid.UUID, db: Session = Depends(get_db)):
    try:
        res = await config_service.deploy_config(db, config_id)
        return {"success": True, "result": res}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/rollback/{config_id}")
async def rollback_config(config_id: uuid.UUID, db: Session = Depends(get_db)):
    try:
        res = await config_service.rollback_config(db, config_id)
        return {"success": True, "result": res}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/audit-logs")
def get_audit_logs(limit: int = 50, db: Session = Depends(get_db)):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return {"success": True, "data": logs}
