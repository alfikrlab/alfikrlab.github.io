import json
import os
import re
from datetime import datetime, timezone
from email.utils import format_datetime
from urllib.parse import quote
from xml.sax.saxutils import escape

SITE_URL = "https://lab.alfikr.my.id"
DATA_FILE = "data/posts.json"
SETTINGS_FILE = "data/settings.json"
SITEMAP_FILE = "sitemap.xml"
ROBOTS_FILE = "robots.txt"
FEED_FILE = "feed.xml"

MONTH_MAP = {
    "jan": 1, "januari": 1, "january": 1,
    "feb": 2, "februari": 2, "february": 2,
    "mar": 3, "maret": 3, "march": 3,
    "apr": 4, "april": 4,
    "mei": 5, "may": 5,
    "jun": 6, "juni": 6, "june": 6,
    "jul": 7, "juli": 7, "july": 7,
    "agu": 8, "ags": 8, "agustus": 8, "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "okt": 10, "oktober": 10, "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "des": 12, "desember": 12, "dec": 12, "december": 12,
}


def make_slug(text, fallback):
    if not text:
        return fallback
    s = re.sub(r"[^a-z0-9\s-]", "", str(text).lower()).strip()
    s = re.sub(r"\s+", "-", s)[:60].strip("-")
    return s or fallback


def parse_date(value):
    if not value:
        return None
    s = str(value).strip()
    m = re.match(r"^(\d{4})-(\d{1,2})-(\d{1,2})", s)
    if m:
        try:
            return datetime(int(m.group(1)), int(m.group(2)), int(m.group(3)), tzinfo=timezone.utc)
        except ValueError:
            return None
    m = re.match(r"^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$", s)
    if m:
        month = MONTH_MAP.get(m.group(2).lower())
        if month:
            try:
                return datetime(int(m.group(3)), month, int(m.group(1)), tzinfo=timezone.utc)
            except ValueError:
                return None
    return None


def strip_html(html):
    text = re.sub(r"<[^>]+>", " ", str(html or ""))
    return re.sub(r"\s+", " ", text).strip()


def load_settings():
    cfg = {
        "siteName": "Alfikr|Lab",
        "authorBio": "Catatan eksperimen web, kode ringan, dan pemikiran teknis.",
    }
    if not os.path.exists(SETTINGS_FILE):
        return cfg
    try:
        with open(SETTINGS_FILE, encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, dict):
            cfg["siteName"] = str(data.get("siteName") or cfg["siteName"])
            cfg["authorBio"] = str(data.get("authorBio") or cfg["authorBio"])
    except (OSError, json.JSONDecodeError) as e:
        print(f"PERINGATAN: gagal baca {SETTINGS_FILE}: {e}")
    return cfg


def generate_seo_files():
    if not os.path.exists(DATA_FILE):
        raise SystemExit(f"GAGAL: {DATA_FILE} tidak ditemukan.")
    try:
        with open(DATA_FILE, encoding="utf-8") as f:
            loaded = json.load(f)
    except json.JSONDecodeError as e:
        raise SystemExit(f"GAGAL: JSON {DATA_FILE} rusak: {e}")
    if not isinstance(loaded, list):
        raise SystemExit(f"GAGAL: {DATA_FILE} harus berupa array JSON.")

    settings = load_settings()
    today_dt = datetime.now(timezone.utc)
    today_str = today_dt.strftime("%Y-%m-%d")

    seen = set()
    duplicates = []
    entries = []
    latest_dt = None

    for idx, p in enumerate(loaded):
        if not isinstance(p, dict):
            print(f"PERINGATAN: item #{idx} bukan object, dilewati.")
            continue
        if str(p.get("status") or "").strip().lower() == "draft":
            continue

        title = str(p.get("title") or "").strip()
        if not title:
            print(f"PERINGATAN: item #{idx} tidak punya title.")

        is_page = str(p.get("type") or "post").strip().lower() == "page"
        prefix = "page" if is_page else "post"
        slug = make_slug(p.get("slug") or title, f"{prefix}-{idx}")

        key = (prefix, slug)
        if key in seen:
            duplicates.append(f"{prefix}:{slug}")
        seen.add(key)

        dt_pub = parse_date(p.get("date"))
        dt_mod = parse_date(p.get("updatedAt")) or dt_pub
        if not dt_pub and p.get("date"):
            print(f"PERINGATAN: tanggal tidak dikenali pada '{slug}': {p.get('date')}")
        if dt_mod and (latest_dt is None or dt_mod > latest_dt):
            latest_dt = dt_mod

        excerpt = str(p.get("excerpt") or "").strip()
        if not excerpt and not is_page:
            plain = strip_html(p.get("content"))
            excerpt = plain[:157].rsplit(" ", 1)[0] + "..." if len(plain) > 160 else plain
            print(f"PERINGATAN: excerpt kosong pada '{slug}', pakai potongan konten.")

        entries.append({
            "idx": idx,
            "is_page": is_page,
            "prefix": prefix,
            "slug": slug,
            "title": title or slug,
            "excerpt": excerpt,
            "dt_pub": dt_pub,
            "dt_mod": dt_mod,
        })

    if duplicates:
        raise SystemExit("GAGAL: slug duplikat: " + ", ".join(duplicates))

    home_lastmod = (latest_dt or today_dt).strftime("%Y-%m-%d")
    urls = [
        f"  <url>\n    <loc>{escape(SITE_URL)}/</loc>\n    <lastmod>{home_lastmod}</lastmod>\n    <priority>1.0</priority>\n  </url>"
    ]
    for it in entries:
        loc = escape(f"{SITE_URL}/?{it['prefix']}={quote(it['slug'], safe='-')}")
        lastmod = it["dt_mod"].strftime("%Y-%m-%d") if it["dt_mod"] else today_str
        prio = "0.9" if it["is_page"] else "0.8"
        urls.append(
            f"  <url>\n    <loc>{loc}</loc>\n    <lastmod>{lastmod}</lastmod>\n    <priority>{prio}</priority>\n  </url>"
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

    posts_only = [it for it in entries if not it["is_page"]]
    posts_only.sort(
        key=lambda x: (x["dt_pub"] is not None, x["dt_pub"] or datetime(1970, 1, 1, tzinfo=timezone.utc), x["idx"]),
        reverse=True,
    )
    rss_items = []
    for it in posts_only[:20]:
        link = escape(f"{SITE_URL}/?post={quote(it['slug'], safe='-')}")
        pub_tag = f"\n      <pubDate>{format_datetime(it['dt_pub'])}</pubDate>" if it["dt_pub"] else ""
        rss_items.append(
            "    <item>\n"
            f"      <title>{escape(it['title'])}</title>\n"
            f"      <link>{link}</link>\n"
            f"      <guid isPermaLink=\"true\">{link}</guid>"
            f"{pub_tag}\n"
            f"      <description>{escape(it['excerpt'])}</description>\n"
            "    </item>"
        )

    feed_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        "  <channel>\n"
        f"    <title>{escape(settings['siteName'])}</title>\n"
        f"    <link>{escape(SITE_URL)}/</link>\n"
        f"    <description>{escape(settings['authorBio'])}</description>\n"
        "    <language>id</language>\n"
        f"    <lastBuildDate>{format_datetime(latest_dt or today_dt)}</lastBuildDate>\n"
        f'    <atom:link href="{escape(SITE_URL)}/{FEED_FILE}" rel="self" type="application/rss+xml" />\n'
        + "\n".join(rss_items)
        + "\n  </channel>\n"
        "</rss>\n"
    )
    with open(FEED_FILE, "w", encoding="utf-8") as f:
        f.write(feed_xml)

    print(f"SUKSES: {SITEMAP_FILE} ({len(urls)} URL), {ROBOTS_FILE}, & {FEED_FILE} ({len(rss_items)} post) berhasil dibuat!")


if __name__ == "__main__":
    generate_seo_files()
