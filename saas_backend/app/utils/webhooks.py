import hmac
import hashlib
import json
import httpx
from datetime import datetime
from typing import Any, Dict
from app.core.config import settings

async def send_webhook_payload(url: str, secret: str, event_type: str, data: Dict[str, Any]):
    """
    Sends a signed webhook payload to the specified URL.
    """
    payload = {
        "event": event_type,
        "created_at": datetime.utcnow().isoformat(),
        "data": data
    }
    
    # Use sort_keys=True for consistent signature across different python versions/platforms
    payload_json = json.dumps(payload, sort_keys=True)
    signature = hmac.new(
        secret.encode(),
        payload_json.encode(),
        hashlib.sha256
    ).hexdigest()
    
    headers = {
        "Content-Type": "application/json",
        "X-Predictive-Signature": signature,
        "User-Agent": "Predictive-Scrape-Webhooks/1.0"
    }
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(url, content=payload_json, headers=headers)
            if response.status_code >= 400:
                print(f"Webhook delivery return error {response.status_code} for {url}")
            return response.status_code
    except Exception as e:
        print(f"Webhook delivery failed for {url}: {str(e)}")
        return None
