
import os
import time
import uuid
from datetime import datetime, timezone
from urllib.parse import urlparse

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.test_case import TestCase
from app.models.discovery import DiscoveredPage, DiscoveredElement
from app.models.execution import TestRun, TestResult


SCREENSHOT_DIR = "screenshots"


def create_browser():
    options = Options()
    options.add_argument("--headless=new")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1366,768")

    return webdriver.Chrome(options=options)


def execute_test(driver, test_case, page, elements):
    test_type = test_case.test_type

    if test_type == "PAGE_AVAILABILITY":
        driver.get(page.url)

        if driver.current_url:
            return "PASSED", None

        return "FAILED", "Page did not load."

    
    elif test_type == "PAGE_TITLE":
        driver.get(page.url)

        actual_title = driver.title.strip()
        expected_title = (test_case.expected_result or "").strip()

        if not actual_title:
            return "FAILED", "Page title is empty."

        # If an exact title is provided, compare it.
        if expected_title.startswith("Exact title:"):
            expected_title = expected_title.replace(
                "Exact title:", "", 1
            ).strip()

            if actual_title == expected_title:
                return "PASSED", None

            return "FAILED", (
                f"Title mismatch. Expected: '{expected_title}', "
                f"Actual: '{actual_title}'"
            )

        return "PASSED", None

    elif test_type == "BUTTON_PRESENCE":
        driver.get(page.url)

        if driver.find_elements(By.TAG_NAME, "button"):
            return "PASSED", None

        return "FAILED", "No button was found."

    elif test_type == "FORM_PRESENCE":
        driver.get(page.url)

        if driver.find_elements(By.TAG_NAME, "form"):
            return "PASSED", None

        return "FAILED", "No form was found."

    elif test_type == "INPUT_PRESENCE":
        driver.get(page.url)

        fields = driver.find_elements(
            By.CSS_SELECTOR,
            "input, textarea, select"
        )

        if fields:
            return "PASSED", None

        return "FAILED", "No input field was found."

    elif test_type == "LINK_VALIDATION":
        driver.get(page.url)

        target = None

        for element in elements:
            if element.element_type == "link":
                if element.target_url and (
                    element.target_url in (test_case.test_steps or "")
                    or test_case.test_name.endswith(element.target_url)
                ):
                    target = element.target_url
                    break

        if not target:
            return "FAILED", "Link destination could not be identified."

        source_host = urlparse(page.url).hostname
        target_host = urlparse(target).hostname

        if source_host != target_host:
            return "FAILED", "External link validation is not enabled."

        links = driver.find_elements(By.TAG_NAME, "a")

        if any(link.get_attribute("href") == target for link in links):
            return "PASSED", None

        return "FAILED", "Discovered link was not found on the page."

    return "SKIPPED", "This test type is not supported yet."


def execute_project_tests(db: Session, project_id: str, test_case_ids=None):

    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise ValueError("Project not found.")

    query = db.query(TestCase).filter(TestCase.project_id == project_id)
    if test_case_ids:
        query = query.filter(TestCase.id.in_(test_case_ids))
    test_cases = query.all()

    if not test_cases:
        raise ValueError("No test cases found. Generate tests first.")

    pages = {
        page.id: page
        for page in db.query(DiscoveredPage).filter(
            DiscoveredPage.project_id == project_id
        ).all()
    }

    run = TestRun(
        project_id=project_id,
        execution_status="RUNNING",
        total_tests=len(test_cases),
        passed_tests=0,
        failed_tests=0
    )

    db.add(run)
    db.commit()
    db.refresh(run)

    run_id = run.id

    os.makedirs(SCREENSHOT_DIR, exist_ok=True)

    driver = None
    passed = 0
    failed = 0
    skipped = 0

    try:
        driver = create_browser()

        for test_case in test_cases:
            start_time = time.time()
            screenshot_path = None
            error_message = None

            page = pages.get(test_case.page_id)

            if not page:
                status = "FAILED"
                error_message = "Associated discovered page not found."
            else:
                elements = db.query(DiscoveredElement).filter(
                    DiscoveredElement.page_id == page.id
                ).all()

                try:
                    status, error_message = execute_test(
                        driver, test_case, page, elements
                    )

                except Exception as exc:
                    status = "FAILED"
                    error_message = str(exc)[:2000]

            duration = round(time.time() - start_time, 3)

            if status == "FAILED" and driver is not None:
                filename = f"{run_id}_{test_case.id}.png"
                screenshot_path = os.path.join(
                    SCREENSHOT_DIR,
                    filename
                )

                try:
                    driver.save_screenshot(screenshot_path)
                except Exception:
                    screenshot_path = None

            if status == "PASSED":
                passed += 1
            elif status == "FAILED":
                failed += 1
            else:
                skipped += 1

            result = TestResult(
                run_id=run_id,
                test_case_id=test_case.id,
                execution_status=status,
                error_message=error_message,
                execution_time=duration,
                screenshot_path=screenshot_path
            )

            test_case.status = status
            db.add(result)

        run.passed_tests = passed
        run.failed_tests = failed
        run.execution_status = "COMPLETED"
        run.completed_at = datetime.now(timezone.utc)

        db.commit()

    except Exception as exc:
        db.rollback()

        failed_run = db.query(TestRun).filter(
            TestRun.id == run_id
        ).first()

        if failed_run:
            failed_run.execution_status = "FAILED"
            failed_run.completed_at = datetime.now(timezone.utc)
            db.commit()

        raise RuntimeError(
            f"Test execution could not be completed: {str(exc)}"
        )

    finally:
        if driver is not None:
            driver.quit()

    return {
        "run_id": run_id,
        "project_id": project_id,
        "execution_status": "COMPLETED",
        "total_tests": len(test_cases),
        "passed_tests": passed,
        "failed_tests": failed,
        "skipped_tests": skipped,
        "started_at": run.started_at,
        "completed_at": run.completed_at,
        "message": "Test execution completed successfully."
    }
