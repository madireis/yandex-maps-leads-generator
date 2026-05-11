from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from datetime import datetime

class JobBase(BaseModel):
    query: str
    location: str
    workspace_id: str = "personal"
    max_shops: int = 200
    config: Dict[str, Any] = {}
    webhook_ids: List[int] = []

class JobCreate(JobBase):
    pass

class JobUpdate(BaseModel):
    status: Optional[str] = None
    completed_at: Optional[datetime] = None

class JobEventBase(BaseModel):
    type: str
    code: str
    message: str

class JobEvent(JobEventBase):
    id: int
    job_id: str
    created_at: datetime
    class Config:
        from_attributes = True

class JobResultBase(BaseModel):
    data: Dict[str, Any]

class JobResult(JobResultBase):
    id: int
    job_id: str
    created_at: datetime
    class Config:
        from_attributes = True

class Job(JobBase):
    id: str
    user_id: int
    status: str
    results_count: int
    progress: int
    created_at: datetime
    completed_at: Optional[datetime] = None
    webhook_ids: List[int] = []
    
    class Config:
        from_attributes = True

class JobResultsResponse(BaseModel):
    total: int
    results: List[JobResult]

class JobStats(BaseModel):
    completeness: List[Dict[str, Any]]
    errors: List[Dict[str, Any]]

class JobBulkAction(BaseModel):
    job_ids: List[str]
