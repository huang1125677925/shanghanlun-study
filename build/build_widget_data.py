#!/usr/bin/env python3
"""Generate the small, offline article source used by the Android home widget."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
source = ROOT / "app/www/data.js"
out = ROOT / "android/assets/widget_articles.json"
raw = source.read_text(encoding="utf-8").strip()
prefix = "window.DATA = "
if not raw.startswith(prefix):
    raise SystemExit("Unexpected data.js prefix")
data = json.loads(raw[len(prefix):].rstrip(";"))
sections = data["sections"]
articles = []
for article in data["articles"]:
    sec = sections[article["sec"]]
    articles.append({
        "id": article["id"],
        "text": article["text"],
        "section": sec["short"],
        "formulas": " · ".join(article.get("fangs", [])),
    })
if len(articles) != 398 or [a["id"] for a in articles] != list(range(1, 399)):
    raise SystemExit("Widget article source must contain article ids 1..398")
if any(not a["text"].strip() or not a["section"] for a in articles):
    raise SystemExit("Widget article text/section cannot be empty")
out.write_text(json.dumps({"version": 1, "articles": articles}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"wrote {out}: {len(articles)} offline widget articles")
