
from app.core.database import SessionLocal
from app.models.test_case import TestCase

PROJECT_ID = "7ccf5d3d-82f5-45c4-a34d-57fc62a8be11"
PAGE_ID = "c1790aca-7f38-41a6-9e99-2caf8e56c490"

db = SessionLocal()

try:
    test_case = TestCase(
        project_id=PROJECT_ID,
        page_id=PAGE_ID,
        test_name="Controlled failure test",
        test_description="Verify that an incorrect expected title is detected.",
        test_type="PAGE_TITLE",
        test_steps="Open the website and compare its page title.",
        expected_result="Exact title: THIS_TITLE_DOES_NOT_EXIST",
        status="NOT_RUN"
    )

    db.add(test_case)
    db.commit()
    db.refresh(test_case)

    print("Test created successfully!")
    print("Test ID:", test_case.id)

except Exception as e:
    db.rollback()
    print("Error:", e)

finally:
    db.close()
