import ipaddress
import socket
from urllib.parse import urljoin, urlparse, urldefrag

import requests
from bs4 import BeautifulSoup

from app.models.project import Project
from app.models.discovery import DiscoveredPage, DiscoveredElement


MAX_PAGES = 10
MAX_PAGE_BYTES = 3_000_000
TIMEOUT = 12
USER_AGENT = "TestWeb-DiscoveryBot/1.0"


def validate_public_url(url):
    parsed = urlparse(url)

    if parsed.scheme not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS URLs are allowed.")

    if not parsed.hostname:
        raise ValueError("Invalid website URL.")

    if parsed.username or parsed.password:
        raise ValueError("URLs containing credentials are not allowed.")

    if parsed.port and parsed.port not in (80, 443):
        raise ValueError("Only standard web ports are allowed.")

    hostname = parsed.hostname.lower()

    if hostname == "localhost" or hostname.endswith(".localhost"):
        raise ValueError("Localhost URLs are not allowed.")

    try:
        addresses = socket.getaddrinfo(hostname, None)
    except socket.gaierror:
        raise ValueError("Website domain could not be resolved.")

    for address in addresses:
        ip = ipaddress.ip_address(address[4][0])
        if not ip.is_global:
            raise ValueError("Private network destinations are not allowed.")

    return url


def safe_get(url):
    current_url = url

    for _ in range(6):
        validate_public_url(current_url)

        response = requests.get(
            current_url,
            headers={"User-Agent": USER_AGENT},
            timeout=TIMEOUT,
            allow_redirects=False,
            stream=True
        )

        if response.is_redirect or response.is_permanent_redirect:
            location = response.headers.get("Location")
            response.close()

            if not location:
                raise ValueError("Invalid redirect.")

            current_url = urljoin(current_url, location)
            continue

        return response

    raise ValueError("Too many redirects.")


def normalize_url(url):
    url, _ = urldefrag(url)
    parsed = urlparse(url)

    if not parsed.scheme or not parsed.netloc:
        return url

    return parsed._replace(path=parsed.path or "/", fragment="").geturl()


def discover_website(db, project_id):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise ValueError("Project not found.")

    start_url = normalize_url(str(project.website_url))
    validate_public_url(start_url)

    base_hostname = urlparse(start_url).hostname.lower()

    # Remove the previous scan results for this project.
    old_page_ids = [
        row[0] for row in db.query(DiscoveredPage.id).filter(
            DiscoveredPage.project_id == project_id
        ).all()
    ]

    if old_page_ids:
        db.query(DiscoveredElement).filter(
            DiscoveredElement.page_id.in_(old_page_ids)
        ).delete(synchronize_session=False)

    db.query(DiscoveredPage).filter(
        DiscoveredPage.project_id == project_id
    ).delete(synchronize_session=False)

    db.commit()

    queue = [start_url]
    visited = set()
    page_count = 0
    element_count = 0
    failed_pages = []

    while queue and page_count < MAX_PAGES:
        current_url = normalize_url(queue.pop(0))

        if current_url in visited:
            continue

        visited.add(current_url)

        if (urlparse(current_url).hostname or "").lower() != base_hostname:
            continue

        response = None

        try:
            response = safe_get(current_url)

            final_url = normalize_url(response.url)
            validate_public_url(final_url)

            if (urlparse(final_url).hostname or "").lower() != base_hostname:
                response.close()
                continue

            if response.status_code >= 400:
                failed_pages.append({
                    "url": current_url,
                    "reason": f"HTTP {response.status_code}"
                })
                response.close()
                continue

            if "text/html" not in response.headers.get(
                "Content-Type", ""
            ).lower():
                response.close()
                continue

            content_length = response.headers.get("Content-Length")
            if content_length and int(content_length) > MAX_PAGE_BYTES:
                response.close()
                failed_pages.append({
                    "url": current_url,
                    "reason": "Page exceeds size limit"
                })
                continue

            html = response.raw.read(MAX_PAGE_BYTES + 1)
            response.close()
            response = None

            if len(html) > MAX_PAGE_BYTES:
                failed_pages.append({
                    "url": current_url,
                    "reason": "Page exceeds size limit"
                })
                continue

            soup = BeautifulSoup(html, "html.parser")
            title = soup.title.get_text(strip=True) if soup.title else ""

        except Exception as exc:
            if response is not None:
                response.close()

            failed_pages.append({
                "url": current_url,
                "reason": str(exc)[:200]
            })
            continue

        try:
            page = DiscoveredPage(
                project_id=project_id,
                url=final_url,
                title=title,
                status_code=200
            )

            db.add(page)
            db.flush()

            for link in soup.find_all("a", href=True):
                target = normalize_url(urljoin(final_url, link["href"]))

                if (urlparse(target).hostname or "").lower() != base_hostname:
                    continue

                try:
                    validate_public_url(target)
                except ValueError:
                    continue

                if target not in visited and target not in queue:
                    queue.append(target)

                db.add(DiscoveredElement(
                    page_id=page.id,
                    element_type="link",
                    tag_name="a",
                    text=link.get_text(" ", strip=True)[:1000],
                    element_name=link.get("name"),
                    element_id=link.get("id"),
                    target_url=target
                ))
                element_count += 1

            for button in soup.find_all("button"):
                db.add(DiscoveredElement(
                    page_id=page.id,
                    element_type="button",
                    tag_name="button",
                    text=button.get_text(" ", strip=True)[:1000],
                    element_name=button.get("name"),
                    element_id=button.get("id"),
                    element_type_attribute=button.get("type")
                ))
                element_count += 1

            for form in soup.find_all("form"):
                db.add(DiscoveredElement(
                    page_id=page.id,
                    element_type="form",
                    tag_name="form",
                    text=form.get_text(" ", strip=True)[:1000],
                    element_name=form.get("name"),
                    element_id=form.get("id"),
                    target_url=urljoin(final_url, form.get("action", ""))
                ))
                element_count += 1

            for field in soup.find_all(["input", "textarea", "select"]):
                db.add(DiscoveredElement(
                    page_id=page.id,
                    element_type="input",
                    tag_name=field.name,
                    element_name=field.get("name"),
                    element_id=field.get("id"),
                    element_type_attribute=field.get("type", field.name)
                ))
                element_count += 1

            db.commit()
            page_count += 1

        except Exception:
            db.rollback()
            failed_pages.append({
                "url": current_url,
                "reason": "Failed to save page results"
            })

    return {
        "project_id": project_id,
        "website": project.website_url,
        "status": "COMPLETED",
        "pages_discovered": page_count,
        "elements_discovered": element_count,
        "failed_pages": failed_pages,
        "page_limit": MAX_PAGES
    }
