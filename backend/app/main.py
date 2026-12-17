import os

from fastapi import FastAPI
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from sqlalchemy import inspect, text
import requests
from app.core.database import Base, engine
from app.models.project import Project
from app.models.discovery import DiscoveredPage, DiscoveredElement
from app.api.routes import router, test_cases_router
from app.models.test_case import TestCase
from fastapi.middleware.cors import CORSMiddleware
from app.models.execution import TestRun, TestResult
Base.metadata.create_all(bind=engine)


def migrate_existing_columns():
    additions = {
        "projects": {
            "description": "TEXT NOT NULL DEFAULT ''",
            "environment": "VARCHAR(30) NOT NULL DEFAULT 'Production'",
            "status": "VARCHAR(30) NOT NULL DEFAULT 'Active'",
        },
        "test_cases": {
            "priority": "VARCHAR(30) NOT NULL DEFAULT 'Medium'",
        },
    }
    inspector = inspect(engine)
    with engine.begin() as connection:
        for table, columns in additions.items():
            if not inspector.has_table(table):
                continue
            present = {column["name"] for column in inspector.get_columns(table)}
            for name, definition in columns.items():
                if name not in present:
                    connection.execute(text(
                        f"ALTER TABLE {table} ADD COLUMN {name} {definition}"
                    ))


migrate_existing_columns()

app = FastAPI(
    title="TestWeb API",
    description="Universal Regression Testing Framework",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "FRONTEND_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_PUBLISHABLE_KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY", "").strip()
SUPABASE_AUTH_REQUIRED = os.getenv("SUPABASE_AUTH_REQUIRED", "").lower() in {
    "1", "true", "yes"
}
if SUPABASE_AUTH_REQUIRED and not (SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY):
    raise ValueError(
        "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required when "
        "SUPABASE_AUTH_REQUIRED is enabled."
    )
SUPABASE_AUTH_ENABLED = SUPABASE_AUTH_REQUIRED or bool(
    SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY
)


@app.middleware("http")
async def verify_supabase_session(request, call_next):
    if (
        not SUPABASE_AUTH_ENABLED
        or not request.url.path.startswith("/api/")
        or request.method == "OPTIONS"
    ):
        return await call_next(request)

    authorization = request.headers.get("authorization", "")
    if not authorization.lower().startswith("bearer "):
        return JSONResponse(
            status_code=401,
            content={"detail": "A valid Supabase access token is required."},
        )

    try:
        auth_response = await run_in_threadpool(
            requests.get,
            f"{SUPABASE_URL}/auth/v1/user",
            headers={
                "apikey": SUPABASE_PUBLISHABLE_KEY,
                "Authorization": authorization,
            },
            timeout=5,
        )
    except requests.RequestException:
        return JSONResponse(
            status_code=503,
            content={"detail": "Unable to verify the Supabase session."},
        )

    if auth_response.status_code in (401, 403):
        return JSONResponse(
            status_code=401,
            content={"detail": "The Supabase access token is invalid or expired."},
        )
    if not auth_response.ok:
        return JSONResponse(
            status_code=503,
            content={"detail": "Supabase session verification failed."},
        )

    request.state.supabase_user = auth_response.json()
    return await call_next(request)


app.include_router(router)
app.include_router(test_cases_router)


@app.get("/", tags=["Health"])
def home():
    return {
        "message": "Welcome to TestWeb API",
        "status": "running"
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
