from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import secrets

from app.api import deps
from app.models.user import User
from app.models.webhook import Webhook
from app.schemas.webhook import Webhook as WebhookSchema, WebhookCreate, WebhookUpdate

router = APIRouter()

@router.get("/", response_model=List[WebhookSchema])
def read_webhooks(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Retrieve webhooks.
    """
    return db.query(Webhook).filter(Webhook.user_id == current_user.id).all()

@router.post("/", response_model=WebhookSchema)
def create_webhook(
    *,
    db: Session = Depends(deps.get_db),
    webhook_in: WebhookCreate,
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Create new webhook.
    """
    webhook = Webhook(
        user_id=current_user.id,
        url=webhook_in.url,
        events=webhook_in.events,
        provider=webhook_in.provider,
        is_active=webhook_in.is_active if webhook_in.is_active is not None else True,
        secret=f"whsec_{secrets.token_urlsafe(24)}"
    )
    db.add(webhook)
    db.commit()
    db.refresh(webhook)
    return webhook

@router.patch("/{id}", response_model=WebhookSchema)
def update_webhook(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    webhook_in: WebhookUpdate,
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Update a webhook.
    """
    webhook = db.query(Webhook).filter(Webhook.id == id, Webhook.user_id == current_user.id).first()
    if not webhook:
        raise HTTPException(status_code=404, detail="Webhook not found")
    
    for field, value in webhook_in.dict(exclude_unset=True).items():
        setattr(webhook, field, value)
        
    db.add(webhook)
    db.commit()
    db.refresh(webhook)
    return webhook

@router.delete("/{id}", response_model=Any)
def delete_webhook(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Delete a webhook.
    """
    webhook = db.query(Webhook).filter(Webhook.id == id, Webhook.user_id == current_user.id).first()
    if not webhook:
        raise HTTPException(status_code=404, detail="Webhook not found")
    db.delete(webhook)
    db.commit()
    return {"status": "success"}
