from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base
import uuid

def generate_uuid():
    return str(uuid.uuid4())

class PlaygroundDataset(Base):
    __tablename__ = "playground_datasets"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    workspace_id = Column(String, index=True, default="personal")
    name = Column(String, default="Untitled Dataset")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    records = relationship("PlaygroundRecord", back_populates="dataset", cascade="all, delete-orphan")
    rule = relationship("DatasetRule", back_populates="dataset", uselist=False, cascade="all, delete-orphan")

class DatasetRule(Base):
    __tablename__ = "dataset_rules"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    dataset_id = Column(String, ForeignKey("playground_datasets.id"), unique=True)
    
    auto_enrich = Column(Boolean, default=False)
    auto_ping = Column(Boolean, default=False)
    exclude_statuses = Column(JSON, default=list) # List of statuses to auto-delete
    exclude_no_phone = Column(Boolean, default=False)
    auto_transfer_to_crm = Column(Boolean, default=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    dataset = relationship("PlaygroundDataset", back_populates="rule")

class PlaygroundRecord(Base):
    __tablename__ = "playground_records"
    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(String, ForeignKey("playground_datasets.id"))
    data = Column(JSON) # Extracted dict (same as JobResult data)
    is_deleted = Column(Boolean, default=False)
    operation_id = Column(String, index=True) # ID to group records deleted in same batch
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    deleted_at = Column(DateTime(timezone=True))
    
    dataset = relationship("PlaygroundDataset", back_populates="records")
