import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.sql import func
from app.core.database import Base


class TestCase(Base):
    __tablename__ = "test_cases"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))

    project_id = Column(
        String(36),
        ForeignKey("projects.id"),
        nullable=False,
        index=True
    )

    page_id = Column(
        String(36),
        ForeignKey("discovered_pages.id"),
        nullable=True,
        index=True
    )

    test_name = Column(String(200), nullable=False)
    test_description = Column(Text, nullable=True)
    test_type = Column(String(50), nullable=False)

    test_steps = Column(Text, nullable=False)
    expected_result = Column(Text, nullable=False)
    priority = Column(String(30), nullable=False, default="Medium")

    status = Column(String(30), default="NOT_RUN", nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
