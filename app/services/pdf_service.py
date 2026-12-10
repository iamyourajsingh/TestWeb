
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)

from app.services.report_service import generate_run_report
from app.core.database import SessionLocal


REPORT_DIR = Path(__file__).resolve().parents[2] / "reports"
REPORT_DIR.mkdir(parents=True, exist_ok=True)


def generate_pdf_report(run_id: str):
    db = SessionLocal()

    try:
        report = generate_run_report(db, run_id)

        file_path = REPORT_DIR / f"TestWeb_Report_{run_id}.pdf"

        document = SimpleDocTemplate(
            str(file_path),
            pagesize=A4
        )

        styles = getSampleStyleSheet()
        content = []

        content.append(
            Paragraph("TestWeb - Execution Report", styles["Title"])
        )
        content.append(Spacer(1, 20))

        content.append(Paragraph(
            f"Project ID: {report['project_id']}",
            styles["Normal"]
        ))

        content.append(Paragraph(
            f"Run ID: {report['report_id']}",
            styles["Normal"]
        ))

        content.append(Spacer(1, 15))

        summary = report["summary"]

        summary_data = [
            ["Metric", "Value"],
            ["Total Tests", summary["total_tests"]],
            ["Passed", summary["passed_tests"]],
            ["Failed", summary["failed_tests"]],
            ["Skipped", summary["skipped_tests"]],
            ["Pass Percentage", f"{summary['pass_percentage']}%"]
        ]

        summary_table = Table(summary_data, colWidths=[200, 150])

        summary_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.darkblue),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("PADDING", (0, 0), (-1, -1), 8)
        ]))

        content.append(summary_table)
        content.append(Spacer(1, 20))

        content.append(
            Paragraph("Test Result Details", styles["Heading2"])
        )

        result_data = [
            ["Test Name", "Status", "Execution Time (s)"]
        ]

        for item in report["test_results"]:
            result_data.append([
                item["test_name"] or "Unknown",
                item["status"],
                str(item["execution_time"] or 0)
            ])

        result_table = Table(
            result_data,
            repeatRows=1,
            colWidths=[260, 80, 120]
        )

        result_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.darkblue),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("PADDING", (0, 0), (-1, -1), 6),
            ("VALIGN", (0, 0), (-1, -1), "TOP")
        ]))

        content.append(result_table)

        document.build(content)

        return file_path

    finally:
        db.close()
