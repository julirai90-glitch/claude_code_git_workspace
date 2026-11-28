#!/usr/bin/env python3
"""Inline the map data and all scripts into one self-contained index.html."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
html = (ROOT / "src/template.html").read_text()
code = "\n".join(p.read_text() for p in sorted((ROOT / "src").glob("*.js")))
data = (ROOT / "data/map.json").read_text().replace("</", "<\\/")
html = html.replace("/*CODE*/", code).replace("/*MAP*/null", data)
(ROOT / "index.html").write_text(html)
print("index.html", len(html.encode()) // 1024, "kB")
