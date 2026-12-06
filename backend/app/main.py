"""ReportFlow FastAPI Application Entrypoint."""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.core.config import get_settings
from app.core.database import get_db
from app.routers import activity, ai, auth, customers, dashboard, datasets, emails, reports, schedules, settings as settings_router, templates
from app.services.scheduler_service import get_scheduler_service
from app.services.seed_service import ensure_initial_seed


@asynccontextmanager
async def lifespan(app: FastAPI):
    get_db()
    ensure_initial_seed()
    scheduler = get_scheduler_service()
    scheduler.start()
    try:
        yield
    finally:
        scheduler.shutdown()
        get_db().disconnect()


settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-Powered Automated Report Generation, Analytics & Emailing Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(GZipMiddleware, minimum_size=800)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(datasets.router)
app.include_router(reports.router)
app.include_router(ai.router)
app.include_router(schedules.router)
app.include_router(emails.router)
app.include_router(templates.router)
app.include_router(customers.router)
app.include_router(activity.router)
app.include_router(settings_router.router)


@app.get("/health", tags=["Health"])
def health_check():
    db = get_db()
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "database_mode": db.mode,
        "ai_mode": "llm" if settings.ai_configured else "rule_based_fallback",
        "email_provider": settings.active_email_provider,
    }
