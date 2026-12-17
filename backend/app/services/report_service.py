
from sqlalchemy.orm import Session

from app.models.execution import TestRun, TestResult
from app.models.test_case import TestCase


def generate_run_report(db: Session, run_id: str):

    run = db.query(TestRun).filter(
        TestRun.id == run_id
    ).first()

    if not run:
        raise ValueError("Test run not found.")

    results = db.query(TestResult).filter(
        TestResult.run_id == run_id
    ).all()

    details = []

    for result in results:
        test_case = db.query(TestCase).filter(
            TestCase.id == result.test_case_id
        ).first()

        details.append({
            "result_id": result.id,
            "test_case_id": result.test_case_id,
            "test_name": test_case.test_name if test_case else None,
            "test_type": test_case.test_type if test_case else None,
            "status": result.execution_status,
            "error_message": result.error_message,
            "execution_time": result.execution_time,
            "screenshot_path": result.screenshot_path
        })

    total = len(results)
    passed = sum(1 for r in results if r.execution_status == "PASSED")
    failed = sum(1 for r in results if r.execution_status == "FAILED")
    skipped = sum(1 for r in results if r.execution_status == "SKIPPED")

    return {
        "report_id": run.id,
        "project_id": run.project_id,
        "execution_status": run.execution_status,
        "started_at": run.started_at,
        "completed_at": run.completed_at,
        "summary": {
            "total_tests": total,
            "passed_tests": passed,
            "failed_tests": failed,
            "skipped_tests": skipped,
            "pass_percentage": round((passed / total) * 100, 2) if total else 0
        },
        "test_results": details
    }
