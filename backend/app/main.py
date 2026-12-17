from fastapi import FastAPI
from app.core.database import Base, engine
from app.models.project import Project
from app.models.discovery import DiscoveredPage, DiscoveredElement
from app.api.routes import router
from app.models.test_case import TestCase
from fastapi.middleware.cors import CORSMiddleware
from app.models.execution import TestRun, TestResult
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="TestWeb API",
    description="Universal Regression Testing Framework",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict to frontend URL before deployment
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/", tags=["Health"])
def home():
    return {
        "message": "Welcome to TestWeb API",
        "status": "running"
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
