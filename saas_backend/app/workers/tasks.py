import traceback
import asyncio
import math
import time
import random
from concurrent.futures import ThreadPoolExecutor
from app.workers.celery_app import celery_app
from app.core.database import SessionLocal
from app.models.base import User, Job, JobEvent, JobResult
from app.models.webhook import Webhook
from app.scraper.yandex import YandexScraper
from app.utils.webhooks import send_webhook_payload
import requests

def emit_db_event(db_session, job_id, event_type, code, message, progress=None, results_count=None):
    event = JobEvent(job_id=job_id, type=event_type, code=code, message=message)
    db_session.add(event)
    
    job = db_session.query(Job).filter(Job.id == job_id).first()
    if job:
        if progress is not None:
            job.progress = progress
        if results_count is not None:
            job.results_count = results_count
            
    db_session.commit()
    
    # Trigger webhook delivery task for important lifecycle events
    event_map = {
        "JOB_START": "job.created",
        "JOB_RUNNING": "job.running",
        "JOB_COMPLETE": "job.completed",
        "CRITICAL_ERROR": "job.failed"
    }
    if code in event_map:
        deliver_webhook_task.delay(job_id, event_map[code])
        
    # Generate user notifications for terminal states
    if code in ["JOB_COMPLETE", "CRITICAL_ERROR"]:
        try:
            from app.models.notification import Notification
            notif_type = "success" if code == "JOB_COMPLETE" else "error"
            notif_title = "Job Completed" if code == "JOB_COMPLETE" else "Job Failed"
            notif_msg = f"Extraction for '{job.query}' finished with {job.results_count} results." if code == "JOB_COMPLETE" else f"Extraction for '{job.query}' failed: {message}"
            
            notif = Notification(
                user_id=job.user_id,
                workspace_id=job.workspace_id,
                title=notif_title,
                message=notif_msg,
                type=notif_type,
                link=f"/dashboard/jobs/{job.id}"
            )
            db_session.add(notif)
            db_session.commit()
        except Exception as e:
            print(f"Failed to create notification: {str(e)}")

def check_website_status(url: str, timeout: int = 5) -> str:
    """Quickly test if a website is reachable"""
    if not url or not url.startswith("http"):
        return "invalid"
    try:
        # Use HEAD request for speed
        response = requests.head(url, timeout=timeout, allow_redirects=True)
        if response.status_code < 400:
            return "online"
        
        # If HEAD fails, try a limited GET (some servers block HEAD)
        response = requests.get(url, timeout=timeout, allow_redirects=True, stream=True)
        if response.status_code < 400:
            return "online"
            
        return f"error_{response.status_code}"
    except requests.exceptions.Timeout:
        return "timeout"
    except Exception:
        return "offline"

@celery_app.task(name="tasks.process_dataset_rules")
def process_dataset_rules_task(dataset_id: str):
    """Auto-pilot: runs enrichment, ping, and cleanup based on dataset rules."""
    import re
    db = SessionLocal()
    try:
        from app.models.playground import DatasetRule, PlaygroundDataset, PlaygroundRecord
        
        rule = db.query(DatasetRule).filter(DatasetRule.dataset_id == dataset_id).first()
        if not rule:
            return "No rule found for dataset"
        
        dataset = db.query(PlaygroundDataset).filter(PlaygroundDataset.id == dataset_id).first()
        if not dataset:
            return "Dataset not found"
        
        print(f"[AUTO-PILOT] Processing rules for dataset '{dataset.name}' ({dataset_id})")
        
        # Step 1: Auto-enrich (find missing websites)
        if rule.auto_enrich:
            print(f"[AUTO-PILOT] Step 1: Enriching websites...")
            enrich_playground_websites_task(dataset_id, job_id=None, record_ids=None)
        
        # Step 2: Auto-ping (check all websites)
        if rule.auto_ping:
            print(f"[AUTO-PILOT] Step 2: Pinging websites...")
            records = db.query(PlaygroundRecord).filter(
                PlaygroundRecord.dataset_id == dataset_id,
                PlaygroundRecord.is_deleted == False
            ).all()
            
            for rec in records:
                data = dict(rec.data)
                website = data.get("website")
                if website and not re.search(r"no data|not found|none|unknown", str(website), re.I):
                    data["website_status"] = check_website_status(website)
                    rec.data = data
                    db.add(rec)
            db.commit()
        
        # Step 3: Auto-cleanup (delete records matching exclude rules)
        if rule.exclude_statuses or rule.exclude_no_phone:
            print(f"[AUTO-PILOT] Step 3: Cleaning up...")
            import uuid
            from datetime import datetime
            op_id = str(uuid.uuid4())
            
            records = db.query(PlaygroundRecord).filter(
                PlaygroundRecord.dataset_id == dataset_id,
                PlaygroundRecord.is_deleted == False
            ).all()
            
            deleted = 0
            for rec in records:
                data = rec.data
                should_delete = False
                
                if rule.exclude_no_phone and not data.get("phone"):
                    should_delete = True
                
                if not should_delete and rule.exclude_statuses:
                    status = data.get("website_status")
                    if status in rule.exclude_statuses:
                        should_delete = True
                
                if should_delete:
                    rec.is_deleted = True
                    rec.operation_id = op_id
                    rec.deleted_at = datetime.now()
                    deleted += 1
            
            db.commit()
            print(f"[AUTO-PILOT] Cleaned up {deleted} records")
        
        # Step 4: Auto-transfer to CRM
        if rule.auto_transfer_to_crm:
            print(f"[AUTO-PILOT] Step 4: Transferring to CRM...")
            from app.models.customer import Customer, CustomerStatus
            
            remaining = db.query(PlaygroundRecord).filter(
                PlaygroundRecord.dataset_id == dataset_id,
                PlaygroundRecord.is_deleted == False
            ).all()
            
            transferred = 0
            for rec in remaining:
                data = rec.data
                phone = str(data.get("phone") or "").strip()
                if not phone:
                    continue
                
                existing = db.query(Customer).filter(
                    Customer.workspace_id == dataset.workspace_id,
                    Customer.phone == phone
                ).first()
                if existing:
                    continue
                
                customer = Customer(
                    workspace_id=dataset.workspace_id,
                    name=data.get("name") or data.get("title") or "Unknown",
                    phone=phone,
                    company=data.get("company"),
                    email=data.get("email"),
                    status=CustomerStatus.NOT_REACHED
                )
                db.add(customer)
                transferred += 1
            
            db.commit()
            print(f"[AUTO-PILOT] Transferred {transferred} leads to CRM")
        
        print(f"[AUTO-PILOT] Complete for dataset '{dataset.name}'")
        return "Rules processed successfully"
        
    except Exception as e:
        print(f"[AUTO-PILOT] Error: {str(e)}")
        return f"Error: {str(e)}"
    finally:
        db.close()

@celery_app.task(name="tasks.deliver_webhook")
def deliver_webhook_task(job_id: str, event_type: str):
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job: return
        
        webhooks = db.query(Webhook).filter(
            Webhook.user_id == job.user_id,
            Webhook.is_active == True
        ).all()
        
        # Filter by selected IDs if job has them
        if job.webhook_ids:
            webhooks = [wh for wh in webhooks if wh.id in job.webhook_ids]
        
        for wh in webhooks:
            if event_type in wh.events:
                data = {
                    "job_id": job.id,
                    "status": job.status,
                    "query": job.query,
                    "location": job.location,
                    "results_count": job.results_count,
                    "progress": job.progress
                }
                
                # Include results in job.completed event
                if event_type == "job.completed":
                    results = db.query(JobResult).filter(JobResult.job_id == job_id).all()
                    data["results"] = [r.data for r in results]
                
                # Format for Discord if needed
                payload_data = data
                if wh.provider == "discord":
                    color = 0x5865F2 # Indigo-ish
                    if event_type == "job.completed": color = 0x57F287 # Green
                    elif event_type == "job.failed": color = 0xED4245 # Red
                    
                    payload_data = {
                        "username": "Scrape Engine Notifications",
                        "embeds": [{
                            "title": f"🚀 Event: {event_type}",
                            "description": f"Job **{job.id}** is now **{job.status}**.",
                            "color": color,
                            "fields": [
                                {"name": "Query", "value": job.query, "inline": True},
                                {"name": "Location", "value": job.location, "inline": True},
                                {"name": "Results", "value": str(job.results_count), "inline": True},
                                {"name": "Progress", "value": f"{job.progress}%", "inline": True}
                            ],
                            "timestamp": datetime.utcnow().isoformat()
                        }]
                    }
                
                # Run the async payload sender in the celery worker's sync context
                try:
                    asyncio.run(send_webhook_payload(wh.url, wh.secret, event_type, payload_data))
                except Exception as ex:
                    print(f"Failed to send webhook to {wh.url}: {str(ex)}")
    finally:
        db.close()


@celery_app.task(bind=True, name="tasks.process_scrape_chunk")
def process_scrape_chunk(self, job_id: str, query: str, location: str):
    """Atomic task to scrape a single combination of keyword and location"""
    db = SessionLocal()
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        db.close()
        return
        
    emit_db_event(db, job_id, "info", "SEARCH_START", f"Keywords: {query} | Location: {location}")

    scraper = None
    try:
        def check_control():
            import redis
            from app.core.config import settings
            r = redis.from_url(settings.REDIS_URL, decode_responses=True)
            return r.get(f"job_control:{job_id}")

        def on_result(data):
            shop_id = data.get('shop_id')
            if not shop_id: return
            
            # Use Redis for global deduplication (High performance cross-chunk check)
            import redis
            from app.core.config import settings
            r = redis.from_url(settings.REDIS_URL, decode_responses=True)
            redis_key = f"job_processed:{job_id}"
            
            # SADD returns 1 if added, 0 if duplicate
            if r.sadd(redis_key, shop_id) == 0:
                return
            
            # Set TTL for the deduplication set (24 hours)
            r.expire(redis_key, 86400)

            # Atomic increment in DB to avoid race conditions
            inner_db = SessionLocal()
            try:
                inner_job = inner_db.query(Job).filter(Job.id == job_id).first()
                if inner_job:
                    # Save result
                    result_record = JobResult(job_id=job_id, data=data)
                    inner_db.add(result_record)
                    
                    # Increment count
                    inner_job.results_count += 1
                    
                    # Update progress (0-100)
                    if inner_job.max_shops > 0:
                        new_progress = min(100, int((inner_job.results_count / inner_job.max_shops) * 100))
                    else:
                        # For unlimited, progress is indeterminate, we show it growing up to 99%
                        new_progress = min(99, (inner_job.results_count // 5) + 5)
                    inner_job.progress = new_progress
                    
                    inner_db.commit()
                    emit_db_event(inner_db, job_id, "success", "SHOP_EXTRACTED", f"Extracted: {data.get('name')}")
            finally:
                inner_db.close()

        scraper = YandexScraper(
            emit_event=lambda t, c, m: emit_db_event(db, job_id, t, c, m),
            check_control=check_control,
            on_result=on_result,
            headless=job.config.get("headless", True),
            speed=job.config.get("speed", 5), # Default to high speed
            scroll_attempts=job.config.get("scroll_attempts", 8)
        )
        
        scraper.setup_driver()
        scraper.scrape(
            query, 
            location, 
            job.max_shops, 
            fields=job.config.get("fields")
        )

    except Exception as e:
        emit_db_event(db, job_id, "error", "CHUNK_ERROR", f"Error in {query}/{location}: {str(e)[:100]}")
    finally:
        if scraper:
            scraper.close()
        db.close()

@celery_app.task(bind=True, name="tasks.run_scraper_job")
def run_scraper_job(self, job_id: str):
    db = SessionLocal()
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        db.close()
        return
    
    emit_db_event(db, job_id, "info", "JOB_START", f"Dispatching job sub-tasks...")
    
    job.status = "running"
    db.commit()
    
    import itertools
    queries = [q.strip() for q in job.query.split(',') if q.strip()]
    locations = [l.strip() for l in job.location.split(',') if l.strip()]
    search_combinations = list(itertools.product(queries, locations))
    
    emit_db_event(db, job_id, "info", "SEARCH_PLAN", f"Slitting into {len(search_combinations)} sub-task(s)")

    # Dispatch tasks in parallel
    for q, loc in search_combinations:
        process_scrape_chunk.delay(job_id, q, loc)

    # Note: We don't mark as 'completed' here because sub-tasks are async.
    # In a full production system, we'd use a Chord or Group and a callback.
    # For now, we'll let progress reach 100% naturally.
    db.close()

@celery_app.task(name="tasks.enrich_playground_websites")
def enrich_playground_websites_task(dataset_id: str, job_id: str = None, record_ids: list = None):
    db = SessionLocal()
    from app.models.playground import PlaygroundRecord
    from app.scraper.yandex import YandexScraper
    
    try:
        if job_id:
            emit_db_event(db, job_id, "info", "ENRICH_START", f"Starting SUPER FAST threaded discovery for dataset {dataset_id}")
            
        # Find records that are NOT deleted
        query = db.query(PlaygroundRecord).filter(
            PlaygroundRecord.dataset_id == dataset_id,
            PlaygroundRecord.is_deleted == False
        )
        
        if record_ids:
            query = query.filter(PlaygroundRecord.id.in_(record_ids))
            
        records = query.all()
        
        if record_ids:
            to_process = records
        else:
            to_process = [
                r for r in records 
                if not r.data.get("website") or 
                str(r.data.get("website")).lower() in ["not found", "none", "", "n/a", "no data"]
            ]

        if not to_process:
            if job_id:
                emit_db_event(db, job_id, "success", "JOB_COMPLETE", "No eligible records found to enrich", progress=100)
            return f"No records to process for dataset {dataset_id}"
            
        total_to_process = len(to_process)
        if job_id:
            emit_db_event(db, job_id, "info", "ENRICH_PLAN", f"Found {total_to_process} records. Launching parallel discovery workers...")

        # Parallel logic: split into chunks
        # Use 5 threads by default, but don't exceed the number of records
        num_threads = min(5, total_to_process)
        if num_threads < 1: num_threads = 1
        
        chunk_size = math.ceil(total_to_process / num_threads)
        chunks = [to_process[i:i + chunk_size] for i in range(0, total_to_process, chunk_size)]
        
        def process_chunk(chunk_records, thread_idx):
            thread_db = SessionLocal()
            found_in_thread = 0
            scraper = None
            try:
                # Dedicated browser per thread
                scraper = YandexScraper(
                    emit_event=lambda t, c, m: emit_db_event(thread_db, job_id, t, c, m) if job_id else None,
                    headless=True
                )
                
                for i, record in enumerate(chunk_records):
                    # Refresh record in this thread's session
                    rec = thread_db.query(PlaygroundRecord).filter(PlaygroundRecord.id == record.id).first()
                    if not rec: continue
                    
                    data = dict(rec.data)
                    name = data.get("name") or data.get("title")
                    existing_website = data.get("website")
                    
                    import re
                    is_placeholder = not existing_website or bool(re.search(r"no data|not found|none|unknown|yandex|ya\.ru", str(existing_website), re.I))
                    
                    if not is_placeholder:
                        # Already has a website, just ping it
                        if job_id:
                            emit_db_event(thread_db, job_id, "info", "PINGING", f"Pinging existing site for {name}...")
                        data["website_status"] = check_website_status(existing_website)
                    else:
                        # Missing or placeholder, run discovery
                        discovered, is_closed = scraper.discover_website_via_google(
                            name=name,
                            address=data.get("address"),
                            use_tabs=False
                        )
                        
                        if is_closed:
                            data["is_closed"] = True
                            if job_id:
                                emit_db_event(thread_db, job_id, "warning", "CLOSED", f"{name} is PERMANENTLY CLOSED")
                        
                        if discovered:
                            data["website"] = discovered
                            # Quick ping check
                            data["website_status"] = check_website_status(discovered)
                            found_in_thread += 1
                            if job_id:
                                status_msg = "WORKING" if data["website_status"] == "online" else "NOT REACHABLE"
                                emit_db_event(thread_db, job_id, "success", "FOUND_SITE", f"Found: {discovered} ({status_msg})")
                        else:
                            if not is_closed:
                                data["website"] = "Not Found"
                                if job_id:
                                    emit_db_event(thread_db, job_id, "warning", "NOT_FOUND", f"No website found for {name}")
                    
                    rec.data = data
                    thread_db.add(rec)
                    
                    # Update global job progress
                    if job_id:
                        job = thread_db.query(Job).filter(Job.id == job_id).first()
                        if job:
                            job.results_count += 1
                            job.progress = min(99, int((job.results_count / total_to_process) * 100))
                    
                    thread_db.commit()
                    
                    # Moderate delay to be ethical but fast
                    time.sleep(random.uniform(1.0, 2.0))
                    
            except Exception as e:
                if job_id:
                    emit_db_event(thread_db, job_id, "error", "WORKER_ERROR", f"Worker {thread_idx} failed: {str(e)}")
            finally:
                if scraper: scraper.close()
                thread_db.close()
            return found_in_thread

        # Run chunks in parallel
        found_total = 0
        with ThreadPoolExecutor(max_workers=num_threads) as executor:
            futures = [executor.submit(process_chunk, chunks[i], i+1) for i in range(len(chunks))]
            for future in futures:
                try:
                    found_total += future.result()
                except Exception as e:
                    print(f"Thread execution error: {e}")

        if job_id:
            emit_db_event(db, job_id, "success", "JOB_COMPLETE", f"Enrichment complete. Found {found_total} websites.", progress=100)
        return f"Enrichment complete for dataset {dataset_id}. Found {found_total} new websites across {num_threads} threads."
        
    except Exception as e:
        if job_id:
            emit_db_event(db, job_id, "error", "JOB_FAILED", f"Enrichment failed: {str(e)}")
        return f"Enrichment task failed: {str(e)}"
    finally:
        db.close()
