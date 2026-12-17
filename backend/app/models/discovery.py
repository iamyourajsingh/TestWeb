import uuid
from datetime import datetime

from sqlalchemy import Column, String, DateTime, Integer, ForeignKey, Text

from app.core.database import Base


class DiscoveredPage(Base):
    __tablename__ = "discovered_pages"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )

    project_id = Column(
        String(36),
        ForeignKey("projects.id"),
        nullable=False,
        index=True
    )

    url = Column(String, nullable=False)
    title = Column(String, nullable=True)
    status_code = Column(Integer, nullable=True)
    discovered_at = Column(DateTime, default=datetime.utcnow)


class DiscoveredElement(Base):
    __tablename__ = "discovered_elements"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )

    page_id = Column(
        String(36),
        ForeignKey("discovered_pages.id"),
        nullable=False,
        index=True
    )

    element_type = Column(String, nullable=False)
    tag_name = Column(String, nullable=False)
    text = Column(Text, nullable=True)
    element_name = Column(String, nullable=True)
    element_id = Column(String, nullable=True)
    element_type_attribute = Column(String, nullable=True)
    target_url = Column(String, nullable=True)
    discovered_at = Column(DateTime, default=datetime.utcnow)