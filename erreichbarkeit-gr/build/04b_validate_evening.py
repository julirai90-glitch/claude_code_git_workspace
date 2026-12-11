#!/usr/bin/env python3
"""Step 4b: check the evening direction (last departure from the target stop to the village stop) against transport.opendata.ch.

Usage: python3 -I build/04b_validate_evening.py raw.json data/validierung_abend.json
Stop to stop, no walking links. Mine: latest departure at the target stop whose arrival at the village stop is before 24:00.
API: first connection at or after that time (must leave at the same minute), and the first connection one minute later
(must arrive after 24:00 if our departure really is the last one)."""
import json, pickle, sys, time, urllib.parse, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from raptor_lib import Net, INF

raw = json.load(open(sys.argv[1]))
day = pickle.load(open(Path.home() / f".cache/erreichbarkeit-gr/day_{raw['date']}.pkl", "rb"))
net = Net(day)
net.foot = [[] for _ in range(net.S)]
byname = {}
for i in range(net.S):
    byname.setdefault(net.name[i], []).append(i)
iso = f"{raw['date'][:4]}-{raw['date'][4:6]}-{raw['date'][6:]}"
didok = lambda i: "85" + net.ids[i].split("sloid:")[1].split(":")[0].zfill(5) if "sloid:" in net.ids[i] else None
hhmm = lambda s: f"{s // 3600:02d}:{s % 3600 // 60:02d}"
cands = []
for d in raw["dorf"]:
    for t in ("primar", "ober", "mittel", "spital"):
        r = d["res"].get(t + "|all")
        if r and r["mode"] == "oev" and r.get("abend"):
            cands.append((d, t, r))
rows = []
for d, t, r in cands[:: max(len(cands) // 80, 1)]:
    o, z = byname.get(d["halt"], [None])[0], byname.get(r["halt_ziel"], [None])[0]
    if None in (o, z) or o == z or len(byname[d["halt"]]) > 1 or len(byname[r["halt_ziel"]]) > 1 or None in (didok(o), didok(z)):
        continue
    hit = {}

    def cb(tm, best, kbest):
        if "t" not in hit and best[o] < INF:
            hit["t"], hit["a"] = tm, best[o]

    net.profile([(z, 0)], net.start_times([(z, 0)], 12 * 3600, 24 * 3600), 24 * 3600, on_iter=cb)
    if "t" not in hit:
        continue

    def ask(h):
        q = urllib.parse.urlencode({"from": didok(z), "to": didok(o), "date": iso, "time": h, "limit": 1})
        return json.load(urllib.request.urlopen(f"https://transport.opendata.ch/v1/connections?{q}", timeout=30))["connections"]

    try:
        c1, c2 = ask(hhmm(hit["t"])), ask(hhmm(hit["t"] + 60))
    except Exception as e:
        rows.append({"fehler": str(e)}); continue
    row = {"dorf": d["name"], "typ": t, "von": d["halt_ziel"] if False else r["halt_ziel"], "nach": d["halt"], "eigen_ab": hhmm(hit["t"]), "eigen_an": hhmm(hit["a"])}
    if c1:
        row["api_ab"], row["api_an"] = c1[0]["from"]["departure"][11:16], c1[0]["to"]["arrival"][11:16]
        row["ab_gleich"] = row["api_ab"] == row["eigen_ab"]
        row["an_diff_min"] = (int(row["api_an"][:2]) * 60 + int(row["api_an"][3:])) - (int(row["eigen_an"][:2]) * 60 + int(row["eigen_an"][3:]))
        # a later connection that still arrives on the same day (before 24:00)?
        row["spaeter_moeglich"] = bool(c2) and c2[0]["to"]["arrival"][:10] == iso and c2[0]["from"]["departure"][:10] == iso
    rows.append(row)
    time.sleep(1.1)
    if len([x for x in rows if "ab_gleich" in x]) >= 25:
        break
Path(sys.argv[2]).write_text(json.dumps(rows, ensure_ascii=False, indent=1))
n = [x for x in rows if "ab_gleich" in x]
print(len(n), "compared; departure identical:", sum(x["ab_gleich"] for x in n), "; arrival diff <=2 min:", sum(abs(x["an_diff_min"]) <= 2 for x in n),
      "; API faster >2:", sum(x["an_diff_min"] < -2 for x in n), "; later departure still same-day possible (we missed it):", sum(x["spaeter_moeglich"] for x in n))
for x in n:
    if not x["ab_gleich"] or x["spaeter_moeglich"] or abs(x["an_diff_min"]) > 2:
        print(x)
