#!/usr/bin/env python3
"""Step 7: summary numbers for BEFUNDE.md (all numbers are recomputed here from data/raw_*.json).

Usage: python3 -I build/07_analyse.py > data/befunde_zahlen.txt"""
import json, statistics as S, collections
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
L = lambda n: json.load(open(ROOT / f"data/raw_{n}.json"))["dorf"]
T = ["primar", "ober", "mittel", "spital"]
NAME = {"primar": "Primarschule", "ober": "Oberstufe", "mittel": "Mittelschule", "spital": "Spital"}
M = L("main")
n = len(M)
print(f"Fraktionen insgesamt: {n}")


def pct(v, p):
    v = sorted(v)
    return v[min(len(v) - 1, int(round(p / 100 * (len(v) - 1))))]


for t in T:
    v = [d["res"][t + "|all"] for d in M]
    ok = [r for r in v if r]
    m = [r["min"] for r in ok]
    print(f"\n== {NAME[t]}")
    print(f" erreichbar bis 08:00: {len(ok)} von {n}; nicht erreichbar: {n - len(ok)}")
    print(f" Median {S.median(m):.1f} Min.; 75. Perzentil {pct(m, 75):.1f}; 90. Perzentil {pct(m, 90):.1f}; Maximum {max(m):.1f}")
    print(f" zu Fuss (<=45 Min., kein ÖV nötig): {sum(1 for r in ok if r['mode'] == 'fuss')}; mit ÖV: {sum(1 for r in ok if r['mode'] == 'oev')}")
    print(f" über 30 Min.: {sum(1 for x in m if x > 30)}; über 60 Min.: {sum(1 for x in m if x > 60)}")
    out = [d for d in M if d["res"][t + "|all"] and not d["res"][t + "|all"]["in_gr"]]
    print(f" Ziel ausserhalb GR gewählt: {len(out)} Fraktionen in Gemeinden {sorted({d['gemeinde'] for d in out})}")
    g = [d["res"][t + "|gr"] for d in M]
    gm = [r["min"] for r in g if r]
    print(f" nur Ziele in GR: Median {S.median(gm):.1f}; nicht erreichbar {n - len(gm)}; über 60 Min. {sum(1 for x in gm if x > 60)}")
    ev = [r for r in ok if r["mode"] == "oev" and r.get("abend")]
    noev = [r for r in ok if r["mode"] == "oev" and not r.get("abend")]
    if ev:
        hh = [int(r["abend"]["dep"][:2]) + int(r["abend"]["dep"][3:]) / 60 for r in ev]
        print(f" Abend (ÖV-Fälle {len(ev)}): letzte Abfahrt am Ziel Median {int(S.median(hh))}:{int(S.median(hh) % 1 * 60):02d}; vor 17 Uhr: {sum(1 for h in hh if h < 17)}; vor 18 Uhr: {sum(1 for h in hh if h < 18)}; nach 22 Uhr: {sum(1 for h in hh if h >= 22)}; ohne Rückfahrt: {len(noev)}")
    # top 5 (villages >= 100 inhabitants)
    big = [(d["res"][t + "|all"]["min"], d["name"], d["gemeinde"], d["res"][t + "|all"]["ziel"], d["res"][t + "|all"]["umst"]) for d in M
           if d["res"][t + "|all"] and d["ew"] not in ("20 bis 49", "50 bis 99")]
    big.sort(reverse=True)
    print(" längste Wege (Fraktionen mit >=100 Einw.):", big[:5])
# municipalities with biggest spread (primar, >=3 Fraktionen)
by = collections.defaultdict(list)
for d in M:
    by[d["gemeinde"]].append(d)
print("\n== Spannweite innerhalb Gemeinden (Primarschule, >=3 Fraktionen)")
sp = []
for g, ds in by.items():
    v = [x["res"]["primar|all"]["min"] for x in ds if x["res"]["primar|all"]]
    if len(ds) >= 3 and v:
        sp.append((round(max(v) - min(v), 1), g, len(ds), min(v), max(v)))
print(sorted(sp, reverse=True)[:6])
print("\n== Sensitivität (Median / nicht erreichbar)")
for key, lab in [("main", "Hauptlauf: Dienstag 19.1.2027, Zugangshaltestellen +300 m, Fusslinks 300 m, bis 08:00"),
                 ("strict", "strikt nächste Haltestelle (+0 m)"), ("cap0830", "Ankunft bis 08:30"), ("0309", "Dienstag 9.3.2027"), ("foot500", "Fusslinks 500 m")]:
    D = L(key)
    row = []
    for t in T:
        m = [d["res"][t + "|all"]["min"] for d in D if d["res"][t + "|all"]]
        row.append(f"{NAME[t]} {S.median(m):.1f}/{n - len(m)}")
    print(f" {lab}: " + "; ".join(row))
print("\nFraktionen ohne Haltestelle in Gehdistanz (>1,5 km):", [d["name"] for d in M if d["ohne_halt"]])
gem_with = {d["bfs"] for d in M}
atlas = json.load(open("/home/julian/claude_code_git_workspace/graubuenden-3d/atlas.json"))["gemeinden"]
print("Gemeinden ohne Fraktion >=20 Einw. in den Daten:", [(g["name"], g["einwohner"]) for g in atlas if g["bfs"] not in gem_with])

print("\n== Einfluss der Fusslink-Länge (300 m Hauptlauf gegen 500 m): Fraktionen mit mehr als 5 bzw. 10 Min. kürzerer Zeit bzw. neu erreichbar")
F = L("foot500")
for t in T:
    a5 = a10 = new = 0
    for x, y in zip(M, F):
        rx, ry = x["res"][t + "|all"], y["res"][t + "|all"]
        if rx and ry:
            a5 += ry["min"] < rx["min"] - 5
            a10 += ry["min"] < rx["min"] - 10
        elif ry and not rx:
            new += 1
    print(f" {NAME[t]}: >5 Min. kürzer {a5}; >10 Min. kürzer {a10}; neu erreichbar {new}")
