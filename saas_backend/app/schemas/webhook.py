from pydantic import BaseModel, HttpUrl
from datetime import datetime
from typing import List, Optional

class WebhookBase(BaseModel):
    url: str
    events: List[str]
    provider: str = "generic" # generic, discord
    is_active: Optional[bool] = True

class WebhookCreate(WebhookBase):
    pass

class WebhookUpdate(BaseModel):
    url: Optional[str] = None
    events: Optional[List[str]] = None
    provider: Optional[str] = None
    is_active: Optional[bool] = None

class Webhook(WebhookBase):
    id: int
    user_id: int
    secret: str
    created_at: datetime

    class Config:
        from_attributes = True
