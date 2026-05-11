from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User

from typing import Optional
from fastapi import Query, Header
from app.models.workspace import Workspace, WorkspaceMember

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login/access-token",
    auto_error=False
)

def get_current_user(
    db: Session = Depends(get_db), 
    token_header: Optional[str] = Depends(oauth2_scheme),
    token_query: Optional[str] = Query(None, alias="token")
):
    token = token_header or token_query
    
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    if not token:
        raise credentials_exception
        
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = db.query(User).filter(User.email == username).first()
    if user is None:
        raise credentials_exception
    return user

def get_current_workspace(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    workspace_id: Optional[str] = Header(None, alias="X-Workspace-ID"),
    workspace_query: Optional[str] = Query(None, alias="workspace_id")
) -> Workspace:
    ws_id = workspace_id or workspace_query
    
    # Logic for default "personal" workspace requests or missing workspace IDs
    if not ws_id or ws_id == "personal":
        # Check if user has at least one workspace
        membership = db.query(WorkspaceMember).filter(WorkspaceMember.user_id == current_user.id).first()
        if not membership:
            from app.models.workspace import Role
            # Auto-create basic roles and a "Personal Workspace" if user has none
            owner_role = db.query(Role).filter(Role.name == "owner").first()
            if not owner_role:
                owner_role = Role(name="owner", description="Full control")
                db.add(owner_role)
                db.add(Role(name="editor", description="Can manage jobs"))
                db.add(Role(name="viewer", description="Read-only access"))
                db.commit()
                db.refresh(owner_role)

            default_ws = Workspace(name="Personal Workspace")
            db.add(default_ws)
            db.commit()
            db.refresh(default_ws)

            membership = WorkspaceMember(
                workspace_id=default_ws.id,
                user_id=current_user.id,
                role_id=owner_role.id
            )
            db.add(membership)
            db.commit()
            db.refresh(membership)
            
        return membership.workspace

    # Validate membership for a specific ID
    membership = db.query(WorkspaceMember).filter(
        WorkspaceMember.workspace_id == ws_id,
        WorkspaceMember.user_id == current_user.id
    ).first()
    
    if not membership:
        raise HTTPException(status_code=403, detail="Not authorized for this workspace")
    
    return membership.workspace

def get_redis():
    import redis
    return redis.from_url(settings.REDIS_URL, decode_responses=True)
