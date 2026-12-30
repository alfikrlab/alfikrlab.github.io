import json
import os
import re
from datetime import datetime
from urllib.parse import quote

SITE_URL = "https://lab.alfikr.my.id"
DATA_FILE = "data/posts.json"
SITEMAP_FILE = "sitemap.xml"
ROBOTS_FILE = "robots.txt"

def make_slug(text, fallback):
    if not text:
        return fallback
    s = re.sub(r"[^a-z0-9\s-]", "", text.lower()).strip()
    s = re.sub(r"\s+", "-", s).strip("-")[:60]
    return s or fallback

def generate_seo_files():
    items = []
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, encoding="utf-8") as f:
            items = json.load(f)

    today = datetime.now().strftime("%Y-%m-%d")

    urls = [
        f"  <url>\n    <loc>{SITE_URL}/</loc>\n    <lastmod>{today}</lastmod>\n    <priority>1.0</priority>\n  </url>"
    ]

    for idx, p in enumerate(items):
        is_page = p.get("type") == "page"
        prefix = "page" if is_page else "post"
        slug = p.get("slug") or make_slug(p.get("title", ""), f"{prefix}-{idx}")
        loc = f"{SITE_URL}/?{prefix}={quote(slug)}"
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

    robots_txt = f"User-agent: *\nAllow: /\nDisallow: /admin.html\n\nSitemap: {SITE_URL}/sitemap.xml\n"
    with open(ROBOTS_FILE, "w", encoding="utf-8") as f:
        f.write(robots_txt)

    print(f"SUKSES: {SITEMAP_FILE} ({len(urls)} URL) & {ROBOTS_FILE} berhasil dibuat!")

if __name__ == "__main__":
    generate_seo_files()
