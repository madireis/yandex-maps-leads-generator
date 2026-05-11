from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import secrets

from app.api import deps
from app.models.user import User
from app.models.apikey import ApiKey
from app.schemas.apikey import ApiKey as ApiKeySchema, ApiKeyCreate, ApiKeyInfo

router = APIRouter()

@router.get("/", response_model=List[ApiKeyInfo])
def read_api_keys(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Retrieve API keys.
    """
    keys = db.query(ApiKey).filter(ApiKey.user_id == current_user.id).all()
    # Add masked key for display
    for key in keys:
        key.key_masked = f"{key.key[:8]}...{key.key[-4:]}"
    return keys

@router.post("/", response_model=ApiKeySchema)
def create_api_key(
    *,
    db: Session = Depends(deps.get_db),
    api_key_in: ApiKeyCreate,
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Create new API key.
    """
    new_key = f"sk_{secrets.token_urlsafe(32)}"
    api_key = ApiKey(
        name=api_key_in.name,
        key=new_key,
        user_id=current_user.id
    )
    db.add(api_key)
    db.commit()
    db.refresh(api_key)
    return api_key

@router.delete("/{id}", response_model=Any)
def delete_api_key(
    *,
    db: Session = Depends(deps.get_db),
    id: int,
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """
    Delete an API key.
    """
    api_key = db.query(ApiKey).filter(ApiKey.id == id, ApiKey.user_id == current_user.id).first()
    if not api_key:
        raise HTTPException(status_code=404, detail="API key not found")
    db.delete(api_key)
    db.commit()
    return {"status": "success"}
