import json
from app.core.database import SessionLocal
from app.models.job import Job, JobResult
from app.schemas.job import JobResult as JobResultSchema
from typing import List

db = SessionLocal()
try:
    # Use a known job ID from previous check
    job_id = "fa5919f5-58c1-4588-9a13-2aaf93078cf2"
    job = db.query(Job).filter(Job.id == job_id).first()
    if job:
        results = job.results
        # Simulate Pydantic serialization
        serialized = [JobResultSchema.model_validate(r).model_dump(mode='json') for r in results]
        print(json.dumps(serialized[:1], indent=2))
    else:
        print("Job not found")
finally:
    db.close()
