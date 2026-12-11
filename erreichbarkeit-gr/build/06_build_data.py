#!/usr/bin/env python3
"""Step 6: build the compact data file used by karte.html and suche.html.

Usage: ~/.cache/orte-3d-venv/bin/python -I build/06_build_data.py
Inputs: data/raw_main.json (step 3), graubuenden-3d/atlas.json (municipality outlines, BFS), data/places_raw.json.
Output: erreichbarkeit.json (outlines simplified to ~80 m, villages with results, summary statistics)."""
import json, statistics
from pathlib import Path
from shapely.geometry import Polygon

ROOT = Path(__file__).resolve().parent.parent
raw = json.load(open(ROOT / "data/raw_main.json"))
atlas = json.load(open(Path("/home/julian/claude_code_git_workspace/graubuenden-3d/atlas.json")))
TYPES = ["primar", "ober", "mittel", "spital"]
LAND = [("Bellinzona", "TI"), ("Faido", "TI"), ("Acquarossa", "TI"), ("Sargans", "SG"), ("Grabs", "SG"), ("Walenstadt", "SG"),
        ("Glarus", "GL"), ("Uri", "UR"), ("Liechtenstein", "FL"), ("Vaduz", "FL")]


def land(name):
    for k, v in LAND:
        if k in name:
            return v
    return "ausserhalb GR"


def pack(r):
    if not r:
        return None
    o = {"m": round(r["min"]), "mo": "f" if r["mode"] == "fuss" else "o", "u": r["umst"], "z": r["ziel"], "g": r["in_gr"]}
    if not r["in_gr"]:
        o["l"] = land(r["ziel"])
    if r["mode"] == "oev":
        o["d"], o["a"] = r["dep"], r["arr"]
        ab = r.get("abend")
        o["e"] = {"d": ab["dep"], "a": ab["arr"], "u": ab["umst"]} if ab else None
    return o


gem = []
for g in atlas["gemeinden"]:
    rings = []
    for ring in g["ringe"]:
        p = Polygon(ring).buffer(0).simplify(0.08)
        for q in (p.geoms if p.geom_type == "MultiPolygon" else [p]):
            if not q.is_empty and q.area > 0.02:
                rings.append([[round(x, 2), round(y, 2)] for x, y in q.exterior.coords[:-1]])
    gem.append({"b": g["bfs"], "n": g["name"], "ew": g["einwohner"], "r": rings})
dorf = []
for i, d in enumerate(raw["dorf"]):
    res = {}
    for t in TYPES:
        a, g = pack(d["res"][t + "|all"]), pack(d["res"][t + "|gr"])
        res[t] = {"a": a} if a == g else {"a": a, "g": g}
    dorf.append({"i": i, "n": d["name"], "a": d["alt"], "b": d["bfs"], "ew": d["ew"], "x": round((d["e"] - 2700000) / 1000, 2), "y": round((d["n"] - 1100000) / 1000, 2),
                 "h": d["halt"], "hm": round(d["halt_min"]), "oh": d["ohne_halt"], "r": res})
med = {}
for t in TYPES:
    for scope in ("a", "g"):
        v = [x["r"][t].get(scope, x["r"][t]["a"]) for x in dorf]
        m = [r["m"] for r in v if r]
        med[f"{t}|{scope}"] = {"median": statistics.median(m), "n": len(m), "keine": len(v) - len(m)}
out = {"meta": {"fahrplan": "Fahrplan 2027 (GTFS-Feed %s)" % raw["feed"], "tag": "Dienstag, 19. Januar 2027", "stand": "11.12.2026",
                "quelle": "opentransportdata.swiss, swisstopo (swissNAMES3D), BFS", "anzahl_dorf": len(dorf)},
       "median": med, "gem": gem, "dorf": dorf}
Path(ROOT / "erreichbarkeit.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print(len(gem), "Gemeinden", len(dorf), "Fraktionen", (ROOT / "erreichbarkeit.json").stat().st_size // 1024, "KB")
print({k: v for k, v in med.items()})
