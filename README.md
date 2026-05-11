<div align="center">

# 🗺️ Maps Leads Generator

### Open-Source Lead Generation Engine for Maps Data

[![License: MIT](https://img.shields.io/badge/License-MIT-f1c40f.svg)](https://opensource.org/licenses/MIT)
[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=flat&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)](https://www.docker.com/)
[![Selenium](https://img.shields.io/badge/Selenium-43B02A?style=flat&logo=selenium&logoColor=white)](https://www.selenium.dev/)
[![Celery](https://img.shields.io/badge/Celery-37814A?style=flat&logo=celery&logoColor=white)](https://docs.celeryq.dev/)

**Extract business listings from maps → Enrich with verified websites → Clean & qualify → Outreach at scale**

[Getting Started](#-getting-started) · [Features](#-features) · [Architecture](#️-architecture) · [Roadmap](#-roadmap) · [Contributing](#-contributing)

</div>

---

## 🤔 What is Maps Leads Generator?

**Maps Leads Generator** is a full-stack, self-hosted SaaS platform that turns raw **maps business data** into a qualified **sales pipeline**. It automates the entire lead generation workflow — from scraping business listings off Yandex Maps, to discovering missing websites via Google Knowledge Panel, to bulk WhatsApp outreach with human-emulation delays.

Whether you're a **sales team**, a **marketing agency**, or a **solo entrepreneur**, this tool replaces manual prospecting with an industrial-grade, automated pipeline.

### Who is this for?
- 🏢 **Sales Teams** — Generate verified B2B leads from any city or niche.
- 🏪 **Local Agencies** — Prospect local businesses at scale for your services.
- 🧑‍💻 **Freelancers** — Build your own high-quality lead lists to land more clients.
- 📊 **Data Teams** — Collect structured business data for market research.
- 🚀 **Indie Hackers** — Self-host your own lead gen engine, no monthly SaaS fees.

---

## ✨ Features

### 🕵️ Precision Scraping Engine
- High-velocity **Yandex Maps data extraction** with configurable speed profiles (1–5).
- Extracts **name, address, phone, website, rating, reviews, hours, category, and social media links**.
- Automated **deduplication** via Redis sets across parallel scraping workers.
- Real-time **job progress tracking** with live event streams.

### 🌐 Deep Website Enrichment
- Automated discovery of **missing business websites** via Google Knowledge Panel scraping.
- Multi-threaded enrichment with **5 parallel browser workers** for maximum throughput.
- **Website health check** (ping) with status classification: `online`, `offline`, `timeout`, `error_4xx`.
- Detection of **permanently closed** businesses during enrichment.

### ⚙️ Auto-Pilot Rules Engine
- Per-dataset automation rules: **auto-enrich**, **auto-ping**, **auto-cleanup**, **auto-transfer to CRM**.
- Configurable exclusion filters (remove records with specific statuses or missing phone numbers).
- Background processing via **Celery task chains**.

### 📱 WhatsApp Outreach (Phase 2)
- Self-hosted WhatsApp session with **QR code sync** via browser automation.
- **Human-emulation delays**: random typing speed, cooldown pauses, and randomized intervals.
- **Template engine** with dynamic tags: `{name}`, `{website}`, `{rating}`, `{phone}`.
- Campaign tracking with delivery logs.

### 🖥️ Premium Dashboard
- Sleek, dark-themed **glassmorphic UI** built with React, Tailwind CSS, and Shadcn/UI.
- **Workspace-based multi-tenancy** — isolate data per team or project.
- Real-time **job monitoring** with live event feeds and progress bars.
- **Playground** system for data cleaning, filtering, and bulk operations.
- **CRM module** with lead status tracking and pipeline management.
- **Webhook integrations** with Discord and custom endpoint support.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    predictive-scrape (Frontend)              │
│              React · Vite · Tailwind · Shadcn/UI             │
│           TanStack Query · Framer Motion · Recharts          │
└──────────────────────────┬──────────────────────────────────┘
                           │ REST API
┌──────────────────────────▼──────────────────────────────────┐
│                     saas_backend (API Server)                │
│              FastAPI · SQLAlchemy · Pydantic v2               │
│           JWT Auth · Workspaces · Webhooks · CRM             │
└───────┬──────────────────┬──────────────────┬───────────────┘
        │                  │                  │
   ┌────▼────┐       ┌─────▼─────┐      ┌────▼────┐
   │ Postgres │       │   Redis   │      │ Celery  │
   │   (DB)   │       │  (Cache)  │      │ Workers │
   └──────────┘       └───────────┘      └────┬────┘
                                              │
                                    ┌─────────▼─────────┐
                                    │  Selenium Browsers │
                                    │  (Scraping Fleet)  │
                                    └───────────────────┘
```

### Directory Structure
```
maps-leads-generator/
├── predictive-scrape/       # React frontend (Vite + Tailwind + Shadcn)
│   ├── src/
│   │   ├── pages/           # Dashboard, Playground, CRM, Jobs
│   │   ├── components/      # Reusable UI components
│   │   ├── contexts/        # Auth, Workspace, Theme providers
│   │   ├── hooks/           # Custom React hooks
│   │   └── lib/             # API client, utilities
│   └── ...
├── saas_backend/            # FastAPI backend
│   ├── app/
│   │   ├── api/             # REST API routes
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   ├── scraper/         # Selenium-based scraping engine
│   │   ├── workers/         # Celery tasks (scrape, enrich, webhook)
│   │   ├── services/        # Business logic layer
│   │   └── core/            # Config, database, auth
│   └── ...
├── legacy/                  # Archived standalone scripts
├── docker-compose.yml       # Container orchestration
├── SALES_OS_PLAN.md         # Detailed implementation roadmap
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
| Tool | Version | Purpose |
|------|---------|---------|
| Docker & Docker Compose | Latest | Container orchestration |
| Python | 3.10+ | Backend development |
| Node.js / Bun | 18+ / Latest | Frontend development |
| Chrome | Latest | Selenium browser automation |

### Quick Start (Docker)
```bash
# Clone the repository
git clone https://github.com/yourusername/maps-leads-generator.git
cd maps-leads-generator

# Launch the full stack
docker-compose up --build
```

### Local Development

**Backend:**
```bash
cd saas_backend
pip install -r requirements.txt

# Start the API server
uvicorn main:app --reload --port 8000
```

**Frontend:**
```bash
cd predictive-scrape
bun install   # or: npm install
bun dev       # or: npm run dev
```

**Workers (Celery):**
```bash
cd saas_backend
celery -A app.workers.celery_app worker --loglevel=info
```

---

## 📅 Roadmap

### ✅ Phase 1: Core Scraping & Enrichment
- [x] Yandex Maps scraping engine with Selenium
- [x] Multi-keyword, multi-location parallel job dispatch
- [x] Redis-backed global deduplication
- [x] Google Knowledge Panel website discovery
- [x] Multi-threaded enrichment (5 parallel browsers)
- [x] Website health checking (ping)
- [x] Permanently closed business detection
- [x] Dataset rules engine (Auto-Pilot)
- [x] Webhook delivery (Discord + custom endpoints)
- [x] Notification system

### 🔧 Phase 2: Outreach & CRM
- [x] Workspace-based multi-tenancy
- [x] CRM with lead status tracking
- [ ] WhatsApp QR session manager
- [ ] Message template editor with dynamic tags
- [ ] Human-emulated bulk campaign runner
- [ ] Campaign analytics and delivery tracking

### 🎯 Phase 3: Analytics & Polish
- [ ] Data health analytics dashboard
- [ ] Advanced Playground filtering and bulk actions
- [ ] Export to CSV / Google Sheets
- [ ] Mobile-responsive dashboard
- [ ] API key management for external integrations
- [ ] Rate limiting and usage quotas

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

1. **Fork** the repository
2. **Create** your feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'feat: add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Development Guidelines
- Backend follows **FastAPI + SQLAlchemy** patterns with Pydantic schemas.
- Frontend uses **Shadcn/UI** components with **TanStack Query** for data fetching.
- All scraping tasks run through **Celery workers** — never block the API server.
- Use **conventional commits** (`feat:`, `fix:`, `docs:`, `refactor:`).

---

## ⚖️ Legal Disclaimer

This tool is intended for **educational and legitimate business use only**. Users are responsible for complying with the terms of service of any platform they interact with. The authors are not liable for any misuse.

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<div align="center">

**Built with ❤️ for sales teams that refuse to prospect manually.**

⭐ **Star this repo** if it saves you time!

</div>

