from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class ApiKeyBase(BaseModel):
    name: str

class ApiKeyCreate(ApiKeyBase):
    pass

class ApiKey(ApiKeyBase):
    id: int
    user_id: int
    key: str
    created_at: datetime

    class Config:
        from_attributes = True

class ApiKeyInfo(ApiKeyBase):
    id: int
    created_at: datetime
    # We hide the full key in lists, or show a masked version
    key_masked: str

    class Config:
        from_attributes = True
