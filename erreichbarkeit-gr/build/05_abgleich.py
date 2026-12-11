#!/usr/bin/env python3
"""Step 5: compare swissNAMES3D school areas with the official AVS school directory (gr.ch, 'Standorte').

Usage: python3 -I build/05_abgleich.py   (reads ~/.cache/erreichbarkeit-gr/web/standorte.html)
For every AVS location with level P (primary) / Sek I (lower secondary) the nearest swissNAMES3D area of the same
ISCED level is looked up, using the village coordinates from swissNAMES3D (matched by name). Writes data/abgleich_schulen.json."""
import html, json, math, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
s = open(Path.home() / ".cache/erreichbarkeit-gr/web/standorte.html", encoding="utf-8", errors="replace").read()
s = re.sub(r"<script.*?</script>|<style.*?</style>", "", s, flags=re.S)
rows = []
for r in re.findall(r"<tr.*?</tr>", s, flags=re.S)[1:]:
    c = [html.unescape(re.sub("<.*?>", "", x)).strip() for x in re.findall(r"<t[dh].*?</t[dh]>", r, flags=re.S)]
    if len(c) == 7:
        rows.append(dict(zip(["ort", "plz", "name", "adresse", "stufe", "traeger", "bezirk"], c)))
fr = json.load(open(ROOT / "data/places_raw.json"))["fraktionen"]
tg = json.load(open(ROOT / "data/targets.json"))
raw = json.load(open(ROOT / "data/places_raw.json"))["ziele"]
isced = {"P": [z for z in raw if z["isced"] == "ISCED 1" and z["in_gr"]], "Sek I": [z for z in raw if z["isced"] == "ISCED 2" and z["in_gr"]]}
byname = {}
for f in fr:
    byname.setdefault(f["name"].split(",")[0].strip().lower(), []).append(f)
out, nomatch = [], []
for r in rows:
    for lvl in ("P", "Sek I"):
        if re.search(rf"\b{lvl}\b", r["stufe"]):
            key = r["ort"].split(",")[0].strip().lower()
            cands = byname.get(key)
            if not cands:
                nomatch.append((r["ort"], lvl)); continue
            f = cands[0]
            d, z = min((math.hypot(z["e"] - f["e"], z["n"] - f["n"]), z) for z in isced[lvl]) if False else min(((math.hypot(z["e"] - f["e"], z["n"] - f["n"]), z["name"]) for z in isced[lvl]))
            out.append({"ort": r["ort"], "stufe": lvl, "traeger": r["traeger"], "naechstes_areal": z, "distanz_m": round(d)})
far = [o for o in out if o["distanz_m"] > 1500]
Path(ROOT / "data/abgleich_schulen.json").write_text(json.dumps({"avs_zeilen": len(rows), "geprueft": len(out), "ohne_ortstreffer": nomatch, "ferne": far}, ensure_ascii=False, indent=1))
print(len(rows), "AVS rows;", len(out), "level-locations matched;", len(nomatch), "without village match;", len(far), "with swissNAMES3D area >1.5 km away")
for o in far: print(o)
print("no match:", nomatch)
