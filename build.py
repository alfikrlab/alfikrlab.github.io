import json
import os
import re
from datetime import datetime
from urllib.parse import quote
from xml.sax.saxutils import escape

SITE_URL = "https://lab.alfikr.my.id"
DATA_FILE = "data/posts.json"
SITEMAP_FILE = "sitemap.xml"
ROBOTS_FILE = "robots.txt"


def make_slug(text, fallback):
    if not text:
        return fallback
    s = re.sub(r"[^a-z0-9\s-]", "", text.lower()).strip()
    s = re.sub(r"\s+", "-", s)[:60].strip("-")
    return s or fallback


def generate_seo_files():
    items = []
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, encoding="utf-8") as f:
            loaded = json.load(f)
            if isinstance(loaded, list):
                items = loaded

    today = datetime.now().strftime("%Y-%m-%d")

    urls = [
        f"  <url>\n    <loc>{escape(SITE_URL)}/</loc>\n    <lastmod>{today}</lastmod>\n    <priority>1.0</priority>\n  </url>"
    ]

    for idx, p in enumerate(items):
        if not isinstance(p, dict):
            continue
        is_page = p.get("type") == "page"
        prefix = "page" if is_page else "post"
        slug = str(p.get("slug") or make_slug(p.get("title", ""), f"{prefix}-{idx}"))
        loc = escape(f"{SITE_URL}/?{prefix}={quote(slug, safe='-')}")
        prio = "0.9" if is_page else "0.8"
        urls.append(
            f"  <url>\n    <loc>{loc}</loc>\n    <lastmod>{today}</lastmod>\n    <priority>{prio}</priority>\n  </url>"
        )

    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    with open(SITEMAP_FILE, "w", encoding="utf-8") as f:
        f.write(sitemap_xml)

    robots_txt = (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin.html\n\n"
        f"Sitemap: {SITE_URL}/sitemap.xml\n"
    )
    with open(ROBOTS_FILE, "w", encoding="utf-8") as f:
        f.write(robots_txt)

    print(f"SUKSES: {SITEMAP_FILE} ({len(urls)} URL) & {ROBOTS_FILE} berhasil dibuat!")


if __name__ == "__main__":
    generate_seo_files()