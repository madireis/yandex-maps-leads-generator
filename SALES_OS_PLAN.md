# Predictive Scrape: Sales OS - Implementation Plan

## Overview
Transform the scraper into a full Sales OS with automated data cleaning, bulk WhatsApp outreach, and a polished premium UI.

---

## Phase 1: Automation & Rules Engine

### Database: `DatasetRule` Table
| Field | Type | Description |
|---|---|---|
| `id` | UUID | Primary Key |
| `dataset_id` | UUID FK | Links to `PlaygroundDataset` (unique, 1:1) |
| `auto_enrich` | Boolean | Auto-discover websites on new records |
| `auto_ping` | Boolean | Auto-check website availability |
| `exclude_statuses` | JSON | Statuses to auto-delete (e.g. `["offline","timeout"]`) |
| `exclude_no_phone` | Boolean | Auto-remove records without phone |
| `auto_transfer` | Boolean | Auto-move verified leads to CRM |

### Logic Flow
1. Post-transfer hook in `transfer_to_playground` checks for dataset rule
2. Celery chain: `enrich → ping → cleanup → crm_transfer`
3. Record locking to prevent race conditions with manual edits

### Files
- `saas_backend/app/models/playground.py` — Add `DatasetRule` model ✅ (already done)
- `saas_backend/app/api/routes_playground.py` — Add rule CRUD endpoints ✅ (partially done)
- `saas_backend/app/workers/tasks.py` — Add `process_dataset_rules_task` chain

---

## Phase 2: WhatsApp Outreach Engine

### Architecture
- Dedicated Celery worker on `outreach` queue
- Persistent Selenium session in Docker volume (`/app/sessions/whatsapp`)
- QR code extracted as Base64, streamed to frontend

### QR Sync Flow
1. User clicks "Sync WhatsApp" → API spawns browser
2. QR extracted from DOM → sent to frontend as base64
3. User scans → session saved to Docker volume
4. Heartbeat every 60s confirms session is alive

### Campaign Runner (Human Emulation)
- Random delay: 60–150s between messages
- Typing simulation: 50–150ms per character
- Cooldown: pause 10–15 min every 20 messages
- Dynamic tags: `{name}`, `{website}`, `{rating}`, `{phone}`

### Template Manager
- CRUD for message templates with tag support
- Preview with sample data before sending
- Image attachment support

### Files
- `saas_backend/app/models/outreach.py` — `Campaign`, `MessageTemplate`, `MessageLog` models
- `saas_backend/app/api/routes_outreach.py` — Campaign & template endpoints
- `saas_backend/app/workers/whatsapp_worker.py` — Session manager + message sender

---

## Phase 3: Frontend & UI Polish

### New Pages
- `CommunicationsPage.tsx` — WhatsApp sync, template editor, campaign tracker
- `AnalyticsTab.tsx` — Data health + campaign stats visualization

### UI Refinements
- Standardize spacing on 8px grid
- Remove empty/placeholder navigation items
- Tighten card padding and consistent border radii
- Add micro-animations for background task feedback
- Simplify sidebar to: **Scrape → Clean → Reach**

### Files
- `predictive-scrape/src/pages/dashboard/CommunicationsPage.tsx`
- `predictive-scrape/src/components/dashboard/AnalyticsTab.tsx`
- `predictive-scrape/src/pages/dashboard/PlaygroundPage.tsx` — Add rule editor modal
- `predictive-scrape/src/index.css` — Global spacing pass
- Sidebar/navigation components — Cleanup

---

## Decision Log

| Decision | Alternatives | Why |
|---|---|---|
| Dataset-specific rules | Global auto-pilot | More control per use case |
| Self-hosted WhatsApp | Twilio/API gateway | No monthly costs, full control |
| QR-code auth | Phone number API | Simpler, no Meta approval needed |
| Bulk campaigns | Semi-auto (1-by-1) | Faster outreach at scale |
| Human emulation delays | Fixed intervals | Safer against WhatsApp bans |
| Template tags | Plain text only | Personalization improves conversion |
