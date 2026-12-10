#!/usr/bin/env python3
"""Inline town settings, map (and terrain) and all scripts into one self-contained index.html per town.

Usage: python3 build/bundle.py [glarus|chur ...]   (default: every town)"""
import json
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent
FOLDERS = {"glarus": ENGINE, "chur": ENGINE.parent / "chur-spiel", "hombrechtikon": ENGINE.parent / "hombrechtikon-spiel", "stmoritz": ENGINE.parent / "stmoritz-spiel"}
TITLES = {"glarus": "Zigerkurier – Fahrspiel auf dem Stadtplan von Glarus",
          "chur": "Redaktionsschluss – Fahrspiel auf dem Stadtplan von Chur",
          "hombrechtikon": "Hombifahrt – Fahrspiel auf dem Ortsplan von Hombrechtikon",
          "stmoritz": "Redaktionsschluss St. Moritz – Fahrspiel auf dem Ortsplan von St. Moritz"}

for town in sys.argv[1:] or list(FOLDERS):
    root = FOLDERS[town]
    data = json.loads((root / "data/map.json").read_text())
    height = root / "data/height.json"
    if height.exists():
        data["height"] = json.loads(height.read_text())
    bus = root / "data/bus.json"
    if bus.exists():
        data["bus"] = json.loads(bus.read_text())
    code = (ENGINE / f"towns/{town}.js").read_text() + "\n".join(p.read_text() for p in sorted((ENGINE / "src").glob("*.js")))
    payload = json.dumps(data, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
    html = (ENGINE / "src/template.html").read_text()
    html = html.replace("{{TITLE}}", TITLES[town]).replace("{{TOWN}}", {"stmoritz": "St. Moritz"}.get(town, town.capitalize()))
    html = html.replace("/*CODE*/", code).replace("/*MAP*/null", payload)
    (root / "index.html").write_text(html)
    print(town, "index.html", len(html.encode()) // 1024, "kB")
