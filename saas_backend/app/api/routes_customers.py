from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.customer import Customer, CustomerStatus
from app.api import deps
from typing import List

router = APIRouter()

@router.post("/customers")
def create_customer(
    customer: dict, 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    # Simple validation
    if not customer.get('name') or not customer.get('phone'):
        raise HTTPException(status_code=400, detail="Name and phone are required")
    db_customer = Customer(
        workspace_id=current_workspace.id,
        name=customer['name'],
        phone=customer['phone'],
        email=customer.get('email'),
        company=customer.get('company'),
        status=CustomerStatus.NOT_REACHED,
        notes=customer.get('notes')
    )
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer

@router.get("/customers/{customer_id}")
def get_customer(
    customer_id: str, 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    cust = db.query(Customer).filter(
        Customer.id == customer_id,
        Customer.workspace_id == current_workspace.id
    ).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    return cust

@router.get("/customers")
def list_customers(
    skip: int = 0, 
    limit: int = 10000, 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    return db.query(Customer).filter(Customer.workspace_id == current_workspace.id).offset(skip).limit(limit).all()

@router.patch("/customers/{customer_id}/status")
def update_customer_status(
    customer_id: str, 
    status: str, 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    cust = db.query(Customer).filter(
        Customer.id == customer_id,
        Customer.workspace_id == current_workspace.id
    ).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    try:
        cust.status = CustomerStatus(status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status")
    db.commit()
    return cust

@router.post("/bulk-create")
def bulk_create_customers(
    customers: List[dict], 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    from sqlalchemy.exc import IntegrityError
    
    created_count = 0
    duplicate_count = 0
    
    for c in customers:
        if not c.get('name'):
            continue
            
        phone = str(c.get('phone') or "").strip()
        if not phone:
            phone = None
            
        # Avoid duplicates in THIS workspace
        if phone:
            existing = db.query(Customer).filter(
                Customer.workspace_id == current_workspace.id,
                Customer.phone == phone
            ).first()
            if existing:
                duplicate_count += 1
                continue
            
        db_cust = Customer(
            workspace_id=current_workspace.id,
            name=c['name'],
            phone=phone,
            email=c.get('email'),
            company=c.get('company'),
            status=CustomerStatus.NOT_REACHED,
            notes=c.get('notes')
        )
        
        try:
            db.add(db_cust)
            db.commit()
            created_count += 1
        except IntegrityError:
            db.rollback()
            duplicate_count += 1
        except Exception:
            db.rollback()
            continue
            
    msg = f"Successfully created {created_count} customers."
    if duplicate_count > 0:
        msg += f" {duplicate_count} duplicates skipped."
        
    return {"message": msg, "count": created_count}

@router.post("/bulk-delete")
def bulk_delete_customers(
    customer_ids: List[str], 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    db.query(Customer).filter(
        Customer.id.in_(customer_ids),
        Customer.workspace_id == current_workspace.id
    ).delete(synchronize_session=False)
    db.commit()
    return {"message": f"Successfully deleted {len(customer_ids)} customers"}
