from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, JSON, Text, Float
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base
import uuid

def generate_uuid():
    return str(uuid.uuid4())

class MessageTemplate(Base):
    __tablename__ = "message_templates"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    workspace_id = Column(String, index=True, default="personal")
    name = Column(String, default="Untitled Template")
    body = Column(Text, default="")  # Supports tags like {name}, {website}, {rating}
    image_path = Column(String, nullable=True)  # Optional image attachment
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

class Campaign(Base):
    __tablename__ = "campaigns"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    workspace_id = Column(String, index=True, default="personal")
    name = Column(String, default="Untitled Campaign")
    template_id = Column(String, ForeignKey("message_templates.id"), nullable=True)
    dataset_id = Column(String, ForeignKey("playground_datasets.id"), nullable=True)
    
    status = Column(String, default="draft")  # draft, running, paused, completed, failed
    total_recipients = Column(Integer, default=0)
    sent_count = Column(Integer, default=0)
    failed_count = Column(Integer, default=0)
    
    delay_min = Column(Integer, default=60)   # Min seconds between messages
    delay_max = Column(Integer, default=150)  # Max seconds between messages
    cooldown_after = Column(Integer, default=20)      # Pause after N messages
    cooldown_minutes = Column(Integer, default=10)     # Pause duration in minutes
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    
    template = relationship("MessageTemplate")
    logs = relationship("MessageLog", back_populates="campaign", cascade="all, delete-orphan")

class MessageLog(Base):
    __tablename__ = "message_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(String, ForeignKey("campaigns.id"))
    phone = Column(String)
    recipient_name = Column(String, nullable=True)
    message_body = Column(Text)  # The rendered message (after tag replacement)
    
    status = Column(String, default="pending")  # pending, sent, failed, skipped
    error_message = Column(String, nullable=True)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    
    campaign = relationship("Campaign", back_populates="logs")

class WhatsAppSession(Base):
    __tablename__ = "whatsapp_sessions"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    workspace_id = Column(String, unique=True, index=True)
    is_connected = Column(Boolean, default=False)
    last_heartbeat = Column(DateTime(timezone=True), nullable=True)
    session_path = Column(String, nullable=True)  # Path to browser profile directory
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
