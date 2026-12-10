
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.services.validation_service import validate_website_url
from app.core.database import get_db
from app.models.project import Project
from app.models.discovery import DiscoveredPage, DiscoveredElement
from app.models.test_case import TestCase
from app.models.execution import TestRun, TestResult
from app.schemas.project import ProjectCreate, ProjectResponse
from app.services.regression_service import compare_test_runs
from app.services.discovery_service import discover_website
from app.services.test_case_service import generate_test_cases
from app.services.execution_service import execute_project_tests
from app.services.report_service import generate_run_report
from fastapi.responses import FileResponse
from app.services.pdf_service import generate_pdf_report
router = APIRouter(prefix="/api/projects", tags=["Projects"])


# CREATE PROJECT
@router.post("/", response_model=ProjectResponse, status_code=201)
def create_project(data: ProjectCreate, db: Session = Depends(get_db)):

    website_url = str(data.website_url)

    try:
        validate_website_url(website_url)

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    project = Project(
        name=data.name,
        website_url=website_url
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    return project

# GET ALL PROJECTS
@router.get("/", response_model=List[ProjectResponse])
def get_projects(db: Session = Depends(get_db)):
    return db.query(Project).order_by(
        Project.created_at.desc()
    ).all()


# GET SINGLE PROJECT
@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return project


# SCAN WEBSITE
@router.post("/{project_id}/scan")
def scan_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        return discover_website(db, project_id)

    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Website scanning failed. Check backend logs."
        )


# GET DISCOVERED PAGES
@router.get("/{project_id}/pages")
def get_discovered_pages(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    pages = db.query(DiscoveredPage).filter(
        DiscoveredPage.project_id == project_id
    ).all()

    return [
        {
            "id": page.id,
            "project_id": page.project_id,
            "url": page.url,
            "title": page.title,
            "status_code": page.status_code,
            "discovered_at": page.discovered_at
        }
        for page in pages
    ]


# GET DISCOVERED ELEMENTS
@router.get("/{project_id}/elements")
def get_discovered_elements(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    pages = db.query(DiscoveredPage.id).filter(
        DiscoveredPage.project_id == project_id
    ).all()

    page_ids = [page_id for (page_id,) in pages]

    if not page_ids:
        return []

    elements = db.query(DiscoveredElement).filter(
        DiscoveredElement.page_id.in_(page_ids)
    ).all()

    return [
        {
            "id": element.id,
            "page_id": element.page_id,
            "element_type": element.element_type,
            "tag_name": element.tag_name,
            "text": element.text,
            "element_name": element.element_name,
            "element_id": element.element_id,
            "element_type_attribute": element.element_type_attribute,
            "target_url": element.target_url,
            "discovered_at": element.discovered_at
        }
        for element in elements
    ]


# GENERATE TEST CASES
@router.post("/{project_id}/generate-tests")
def generate_project_tests(
    project_id: str,
    db: Session = Depends(get_db)
):
    try:
        return generate_test_cases(db, project_id)

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Test case generation failed."
        )


# GET ALL TEST CASES
@router.get("/{project_id}/test-cases")
def get_test_cases(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    cases = db.query(TestCase).filter(
        TestCase.project_id == project_id
    ).order_by(TestCase.created_at.desc()).all()

    return [
        {
            "id": case.id,
            "project_id": case.project_id,
            "page_id": case.page_id,
            "test_name": case.test_name,
            "test_description": case.test_description,
            "test_type": case.test_type,
            "test_steps": case.test_steps,
            "expected_result": case.expected_result,
            "status": case.status,
            "created_at": case.created_at
        }
        for case in cases
    ]


# EXECUTE PROJECT TESTS
@router.post("/{project_id}/execute")
def execute_tests(
    project_id: str,
    db: Session = Depends(get_db)
):
    try:
        return execute_project_tests(db, project_id)

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))


# GET PROJECT EXECUTION HISTORY
@router.get("/{project_id}/runs")
def get_project_runs(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    runs = db.query(TestRun).filter(
        TestRun.project_id == project_id
    ).order_by(TestRun.started_at.desc()).all()

    return [
        {
            "run_id": run.id,
            "project_id": run.project_id,
            "execution_status": run.execution_status,
            "total_tests": run.total_tests,
            "passed_tests": run.passed_tests,
            "failed_tests": run.failed_tests,
            "started_at": run.started_at,
            "completed_at": run.completed_at
        }
        for run in runs
    ]


# GET SINGLE EXECUTION RUN
@router.get("/{project_id}/runs/{run_id}")
def get_single_run(
    project_id: str,
    run_id: str,
    db: Session = Depends(get_db)
):
    run = db.query(TestRun).filter(
        TestRun.id == run_id,
        TestRun.project_id == project_id
    ).first()

    if not run:
        raise HTTPException(status_code=404, detail="Test run not found")

    return {
        "run_id": run.id,
        "project_id": run.project_id,
        "execution_status": run.execution_status,
        "total_tests": run.total_tests,
        "passed_tests": run.passed_tests,
        "failed_tests": run.failed_tests,
        "started_at": run.started_at,
        "completed_at": run.completed_at
    }


# GET RESULTS OF A PARTICULAR RUN
@router.get("/{project_id}/runs/{run_id}/results")
def get_run_results(
    project_id: str,
    run_id: str,
    db: Session = Depends(get_db)
):
    run = db.query(TestRun).filter(
        TestRun.id == run_id,
        TestRun.project_id == project_id
    ).first()

    if not run:
        raise HTTPException(status_code=404, detail="Test run not found")

    results = db.query(TestResult).filter(
        TestResult.run_id == run_id
    ).all()

    return [
        {
            "result_id": result.id,
            "run_id": result.run_id,
            "test_case_id": result.test_case_id,
            "execution_status": result.execution_status,
            "error_message": result.error_message,
            "execution_time": result.execution_time,
            "screenshot_path": result.screenshot_path,
            "executed_at": result.executed_at
        }
        for result in results
    ]


# GET FAILED TEST SCREENSHOT
@router.get("/{project_id}/runs/{run_id}/results/{result_id}/screenshot")
def get_result_screenshot(
    project_id: str,
    run_id: str,
    result_id: str,
    db: Session = Depends(get_db)
):
    run = db.query(TestRun).filter(
        TestRun.id == run_id,
        TestRun.project_id == project_id
    ).first()

    if not run:
        raise HTTPException(status_code=404, detail="Test run not found")

    result = db.query(TestResult).filter(
        TestResult.id == result_id,
        TestResult.run_id == run_id
    ).first()

    if not result or not result.screenshot_path:
        raise HTTPException(status_code=404, detail="Screenshot not found")

    screenshot_root = Path("screenshots").resolve()
    screenshot_file = Path(result.screenshot_path).resolve()

    if not screenshot_file.is_relative_to(screenshot_root):
        raise HTTPException(status_code=403, detail="Invalid screenshot path")

    if not screenshot_file.is_file():
        raise HTTPException(status_code=404, detail="Screenshot file not found")

    return FileResponse(
        path=str(screenshot_file),
        media_type="image/png",
        filename=screenshot_file.name
    )


# DELETE PROJECT AND ALL RELATED DATA
@router.delete("/{project_id}")
def delete_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    page_ids = [
        row[0] for row in db.query(DiscoveredPage.id).filter(
            DiscoveredPage.project_id == project_id
        ).all()
    ]

    run_ids = [
        row[0] for row in db.query(TestRun.id).filter(
            TestRun.project_id == project_id
        ).all()
    ]

    if run_ids:
        db.query(TestResult).filter(
            TestResult.run_id.in_(run_ids)
        ).delete(synchronize_session=False)

    db.query(TestCase).filter(
        TestCase.project_id == project_id
    ).delete(synchronize_session=False)

    db.query(TestRun).filter(
        TestRun.project_id == project_id
    ).delete(synchronize_session=False)

    if page_ids:
        db.query(DiscoveredElement).filter(
            DiscoveredElement.page_id.in_(page_ids)
        ).delete(synchronize_session=False)

    db.query(DiscoveredPage).filter(
        DiscoveredPage.project_id == project_id
    ).delete(synchronize_session=False)

    db.delete(project)
    db.commit()

    return {
        "message": "Project and all related database records deleted successfully",
        "project_id": project_id
    }
# COMPARE TWO TEST RUNS
@router.get("/compare/{baseline_run_id}/{current_run_id}")
def compare_runs(
    baseline_run_id: str,
    current_run_id: str,
    db: Session = Depends(get_db)
):
    try:
        return compare_test_runs(
            db,
            baseline_run_id,
            current_run_id
        )

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

# GENERATE TEST EXECUTION REPORT
@router.get("/runs/{run_id}/report")
def get_run_report(
    run_id: str,
    db: Session = Depends(get_db)
):
    try:
        return generate_run_report(db, run_id)

    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

# DOWNLOAD PDF REPORT
@router.get("/runs/{run_id}/pdf")
def download_run_pdf(run_id: str):
    try:
        file_path = generate_pdf_report(run_id)

        return FileResponse(
            path=str(file_path),
            media_type="application/pdf",
            filename=file_path.name
        )

    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))