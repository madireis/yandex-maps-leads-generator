from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.outreach import MessageTemplate, Campaign, MessageLog, WhatsAppSession
from app.api import deps
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

router = APIRouter()

# ─── Templates ───────────────────────────────────────────────

class TemplateCreate(BaseModel):
    name: str = "Untitled Template"
    body: str = ""
    image_path: Optional[str] = None

class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    body: Optional[str] = None
    image_path: Optional[str] = None

@router.get("/templates")
def list_templates(
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    templates = db.query(MessageTemplate).filter(
        MessageTemplate.workspace_id == current_workspace.id
    ).order_by(MessageTemplate.created_at.desc()).all()
    return templates

@router.post("/templates")
def create_template(
    req: TemplateCreate,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    template = MessageTemplate(
        workspace_id=current_workspace.id,
        name=req.name,
        body=req.body,
        image_path=req.image_path
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return template

@router.patch("/templates/{template_id}")
def update_template(
    template_id: str,
    req: TemplateUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    template = db.query(MessageTemplate).filter(
        MessageTemplate.id == template_id,
        MessageTemplate.workspace_id == current_workspace.id
    ).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    if req.name is not None: template.name = req.name
    if req.body is not None: template.body = req.body
    if req.image_path is not None: template.image_path = req.image_path
    
    db.commit()
    db.refresh(template)
    return template

@router.delete("/templates/{template_id}")
def delete_template(
    template_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    template = db.query(MessageTemplate).filter(
        MessageTemplate.id == template_id,
        MessageTemplate.workspace_id == current_workspace.id
    ).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    db.delete(template)
    db.commit()
    return {"message": "Template deleted"}

# ─── Campaigns ───────────────────────────────────────────────

class CampaignCreate(BaseModel):
    name: str = "New Campaign"
    template_id: str
    dataset_id: str
    record_ids: Optional[List[int]] = None
    delay_min: int = 60
    delay_max: int = 150
    cooldown_after: int = 20
    cooldown_minutes: int = 10

@router.get("/campaigns")
def list_campaigns(
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    campaigns = db.query(Campaign).filter(
        Campaign.workspace_id == current_workspace.id
    ).order_by(Campaign.created_at.desc()).all()
    
    result = []
    for c in campaigns:
        result.append({
            "id": c.id,
            "name": c.name,
            "status": c.status,
            "total_recipients": c.total_recipients,
            "sent_count": c.sent_count,
            "failed_count": c.failed_count,
            "delay_min": c.delay_min,
            "delay_max": c.delay_max,
            "created_at": c.created_at,
            "started_at": c.started_at,
            "completed_at": c.completed_at,
        })
    return result

@router.post("/campaigns")
def create_campaign(
    req: CampaignCreate,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    from app.models.playground import PlaygroundRecord
    
    # Verify template
    template = db.query(MessageTemplate).filter(
        MessageTemplate.id == req.template_id,
        MessageTemplate.workspace_id == current_workspace.id
    ).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    # Get recipients
    query = db.query(PlaygroundRecord).filter(
        PlaygroundRecord.dataset_id == req.dataset_id,
        PlaygroundRecord.is_deleted == False
    )
    if req.record_ids:
        query = query.filter(PlaygroundRecord.id.in_(req.record_ids))
    
    records = query.all()
    
    # Filter to only records with phone numbers
    recipients = [r for r in records if r.data.get("phone")]
    
    if not recipients:
        raise HTTPException(status_code=400, detail="No recipients with phone numbers found")
    
    # Create campaign
    campaign = Campaign(
        workspace_id=current_workspace.id,
        name=req.name,
        template_id=req.template_id,
        dataset_id=req.dataset_id,
        total_recipients=len(recipients),
        delay_min=req.delay_min,
        delay_max=req.delay_max,
        cooldown_after=req.cooldown_after,
        cooldown_minutes=req.cooldown_minutes,
    )
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    
    # Create message logs for each recipient
    for rec in recipients:
        data = rec.data
        rendered = template.body
        rendered = rendered.replace("{name}", data.get("name") or data.get("title") or "")
        rendered = rendered.replace("{phone}", data.get("phone") or "")
        rendered = rendered.replace("{website}", data.get("website") or "")
        rendered = rendered.replace("{rating}", str(data.get("rating") or ""))
        rendered = rendered.replace("{address}", data.get("address") or "")
        
        log = MessageLog(
            campaign_id=campaign.id,
            phone=data.get("phone"),
            recipient_name=data.get("name") or data.get("title"),
            message_body=rendered,
            status="pending"
        )
        db.add(log)
    
    db.commit()
    return {"message": f"Campaign created with {len(recipients)} recipients", "campaign_id": campaign.id}

@router.post("/campaigns/{campaign_id}/start")
def start_campaign(
    campaign_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id,
        Campaign.workspace_id == current_workspace.id
    ).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    if campaign.status == "running":
        raise HTTPException(status_code=400, detail="Campaign is already running")
    
    # Check WhatsApp session
    session = db.query(WhatsAppSession).filter(
        WhatsAppSession.workspace_id == current_workspace.id,
        WhatsAppSession.is_connected == True
    ).first()
    if not session:
        raise HTTPException(status_code=400, detail="WhatsApp is not connected. Please sync first.")
    
    campaign.status = "running"
    campaign.started_at = datetime.utcnow()
    db.commit()
    
    # Trigger background task
    from app.workers.whatsapp_worker import run_campaign_task
    run_campaign_task.delay(campaign_id)
    
    return {"message": "Campaign started", "campaign_id": campaign_id}

@router.post("/campaigns/{campaign_id}/pause")
def pause_campaign(
    campaign_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id,
        Campaign.workspace_id == current_workspace.id
    ).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    campaign.status = "paused"
    db.commit()
    return {"message": "Campaign paused"}

@router.get("/campaigns/{campaign_id}/logs")
def get_campaign_logs(
    campaign_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id,
        Campaign.workspace_id == current_workspace.id
    ).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    logs = db.query(MessageLog).filter(
        MessageLog.campaign_id == campaign_id
    ).order_by(MessageLog.id).all()
    
    return [{
        "id": l.id,
        "phone": l.phone,
        "recipient_name": l.recipient_name,
        "status": l.status,
        "error_message": l.error_message,
        "sent_at": l.sent_at,
    } for l in logs]

# ─── WhatsApp Session ────────────────────────────────────────

@router.get("/whatsapp/status")
def get_whatsapp_status(
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    session = db.query(WhatsAppSession).filter(
        WhatsAppSession.workspace_id == current_workspace.id
    ).first()
    
    if not session:
        return {"connected": False, "last_heartbeat": None}
    
    return {
        "connected": session.is_connected,
        "last_heartbeat": session.last_heartbeat
    }

@router.post("/whatsapp/sync")
def start_whatsapp_sync(
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    """Triggers QR code generation for WhatsApp Web login."""
    from app.workers.whatsapp_worker import generate_qr_task
    
    # Create or get session record
    session = db.query(WhatsAppSession).filter(
        WhatsAppSession.workspace_id == current_workspace.id
    ).first()
    
    if not session:
        session = WhatsAppSession(workspace_id=current_workspace.id)
        db.add(session)
        db.commit()
        db.refresh(session)
    
    generate_qr_task.delay(current_workspace.id)
    return {"message": "QR sync started. Check the Communications tab for the QR code."}

@router.post("/whatsapp/disconnect")
def disconnect_whatsapp(
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    session = db.query(WhatsAppSession).filter(
        WhatsAppSession.workspace_id == current_workspace.id
    ).first()
    
    if session:
        session.is_connected = False
        db.commit()
    
    return {"message": "WhatsApp disconnected"}
