#!/usr/bin/env python3
"""Step 1: extract villages (Fraktionen), school areas and hospital areas from swissNAMES3D 2026.

Usage: ~/.cache/orte-3d-venv/bin/python -I build/01_places.py
Reads the raw ZIP in ~/.cache/erreichbarkeit-gr/names/ (never copied into the repo).
Writes data/places_raw.json: villages inside Graubuenden (>= 20 inhabitants) and all school /
hospital areas inside Graubuenden plus a 20 km margin (targets outside the canton are marked later).
Coordinates: LV95 metres."""
import csv, io, json, zipfile
from pathlib import Path
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
from shapely.strtree import STRtree

HOME = Path.home()
ZIP = HOME / ".cache/erreichbarkeit-gr/names/sn.zip"
ATLAS = Path("/home/julian/claude_code_git_workspace/graubuenden-3d/atlas.json")
OUT = Path(__file__).resolve().parent.parent / "data" / "places_raw.json"
MARGIN = 20000
OK_CATS = {"20 bis 49", "50 bis 99", "100 bis 999", "1'000 bis 1'999", "2'000 bis 9'999",
           "10'000 bis 49'999", "50'000 bis 100'000", "> 100'000"}

atlas = json.load(open(ATLAS))
polys, meta = [], []
for g in atlas["gemeinden"]:
    for ring in g["ringe"]:
        p = Polygon([(2700000 + x * 1000, 1100000 + y * 1000) for x, y in ring]).buffer(0)
        polys.append(p); meta.append(g)
tree = STRtree(polys)
gr = unary_union(polys)
gr_margin = gr.buffer(MARGIN)


def gemeinde(e, n):
    pt = Point(e, n)
    hits = [i for i in tree.query(pt) if polys[i].contains(pt)]
    if hits:
        return meta[hits[0]], True
    # on a boundary / generalised ring: nearest municipality within 300 m
    i = tree.nearest(pt)
    return (meta[i], False) if polys[i].distance(pt) < 300 else (None, False)


def rows(z, name):
    return csv.DictReader(io.TextIOWrapper(z.open(name), encoding="utf-8-sig", newline=""), delimiter=";")


z = zipfile.ZipFile(ZIP)
frakt, ziele = [], []
for r in rows(z, "swissNAMES3D_PKT.csv"):
    if r["OBJEKTART"] in ("Ort", "Ortsteil") and r["EINWOHNERKATEGORIE"] in OK_CATS:
        e, n = float(r["E"]), float(r["N"])
        if gr.contains(Point(e, n)):
            g, inside = gemeinde(e, n)
            if g:
                frakt.append({"uuid": r["UUID"], "name": r["NAME"], "status": r["STATUS"], "art": r["OBJEKTART"], "ew": r["EINWOHNERKATEGORIE"],
                              "e": e, "n": n, "bfs": g["bfs"], "gemeinde": g["name"]})
# swissNAMES3D lists one row per NAME: a place with a German and a Romansh name (or an official and a customary name)
# appears twice with the same UUID and coordinates. Keep one row per UUID (official name first), the other names become `alt`.
by = {}
for f in frakt:
    by.setdefault(f["uuid"], []).append(f)
frakt = []
for rows_ in by.values():
    rows_.sort(key=lambda f: (f["status"] != "offiziell", f["name"]))
    first = dict(rows_[0], alt=[f["name"] for f in rows_[1:]])
    del first["status"], first["uuid"]
    frakt.append(first)
frakt.sort(key=lambda f: (f["bfs"], f["name"]))
for r in rows(z, "swissNAMES3D_PLY.csv"):
    if r["OBJEKTART"] in ("Schul- und Hochschulareal", "Spitalareal"):
        e, n = float(r["E"]), float(r["N"])
        if gr_margin.contains(Point(e, n)):
            g, _ = gemeinde(e, n)
            ziele.append({"name": r["NAME"], "art": r["OBJEKTART"], "isced": r["ISCED_STUFE"], "e": e, "n": n,
                          "in_gr": bool(g), "bfs": g["bfs"] if g else None, "gemeinde": g["name"] if g else None})
OUT.write_text(json.dumps({"fraktionen": frakt, "ziele": ziele}, ensure_ascii=False))
print(len(frakt), "Fraktionen;", len(ziele), "Ziele")
