from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app import models
from app.api import routes_auth, routes_jobs, routes_apikeys, routes_webhooks, routes_workspaces, routes_notifications, routes_customers, routes_whatsapp, routes_playground, routes_outreach
import app.models.outreach  # Ensure outreach tables are created

# Initialize database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:5173",  # Common Vite default
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.staticfiles import StaticFiles
import os

app.include_router(routes_auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["auth"])
app.include_router(routes_jobs.router, prefix=f"{settings.API_V1_STR}/jobs", tags=["jobs"])
app.include_router(routes_apikeys.router, prefix=f"{settings.API_V1_STR}/apikeys", tags=["apikeys"])
app.include_router(routes_webhooks.router, prefix=f"{settings.API_V1_STR}/webhooks", tags=["webhooks"])
app.include_router(routes_workspaces.router, prefix=f"{settings.API_V1_STR}/workspaces", tags=["workspaces"])
app.include_router(routes_notifications.router, prefix=f"{settings.API_V1_STR}/notifications", tags=["notifications"])
app.include_router(routes_customers.router, prefix=f"{settings.API_V1_STR}/customers", tags=["customers"])
app.include_router(routes_whatsapp.router, prefix=f"{settings.API_V1_STR}/whatsapp", tags=["whatsapp"])
app.include_router(routes_playground.router, prefix=f"{settings.API_V1_STR}/playground", tags=["playground"])
app.include_router(routes_outreach.router, prefix=f"{settings.API_V1_STR}/outreach", tags=["outreach"])

# Mount static files for debugging
static_path = os.path.join(os.path.dirname(__file__), "app", "static")
os.makedirs(static_path, exist_ok=True)
app.mount("/static", StaticFiles(directory=static_path), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
