import uuid

from sqlalchemy import Column, String, DateTime, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.core.database import Base


class Project(Base):
    __tablename__ = "projects"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )

    name = Column(String(150), nullable=False)
    website_url = Column(String(2048), nullable=False)
    description = Column(Text, nullable=False, default="")
    environment = Column(String(30), nullable=False, default="Production")
    status = Column(String(30), nullable=False, default="Active")

    user_id = Column(UUID(as_uuid=True), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )