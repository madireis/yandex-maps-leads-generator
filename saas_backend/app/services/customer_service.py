from sqlalchemy.orm import Session
from app.models.customer import Customer
from typing import List

def create_customer(db: Session, customer_data: dict, workspace_id: str):
    customer = Customer(
        workspace_id=workspace_id,
        name=customer_data["name"],
        phone=customer_data["phone"],
        email=customer_data.get("email"),
        company=customer_data.get("company"),
        notes=customer_data.get("notes"),
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer

def get_customer(db: Session, customer_id: str):
    return db.query(Customer).filter(Customer.id == customer_id).first()

def list_customers(db: Session, skip: int = 0, limit: int = 10000):
    return db.query(Customer).offset(skip).limit(limit).all()

def update_customer_status(db: Session, customer_id: str, status: str):
    cust = db.query(Customer).filter(Customer.id == customer_id).first()
    if not cust:
        return None
    cust.status = status
    db.commit()
    db.refresh(cust)
    return cust
