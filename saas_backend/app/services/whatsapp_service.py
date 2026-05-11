import threading
import time
from typing import List, Dict
from app.models.whatsapp import WhatsAppCampaign, WhatsAppCampaignLog
from app.core.database import SessionLocal
from app.services.customer_service import list_customers
from app.whatsapp_integration import WhatsAppIntegrator
import uuid
import datetime

class WhatsAppService:
    def __init__(self):
        self.integrator = WhatsAppIntegrator()
        self.active_threads = {}

    def _run_campaign(self, campaign_id: str, contacts: List[Dict], message: str, mode: str, image_path: str = None, delay: int = 30):
        db = SessionLocal()
        try:
            campaign = db.query(WhatsAppCampaign).filter(WhatsAppCampaign.id == campaign_id).first()
            if not campaign:
                return
            campaign.status = "running"
            db.commit()
            for i, contact in enumerate(contacts):
                phone = contact.get('phone')
                name = contact.get('name')
                log_entry = WhatsAppCampaignLog(
                    campaign_id=campaign_id,
                    customer_name=name,
                    phone_number=phone,
                    status="pending"
                )
                db.add(log_entry)
                db.commit()
                db.refresh(log_entry)
                try:
                    if mode.upper() == "MANUAL":
                        success = self.integrator.run_manual_send(phone, message, image_path)
                    else:
                        success = self.integrator.run_pywhatkit_send(phone, message, image_path)
                    
                    if success:
                        log_entry.status = "reached"
                        # Also update the customer status in CRM if they exist
                        from app.models.customer import Customer, CustomerStatus
                        customer = db.query(Customer).filter(
                            Customer.workspace_id == campaign.workspace_id,
                            Customer.phone == phone
                        ).first()
                        if customer:
                            customer.status = CustomerStatus.REACHED
                    else:
                        log_entry.status = "didnt_reach"
                except Exception as e:
                    log_entry.status = "couldnt_reach"
                    log_entry.error_message = str(e)
                db.commit()
                if i < len(contacts) - 1:
                    time.sleep(delay)
            campaign.status = "completed"
            db.commit()
        finally:
            db.close()
        # clean up thread record
        self.active_threads.pop(campaign_id, None)

    def start_campaign(self, name: str, mode: str, message: str, contacts: List[Dict], workspace_id: str, image_path: str = None, delay: int = 30):
        db = SessionLocal()
        campaign = WhatsAppCampaign(
            id=str(uuid.uuid4()),
            workspace_id=workspace_id,
            name=name,
            mode=mode.lower(),
            message_template=message,
            status="pending"
        )
        db.add(campaign)
        db.commit()
        db.refresh(campaign)
        db.close()
        thread = threading.Thread(target=self._run_campaign, args=(campaign.id, contacts, message, mode, image_path, delay), daemon=True)
        self.active_threads[campaign.id] = thread
        thread.start()
        return campaign.id

    def get_logs(self, campaign_id: str) -> List[Dict]:
        db = SessionLocal()
        logs = db.query(WhatsAppCampaignLog).filter(WhatsAppCampaignLog.campaign_id == campaign_id).all()
        result = []
        for log in logs:
            result.append({
                "id": log.id,
                "customer_name": log.customer_name,
                "phone_number": log.phone_number,
                "status": log.status,
                "error_message": log.error_message,
                "created_at": log.created_at.isoformat()
            })
        db.close()
        return result
