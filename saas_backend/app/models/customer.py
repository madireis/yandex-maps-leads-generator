from sqlalchemy import Column, String, Enum, DateTime, Text, UniqueConstraint
from sqlalchemy.sql import func
from app.core.database import Base
import uuid
from enum import Enum as PyEnum

def generate_uuid():
    return str(uuid.uuid4())

class CustomerStatus(PyEnum):
    NOT_REACHED = "not_reached"
    REACHED = "reached"
    SOLD = "sold"

class Customer(Base):
    __tablename__ = "customers"

    id = Column(String, primary_key=True, default=generate_uuid)
    workspace_id = Column(String, index=True, default="personal")
    name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    company = Column(String, nullable=True)
    status = Column(Enum(CustomerStatus), default=CustomerStatus.NOT_REACHED)
    notes = Column(Text, nullable=True)
    
    __table_args__ = (
        UniqueConstraint('workspace_id', 'phone', name='uix_workspace_phone'),
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
