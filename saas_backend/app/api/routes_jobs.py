from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User
from app.models.job import Job, JobEvent, JobResult
from app.schemas.job import Job as JobSchema, JobCreate, JobEvent as JobEventSchema, JobResult as JobResultSchema, JobBulkAction, JobResultsResponse, JobStats
from app.workers.tasks import run_scraper_job

from app.models.workspace import Workspace

router = APIRouter()

@router.post("/", response_model=JobSchema)
def create_job(
    *, 
    db: Session = Depends(deps.get_db), 
    job_in: JobCreate, 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    try:
        job = Job(
            user_id=current_user.id,
            workspace_id=current_workspace.id,
            query=job_in.query,
            location=job_in.location,
            max_shops=job_in.max_shops,
            config=job_in.config,
            webhook_ids=job_in.webhook_ids
        )
        db.add(job)
        db.commit()
        db.refresh(job)
        
        # Trigger Celery Task
        try:
            run_scraper_job.delay(job.id)
        except Exception as celery_err:
            import logging
            logging.error(f"Failed to dispatch celery task: {str(celery_err)}")
            # We still return the job because it's in the DB
        
        return job
    except Exception as e:
        import traceback
        import logging
        error_trace = traceback.format_exc()
        logging.error(f"Error in create_job: {error_trace}")
        raise HTTPException(
            status_code=500, 
            detail=f"Internal Server Error: {str(e)}"
        )

@router.get("/", response_model=List[JobSchema])
def list_jobs(
    db: Session = Depends(deps.get_db), 
    current_user: User = Depends(deps.get_current_user), 
    current_workspace: Workspace = Depends(deps.get_current_workspace),
    skip: int = 0, 
    limit: int = 10000
) -> Any:
    """
    List all jobs for the current user and active workspace.
    """
    jobs = db.query(Job).filter(
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).order_by(Job.created_at.desc()).offset(skip).limit(limit).all()
    return jobs

@router.get("/{job_id}", response_model=JobSchema)
def get_job(
    job_id: str, 
    db: Session = Depends(deps.get_db), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.get("/{job_id}/events", response_model=List[JobEventSchema])
def get_job_events(
    job_id: str, 
    db: Session = Depends(deps.get_db), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job.events

@router.get("/{job_id}/results", response_model=JobResultsResponse)
def get_job_results(
    job_id: str, 
    db: Session = Depends(deps.get_db), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace),
    skip: int = 0, 
    limit: int = 10000
) -> Any:
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    total = db.query(JobResult).filter(JobResult.job_id == job_id).count()
    results = db.query(JobResult).filter(JobResult.job_id == job_id).order_by(JobResult.created_at.desc()).offset(skip).limit(limit).all()
    
    return {"total": total, "results": results}

@router.get("/{job_id}/stats", response_model=JobStats)
def get_job_stats(
    job_id: str, 
    db: Session = Depends(deps.get_db), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Completeness calculation
    results = job.results
    total = len(results)
    
    completeness = []
    if total > 0:
        fields = ["name", "address", "category", "rating", "phone", "website", "opening_hours", "reviews_count"]
        for f in fields:
            # Match the "no data about..." string used in yandex.py
            pattern = "no data about " + f.replace("_", " ").replace("opening hours", "hours").replace("reviews count", "reviews")
            count = sum(1 for r in results if r.data.get(f) and str(r.data.get(f)).lower() != pattern)
            coverage = round((count / total) * 100, 1)
            status = "available" if coverage > 80 else "best-effort"
            display_field = f.replace("_", " ").capitalize()
            if display_field == "Opening hours": display_field = "Hours"
            if display_field == "Reviews count": display_field = "Reviews"
            completeness.append({"field": display_field, "coverage": coverage, "status": status})
    else:
        # Defaults for empty job
        completeness = [
            {"field": "Name", "coverage": 0.0, "status": "available"},
            {"field": "Address", "coverage": 0.0, "status": "available"},
            {"field": "Category", "coverage": 0.0, "status": "available"}
        ]
    
    # Error breakdown calculation
    events = [e for e in job.events if e.type == "error"]
    err_total = len(events)
    errors = []
    if err_total > 0:
        patterns = {
            "Timeouts": ["timeout", "timed out"],
            "Blocked (403)": ["block", "robot", "captcha", "forbidden"],
            "Validation Errors": ["validation", "invalid", "missing"],
            "Driver Crashes": ["driver", "browser", "chrome"]
        }
        
        found_counts = {k: 0 for k in patterns}
        other_count = 0
        
        for e in events:
            matched = False
            msg = e.message.lower()
            for k, ps in patterns.items():
                if any(p in msg for p in ps):
                    found_counts[k] += 1
                    matched = True
                    break
            if not matched:
                other_count += 1
        
        for k, count in found_counts.items():
            if count > 0:
                errors.append({"type": k, "count": count, "pct": round((count / err_total) * 100, 1)})
        if other_count > 0:
            errors.append({"type": "Other Errors", "count": other_count, "pct": round((other_count / err_total) * 100, 1)})
    
    return {"completeness": completeness, "errors": errors}

@router.get("/{job_id}/export")
def export_job_results(
    job_id: str, 
    format: str = "csv",
    db: Session = Depends(deps.get_db), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    from fastapi import Response
    import json
    import io
    import csv
    
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    results = [r.data for r in job.results]
    
    if format == "json":
        return Response(
            content=json.dumps(results, indent=2, ensure_ascii=False),
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename=results_{job_id}.json"}
        )
    
    # Default to CSV
    if not results:
        return Response(
            content="Name,Category,Address,Rating,Phone,URL\n", 
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=results_{job_id}.csv"}
        )
        
    # Robust CSV generation
    output = io.StringIO()
    
    # Collect all unique keys from all results to ensure we don't miss columns
    all_keys = set()
    for res in results:
        if isinstance(res, dict):
            all_keys.update(res.keys())
    
    # Sort keys for consistent column order
    fieldnames = sorted(list(all_keys))
    
    if not fieldnames:
        # Fallback if results exist but have no data keys
        fieldnames = ["Name", "Category", "Address", "Rating", "Phone", "URL"]
    
    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()
    
    for res in results:
        if isinstance(res, dict):
            # Clean data: ensure strings and handle missing keys
            row = {k: str(res.get(k, "")) for k in fieldnames}
            writer.writerow(row)
    
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=results_{job_id}.csv"}
    )

@router.post("/{job_id}/pause", response_model=JobSchema)
def pause_job(
    job_id: str, 
    db: Session = Depends(deps.get_db), 
    redis = Depends(deps.get_redis), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job.status = "paused"
    db.commit()
    redis.set(f"job_control:{job_id}", "pause")
    return job

@router.post("/{job_id}/resume", response_model=JobSchema)
def resume_job(
    job_id: str, 
    db: Session = Depends(deps.get_db), 
    redis = Depends(deps.get_redis), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job.status = "running"
    db.commit()
    redis.set(f"job_control:{job_id}", "resume")
    return job

@router.post("/{job_id}/stop", response_model=JobSchema)
def stop_job(
    job_id: str, 
    db: Session = Depends(deps.get_db), 
    redis = Depends(deps.get_redis), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job.status = "stopped"
    db.commit()
    redis.set(f"job_control:{job_id}", "stop")
    return job

@router.delete("/{job_id}", response_model=JobSchema)
def delete_job(
    job_id: str, 
    db: Session = Depends(deps.get_db), 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    job = db.query(Job).filter(
        Job.id == job_id, 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    db.delete(job)
    db.commit()
    return job

@router.post("/bulk-delete")
def bulk_delete_jobs(
    *, 
    db: Session = Depends(deps.get_db), 
    action: JobBulkAction, 
    current_user: User = Depends(deps.get_current_user),
    current_workspace: Workspace = Depends(deps.get_current_workspace)
) -> Any:
    # Delete jobs, events, and results. Cascading should handle events/results if configured.
    # We use a query filter to ensure user isolation.
    jobs_to_delete = db.query(Job).filter(
        Job.id.in_(action.job_ids), 
        Job.user_id == current_user.id,
        Job.workspace_id == current_workspace.id
    ).all()
    count = 0
    for job in jobs_to_delete:
        db.delete(job)
        count += 1
    
    db.commit()
    return {"message": f"Successfully deleted {count} jobs"}
