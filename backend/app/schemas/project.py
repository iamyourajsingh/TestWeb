from pydantic import BaseModel, ConfigDict, HttpUrl
from datetime import datetime


class ProjectCreate(BaseModel):
    name: str
    website_url: HttpUrl
    description: str = ""
    environment: str = "Production"
    status: str = "Active"


class ProjectUpdate(BaseModel):
    name: str | None = None
    website_url: HttpUrl | None = None
    description: str | None = None
    environment: str | None = None
    status: str | None = None


class ProjectResponse(BaseModel):
    id: str
    name: str
    website_url: str
    created_at: datetime
    description: str = ""
    environment: str = "Production"
    status: str = "Active"
    test_count: int = 0
    last_run_at: datetime | None = None
    pass_rate: float = 0

    model_config = ConfigDict(from_attributes=True)
