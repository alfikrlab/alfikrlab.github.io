import json
import os
import re
from datetime import datetime
from urllib.parse import quote

SITE_URL = "https:" + chr(47)*2 + "lab" + chr(46) + "alfikr" + chr(46) + "my" + chr(46) + "id"
DATA_FILE = "data" + chr(47) + "posts.json"
SITEMAP_FILE = "sitemap.xml"
ROBOTS_FILE = "robots.txt"

def make_slug(text, fallback):
    if not text:
        return fallback
    s = re.sub(r"[^a-z0-9\s-]", "", text.lower()).strip()
    s = re.sub(r"\s+", "-", s).strip("-")[:60]
    return s or fallback

def generate_seo_files():
    posts = json.load(open(DATA_FILE, encoding="utf-8")) if os.path.exists(DATA_FILE) else []
    today = datetime.now().strftime("%Y-%m-%d")

    urls = [
        f"  <url>\n    <loc>{SITE_URL}/</loc>\n    <lastmod>{today}</lastmod>\n    <priority>1.0</priority>\n  </url>"
    ]

    for idx, p in enumerate(posts):
        slug = p.get("slug") or make_slug(p.get("title", ""), f"post-{idx}")
        loc = f"{SITE_URL}/?post={quote(slug)}"
        urls.append(
            f"  <url>\n    <loc>{loc}</loc>\n    <lastmod>{today}</lastmod>\n    <priority>0.8</priority>\n  </url>"
        )

    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    open(SITEMAP_FILE, "w", encoding="utf-8").write(sitemap_xml)

    robots_txt = f"User-agent: *\nAllow: /\nDisallow: /admin.html\n\nSitemap: {SITE_URL}/sitemap.xml\n"
    open(ROBOTS_FILE, "w", encoding="utf-8").write(robots_txt)

    print(f"SUKSES: {SITEMAP_FILE} ({len(urls)} URL) & {ROBOTS_FILE} berhasil dibuat!")

if __name__ == "__main__":
    generate_seo_files()
