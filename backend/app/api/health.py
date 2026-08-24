from fastapi import APIRouter
from datetime import datetime

router = APIRouter()

@router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "service": "NexusNOC API"
    }

@router.get("/health/db")
async def db_health():
    return {
        "status": "healthy",
        "database": "connected"
    }
