from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base
import uuid

def generate_uuid():
    return str(uuid.uuid4())

class WhatsAppCampaign(Base):
    __tablename__ = "whatsapp_campaigns"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    workspace_id = Column(String, index=True, default="personal")
    name = Column(String, default="Untitled Campaign")
    status = Column(String, default="pending") # pending, running, paused, completed, error
    mode = Column(String, default="manual") # auto, manual
    message_template = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    logs = relationship("WhatsAppCampaignLog", back_populates="campaign", cascade="all, delete-orphan")

class WhatsAppCampaignLog(Base):
    __tablename__ = "whatsapp_campaign_logs"
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(String, ForeignKey("whatsapp_campaigns.id"))
    customer_name = Column(String, nullable=True)
    phone_number = Column(String, nullable=False)
    status = Column(String, default="pending") # pending, reached, didnt_reach, couldnt_reach
    error_message = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    campaign = relationship("WhatsAppCampaign", back_populates="logs")
