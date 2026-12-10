
import uuid

from sqlalchemy import (
    Column, String, Integer, DateTime,
    ForeignKey, Text, Float
)
from sqlalchemy.sql import func

from app.core.database import Base


class TestRun(Base):
    __tablename__ = "test_runs"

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

    execution_status = Column(
        String(30),
        default="RUNNING",
        nullable=False
    )

    total_tests = Column(Integer, default=0)
    passed_tests = Column(Integer, default=0)
    failed_tests = Column(Integer, default=0)

    started_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    completed_at = Column(DateTime(timezone=True), nullable=True)


class TestResult(Base):
    __tablename__ = "test_results"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )

    run_id = Column(
        String(36),
        ForeignKey("test_runs.id"),
        nullable=False,
        index=True
    )

    test_case_id = Column(
        String(36),
        ForeignKey("test_cases.id"),
        nullable=False,
        index=True
    )

    execution_status = Column(String(30), nullable=False)

    error_message = Column(Text, nullable=True)

    execution_time = Column(Float, nullable=True)

    screenshot_path = Column(String(2048), nullable=True)

    executed_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
