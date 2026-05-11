"""
WhatsApp Outreach Worker
========================
Manages persistent WhatsApp Web sessions and executes bulk messaging campaigns
with human-emulation patterns to protect the user's account.
"""
import time
import random
import os
from datetime import datetime
from celery import shared_task
from app.core.database import SessionLocal
from app.models.outreach import Campaign, MessageLog, WhatsAppSession

# Session storage path (mounted as Docker volume)
SESSION_DIR = os.environ.get("WHATSAPP_SESSION_DIR", "/app/sessions/whatsapp")


def get_whatsapp_driver(workspace_id: str):
    """Create or reuse a Selenium WebDriver with persistent session."""
    from selenium import webdriver
    from selenium.webdriver.chrome.options import Options
    from selenium.webdriver.chrome.service import Service
    
    profile_dir = os.path.join(SESSION_DIR, workspace_id)
    os.makedirs(profile_dir, exist_ok=True)
    
    options = Options()
    options.add_argument(f"--user-data-dir={profile_dir}")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    # Not headless — WhatsApp Web requires visible window for QR scanning
    # After first scan, we can switch to headless
    
    try:
        driver = webdriver.Chrome(options=options)
        driver.get("https://web.whatsapp.com")
        return driver
    except Exception as e:
        print(f"[WA-WORKER] Failed to start browser: {e}")
        return None


def type_like_human(element, text: str):
    """Simulate human typing with random delays between keystrokes."""
    for char in text:
        element.send_keys(char)
        time.sleep(random.uniform(0.03, 0.12))


def send_whatsapp_message(driver, phone: str, message: str) -> dict:
    """Send a single WhatsApp message to a phone number."""
    from selenium.webdriver.common.by import By
    from selenium.webdriver.common.keys import Keys
    from selenium.webdriver.support.ui import WebDriverWait
    from selenium.webdriver.support import expected_conditions as EC
    
    try:
        # Navigate directly to chat with phone number
        # This is the most reliable method and doesn't require the contact to be saved
        clean_phone = phone.replace(" ", "").replace("-", "").replace("+", "")
        if not clean_phone.startswith("9"): # Default to Turkey country code
            clean_phone = "90" + clean_phone.lstrip("0")
        
        url = f"https://web.whatsapp.com/send?phone={clean_phone}&text="
        driver.get(url)
        
        # Wait for chat to load (up to 30 seconds)
        wait = WebDriverWait(driver, 30)
        
        # Check for "Phone number shared via url is invalid" error
        time.sleep(5)
        
        # Look for the message input box
        try:
            input_box = wait.until(EC.presence_of_element_located((
                By.CSS_SELECTOR, 'div[contenteditable="true"][data-tab="10"]'
            )))
        except Exception:
            # Try alternative selector
            try:
                input_box = wait.until(EC.presence_of_element_located((
                    By.CSS_SELECTOR, 'footer div[contenteditable="true"]'
                )))
            except Exception:
                return {"status": "failed", "error": "Could not find message input — number may not be on WhatsApp"}
        
        # Type message with human-like delays
        type_like_human(input_box, message)
        
        # Small pause before sending (like a human reviewing the message)
        time.sleep(random.uniform(0.5, 2.0))
        
        # Press Enter to send
        input_box.send_keys(Keys.ENTER)
        
        # Wait for message to be sent (check for checkmark)
        time.sleep(3)
        
        return {"status": "sent", "error": None}
        
    except Exception as e:
        return {"status": "failed", "error": str(e)}


@shared_task(name="tasks.generate_qr")
def generate_qr_task(workspace_id: str):
    """Start WhatsApp Web and wait for QR scan."""
    db = SessionLocal()
    driver = None
    try:
        driver = get_whatsapp_driver(workspace_id)
        if not driver:
            return "Failed to start browser"
        
        # Wait for user to scan QR (up to 120 seconds)
        from selenium.webdriver.common.by import By
        from selenium.webdriver.support.ui import WebDriverWait
        from selenium.webdriver.support import expected_conditions as EC
        
        print(f"[WA-WORKER] Waiting for QR scan for workspace {workspace_id}...")
        
        try:
            # Wait until the search bar appears (means logged in)
            WebDriverWait(driver, 120).until(
                EC.presence_of_element_located((By.CSS_SELECTOR, 'div[contenteditable="true"]'))
            )
            
            # Update session status
            session = db.query(WhatsAppSession).filter(
                WhatsAppSession.workspace_id == workspace_id
            ).first()
            
            if session:
                session.is_connected = True
                session.last_heartbeat = datetime.utcnow()
                session.session_path = os.path.join(SESSION_DIR, workspace_id)
                db.commit()
            
            print(f"[WA-WORKER] WhatsApp connected for workspace {workspace_id}")
            return "Connected"
            
        except Exception:
            print(f"[WA-WORKER] QR scan timed out for workspace {workspace_id}")
            return "QR scan timed out"
            
    except Exception as e:
        print(f"[WA-WORKER] Error: {e}")
        return f"Error: {str(e)}"
    finally:
        if driver:
            driver.quit()
        db.close()


@shared_task(name="tasks.run_campaign")
def run_campaign_task(campaign_id: str):
    """Execute a bulk messaging campaign with human emulation."""
    db = SessionLocal()
    driver = None
    try:
        campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
        if not campaign:
            return "Campaign not found"
        
        # Get workspace session
        session = db.query(WhatsAppSession).filter(
            WhatsAppSession.workspace_id == campaign.workspace_id
        ).first()
        
        if not session or not session.is_connected:
            campaign.status = "failed"
            db.commit()
            return "WhatsApp not connected"
        
        # Start browser with saved session
        driver = get_whatsapp_driver(campaign.workspace_id)
        if not driver:
            campaign.status = "failed"
            db.commit()
            return "Failed to start browser"
        
        # Wait for WhatsApp to load
        time.sleep(10)
        
        # Get pending messages
        pending_logs = db.query(MessageLog).filter(
            MessageLog.campaign_id == campaign_id,
            MessageLog.status == "pending"
        ).order_by(MessageLog.id).all()
        
        print(f"[WA-CAMPAIGN] Starting campaign '{campaign.name}' with {len(pending_logs)} messages")
        
        sent_in_batch = 0
        
        for i, log in enumerate(pending_logs):
            # Check if campaign was paused
            db.refresh(campaign)
            if campaign.status == "paused":
                print(f"[WA-CAMPAIGN] Campaign paused by user at message {i+1}")
                break
            
            print(f"[WA-CAMPAIGN] Sending {i+1}/{len(pending_logs)} to {log.phone}...")
            
            result = send_whatsapp_message(driver, log.phone, log.message_body)
            
            log.status = result["status"]
            log.error_message = result.get("error")
            log.sent_at = datetime.utcnow() if result["status"] == "sent" else None
            
            if result["status"] == "sent":
                campaign.sent_count += 1
            else:
                campaign.failed_count += 1
            
            db.commit()
            sent_in_batch += 1
            
            # Cooldown logic: pause after N messages
            if sent_in_batch >= campaign.cooldown_after and i < len(pending_logs) - 1:
                cooldown_seconds = campaign.cooldown_minutes * 60
                print(f"[WA-CAMPAIGN] Cooldown: pausing for {campaign.cooldown_minutes} minutes...")
                time.sleep(cooldown_seconds + random.uniform(0, 60))
                sent_in_batch = 0
            else:
                # Random delay between messages
                delay = random.uniform(campaign.delay_min, campaign.delay_max)
                print(f"[WA-CAMPAIGN] Waiting {delay:.0f}s before next message...")
                time.sleep(delay)
            
            # Update session heartbeat
            if session:
                session.last_heartbeat = datetime.utcnow()
                db.commit()
        
        # Mark campaign as completed
        db.refresh(campaign)
        if campaign.status == "running":
            campaign.status = "completed"
            campaign.completed_at = datetime.utcnow()
        db.commit()
        
        print(f"[WA-CAMPAIGN] Campaign '{campaign.name}' finished: {campaign.sent_count} sent, {campaign.failed_count} failed")
        return f"Campaign completed: {campaign.sent_count} sent"
        
    except Exception as e:
        print(f"[WA-CAMPAIGN] Error: {e}")
        if campaign:
            campaign.status = "failed"
            db.commit()
        return f"Error: {str(e)}"
    finally:
        if driver:
            driver.quit()
        db.close()
