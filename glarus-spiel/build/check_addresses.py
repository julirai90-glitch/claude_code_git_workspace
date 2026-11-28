#!/usr/bin/env python3
"""Independent check: compare a random sample of game addresses with the official
swisstopo address search (api3.geo.admin.ch). Usage: python3 build/check_addresses.py [n]"""
import json
import math
import random
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

d = json.loads((Path(__file__).resolve().parent.parent / "data/map.json").read_text())
names = d["names"]
S, W, N, E = d["bbox"]
mlat, mlon = 111132.0, 111320.0 * math.cos(math.radians((S + N) / 2))
towns = {"Glarus", "Netstal", "Ennenda", "Riedern"}
pool = [a for a in d["addrs"] if a[4] >= 0 and names[a[4]] in towns]
random.seed(29112026)
sample = random.sample(pool, int(sys.argv[1]) if len(sys.argv) > 1 else 60)

dists, missing = [], []
for street, nr, x, y, city in sample:
    query = f"{names[street]} {nr} {names[city]}"
    url = "https://api3.geo.admin.ch/rest/services/api/SearchServer?" + urllib.parse.urlencode(
        {"searchText": query, "type": "locations", "origins": "address", "limit": 5})
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "map-check/1.0"}), timeout=20) as r:
        hits = json.load(r)["results"]
    want = f"{names[street]} {nr} ".lower()
    hit = next((h["attrs"] for h in hits
                if h["attrs"]["label"].replace("<b>", "").replace("</b>", "").lower().startswith(want)), None)
    if not hit:
        missing.append(query)
        continue
    lat, lon = N - y / 10 / mlat, W + x / 10 / mlon
    dists.append((math.hypot((hit["lat"] - lat) * mlat, (hit["lon"] - lon) * mlon), query))
    time.sleep(0.15)

dists.sort()
print(f"sample {len(sample)}, found in swisstopo {len(dists)}, not found {len(missing)}")
print(f"distance median {dists[len(dists)//2][0]:.1f} m, 90% {dists[int(len(dists)*.9)][0]:.1f} m, max {dists[-1][0]:.1f} m ({dists[-1][1]})")
print("not found:", missing)
