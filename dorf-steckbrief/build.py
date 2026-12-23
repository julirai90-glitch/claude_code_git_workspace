#!/usr/bin/env python3
"""Build daten.json for the 'Ihr Dorf in Zahlen' profile embed.

Joins existing project datasets by BFS number (100 municipalities, status 2025+).
Run from graubuenden-stats/: python3 dorf-steckbrief/build.py
"""
import base64, gzip, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent / "daten.json"


def load(p):
    return json.load(open(ROOT / p, encoding="utf-8"))


# --- base: Häuser-Atlas (GWR export 2026-11-20, STATPOP 2025) -------------
atlas = load("graubuenden-3d/atlas.json")
G = {}
for g in atlas["gemeinden"]:
    wohn = g["wohn"]  # residential buildings per period, [0] = before 1919
    total = sum(wohn)
    G[g["bfs"]] = {
        "bfs": g["bfs"], "name": g["name"], "ew2025": g["einwohner"],
        "haus_vor1919": wohn[0], "haus_total": total,
        "haus_anteil": round(100 * wohn[0] / total, 1) if total else None,
    }
assert len(G) == 100, len(G)

# --- official area (fetch_flaeche.py); atlas "flaeche_km2" is simplified for the map -> not used ---
flaeche = load("dorf-steckbrief/flaeche.json")
for b, f in flaeche["gemeinden"].items():
    G[int(b)]["km2"] = round(f["ha"] / 100, 1)

# --- 3D: own model folder or shared viewer ---------------------------------
ort3d = {m["bfs"]: m["ordner"] for m in atlas["modelle"]}
ort3dname = {m["bfs"]: m["name"] for m in atlas["modelle"]}
viewer = {d["bfs"] for d in load("gemeinden-3d/daten/index.json")}
for b, g in G.items():
    if b in ort3d:
        g["d3"] = f"{ort3d[b]}/"
        g["d3name"] = ort3dname[b]
    elif b in viewer:
        g["d3"] = f"gemeinden-3d/index.html?g={b}"
    else:
        g["d3"] = None

# --- second homes (AWT GR, March 2026) -------------------------------------
for z in load("zweitwohnungen_data.json")["gemeinden"]:
    b = int(z["bfs"])
    G[b]["zwg_anteil"] = round(z["aktuell"]["anteil"], 1)

# --- population 2055 (Wüest Partner / ARE GR, June 2025, medium scenario) ---
h = (ROOT / "ausgaben/10-bevoelkerung-2055/10-bevoelkerung-2055.html").read_text(encoding="utf-8")
for p in json.loads(re.search(r"const DATA = (\[.*?\]);", h, re.S).group(1)):
    b = int(p["geo"])
    G[b]["pop2025_wp"] = p["pop2025"]
    G[b]["pop2055"] = p["pop2055"]
    G[b]["pop_delta"] = round(100 * (p["pop2055"] / p["pop2025"] - 1), 1) + 0.0  # avoid -0.0

# --- average age 2024 (AWT GR); Tschiertschen-Praden (3932) folded into Chur --
dem = {g["nr"]: g for g in load("ausgaben/03-demografie/gemeinden_demografie_2024.json")["gemeinden"]}
if 3932 in dem:
    c, t = dem[3901], dem.pop(3932)
    n = c["total"] + t["total"]
    c["avg_age"] = (c["avg_age"] * c["total"] + t["avg_age"] * t["total"]) / n
    c["total"] = n
    c["frauen"] += t["frauen"]
for b, d in dem.items():
    G[b]["alter"] = round(d["avg_age"], 1)
    # share of women, same dataset as the average age (AWT GR 2024)
    G[b]["fr_anteil"] = round(100 * d["frauen"] / d["total"], 1)
    G[b]["fr_anzahl"], G[b]["fr_total"] = d["frauen"], d["total"]

# --- winter sun, main place (shade model, Copernicus GLO-30) ----------------
s = (ROOT / "schattenseite/data/places.js").read_text(encoding="utf-8")
places = json.loads(gzip.decompress(base64.b64decode(re.search(r'PLACES_B64="([^"]+)"', s).group(1))))["places"]
byname = {g["name"]: b for b, g in G.items()}
byname.update({"Obersaxen-Mundaun": 3988, "Roveredo GR": byname["Roveredo (GR)"]})  # name variants in shade data
# shade data has no population there and no place named like the municipality -> list order would decide
HAUPTORT = {3506: ("Lenzerheide", "Lenzerheide/Lai"), 3986: ("Sedrun", "Sedrun")}  # (shade name, accessibility name)
best = {}
unmatched = set()
for p in places:
    b = byname.get(p["g"])
    if b is None:
        unmatched.add(p["g"]); continue
    # prefer villages/towns; hamlets only if a municipality has nothing else
    key = (HAUPTORT.get(b, ("",))[0] == p["n"], p["t"] != "hamlet", re.sub(r" (GR|\(GR\))$", "", p["n"]) == G[b]["name"], p.get("pop") or 0)
    if b not in best or key > best[b][0]:
        best[b] = (key, p)
for b, (_, p) in best.items():
    st = p["s"]
    G[b]["sonne_ort"] = re.sub(r" (GR|\(GR\))$", "", p["n"])
    G[b]["sonne_dez"] = round(st["decH"])         # hours of direct sun in December
    G[b]["sonne_dez_flach"] = round(st["decFlatH"])  # same without mountains
    G[b]["sonne_dunkel"] = st["dark"]             # days without any direct sun

def clean(n):
    return re.sub(r" (GR|\(GR\))$", "", n)


# --- public transport to hospital, main place (model, timetable 2027) -------
e = load("erreichbarkeit-gr/erreichbarkeit.json")
RANK = {"10'000 bis 49'999": 6, "2'000 bis 9'999": 5, "1'000 bis 1'999": 4,
        "100 bis 999": 3, "50 bis 99": 2, "20 bis 49": 1}
main = {}
for d in e["dorf"]:
    b = d["b"]
    same = clean(d["n"]) == clean(G[b].get("sonne_ort", "")) or HAUPTORT.get(b, ("", ""))[1] == d["n"]  # same place as sun tile
    key = (same, d["n"] == G[b]["name"], RANK.get(d["ew"], 0))
    if b not in main or key > main[b][0]:
        main[b] = (key, d)
for b, (_, d) in main.items():
    sp = d["r"].get("spital", {}).get("a")
    G[b]["spital_ort"] = clean(d["n"])
    G[b]["spital_min"] = sp["m"] if sp else None
    G[b]["spital_ziel"] = sp["z"] if sp else None
    ms = d["r"].get("mittel", {}).get("a")  # all targets incl. schools outside GR
    G[b]["mittel_min"] = ms["m"] if ms else None
    G[b]["mittel_ziel"] = ms["z"] if ms else None

# --- cross-border commuters per 100 employed, 2023 (AWT GR; article 15.06.2026) ---
for name, x in load("ausgaben/08-grenzgaenger/grenzgaenger_compact.json")["pro_gemeinde"].items():
    b = x["bfs_nr"]
    G[b]["gg_quote"] = x["quote_prozent"]
    G[b]["gg_besch"] = x["beschaeftigte"]
    G[b]["gg_anzahl"] = round(x["jahresreihe"]["2023"])
# 6 small municipalities are not in the commuter dataset -> shown as "kein Wert"

# --- checks -----------------------------------------------------------------
# every source must cover all 100 municipalities (a gap would otherwise only show as "ohne Wert")
for k in ["ew2025", "km2", "zwg_anteil", "pop_delta", "alter", "sonne_ort", "spital_ort"]:
    gaps = [g["name"] for g in G.values() if g.get(k) is None]
    assert not gaps, f"{k}: keine Zeile in der Quelle fuer {gaps}"
laax = next(g for g in G.values() if g["name"] == "Laax")
assert (laax["haus_vor1919"], laax["haus_total"]) == (62, 942), laax  # STAND-2026-12-17.md
missing = {k: [g["name"] for g in G.values() if g.get(k) is None]
           for k in ["zwg_anteil", "pop_delta", "alter", "sonne_dez", "spital_min", "mittel_min", "gg_quote", "fr_anteil", "d3"]}
for k, v in missing.items():
    print(f"{k}: {len(v)} ohne Wert {v[:8]}", file=sys.stderr)
print("Schatten-Gemeindenamen ohne Treffer:", sorted(unmatched), file=sys.stderr)


# --- map geometry: SVG paths in km (y flipped), for karte.html ---------------
pts = [pt for g in atlas["gemeinden"] for r in g["ringe"] for pt in r]
X0, Y1 = min(p[0] for p in pts), max(p[1] for p in pts)
W, H = max(p[0] for p in pts) - X0, Y1 - min(p[1] for p in pts)
paths = {g["bfs"]: "".join("M" + "L".join(f"{x - X0:.2f},{Y1 - y:.2f}" for x, y in r) + "Z" for r in g["ringe"])
         for g in atlas["gemeinden"]}
json.dump({"w": round(W, 2), "h": round(H, 2), "quelle": atlas["meta"]["quelle_grenzen"], "pfade": paths},
          open(OUT.parent / "geo.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

meta = {
    "stand": "2026-12-23",
    "quellen": {
        "haus": "BFS, Gebäude- und Wohnungsregister (GWR), Export Kanton GR vom 20.11.2026; nur Wohngebäude mit Bauperiode",
        "zwg": "Amt für Wirtschaft und Tourismus GR, data.gr.ch (dvs_awt_soci_20260112), März 2026",
        "pop": "Bevölkerungsperspektive Gemeinden 2025–2055, Wüest Partner AG / ARE GR, Juni 2025, Szenario mittel",
        "alter": "Amt für Wirtschaft und Tourismus GR, ständige Wohnbevölkerung 2024 (Tschiertschen-Praden zu Chur gezählt)",
        "sonne": "Eigene Modellrechnung: Gelände Copernicus GLO-30 und swisstopo, Sonnenstand NOAA; Ortsmitte des grössten Dorfs",
        "mittel": "Eigene Modellrechnung: Fahrplan 2027 (opentransportdata.swiss), Dienstag 19.1.2027, Ankunft bis 08:00; Mittelschulen laut Amt für Höhere Bildung GR (inkl. private), dazu Schulen ausserhalb GR (TI, SG, GL, UR, FL; Auswahl nicht amtlich geprüft)",
        "fr": "Amt für Wirtschaft und Tourismus GR, ständige Wohnbevölkerung 2024 nach Geschlecht (Tschiertschen-Praden zu Chur gezählt)",
        "gg": "Amt für Wirtschaft und Tourismus GR, data.gr.ch: Grenzgänger (dvs_awt_econ_20250513, Jahresmittel 2023) und Beschäftigte (dvs_awt_econ_20250812, 2023); Quote = Grenzgänger pro 100 Beschäftigte",
        "spital": "Eigene Modellrechnung: Fahrplan 2027 (opentransportdata.swiss), Dienstag 19.1.2027, Ankunft bis 08:00; Spitäler auch ausserhalb GR",
        "ew": "BFS STATPOP, ständige Wohnbevölkerung 2025",
        "km2": "swisstopo, swissBOUNDARIES3D, Gemeindefläche inklusive Seen, Abruf vom " + ".".join(str(int(x)) for x in reversed(flaeche["abruf"].split("-"))),
    },
    # clickable originals: [text in the source line, url]; checked 22.12.2026 (HTTP 200)
    "links": {
        "haus": [["Gebäude- und Wohnungsregister (GWR)", "https://www.housing-stat.ch/de/index.html"]],
        "zwg": [["dvs_awt_soci_20260112", "https://data.gr.ch/explore/assets/dvs_awt_soci_20260112/"]],
        "pop": [["Bevölkerungsperspektive Gemeinden 2025–2055", "https://www.gr.ch/DE/institutionen/verwaltung/dvs/are/dienstleistungen/grundlagen/Seiten/Bevoelkerungsperspektive2030.aspx"]],
        "alter": [["ständige Wohnbevölkerung 2024", "https://data.gr.ch/explore/assets/dvs_awt_soci_202502111/"]],
        "mittel": [["opentransportdata.swiss", "https://opentransportdata.swiss/de/"]],
        "fr": [["ständige Wohnbevölkerung 2024", "https://data.gr.ch/explore/assets/dvs_awt_soci_202502111/"]],
        "gg": [["dvs_awt_econ_20250513", "https://data.gr.ch/explore/assets/dvs_awt_econ_20250513/"], ["dvs_awt_econ_20250812", "https://data.gr.ch/explore/assets/dvs_awt_econ_20250812/"]],
    },
}
json.dump({"meta": meta, "gemeinden": sorted(G.values(), key=lambda g: g["name"])},
          open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("ok", OUT, OUT.stat().st_size, "bytes", file=sys.stderr)
