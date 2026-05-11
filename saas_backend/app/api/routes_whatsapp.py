from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.whatsapp import WhatsAppCampaign
from app.services.whatsapp_service import WhatsAppService
from app.api import deps
from app.api.deps import get_current_user
from typing import List, Dict

router = APIRouter()
service = WhatsAppService()

@router.post("/campaign")
def start_campaign(
    name: str, 
    mode: str, 
    message: str, 
    contacts: List[Dict], 
    image_path: str = None, 
    delay: int = 30, 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    # Simple validation
    if mode.upper() not in ("MANUAL", "PYWHATKIT"):
        raise HTTPException(status_code=400, detail="Invalid mode")
    campaign_id = service.start_campaign(name, mode, message, contacts, current_workspace.id, image_path, delay)
    return {"campaign_id": campaign_id}

@router.get("/campaigns")
def list_campaigns(
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    campaigns = db.query(WhatsAppCampaign).filter(WhatsAppCampaign.workspace_id == current_workspace.id).all()
    return campaigns

@router.get("/campaign/{campaign_id}/logs")
def get_campaign_logs(campaign_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    logs = service.get_logs(campaign_id)
    return {"logs": logs}
