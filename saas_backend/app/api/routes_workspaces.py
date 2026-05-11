from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User
from app.models.workspace import Workspace, WorkspaceMember, Role
from app.schemas.workspace import Workspace as WorkspaceSchema, WorkspaceCreate, WorkspaceMember as WorkspaceMemberSchema

router = APIRouter()

@router.get("/", response_model=List[WorkspaceSchema])
def list_workspaces(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    List all workspaces the current user is a member of.
    """
    memberships = db.query(WorkspaceMember).filter(WorkspaceMember.user_id == current_user.id).all()
    return [m.workspace for m in memberships]

@router.post("/", response_model=WorkspaceSchema)
def create_workspace(
    *,
    db: Session = Depends(deps.get_db),
    workspace_in: WorkspaceCreate,
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    Create a new workspace.
    """
    workspace = Workspace(name=workspace_in.name)
    db.add(workspace)
    db.commit()
    db.refresh(workspace)
    
    # Assign as Owner
    owner_role = db.query(Role).filter(Role.name == "owner").first()
    if not owner_role:
        # Auto-create basic roles if they don't exist
        owner_role = Role(name="owner", description="Full control")
        db.add(owner_role)
        db.add(Role(name="editor", description="Can manage jobs"))
        db.add(Role(name="viewer", description="Read-only access"))
        db.commit()
        db.refresh(owner_role)
        
    membership = WorkspaceMember(
        workspace_id=workspace.id,
        user_id=current_user.id,
        role_id=owner_role.id
    )
    db.add(membership)
    db.commit()
    
    return workspace

@router.get("/{workspace_id}/members", response_model=List[WorkspaceMemberSchema])
def list_workspace_members(
    workspace_id: str,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
) -> Any:
    """
    List all members of a specific workspace.
    """
    # Check if current user is a member
    membership = db.query(WorkspaceMember).filter(
        WorkspaceMember.workspace_id == workspace_id,
        WorkspaceMember.user_id == current_user.id
    ).first()
    
    if not membership:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    members = db.query(WorkspaceMember).filter(WorkspaceMember.workspace_id == workspace_id).all()
    return members
