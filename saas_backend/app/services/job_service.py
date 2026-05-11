from sqlalchemy.orm import Session
from app.models.job import Job

class JobService:
    @staticmethod
    def get_job(db: Session, job_id: str, user_id: int) -> Job:
        return db.query(Job).filter(Job.id == job_id, Job.user_id == user_id).first()
        
    @staticmethod
    def pause_job(db: Session, job_id: str, user_id: int):
        job = JobService.get_job(db, job_id, user_id)
        if job and job.status == "running":
            job.status = "paused"
            db.commit()
            return True
        return False

    @staticmethod
    def resume_job(db: Session, job_id: str, user_id: int):
        job = JobService.get_job(db, job_id, user_id)
        if job and job.status == "paused":
            job.status = "running"
            db.commit()
            return True
        return False
        
    @staticmethod
    def stop_job(db: Session, job_id: str, user_id: int):
        job = JobService.get_job(db, job_id, user_id)
        if job and job.status in ["running", "paused"]:
            job.status = "stopped"
            db.commit()
            return True
        return False
