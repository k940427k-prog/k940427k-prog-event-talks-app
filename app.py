from flask import Flask, jsonify, render_template
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
import re

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
ATOM_NS = "http://www.w3.org/2005/Atom"


def strip_html_tags(html: str) -> str:
    """Remove HTML tags but keep the text content."""
    clean = re.sub(r"<[^>]+>", " ", html)
    clean = re.sub(r"\s+", " ", clean).strip()
    return clean


def extract_categories(html: str) -> list[str]:
    """Extract h3 headings (Feature, Fix, Breaking Change, etc.) from HTML."""
    categories = re.findall(r"<h3[^>]*>(.*?)</h3>", html, re.IGNORECASE | re.DOTALL)
    cleaned = []
    for cat in categories:
        text = strip_html_tags(cat).strip()
        if text:
            cleaned.append(text)
    # Deduplicate while preserving order
    seen = set()
    result = []
    for cat in cleaned:
        if cat not in seen:
            seen.add(cat)
            result.append(cat)
    return result


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/release-notes")
def release_notes():
    try:
        req = urllib.request.Request(
            FEED_URL,
            headers={"User-Agent": "BQ-Release-Notes-App/1.0"},
        )
        with urllib.request.urlopen(req, timeout=15) as response:
            xml_data = response.read()

        root = ET.fromstring(xml_data)

        feed_updated_el = root.find(f"{{{ATOM_NS}}}updated")
        feed_updated = feed_updated_el.text if feed_updated_el is not None else ""

        entries = []
        for entry in root.findall(f"{{{ATOM_NS}}}entry"):
            title_el = entry.find(f"{{{ATOM_NS}}}title")
            updated_el = entry.find(f"{{{ATOM_NS}}}updated")
            link_el = entry.find(f"{{{ATOM_NS}}}link")
            content_el = entry.find(f"{{{ATOM_NS}}}content")

            title = title_el.text if title_el is not None else "Untitled"
            updated = updated_el.text if updated_el is not None else ""
            link = link_el.get("href") if link_el is not None else "#"
            html_content = content_el.text if content_el is not None else ""

            # Clean up CDATA-wrapped content
            html_content = html_content.strip() if html_content else ""

            categories = extract_categories(html_content)
            plain_text = strip_html_tags(html_content)

            # Format date nicely
            try:
                dt = datetime.fromisoformat(updated.replace("Z", "+00:00"))
                formatted_date = dt.strftime("%B %d, %Y")
                iso_date = dt.isoformat()
            except Exception:
                formatted_date = updated
                iso_date = updated

            entries.append(
                {
                    "title": title,
                    "updated": iso_date,
                    "formatted_date": formatted_date,
                    "link": link,
                    "html_content": html_content,
                    "plain_text": plain_text,
                    "categories": categories,
                }
            )

        return jsonify(
            {
                "ok": True,
                "feed_updated": feed_updated,
                "entries": entries,
                "fetched_at": datetime.now(timezone.utc).isoformat(),
            }
        )

    except Exception as exc:
        return jsonify({"ok": False, "error": str(exc)}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
