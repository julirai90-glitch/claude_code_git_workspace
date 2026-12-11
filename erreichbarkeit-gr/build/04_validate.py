#!/usr/bin/env python3
"""Step 4: independent check of the stop-to-stop part against transport.opendata.ch (timetable 2027).

Usage: python3 -I build/04_validate.py raw.json data/validierung.json
Picks journeys from the computed result (village access stop -> target stop), re-runs them stop to stop
without walking, and compares latest departure / arrival / transfers with the public API
(connections?isArrivalTime=1, arrival until 08:00 on the same Tuesday). 1 request per second."""
import json, pickle, sys, time, urllib.parse, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from raptor_lib import Net, INF

HOME = Path.home() / ".cache/erreichbarkeit-gr"
raw = json.load(open(sys.argv[1]))
day = pickle.load(open(HOME / f"day_{raw['date']}.pkl", "rb"))
net = Net(day)
net.foot = [[] for _ in range(net.S)]  # no walking links: the public API only knows transfers inside a station for stop-to-stop queries
byname = {}
for i in range(net.S):
    byname.setdefault(net.name[i], []).append(i)
iso = f"{raw['date'][:4]}-{raw['date'][4:6]}-{raw['date'][6:]}"


def didok(i):
    return "85" + net.ids[i].split("sloid:")[1].split(":")[0].zfill(5) if "sloid:" in net.ids[i] else None


def hhmm(s):
    return f"{s // 3600:02d}:{s % 3600 // 60:02d}"


# candidate journeys: oev results with >= 1 rides, spread over the villages and types
cands = []
for k, d in enumerate(raw["dorf"]):
    for t in ("primar", "ober", "mittel", "spital"):
        r = d["res"].get(t + "|all")
        if r and r["mode"] == "oev" and r["halt"] if False else (r and r["mode"] == "oev"):
            cands.append((d, t, r))
import os
if os.environ.get("PEAKS"):   # check the extreme values that would be quoted: top 6 per target type among villages with >= 100 inhabitants
    cands = [c for c in cands if not c[0]["ew"].startswith(("20 ", "50 "))]
    cands = [c for t in ("primar", "ober", "mittel", "spital") for c in sorted((c for c in cands if c[1] == t), key=lambda c: -c[2]["min"])[:6]]
if os.environ.get("CHECK"):   # explicit list "Dorf:typ,Dorf:typ" of values that are quoted in BEFUNDE.md
    want = {tuple(x.split(":")) for x in os.environ["CHECK"].split(",")}
    cands = [c for c in cands if (c[0]["name"], c[1]) in want]
step = 1 if (os.environ.get("PEAKS") or os.environ.get("CHECK")) else max(len(cands) // 90, 1)
rows, tried = [], 0
for d, t, r in cands[::step]:
    o = byname.get(d["halt"], [None])[0]
    z = byname.get(r["halt_ziel"], [None])[0]
    if o is None or z is None or o == z or didok(o) is None or didok(z) is None or len(byname[d["halt"]]) > 1 or len(byname[r["halt_ziel"]]) > 1:  # names must be unique so that API station = our station
        continue
    times = net.start_times([(o, 0)], 4 * 3600, 8 * 3600)
    hit = {}

    def cb(tm, best, kbest):
        if "t" not in hit and best[z] < INF:
            hit["t"], hit["a"], hit["k"] = tm, best[z], kbest[z]

    net.profile([(o, 0)], times, 8 * 3600, on_iter=cb)
    if "t" not in hit:
        continue
    def ask(hhmm_s, lim=1):
        q = urllib.parse.urlencode({"from": didok(o), "to": didok(z), "date": iso, "time": hhmm_s, "limit": lim})
        return json.load(urllib.request.urlopen(f"https://transport.opendata.ch/v1/connections?{q}", timeout=30))["connections"]

    try:
        c1 = ask(hhmm(hit["t"]), 6)      # next connections leaving at or after my latest departure; the earliest arrival is compared
        c2 = ask(hhmm(hit["t"] + 60))     # first connection leaving one minute later: must arrive after 08:00
    except Exception as e:
        rows.append({"von": d["halt"], "nach": r["halt_ziel"], "fehler": str(e)})
        continue
    tried += 1
    row = {"dorf": d["name"], "typ": t, "von": d["halt"], "nach": r["halt_ziel"], "eigen_ab": hhmm(hit["t"]), "eigen_an": hhmm(hit["a"]), "eigen_umst": max(hit["k"] - 1, 0)}
    if c1:
        b = min(c1, key=lambda c: (c["to"]["arrivalTimestamp"], c["transfers"]))
        row.update({"api_ab": b["from"]["departure"][11:16], "api_an": b["to"]["arrival"][11:16], "api_umst": b["transfers"]})
        row["api_naechste_an"] = c2[0]["to"]["arrival"][11:16] if c2 else None
        row["ab_gleich"] = c1[0]["from"]["departure"][11:16] == row["eigen_ab"]  # first API connection leaves exactly at my latest departure
        row["an_diff_min"] = (int(row["api_an"][:2]) * 60 + int(row["api_an"][3:])) - (int(row["eigen_an"][:2]) * 60 + int(row["eigen_an"][3:]))
        row["umst_gleich"] = row["api_umst"] == row["eigen_umst"]
        row["spaeter_moeglich"] = bool(c2) and c2[0]["to"]["arrival"][11:16] <= "08:00"
    rows.append(row)
    time.sleep(1.1)
    if tried >= 40:
        break
Path(sys.argv[2]).write_text(json.dumps(rows, ensure_ascii=False, indent=1))
n = [r for r in rows if "ab_gleich" in r]
print(len(n), "compared; departure identical:", sum(r["ab_gleich"] for r in n), "; arrival diff <=2 min:", sum(abs(r["an_diff_min"]) <= 2 for r in n),
      "; transfers identical:", sum(r["umst_gleich"] for r in n), "; later departure still possible (we missed it):", sum(r["spaeter_moeglich"] for r in n))
for r in n:
    if not (r["ab_gleich"] and abs(r["an_diff_min"]) <= 2 and r["umst_gleich"]) or r["spaeter_moeglich"]:
        print(r)
