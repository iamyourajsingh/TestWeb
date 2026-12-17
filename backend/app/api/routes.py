from pathlib import Path
from typing import List
from app.services.report_service import generate_run_report
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.services.pdf_service import generate_pdf_report
from app.core.database import get_db
from app.services.validation_service import validate_website_url
from app.models.project import Project
from app.models.discovery import DiscoveredPage, DiscoveredElement
from app.models.test_case import TestCase
from app.models.execution import TestRun, TestResult
from app.schemas.project import ProjectCreate, ProjectResponse, ProjectUpdate
from app.services.regression_service import compare_test_runs
from app.services.discovery_service import discover_website
from app.services.test_case_service import generate_test_cases
from app.services.execution_service import execute_project_tests


router = APIRouter(prefix="/api/projects", tags=["Projects"])
test_cases_router = APIRouter(prefix="/api/test-cases", tags=["Test Cases"])

BACKEND_DIR = Path(__file__).resolve().parents[2]
SCREENSHOT_DIR = (BACKEND_DIR / "screenshots").resolve()


def serialize_project(db: Session, project: Project) -> ProjectResponse:
    latest_run = db.query(TestRun).filter(
        TestRun.project_id == project.id
    ).order_by(TestRun.started_at.desc()).first()
    test_count = db.query(TestCase).filter(
        TestCase.project_id == project.id
    ).count()
    pass_rate = (
        round(latest_run.passed_tests / latest_run.total_tests * 100, 1)
        if latest_run and latest_run.total_tests
        else 0
    )
    return ProjectResponse.model_validate(project).model_copy(update={
        "test_count": test_count,
        "last_run_at": latest_run.started_at if latest_run else None,
        "pass_rate": pass_rate,
    })


class TestCaseCreate(BaseModel):
    project_id: str
    page_id: str | None = None
    test_name: str = Field(min_length=1, max_length=200)
    test_steps: str = Field(min_length=1)
    expected_result: str = Field(min_length=1)
    priority: str = "Medium"
    status: str = "Pending"
    test_type: str = "PAGE_AVAILABILITY"


class TestCaseUpdate(BaseModel):
    project_id: str | None = None
    test_name: str | None = Field(default=None, min_length=1, max_length=200)
    test_steps: str | None = Field(default=None, min_length=1)
    expected_result: str | None = Field(default=None, min_length=1)
    priority: str | None = None
    status: str | None = None


def serialize_test_case(db: Session, test_case: TestCase) -> dict:
    project = db.query(Project).filter(Project.id == test_case.project_id).first()
    return {
        "id": test_case.id,
        "project_id": test_case.project_id,
        "project_name": project.name if project else "Unknown Project",
        "test_name": test_case.test_name,
        "test_description": test_case.test_description,
        "test_type": test_case.test_type,
        "test_steps": test_case.test_steps,
        "expected_result": test_case.expected_result,
        "priority": test_case.priority or "Medium",
        "status": test_case.status,
        "created_at": test_case.created_at,
    }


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
        website_url=website_url,
        description=data.description,
        environment=data.environment,
        status=data.status,
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    return serialize_project(db, project)

# GET ALL PROJECTS
@router.get("/", response_model=List[ProjectResponse])
def get_projects(db: Session = Depends(get_db)):
    projects = db.query(Project).order_by(
        Project.created_at.desc()
    ).all()
    return [serialize_project(db, project) for project in projects]


# GET SINGLE PROJECT
@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return serialize_project(db, project)


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    data: ProjectUpdate,
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    updates = data.model_dump(exclude_unset=True)
    if "website_url" in updates:
        try:
            validate_website_url(str(updates["website_url"]))
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
        project.website_url = str(updates["website_url"])

    for field in ("name", "description", "environment", "status"):
        if field in updates and updates[field] is not None:
            setattr(project, field, updates[field])

    db.commit()
    db.refresh(project)
    return serialize_project(db, project)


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
            detail="Website scanning failed. Check the backend logs."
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


# DELETE PROJECT AND ALL RELATED DATA
@router.delete("/{project_id}")
def delete_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    run_ids = [
        run_id for (run_id,) in db.query(TestRun.id).filter(
            TestRun.project_id == project_id
        ).all()
    ]

    test_case_ids = [
        test_id for (test_id,) in db.query(TestCase.id).filter(
            TestCase.project_id == project_id
        ).all()
    ]

    # Delete execution results first
    if run_ids:
        db.query(TestResult).filter(
            TestResult.run_id.in_(run_ids)
        ).delete(synchronize_session=False)

    # Delete test runs
    db.query(TestRun).filter(
        TestRun.project_id == project_id
    ).delete(synchronize_session=False)

    # Delete test cases
    db.query(TestCase).filter(
        TestCase.project_id == project_id
    ).delete(synchronize_session=False)

    # Delete discovered elements and pages
    page_ids = [
        page_id for (page_id,) in db.query(
            DiscoveredPage.id
        ).filter(
            DiscoveredPage.project_id == project_id
        ).all()
    ]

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
        "message": "Project and all related data deleted successfully",
        "project_id": project_id
    }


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


@router.post("/{project_id}/tests/{test_case_id}/execute")
def execute_single_test(
    project_id: str,
    test_case_id: str,
    db: Session = Depends(get_db)
):
    try:
        return execute_project_tests(db, project_id, [test_case_id])
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))


# GET TEST RUN HISTORY FOR A PROJECT
@router.get("/{project_id}/runs")
def get_project_runs(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    runs = db.query(TestRun).filter(
        TestRun.project_id == project_id
    ).order_by(
        TestRun.started_at.desc()
    ).all()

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


# GET ONE TEST RUN
@router.get("/runs/{run_id}")
def get_single_run(run_id: str, db: Session = Depends(get_db)):
    run = db.query(TestRun).filter(
        TestRun.id == run_id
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


# GET ALL RESULTS FOR A TEST RUN
@router.get("/runs/{run_id}/results")
def get_run_results(run_id: str, db: Session = Depends(get_db)):
    run = db.query(TestRun).filter(
        TestRun.id == run_id
    ).first()

    if not run:
        raise HTTPException(status_code=404, detail="Test run not found")

    results = db.query(TestResult).filter(
        TestResult.run_id == run_id
    ).all()

    response = []

    for result in results:
        test_case = db.query(TestCase).filter(
            TestCase.id == result.test_case_id
        ).first()

        response.append({
            "result_id": result.id,
            "run_id": result.run_id,
            "test_case_id": result.test_case_id,
            "test_name": test_case.test_name if test_case else None,
            "test_type": test_case.test_type if test_case else None,
            "execution_status": result.execution_status,
            "error_message": result.error_message,
            "execution_time": result.execution_time,
            "screenshot_path": result.screenshot_path,
            "executed_at": result.executed_at
        })

    return response


# GET ONE TEST RESULT
@router.get("/results/{result_id}")
def get_single_result(result_id: str, db: Session = Depends(get_db)):
    result = db.query(TestResult).filter(
        TestResult.id == result_id
    ).first()

    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")

    test_case = db.query(TestCase).filter(
        TestCase.id == result.test_case_id
    ).first()

    return {
        "result_id": result.id,
        "run_id": result.run_id,
        "test_case_id": result.test_case_id,
        "test_name": test_case.test_name if test_case else None,
        "test_type": test_case.test_type if test_case else None,
        "execution_status": result.execution_status,
        "error_message": result.error_message,
        "execution_time": result.execution_time,
        "screenshot_path": result.screenshot_path,
        "executed_at": result.executed_at
    }


# VIEW FAILURE SCREENSHOT
@router.get("/results/{result_id}/screenshot")
def get_result_screenshot(result_id: str, db: Session = Depends(get_db)):
    result = db.query(TestResult).filter(
        TestResult.id == result_id
    ).first()

    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")

    if not result.screenshot_path:
        raise HTTPException(
            status_code=404,
            detail="No screenshot is available for this result"
        )

    stored_path = Path(result.screenshot_path)

    if stored_path.is_absolute():
        screenshot_path = stored_path.resolve()
    else:
        screenshot_path = (BACKEND_DIR / stored_path).resolve()

    # Only allow files inside the screenshots directory
    if not screenshot_path.is_relative_to(SCREENSHOT_DIR):
        raise HTTPException(status_code=403, detail="Invalid screenshot path")

    if not screenshot_path.is_file():
        raise HTTPException(status_code=404, detail="Screenshot file not found")

    return FileResponse(
        path=str(screenshot_path),
        media_type="image/png",
        filename=screenshot_path.name
    )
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


@test_cases_router.get("/")
def list_test_cases(project_id: str | None = None, db: Session = Depends(get_db)):
    query = db.query(TestCase)
    if project_id:
        query = query.filter(TestCase.project_id == project_id)
    test_cases = query.order_by(TestCase.created_at.desc()).all()
    return [serialize_test_case(db, test_case) for test_case in test_cases]


@test_cases_router.post("/", status_code=201)
def create_test_case(data: TestCaseCreate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    page_query = db.query(DiscoveredPage).filter(
        DiscoveredPage.project_id == data.project_id
    )
    if data.page_id:
        page_query = page_query.filter(DiscoveredPage.id == data.page_id)
    page = page_query.order_by(DiscoveredPage.discovered_at.asc()).first()
    if not page:
        raise HTTPException(
            status_code=400,
            detail="Scan the project before creating executable test cases."
        )

    test_case = TestCase(
        project_id=data.project_id,
        page_id=page.id,
        test_name=data.test_name,
        test_description="",
        test_type=data.test_type,
        test_steps=data.test_steps,
        expected_result=data.expected_result,
        priority=data.priority,
        status=data.status.upper() if data.status.upper() in {
            "NOT_RUN", "PASSED", "FAILED", "SKIPPED", "RUNNING"
        } else "NOT_RUN",
    )
    db.add(test_case)
    db.commit()
    db.refresh(test_case)
    return serialize_test_case(db, test_case)


@test_cases_router.patch("/{test_case_id}")
def update_test_case(
    test_case_id: str,
    data: TestCaseUpdate,
    db: Session = Depends(get_db)
):
    test_case = db.query(TestCase).filter(TestCase.id == test_case_id).first()
    if not test_case:
        raise HTTPException(status_code=404, detail="Test case not found")

    updates = data.model_dump(exclude_unset=True)
    if "project_id" in updates:
        project = db.query(Project).filter(Project.id == updates["project_id"]).first()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        page = db.query(DiscoveredPage).filter(
            DiscoveredPage.project_id == project.id
        ).order_by(DiscoveredPage.discovered_at.asc()).first()
        if not page:
            raise HTTPException(status_code=400, detail="Scan the project before moving test cases.")
        test_case.project_id = project.id
        test_case.page_id = page.id

    for field in ("test_name", "test_steps", "expected_result", "priority"):
        if field in updates and updates[field] is not None:
            setattr(test_case, field, updates[field])
    if "status" in updates and updates["status"] is not None:
        status = updates["status"].upper()
        test_case.status = status if status in {
            "NOT_RUN", "PENDING", "PASSED", "FAILED", "SKIPPED", "RUNNING"
        } else "NOT_RUN"

    db.commit()
    db.refresh(test_case)
    return serialize_test_case(db, test_case)


@test_cases_router.delete("/{test_case_id}", status_code=204)
def delete_test_case(test_case_id: str, db: Session = Depends(get_db)):
    test_case = db.query(TestCase).filter(TestCase.id == test_case_id).first()
    if not test_case:
        raise HTTPException(status_code=404, detail="Test case not found")
    has_results = db.query(TestResult.id).filter(
        TestResult.test_case_id == test_case_id
    ).first()
    if has_results:
        raise HTTPException(
            status_code=409,
            detail="Test cases with execution history cannot be deleted."
        )
    db.delete(test_case)
    db.commit()