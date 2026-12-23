#!/usr/bin/env python3
"""Fetch the official municipal areas (swisstopo swissBOUNDARIES3D) -> flaeche.json.

Do not use atlas.json "flaeche_km2" for display: it is computed from boundaries simplified for the map.
Run from graubuenden-stats/: python3 dorf-steckbrief/fetch_flaeche.py
"""
import json, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
URL = ("https://api3.geo.admin.ch/rest/services/api/MapServer/find?"
       "layer=ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill&searchText={}"
       "&searchField=gemname&contains={}&returnGeometry=false&sr=2056")


def get(url, tries=4):
    for k in range(tries):
        try:
            return json.load(urllib.request.urlopen(url, timeout=30))["results"]
        except Exception:  # noqa: BLE001 - the API answers 502 now and then
            if k == tries - 1:
                raise
            time.sleep(3 * (k + 1))


def area(g):
    for contains in ("false", "true"):
        res = get(URL.format(urllib.parse.quote(g["name"]), contains))
        cur = [r["attributes"] for r in res
               if r["attributes"]["is_current_jahr"] and r["attributes"]["gde_nr"] == g["bfs"]]
        if cur:
            assert len(cur) == 1, (g["name"], cur)
            return g["bfs"], {"name": g["name"], "ha": round(cur[0]["gemflaeche"], 2), "jahr": cur[0]["jahr"]}
    raise SystemExit(f"no area for {g['bfs']} {g['name']}")


if __name__ == "__main__":
    gem = json.load(open(HERE.parent / "graubuenden-3d/atlas.json", encoding="utf-8"))["gemeinden"]
    with ThreadPoolExecutor(5) as ex:
        out = dict(ex.map(area, gem))
    assert len(out) == 100
    json.dump({"quelle": "swisstopo swissBOUNDARIES3D, Attribut gemflaeche (api3.geo.admin.ch)",
               "abruf": date.today().isoformat(), "gemeinden": out},
              open(HERE / "flaeche.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(len(out), "Gemeinden,", round(sum(x["ha"] for x in out.values()) / 100, 1), "km2,",
          "Jahr", {x["jahr"] for x in out.values()})
