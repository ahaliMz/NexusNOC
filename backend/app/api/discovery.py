from fastapi import APIRouter, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session
from fastapi import Depends
import uuid
import asyncio
from app.core.database import get_db
from app.schemas.device import ScanRequest, ScanResponse, ScanResultResponse
from app.models.device import ScanResult, Device
from app.services.discovery_service import get_discovery_engine
from app.services.connection_handler import ConnectionHandler
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

# Store active scans in memory (for demo, use Redis in production)
active_scans = {}

async def run_discovery(scan_id: str, subnet: str, db: Session):
    """Background task to run discovery"""
    engine = get_discovery_engine()
    if engine is None:
        logger.error("Discovery engine not available - NMAP not installed")
        raise HTTPException(status_code=503, detail="Discovery service unavailable")
    try:
        active_scans[scan_id] = {"status": "running", "progress": 0}
        
        # Run discovery
        results = await engine.scan_network(subnet)
        
        # Store results in database
        scan_result = ScanResult(
            scan_id=scan_id,
            subnet=subnet,
            status="completed",
            total_hosts=len(results),
            hosts_found=len([r for r in results if r["status"] != "error"]),
            devices_identified=len([r for r in results if r["vendor"] != "unknown"]),
            results=results
        )
        db.add(scan_result)
        db.commit()
        
        active_scans[scan_id] = {"status": "completed", "progress": 100, "results": results}
        logger.info(f"Discovery scan {scan_id} completed")
    
    except Exception as e:
        logger.error(f"Discovery scan {scan_id} failed: {str(e)}")
        active_scans[scan_id] = {"status": "failed", "error": str(e)}

@router.post("/scan", response_model=ScanResponse)
async def start_discovery(request: ScanRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Start network discovery on a subnet"""
    scan_id = str(uuid.uuid4())
    
    # Add background task
    background_tasks.add_task(run_discovery, scan_id, request.subnet, db)
    
    logger.info(f"Started discovery scan {scan_id} on subnet {request.subnet}")
    return ScanResponse(
        scan_id=scan_id,
        subnet=request.subnet,
        status="running",
        progress=0,
        message="Discovery scan started"
    )

@router.get("/scan/{scan_id}")
async def get_scan_status(scan_id: str):
    """Get discovery scan status"""
    if scan_id not in active_scans:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    scan = active_scans[scan_id]
    return {
        "scan_id": scan_id,
        "status": scan.get("status"),
        "progress": scan.get("progress", 0),
        "message": f"Scan is {scan.get('status')}"
    }

@router.get("/results/{scan_id}", response_model=ScanResultResponse)
async def get_scan_results(scan_id: str, db: Session = Depends(get_db)):
    """Get discovery scan results"""
    # Try to get from database first
    scan_result = db.query(ScanResult).filter(ScanResult.scan_id == scan_id).first()
    
    if not scan_result:
        raise HTTPException(status_code=404, detail="Scan results not found")
    
    return ScanResultResponse(
        scan_id=scan_result.scan_id,
        status=scan_result.status,
        total_hosts=scan_result.total_hosts,
        hosts_found=scan_result.hosts_found,
        devices_identified=scan_result.devices_identified,
        results=scan_result.results,
        completed_at=scan_result.completed_at
    )
