from sqlalchemy import text
import sys
import os

# Add /app to sys.path to find 'app' module
sys.path.append("/app")

from app.core.database import engine

def migrate():
    with engine.connect() as conn:
        print("Starting migration...")
        # Existing migrations
        conn.execute(text('ALTER TABLE jobs ADD COLUMN IF NOT EXISTS results_count INTEGER DEFAULT 0'))
        conn.execute(text('ALTER TABLE jobs ADD COLUMN IF NOT EXISTS progress INTEGER DEFAULT 0'))
        conn.execute(text('ALTER TABLE jobs ADD COLUMN IF NOT EXISTS webhook_ids JSON'))
        conn.execute(text('ALTER TABLE webhooks ADD COLUMN IF NOT EXISTS provider TEXT DEFAULT \'generic\''))
        conn.execute(text("UPDATE jobs SET webhook_ids = '[]' WHERE webhook_ids IS NULL"))
        conn.execute(text("UPDATE webhooks SET provider = 'generic' WHERE provider IS NULL"))
        # New tables
        conn.execute(text('CREATE TABLE IF NOT EXISTS customers (id VARCHAR PRIMARY KEY, workspace_id VARCHAR, name VARCHAR NOT NULL, phone VARCHAR NOT NULL UNIQUE, email VARCHAR, company VARCHAR, status VARCHAR DEFAULT \'not_reached\', notes TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP)'))
        conn.execute(text('CREATE TABLE IF NOT EXISTS whatsapp_campaigns (id VARCHAR PRIMARY KEY, workspace_id VARCHAR, name VARCHAR DEFAULT \'Untitled Campaign\', status VARCHAR DEFAULT \'pending\', mode VARCHAR DEFAULT \'manual\', message_template VARCHAR, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)'))
        conn.execute(text('CREATE TABLE IF NOT EXISTS whatsapp_campaign_logs (id SERIAL PRIMARY KEY, campaign_id VARCHAR, customer_name VARCHAR, phone_number VARCHAR NOT NULL, status VARCHAR DEFAULT \'pending\', error_message VARCHAR, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)'))
        conn.execute(text('ALTER TABLE playground_records ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE'))
        conn.execute(text('ALTER TABLE playground_records ADD COLUMN IF NOT EXISTS operation_id VARCHAR'))
        conn.execute(text('ALTER TABLE playground_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP'))
        conn.commit()
        print("Schema updated successfully with new tables and undo support")

if __name__ == "__main__":
    migrate()
