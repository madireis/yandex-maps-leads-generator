from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.playground import PlaygroundDataset, PlaygroundRecord, DatasetRule
from app.models.job import Job, JobResult
from app.api import deps
from app.api.deps import get_current_user
from pydantic import BaseModel
from typing import List, Optional
import re

router = APIRouter()

class EnrichPayload(BaseModel):
    record_ids: Optional[List[int]] = None

@router.post("/transfer/{job_id}")
def transfer_to_playground(
    job_id: str, 
    dataset_id: Optional[str] = None,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    # Verify job exists
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
        
    if dataset_id:
        dataset = db.query(PlaygroundDataset).filter(
            PlaygroundDataset.id == dataset_id,
            PlaygroundDataset.workspace_id == current_workspace.id
        ).first()
        if not dataset:
            raise HTTPException(status_code=404, detail="Target dataset not found")
    else:
        dataset = PlaygroundDataset(
            workspace_id=current_workspace.id,
            name=f"Playground for {job.query} ({job_id})"
        )
        db.add(dataset)
        db.commit()
        db.refresh(dataset)
    
    # Copy results to playground
    results = db.query(JobResult).filter(JobResult.job_id == job_id).all()
    created_count = 0
    for res in results:
        record = PlaygroundRecord(
            dataset_id=dataset.id,
            data=res.data
        )
        db.add(record)
        created_count += 1
    
    db.commit()
    
    # Auto-pilot: check if dataset has automation rules
    rule = db.query(DatasetRule).filter(DatasetRule.dataset_id == dataset.id).first()
    if rule and (rule.auto_enrich or rule.auto_ping):
        from app.workers.tasks import process_dataset_rules_task
        process_dataset_rules_task.delay(dataset.id)
    
    return {"message": f"Successfully transferred {created_count} results to playground", "dataset_id": dataset.id}

@router.post("/datasets")
def create_playground_dataset(
    name: str,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = PlaygroundDataset(
        workspace_id=current_workspace.id,
        name=name
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)
    return dataset

class DatasetRuleUpdate(BaseModel):
    auto_enrich: Optional[bool] = None
    auto_ping: Optional[bool] = None
    exclude_statuses: Optional[List[str]] = None
    exclude_no_phone: Optional[bool] = None
    auto_transfer_to_crm: Optional[bool] = None

@router.get("/datasets/{dataset_id}/rule")
def get_dataset_rule(
    dataset_id: str,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = db.query(PlaygroundDataset).filter(
        PlaygroundDataset.id == dataset_id,
        PlaygroundDataset.workspace_id == current_workspace.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    rule = db.query(DatasetRule).filter(DatasetRule.dataset_id == dataset_id).first()
    if not rule:
        # Return default rule if none exists
        return {
            "dataset_id": dataset_id,
            "auto_enrich": False,
            "auto_ping": False,
            "exclude_statuses": [],
            "exclude_no_phone": False,
            "auto_transfer_to_crm": False
        }
    return rule

@router.post("/datasets/{dataset_id}/rule")
def update_dataset_rule(
    dataset_id: str,
    req: DatasetRuleUpdate,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = db.query(PlaygroundDataset).filter(
        PlaygroundDataset.id == dataset_id,
        PlaygroundDataset.workspace_id == current_workspace.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    rule = db.query(DatasetRule).filter(DatasetRule.dataset_id == dataset_id).first()
    if not rule:
        rule = DatasetRule(dataset_id=dataset_id)
        db.add(rule)
        
    if req.auto_enrich is not None: rule.auto_enrich = req.auto_enrich
    if req.auto_ping is not None: rule.auto_ping = req.auto_ping
    if req.exclude_statuses is not None: rule.exclude_statuses = req.exclude_statuses
    if req.exclude_no_phone is not None: rule.exclude_no_phone = req.exclude_no_phone
    if req.auto_transfer_to_crm is not None: rule.auto_transfer_to_crm = req.auto_transfer_to_crm
    
    db.commit()
    db.refresh(rule)
    return rule

@router.delete("/datasets/{dataset_id}")
def delete_playground_dataset(
    dataset_id: str,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = db.query(PlaygroundDataset).filter(
        PlaygroundDataset.id == dataset_id,
        PlaygroundDataset.workspace_id == current_workspace.id
    ).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    # Records will be deleted via cascade
    db.delete(dataset)
    db.commit()
    return {"message": "Dataset deleted successfully"}

@router.patch("/datasets/{dataset_id}")
def rename_playground_dataset(
    dataset_id: str,
    name: str,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = db.query(PlaygroundDataset).filter(
        PlaygroundDataset.id == dataset_id,
        PlaygroundDataset.workspace_id == current_workspace.id
    ).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    dataset.name = name
    db.commit()
    return dataset

@router.get("/datasets")
def list_playground_datasets(
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    from sqlalchemy import func as sqlfunc
    from app.models.customer import Customer
    
    datasets = db.query(PlaygroundDataset).filter(
        PlaygroundDataset.workspace_id == current_workspace.id
    ).order_by(PlaygroundDataset.created_at.desc()).all()
    
    result = []
    for ds in datasets:
        record_count = db.query(sqlfunc.count(PlaygroundRecord.id)).filter(
            PlaygroundRecord.dataset_id == ds.id,
            PlaygroundRecord.is_deleted == False
        ).scalar()
        
        # Get CRM status summary for records in this dataset
        records = db.query(PlaygroundRecord).filter(
            PlaygroundRecord.dataset_id == ds.id,
            PlaygroundRecord.is_deleted == False
        ).all()
        phones = [r.data.get("phone") for r in records if r.data and r.data.get("phone")]
        
        status_summary = {"not_reached": 0, "reached": 0, "sold": 0, "not_in_crm": 0}
        if phones:
            crm_customers = db.query(Customer).filter(
                Customer.workspace_id == current_workspace.id,
                Customer.phone.in_(phones)
            ).all()
            status_map = {c.phone: c.status.value for c in crm_customers if c.phone}
            for phone in phones:
                s = status_map.get(phone)
                if s:
                    status_summary[s] = status_summary.get(s, 0) + 1
                else:
                    status_summary["not_in_crm"] += 1
        else:
            status_summary["not_in_crm"] = record_count
        
        result.append({
            "id": ds.id,
            "name": ds.name,
            "created_at": ds.created_at,
            "updated_at": ds.updated_at,
            "record_count": record_count,
            "status_summary": status_summary
        })
    
    return result

@router.get("/datasets/{dataset_id}")
def get_playground_dataset(
    dataset_id: str, 
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = db.query(PlaygroundDataset).filter(PlaygroundDataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    query = db.query(PlaygroundRecord).filter(
        PlaygroundRecord.dataset_id == dataset_id,
        PlaygroundRecord.is_deleted == False
    )
    
    if search:
        # Simple case-insensitive search in the JSON 'data' column
        # Using cast to string for broad compatibility, or specifically targeting name/phone
        from sqlalchemy import cast, String as SqlString
        search_term = f"%{search.lower()}%"
        query = query.filter(
            cast(PlaygroundRecord.data, SqlString).ilike(search_term)
        )
        
    total_count = query.count()
    records = query.order_by(PlaygroundRecord.id).offset(skip).limit(limit).all()
    
    from app.models.customer import Customer
    
    # Get status for these records from CRM
    phones = [r.data.get("phone") for r in records if r.data.get("phone")]
    crm_customers = db.query(Customer).filter(
        Customer.workspace_id == current_workspace.id,
        Customer.phone.in_(phones)
    ).all()
    status_map = {c.phone: c.status.value for c in crm_customers if c.phone}
    
    # Also add crm_status directly to record object for convenience
    for r in records:
        r.crm_status = status_map.get(r.data.get("phone"))
    
    return {
        "dataset": {
            "id": dataset.id,
            "name": dataset.name,
            "created_at": dataset.created_at
        },
        "records": [{
            "id": r.id, 
            "data": r.data,
            "crm_status": r.crm_status
        } for r in records],
        "pagination": {
            "total": total_count,
            "skip": skip,
            "limit": limit
        }
    }

class SaveAsDatasetRequest(BaseModel):
    record_ids: List[int]
    name: str

@router.post("/save-as-dataset")
def save_as_dataset(
    req: SaveAsDatasetRequest,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = PlaygroundDataset(
        workspace_id=current_workspace.id,
        name=req.name
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)
    
    records = db.query(PlaygroundRecord).filter(PlaygroundRecord.id.in_(req.record_ids)).all()
    for r in records:
        new_record = PlaygroundRecord(
            dataset_id=dataset.id,
            data=r.data
        )
        db.add(new_record)
    
    db.commit()
    return {"message": f"Successfully saved {len(records)} records as '{req.name}'", "dataset_id": dataset.id}

class FilterCriteria(BaseModel):
    blacklist: Optional[List[str]] = []
    exclude_no_phone: Optional[bool] = True
    exclude_with_website: Optional[bool] = False
    phone_exclude_patterns: Optional[List[str]] = []
    min_rating: Optional[float] = None
    remove_duplicates: Optional[bool] = False
    exclude_closed: Optional[bool] = False
    exclude_statuses: Optional[List[str]] = []

@router.post("/filter/{dataset_id}")
def filter_playground_dataset(
    dataset_id: str, 
    criteria: FilterCriteria,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = db.query(PlaygroundDataset).filter(PlaygroundDataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    records = db.query(PlaygroundRecord).filter(PlaygroundRecord.dataset_id == dataset_id).order_by(PlaygroundRecord.id).all()
    
    deleted_count = 0
    blacklist = [b.lower() for b in criteria.blacklist]
    
    # Phase 1: Apply standard filters
    import uuid
    from datetime import datetime
    op_id = str(uuid.uuid4())
    
    for record in records:
        if record.is_deleted: continue
        
        data = record.data
        phone = str(data.get("phone", ""))
        name = str(data.get("name", "")).lower()
        title = str(data.get("title", "")).lower()
        rating = data.get("rating")
        
        should_delete = False
        
        # 1. Exclude no phone
        if criteria.exclude_no_phone and not phone:
            should_delete = True
            
        # 2. Phone patterns
        if not should_delete and criteria.phone_exclude_patterns:
            for pattern in criteria.phone_exclude_patterns:
                if pattern in phone:
                    should_delete = True
                    break
            
        # 3. Blacklist
        if not should_delete and blacklist:
            brand_name = name or title
            if any(b in brand_name for b in blacklist):
                should_delete = True
        
        # 4. Min Rating
        if not should_delete and criteria.min_rating is not None:
            try:
                if rating is not None and float(rating) < criteria.min_rating:
                    should_delete = True
            except (ValueError, TypeError):
                pass
        
        # 5. Exclude with website
        if not should_delete and criteria.exclude_with_website:
            website = str(data.get("website") or "").lower()
            # If it's a placeholder string, don't count it as a "real" website
            is_placeholder = any(p in website for p in [
                "no data", "not found", "n/a", "none", "unknown", 
                "example.com", "yandex.ru", "ya.ru"
            ])
            if website and not is_placeholder:
                should_delete = True
                print(f"DEBUG: Filtering out {name} because of website: {website}")

        # 6. Exclude closed
        if not should_delete and criteria.exclude_closed:
            if data.get("is_closed") is True:
                should_delete = True
                print(f"DEBUG: Filtering out {name} because it is PERMANENTLY CLOSED")

        # 7. Exclude by status
        if not should_delete and criteria.exclude_statuses:
            status = data.get("website_status")
            if status in criteria.exclude_statuses:
                should_delete = True
                print(f"DEBUG: Filtering out {name} because of status: {status}")

        if should_delete:
            record.is_deleted = True
            record.operation_id = op_id
            record.deleted_at = datetime.now()
            deleted_count += 1
    
    db.commit()
    
    # Phase 2: Remove duplicates by phone (keep first, remove later ones)
    duplicate_count = 0
    if criteria.remove_duplicates:
        remaining = db.query(PlaygroundRecord).filter(
            PlaygroundRecord.dataset_id == dataset_id,
            PlaygroundRecord.is_deleted == False
        ).order_by(PlaygroundRecord.id).all()
        
        seen_phones = set()
        for record in remaining:
            phone = record.data.get("phone")
            if phone in seen_phones:
                record.is_deleted = True
                record.operation_id = op_id
                record.deleted_at = datetime.now()
                duplicate_count += 1
            else:
                seen_phones.add(phone)
        db.commit()
    
    total_removed = deleted_count + duplicate_count
    parts = []
    if deleted_count > 0:
        parts.append(f"{deleted_count} filtered out")
    if duplicate_count > 0:
        parts.append(f"{duplicate_count} duplicates removed")
    
    msg = f"Cleaning complete. Removed {total_removed} records" + (f" ({', '.join(parts)})" if parts else "") + "."
    return {"message": msg, "deleted_count": total_removed, "operation_id": op_id}

@router.post("/undo/{dataset_id}")
def undo_playground_dataset(
    dataset_id: str,
    operation_id: Optional[str] = None,
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    dataset = db.query(PlaygroundDataset).filter(PlaygroundDataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    if operation_id:
        # Undo specific operation
        records = db.query(PlaygroundRecord).filter(
            PlaygroundRecord.dataset_id == dataset_id,
            PlaygroundRecord.operation_id == operation_id,
            PlaygroundRecord.is_deleted == True
        ).all()
    else:
        # Undo most recent operation in last 5 minutes
        from datetime import datetime, timedelta
        last_op = db.query(PlaygroundRecord.operation_id).filter(
            PlaygroundRecord.dataset_id == dataset_id,
            PlaygroundRecord.is_deleted == True,
            PlaygroundRecord.deleted_at > datetime.now() - timedelta(minutes=5)
        ).order_by(PlaygroundRecord.deleted_at.desc()).first()
        
        if not last_op:
            return {"message": "No recent operations to undo", "undone_count": 0}
            
        records = db.query(PlaygroundRecord).filter(
            PlaygroundRecord.dataset_id == dataset_id,
            PlaygroundRecord.operation_id == last_op[0],
            PlaygroundRecord.is_deleted == True
        ).all()
        
    undone_count = 0
    for record in records:
        record.is_deleted = False
        record.operation_id = None
        record.deleted_at = None
        undone_count += 1
        
    db.commit()
    return {"message": f"Successfully restored {undone_count} records", "undone_count": undone_count}

@router.delete("/record/{record_id}")
def delete_playground_record(
    record_id: str, 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    record = db.query(PlaygroundRecord).filter(PlaygroundRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    
    import uuid
    from datetime import datetime
    record.is_deleted = True
    record.operation_id = str(uuid.uuid4())
    record.deleted_at = datetime.now()
    db.commit()
    return {"message": "Record deleted successfully", "operation_id": record.operation_id}

class TransferRequest(BaseModel):
    record_ids: Optional[List[int]] = None
    dataset_id: Optional[str] = None

@router.post("/transfer-to-customers")
def transfer_playground_to_customers(
    req: TransferRequest, 
    db: Session = Depends(get_db), 
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    from app.models.customer import Customer, CustomerStatus
    
    if req.record_ids:
        records = db.query(PlaygroundRecord).join(PlaygroundDataset).filter(PlaygroundRecord.id.in_(req.record_ids), PlaygroundDataset.workspace_id == current_workspace.id).all()
    elif req.dataset_id:
        records = db.query(PlaygroundRecord).join(PlaygroundDataset).filter(PlaygroundRecord.dataset_id == req.dataset_id, PlaygroundDataset.workspace_id == current_workspace.id).all()
    else:
        raise HTTPException(status_code=400, detail="record_ids or dataset_id is required")
        
    from sqlalchemy.exc import IntegrityError
    
    created_count = 0
    duplicate_count = 0
    error_count = 0
    
    for record in records:
        data = record.data
        phone = str(data.get("phone") or "").strip()
        if not phone:
            phone = None # Allow multiple leads without phone
            
        # Avoid duplicates in THIS workspace
        if phone:
            existing = db.query(Customer).filter(
                Customer.workspace_id == current_workspace.id,
                Customer.phone == phone
            ).first()
            if existing:
                duplicate_count += 1
                continue
            
        customer = Customer(
            workspace_id=current_workspace.id,
            name=data.get("name") or data.get("title") or "Unknown",
            phone=phone,
            company=data.get("company"),
            email=data.get("email"),
            status=CustomerStatus.NOT_REACHED
        )
        
        try:
            db.add(customer)
            db.commit()
            created_count += 1
        except IntegrityError:
            db.rollback()
            duplicate_count += 1
        except Exception:
            db.rollback()
            error_count += 1
            
    msg = f"Successfully transferred {created_count} leads."
    if duplicate_count > 0:
        msg += f" {duplicate_count} duplicates skipped."
    if error_count > 0:
        msg += f" {error_count} errors encountered."
        
    return {"message": msg, "count": created_count, "duplicates": duplicate_count, "errors": error_count}

@router.post("/enrich-websites/{dataset_id}")
def enrich_websites_dataset(
    dataset_id: str,
    payload: EnrichPayload = None,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user),
    current_workspace = Depends(deps.get_current_workspace)
):
    from app.workers.tasks import enrich_playground_websites_task
    import uuid
    from datetime import datetime
    
    # Check if dataset exists and belongs to workspace
    dataset = db.query(PlaygroundDataset).filter(
        PlaygroundDataset.id == dataset_id,
        PlaygroundDataset.workspace_id == current_workspace.id
    ).first()
    
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
        
    # Create a system job for tracking
    job_id = str(uuid.uuid4())
    record_ids = payload.record_ids if payload else None
    query_text = f"Enrichment: {dataset.name}"
    if record_ids:
        query_text += f" ({len(record_ids)} selected)"
        
    new_job = Job(
        id=job_id,
        user_id=current_user.id,
        workspace_id=current_workspace.id,
        query=query_text,
        location="Web Search",
        status="running",
        max_shops=0,
        results_count=0,
        progress=0,
        created_at=datetime.utcnow()
    )
    db.add(new_job)
    db.commit()
    
    # Trigger background task with job_id and record_ids
    enrich_playground_websites_task.delay(dataset_id, job_id, record_ids)
    
    return {
        "message": "Website enrichment task started in background.",
        "job_id": job_id
    }
