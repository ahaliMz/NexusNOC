from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from app.services.ai_service import ai_service

router = APIRouter()

class GenerateConfigRequest(BaseModel):
    prompt: str = Field(..., description="Natural language prompt explaining what to configure")
    vendor: str = Field(default="Cisco", description="Target vendor: Cisco, MikroTik, Juniper, Huawei, etc.")
    device_type: str = Field(default="router", description="Device type: router, switch, firewall")
    context: Optional[Dict[str, Any]] = None

class TroubleshootRequest(BaseModel):
    issue: str = Field(..., description="Description of the network issue or error message")
    logs: Optional[str] = Field(default=None, description="Optional raw logs or error traceback")
    device_info: Optional[Dict[str, Any]] = None

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = None

@router.post("/generate-config")
async def generate_config(payload: GenerateConfigRequest):
    """Generate multi-vendor network configuration using AI / Intelligent Engine."""
    try:
        result = await ai_service.generate_configuration(
            prompt=payload.prompt,
            vendor=payload.vendor,
            device_type=payload.device_type,
            context=payload.context
        )
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate config: {str(e)}")

@router.post("/troubleshoot")
async def troubleshoot(payload: TroubleshootRequest):
    """AI Root-Cause Analyzer & Troubleshooting Assistant."""
    try:
        result = await ai_service.troubleshoot(
            issue_description=payload.issue,
            logs=payload.logs,
            device_info=payload.device_info
        )
        return {
            "success": True,
            "data": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Troubleshooting analysis failed: {str(e)}")

@router.post("/chat")
async def chat_with_ai(payload: ChatRequest):
    """Interactive multi-turn AI Network Engineer chat."""
    try:
        history_list = [{"role": h.role, "content": h.content} for h in payload.history] if payload.history else None
        response_text = await ai_service.chat(
            message=payload.message,
            chat_history=history_list
        )
        return {
            "success": True,
            "response": response_text
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat error: {str(e)}")
