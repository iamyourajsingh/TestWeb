
from sqlalchemy.orm import Session

from app.models.execution import TestRun, TestResult


def compare_test_runs(
    db: Session,
    baseline_run_id: str,
    current_run_id: str
):
    baseline = db.query(TestRun).filter(
        TestRun.id == baseline_run_id
    ).first()

    current = db.query(TestRun).filter(
        TestRun.id == current_run_id
    ).first()

    if not baseline or not current:
        raise ValueError("One or both test runs were not found.")

    if baseline.project_id != current.project_id:
        raise ValueError("Both runs must belong to the same project.")

    if baseline.id == current.id:
        raise ValueError("Cannot compare a test run with itself.")

    if baseline.execution_status != "COMPLETED":
        raise ValueError("Baseline run is not completed.")

    if current.execution_status != "COMPLETED":
        raise ValueError("Current run is not completed.")

    baseline_results = db.query(TestResult).filter(
        TestResult.run_id == baseline_run_id
    ).all()

    current_results = db.query(TestResult).filter(
        TestResult.run_id == current_run_id
    ).all()

    old_results = {
        result.test_case_id: result.execution_status
        for result in baseline_results
    }

    new_results = {
        result.test_case_id: result.execution_status
        for result in current_results
    }

    report = {
        "new_failures": [],
        "fixed_tests": [],
        "stable_passes": [],
        "stable_failures": [],
        "new_tests": [],
        "missing_tests": []
    }

    for test_id, new_status in new_results.items():

        old_status = old_results.get(test_id)

        if old_status is None:
            report["new_tests"].append(test_id)

        elif old_status == "PASSED" and new_status == "FAILED":
            report["new_failures"].append(test_id)

        elif old_status == "FAILED" and new_status == "PASSED":
            report["fixed_tests"].append(test_id)

        elif old_status == "PASSED" and new_status == "PASSED":
            report["stable_passes"].append(test_id)

        elif old_status == "FAILED" and new_status == "FAILED":
            report["stable_failures"].append(test_id)

    for test_id in old_results:
        if test_id not in new_results:
            report["missing_tests"].append(test_id)

    return {
        "project_id": baseline.project_id,
        "baseline_run_id": baseline_run_id,
        "current_run_id": current_run_id,
        "summary": {
            key: len(value)
            for key, value in report.items()
        },
        "details": report
    }
