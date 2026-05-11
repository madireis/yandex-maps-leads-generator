import json
import os
from datetime import datetime

class CRMManager:
    def __init__(self, db_path="customers.json"):
        self.db_path = db_path
        self.customers = self.load_db()

    def load_db(self):
        if os.path.exists(self.db_path):
            try:
                with open(self.db_path, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except:
                return []
        return []

    def save_db(self):
        with open(self.db_path, 'w', encoding='utf-8') as f:
            json.dump(self.customers, f, indent=4, ensure_ascii=False)

    def add_customer(self, data):
        # Prevent duplicates by phone
        phone = data.get('phone')
        if not phone or phone == 'no data':
            return False
            
        for cust in self.customers:
            if cust.get('phone') == phone:
                return False
        
        customer = {
            "name": data.get('name'),
            "phone": phone,
            "address": data.get('address'),
            "website": data.get('website'),
            "status": "New", # New, Contacted, Interested, Sold, Rejected
            "last_contact": "Never",
            "notes": "",
            "added_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }
        self.customers.append(customer)
        self.save_db()
        return True

    def update_status(self, phone, status):
        for cust in self.customers:
            if cust.get('phone') == phone:
                cust['status'] = status
                cust['last_contact'] = datetime.now().strftime("%Y-%m-%d %H:%M")
                self.save_db()
                return True
        return False

    def get_stats(self):
        total = len(self.customers)
        contacted = len([c for c in self.customers if c['status'] != "New"])
        sold = len([c for c in self.customers if c['status'] == "Sold"])
        conversion = (sold / total * 100) if total > 0 else 0
        return total, contacted, conversion
