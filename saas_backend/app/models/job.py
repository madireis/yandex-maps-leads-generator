from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base
import uuid

def generate_uuid():
    return str(uuid.uuid4())

class Job(Base):
    __tablename__ = "jobs"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(Integer, ForeignKey("users.id"))
    workspace_id = Column(String, index=True, default="personal")
    status = Column(String, default="pending")  # pending, running, completed, error, paused, stopped
    query = Column(String, nullable=False)
    location = Column(String, nullable=False)
    max_shops = Column(Integer, default=200)
    config = Column(JSON, default=dict)
    webhook_ids = Column(JSON, default=list) # Specific webhooks to trigger
    
    results_count = Column(Integer, default=0)
    progress = Column(Integer, default=0)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)
    
    events = relationship("JobEvent", back_populates="job", cascade="all, delete-orphan")
    results = relationship("JobResult", back_populates="job", cascade="all, delete-orphan")
    user = relationship("User")

class JobEvent(Base):
    __tablename__ = "job_events"
    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(String, ForeignKey("jobs.id"))
    type = Column(String) # info, success, warning, error
    code = Column(String)
    message = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    job = relationship("Job", back_populates="events")

class JobResult(Base):
    __tablename__ = "job_results"
    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(String, ForeignKey("jobs.id"))
    data = Column(JSON) # Extracted dict
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    job = relationship("Job", back_populates="results")
