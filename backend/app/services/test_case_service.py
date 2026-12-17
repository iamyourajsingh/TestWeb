
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.discovery import DiscoveredPage, DiscoveredElement
from app.models.test_case import TestCase


def generate_test_cases(db: Session, project_id: str):

    # Check whether the project exists
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise ValueError("Project not found.")

    # Fetch discovered pages
    pages = db.query(DiscoveredPage).filter(
        DiscoveredPage.project_id == project_id
    ).all()

    if not pages:
        raise ValueError(
            "No discovered pages found. Scan the website first."
        )

    # Load existing test cases to prevent duplicates
    existing_cases = db.query(TestCase).filter(
        TestCase.project_id == project_id
    ).all()

    existing_keys = {
        (case.page_id, case.test_type, case.test_name)
        for case in existing_cases
    }

    generated_count = 0

    def add_test(page, name, description, test_type, steps, expected):
        nonlocal generated_count

        key = (page.id, test_type, name[:200])

        if key in existing_keys:
            return

        test_case = TestCase(
            project_id=project_id,
            page_id=page.id,
            test_name=name[:200],
            test_description=description,
            test_type=test_type,
            test_steps=steps,
            expected_result=expected,
            status="NOT_RUN"
        )

        db.add(test_case)
        existing_keys.add(key)
        generated_count += 1

    try:
        for page in pages:

            # 1. Page availability test
            add_test(
                page,
                "Verify page availability",
                "Check whether the discovered page is accessible.",
                "PAGE_AVAILABILITY",
                f"Send an HTTP GET request to {page.url} and inspect the response status.",
                "The page should return a successful HTTP response."
            )

            # 2. Page title test
            add_test(
                page,
                "Verify page title",
                "Check whether the page contains a title.",
                "PAGE_TITLE",
                f"Open {page.url} and inspect its HTML title element.",
                "The page should contain a non-empty title."
            )

            # Fetch elements belonging to this page
            elements = db.query(DiscoveredElement).filter(
                DiscoveredElement.page_id == page.id
            ).all()

            link_number = 0
            button_number = 0
            form_number = 0
            input_number = 0

            for element in elements:

                # 3. Link validation tests
                if element.element_type == "link":
                    link_number += 1

                    target = element.target_url or "Unknown URL"

                    add_test(
                        page,
                        f"Validate link {link_number}: {target}",
                        "Check whether a discovered link points to an accessible destination.",
                        "LINK_VALIDATION",
                        f"Send an HTTP GET request to {target} and inspect the response.",
                        "The destination should return a successful HTTP response."
                    )

                # 4. Button presence tests
                elif element.element_type == "button":
                    button_number += 1

                    identifier = (
                        element.element_id
                        or element.text
                        or f"Button {button_number}"
                    )

                    add_test(
                        page,
                        f"Verify button: {identifier}",
                        "Check whether a discovered button exists on the page.",
                        "BUTTON_PRESENCE",
                        f"Open {page.url} and locate the button with identifier '{identifier}'.",
                        "The button should exist in the page."
                    )

                # 5. Form presence tests
                elif element.element_type == "form":
                    form_number += 1

                    identifier = (
                        element.element_id
                        or element.element_name
                        or f"Form {form_number}"
                    )

                    add_test(
                        page,
                        f"Verify form: {identifier}",
                        "Check whether a discovered form exists on the page.",
                        "FORM_PRESENCE",
                        f"Open {page.url} and locate the form with identifier '{identifier}'.",
                        "The form should exist in the page."
                    )

                # 6. Input field presence tests
                elif element.element_type == "input":
                    input_number += 1

                    identifier = (
                        element.element_id
                        or element.element_name
                        or f"Input {input_number}"
                    )

                    add_test(
                        page,
                        f"Verify input: {identifier}",
                        "Check whether a discovered input field exists on the page.",
                        "INPUT_PRESENCE",
                        f"Open {page.url} and locate the input field with identifier '{identifier}'.",
                        "The input field should exist in the page."
                    )

        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "project_id": project_id,
        "website": str(project.website_url),
        "pages_processed": len(pages),
        "existing_test_cases": len(existing_cases),
        "new_test_cases_generated": generated_count,
        "total_test_cases": len(existing_cases) + generated_count,
        "status": "COMPLETED"
    }
