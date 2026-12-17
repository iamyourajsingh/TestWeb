from pydantic import BaseModel, HttpUrl, ConfigDict
from datetime import datetime

class ProjectCreate(BaseModel):
    name: str
    website_url: HttpUrl

class ProjectResponse(BaseModel):
    id: str
    name: str
    website_url: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
