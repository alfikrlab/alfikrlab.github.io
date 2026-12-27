import json
import os
import re
from datetime import datetime

DATA_FILE = "data/posts.json"
DRAFTS_DIR = "drafts"

os.makedirs("data", exist_ok=True)
os.makedirs(DRAFTS_DIR, exist_ok=True)


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    return re.sub(r"[\s_-]+", "-", text)


def sync_drafts():
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            posts = json.load(f)
    else:
        posts = []

    existing_slugs = {p.get("slug") for p in posts}
    added = 0

    for fname in sorted(os.listdir(DRAFTS_DIR)):
        if not fname.endswith(".html"):
            continue
        slug = fname.replace(".html", "")
        if slug in existing_slugs:
            continue

        fpath = os.path.join(DRAFTS_DIR, fname)
        with open(fpath, "r", encoding="utf-8") as f:
            content = f.read().strip()

        title_match = re.search(r"<h1[^>]*>(.*?)</h1>", content, re.IGNORECASE | re.DOTALL)
        title = re.sub(r"<[^>]+>", "", title_match.group(1)).strip() if title_match else slug.replace("-", " ").title()

        posts.append({
            "title": title,
            "slug": slugify(slug),
            "date": datetime.now().strftime("%d %b %Y"),
            "content": content,
        })
        added += 1
        print(f"[+] Ditambahkan: {title}")

    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(posts, f, ensure_ascii=False, indent=2)

    print(f"Selesai! Total artikel: {len(posts)} (Baru: {added})")


if __name__ == "__main__":
    sync_drafts()
