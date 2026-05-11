import requests
import json
import time
import threading
from fastapi import FastAPI, Request, Header
import uvicorn
import secrets
import hmac
import hashlib

BASE_URL = "http://localhost:8001/api/v1"
RECEIVER_PORT = 9000
RECEIVER_URL = f"http://host.docker.internal:{RECEIVER_PORT}/webhook" # Accessible from docker

app = FastAPI()
received_events = []
signature_results = []
current_webhook_secret = ""

@app.post("/webhook")
async def webhook_receiver(request: Request, x_predictive_signature: str = Header(None)):
    body = await request.body()
    # Log the raw body length for debugging
    print(f"\n[Receiver] Received {len(body)} bytes")
    
    payload = json.loads(body)
    event_type = payload.get('event')
    print(f"[Receiver] Event: {event_type}")
    
    if current_webhook_secret:
        # Check signature against raw body
        expected_signature = hmac.new(
            current_webhook_secret.encode(),
            body,
            hashlib.sha256
        ).hexdigest()
        
        if expected_signature == x_predictive_signature:
            print(f"[Receiver] Signature VALID")
            signature_results.append(True)
        else:
            print(f"[Receiver] Signature INVALID! Expected: {expected_signature}, Got: {x_predictive_signature}")
            signature_results.append(False)
    
    # Store event
    received_events.append(payload)
    return {"status": "ok"}

def run_receiver():
    uvicorn.run(app, host="0.0.0.0", port=RECEIVER_PORT, log_level="error")

def test_webhooks():
    # 1. Login
    print("--- Login ---")
    login_data = {"username": "test@example.com", "password": "testpassword"}
    response = requests.post(f"{BASE_URL}/auth/login/access-token", data=login_data)
    if response.status_code != 200:
        print("Login failed, trying to register...")
        user_data = {"email": "test@example.com", "password": "testpassword", "full_name": "Test User"}
        requests.post(f"{BASE_URL}/auth/register", json=user_data)
        response = requests.post(f"{BASE_URL}/auth/login/access-token", data=login_data)
    
    if response.status_code != 200:
         print(f"Login failed: {response.text}")
         return
         
    token = response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Cleanup
    print("--- Cleaning up old webhooks ---")
    whs = requests.get(f"{BASE_URL}/webhooks/", headers=headers).json()
    for wh in whs:
        requests.delete(f"{BASE_URL}/webhooks/{wh['id']}", headers=headers)

    # 3. Create Webhook (with job.running)
    print(f"--- Creating Webhook subscribing to all events ---")
    webhook_data = {
        "url": RECEIVER_URL,
        "events": ["job.created", "job.running", "job.completed", "job.failed"],
        "is_active": True
    }
    response = requests.post(f"{BASE_URL}/webhooks/", json=webhook_data, headers=headers)
    webhook = response.json()
    global current_webhook_secret
    current_webhook_secret = webhook['secret']
    print(f"Webhook created! ID: {webhook['id']}")

    # 4. Trigger Job
    print("\n--- Triggering Scraper Job ---")
    job_data = {
        "query": "coffee",
        "location": "Paris",
        "max_shops": 2
    }
    response = requests.post(f"{BASE_URL}/jobs/", json=job_data, headers=headers)
    job_id = response.json()["id"]
    print(f"Job triggered! ID: {job_id}")

    # 5. Wait for events
    print("\nWaiting for webhooks flow...")
    start_time = time.time()
    timeout = 90 # Extended timeout for scraping
    
    found_running = False
    found_completed = False
    found_created = False
    
    while time.time() - start_time < timeout:
        event_types = [e['event'] for e in received_events]
        
        if "job.created" in event_types and not found_created:
            print("Detected 'job.created'")
            found_created = True
        
        if "job.running" in event_types and not found_running:
            print("Detected 'job.running'")
            found_running = True
            
        if "job.completed" in event_types:
            print("Detected 'job.completed'")
            found_completed = True
            break
            
        time.sleep(2)
    
    # Analyze Results
    print("\n--- Final Analysis ---")
    if not found_created: print("FAILED: 'job.created' missing")
    if not found_running: print("FAILED: 'job.running' missing")
    if not found_completed: print("FAILED: 'job.completed' missing")
    
    if found_completed:
        comp_event = next(e for e in received_events if e['event'] == "job.completed")
        results = comp_event['data'].get('results')
        if results is not None:
            print(f"SUCCESS: 'job.completed' contains {len(results)} results")
        else:
            print("FAILED: 'job.completed' missing results data")
            
    if all(signature_results) and len(signature_results) >= (3 if found_completed else 1):
        print("SUCCESS: All signatures verified")
    else:
        print(f"FAILED: Signature issues (verified {len(signature_results)} signatures)")

    if found_created and found_running and found_completed and all(signature_results):
        print("\n*** ALL WEBHOOK FEATURES VERIFIED SUCCESSFULLY ***")
    else:
        print("\n*** VERIFICATION FAILED ***")

if __name__ == "__main__":
    receiver_thread = threading.Thread(target=run_receiver, daemon=True)
    receiver_thread.start()
    time.sleep(2)
    test_webhooks()
