#!/usr/bin/env python3
"""Terrain grid from the swisstopo height service (api3.geo.admin.ch, profile).

Samples the town's bounding box every STEP metres, row by row, and writes data/height.json
(heights in metres as base64-encoded little-endian int16). Source: swisstopo."""
import array
import base64
import json
import math
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.argv = [sys.argv[0], sys.argv[1] if len(sys.argv) > 1 else "chur"]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_map as bm  # noqa: E402  (bounding box and projection)

STEP = 20.0


def lv95(lat, lon):  # swisstopo approximation formulas, accurate to about a metre
    p = (lat * 3600 - 169028.66) / 10000
    q = (lon * 3600 - 26782.5) / 10000
    e = 2600072.37 + 211455.93 * q - 10938.51 * q * p - 0.36 * q * p * p - 44.54 * q ** 3
    n = 1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3
    return e, n


def main():
    cols = int(math.ceil(bm.WIDTH / STEP)) + 1
    rows = int(math.ceil(bm.HEIGHT / STEP)) + 1
    grid = []
    for j in range(rows):
        lat = bm.N - j * STEP / bm.MLAT
        a = lv95(lat, bm.W)
        b = lv95(lat, bm.W + (cols - 1) * STEP / bm.MLON)
        geom = json.dumps({"type": "LineString", "coordinates": [[round(a[0], 1), round(a[1], 1)], [round(b[0], 1), round(b[1], 1)]]})
        url = "https://api3.geo.admin.ch/rest/services/profile.json?" + urllib.parse.urlencode(
            {"geom": geom, "nb_points": cols, "sr": 2056, "distinct_points": "true"})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "map-build/1.0"}), timeout=40) as r:
                    prof = json.load(r)
                break
            except Exception:
                if attempt == 3:
                    raise
                time.sleep(3 * (attempt + 1))
        # resample by distance along the line, whatever number of points the service returns
        dist = [p["dist"] for p in prof]
        alt = [p["alts"].get("COMB", p["alts"].get("DTM2", p["alts"].get("DTM25"))) for p in prof]
        total, k = dist[-1], 0
        for i in range(cols):
            d = total * i / (cols - 1)
            while k < len(dist) - 2 and dist[k + 1] < d:
                k += 1
            t = 0 if dist[k + 1] == dist[k] else min(1, max(0, (d - dist[k]) / (dist[k + 1] - dist[k])))
            grid.append(round(alt[k] + (alt[k + 1] - alt[k]) * t))
        if j % 40 == 0:
            print("row", j, "/", rows, flush=True)
        time.sleep(0.12)
    data = array.array("h", grid)
    if sys.byteorder != "little":
        data.byteswap()
    out = {"step": STEP, "cols": cols, "rows": rows, "source": "swisstopo", "date": time.strftime("%Y-%m-%d"),
           "h": base64.b64encode(data.tobytes()).decode()}
    (bm.ROOT / "data" / "height.json").write_text(json.dumps(out))
    print(f"{cols}x{rows} heights, {min(grid)}..{max(grid)} m")


if __name__ == "__main__":
    main()
