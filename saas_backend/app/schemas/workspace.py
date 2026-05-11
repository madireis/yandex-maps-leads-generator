from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class PermissionBase(BaseModel):
    name: str
    description: Optional[str] = None

class Permission(PermissionBase):
    id: int
    class Config:
        from_attributes = True

class RoleBase(BaseModel):
    name: str
    description: Optional[str] = None

class Role(RoleBase):
    id: int
    permissions: List[Permission] = []
    class Config:
        from_attributes = True

class WorkspaceBase(BaseModel):
    name: str

class WorkspaceCreate(WorkspaceBase):
    pass

class Workspace(WorkspaceBase):
    id: str
    created_at: datetime
    class Config:
        from_attributes = True

class WorkspaceMemberBase(BaseModel):
    workspace_id: str
    user_id: int
    role_id: int

class WorkspaceMember(WorkspaceMemberBase):
    id: int
    role: Role
    class Config:
        from_attributes = True
