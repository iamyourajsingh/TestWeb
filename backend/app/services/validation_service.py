
from urllib.parse import urlparse
import ipaddress
import socket


def validate_website_url(url: str):
    try:
        parsed = urlparse(url)

        if parsed.scheme not in ("http", "https"):
            raise ValueError("Only HTTP and HTTPS URLs are allowed.")

        if not parsed.hostname:
            raise ValueError("Invalid website URL.")

        if parsed.username or parsed.password:
            raise ValueError("URLs containing credentials are not allowed.")

        if parsed.port and parsed.port not in (80, 443):
            raise ValueError("Non-standard ports are not allowed.")

        hostname = parsed.hostname.lower()

        if hostname == "localhost" or hostname.endswith(".localhost"):
            raise ValueError("Localhost websites are not allowed.")

        addresses = socket.getaddrinfo(hostname, None)

        for address in addresses:
            ip = ipaddress.ip_address(address[4][0])

            if not ip.is_global:
                raise ValueError(
                    "Private or restricted IP addresses are not allowed."
                )

        return True

    except socket.gaierror:
        raise ValueError("Website hostname could not be resolved.")
    except ValueError:
        raise
