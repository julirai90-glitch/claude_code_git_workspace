#!/usr/bin/env python3
"""Turn the raw Overpass extract into the compact game map (data/map.json).

Coordinates: local equirectangular projection, x = east, y = south, unit = decimetre.
Source data (c) OpenStreetMap contributors, ODbL.
"""
import json
import math
import collections
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent  # glarus-spiel/ holds the shared engine
TOWNS = {  # bbox (south, west, north, east) and project folder
    "glarus": ((47.022, 9.043, 47.074, 9.092), ENGINE),
    "chur": ((46.836, 9.478, 46.870, 9.545), ENGINE.parent / "chur-spiel"),
    "stmoritz": ((46.481, 9.818, 46.508, 9.866), ENGINE.parent / "stmoritz-spiel"),
    "hombrechtikon": ((47.230, 8.742, 47.272, 8.800), ENGINE.parent / "hombrechtikon-spiel"),
}
TOWN = sys.argv[1] if len(sys.argv) > 1 else "glarus"
(S, W, N, E), ROOT = TOWNS[TOWN]
RAW = ROOT / "data" / "raw-osm.json"
OUT = ROOT / "data" / "map.json"
LAT0 = (S + N) / 2
MLAT = 111132.0
MLON = 111320.0 * math.cos(math.radians(LAT0))
WIDTH = (E - W) * MLON
HEIGHT = (N - S) * MLAT


def proj(lat, lon):
    return ((lon - W) * MLON, (N - lat) * MLAT)


def dp(points, eps, keep=frozenset()):
    """Douglas-Peucker that never drops indices listed in `keep`."""
    if len(points) < 3:
        return points
    anchors = sorted({0, len(points) - 1, *keep})
    result = []
    for a, b in zip(anchors, anchors[1:]):
        stack, marks = [(a, b)], {a, b}
        while stack:
            i, j = stack.pop()
            (x1, y1), (x2, y2) = points[i], points[j]
            dx, dy = x2 - x1, y2 - y1
            length = math.hypot(dx, dy)
            best, idx = 0.0, None
            for k in range(i + 1, j):
                px, py = points[k]
                if length < 1e-9:
                    d = math.hypot(px - x1, py - y1)
                else:
                    d = abs(dy * px - dx * py + x2 * y1 - y2 * x1) / length
                if d > best:
                    best, idx = d, k
            if best > eps:
                marks.add(idx)
                stack += [(i, idx), (idx, j)]
        seg = [points[k] for k in sorted(marks)]
        result += seg if not result else seg[1:]
    return result


def flat(points):
    out = []
    for x, y in points:
        out += [round(x * 10), round(y * 10)]
    return out


def area(ring):
    return sum(ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1] for i in range(len(ring))) / 2


def clip_poly(ring, m=60):
    """Sutherland-Hodgman clip against the world rectangle plus margin."""
    def side(pts, inside, cross):
        out = []
        for i, p in enumerate(pts):
            q = pts[i - 1]
            if inside(p):
                if not inside(q):
                    out.append(cross(q, p))
                out.append(p)
            elif inside(q):
                out.append(cross(q, p))
        return out

    def cx(v):
        return lambda a, b: (v, a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]))

    def cy(v):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]), v)

    for inside, cross in (
        (lambda p: p[0] >= -m, cx(-m)), (lambda p: p[0] <= WIDTH + m, cx(WIDTH + m)),
        (lambda p: p[1] >= -m, cy(-m)), (lambda p: p[1] <= HEIGHT + m, cy(HEIGHT + m)),
    ):
        ring = side(ring, inside, cross)
        if not ring:
            break
    return ring


def join_rings(segments):
    """Assemble multipolygon member ways into closed rings."""
    segs = [list(s) for s in segments if len(s) > 1]
    rings = []
    while segs:
        ring = segs.pop()
        changed = True
        while ring[0] != ring[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == ring[-1]:
                    ring += s[1:]
                elif s[-1] == ring[-1]:
                    ring += s[::-1][1:]
                elif s[-1] == ring[0]:
                    ring = s[:-1] + ring
                elif s[0] == ring[0]:
                    ring = s[::-1][:-1] + ring
                else:
                    continue
                segs.pop(i)
                changed = True
                break
        rings.append(ring)
    return rings


def geom(e):
    return [proj(p["lat"], p["lon"]) for p in e.get("geometry", []) if p]


def rings_of(e, eps):
    """Return (outer, inner) rings of a way or multipolygon relation."""
    if e["type"] == "way":
        g = geom(e)
        if len(g) < 4 or g[0] != g[-1]:
            return [], []
        groups = ([g], [])
    else:
        groups = tuple(
            join_rings([[proj(p["lat"], p["lon"]) for p in m.get("geometry", []) if p]
                        for m in e.get("members", []) if m.get("role") == role and m.get("type") == "way"])
            for role in ("outer", "inner"))
    result = []
    for group in groups:
        cleaned = []
        for r in group:
            r = clip_poly(r[:-1] if r[0] == r[-1] else r)
            if len(r) < 3:
                continue
            r = dp(r + [r[0]], eps)[:-1]
            if len(r) >= 3:
                cleaned.append(r)
        result.append(cleaned)
    return result[0], result[1]


ROAD = {  # highway class -> (kind index, width in metres)
    "primary": (0, 9.0), "primary_link": (0, 6.0), "secondary": (0, 8.0), "tertiary": (1, 7.5),
    "tertiary_link": (1, 5.5), "unclassified": (2, 6.0), "residential": (2, 6.0), "living_street": (2, 5.5),
    "road": (2, 5.5), "service": (3, 4.0), "pedestrian": (4, 6.0), "track": (5, 3.0),
    "cycleway": (6, 2.4), "path": (6, 1.6), "footway": (6, 1.8), "steps": (7, 2.0), "platform": (8, 2.5),
}
AREAS = {
    ("landuse", "forest"): "forest", ("natural", "wood"): "forest", ("natural", "scrub"): "scrub",
    ("landuse", "meadow"): "meadow", ("landuse", "farmland"): "farm", ("landuse", "grass"): "grass",
    ("landuse", "allotments"): "garden", ("leisure", "garden"): "garden", ("leisure", "park"): "park",
    ("leisure", "pitch"): "pitch", ("leisure", "playground"): "play", ("leisure", "swimming_pool"): "pool",
    ("amenity", "parking"): "parking", ("landuse", "residential"): "resid", ("landuse", "industrial"): "industry",
    ("landuse", "commercial"): "industry", ("landuse", "retail"): "industry", ("landuse", "cemetery"): "cemetery",
    ("amenity", "grave_yard"): "cemetery", ("natural", "bare_rock"): "rock", ("natural", "scree"): "rock",
    ("natural", "water"): "water", ("waterway", "riverbank"): "water", ("landuse", "basin"): "water",
    ("landuse", "railway"): "industry", ("highway", "pedestrian"): "plaza", ("highway", "platform"): "plaza",
    ("landuse", "military"): "military", ("landuse", "vineyard"): "farm", ("landuse", "orchard"): "garden",
    ("natural", "shingle"): "gravel", ("natural", "sand"): "gravel",
}
ORDER = ["military", "resid", "industry", "farm", "meadow", "forest", "scrub", "rock", "gravel", "grass", "park", "cemetery", "garden",
         "play", "pitch", "parking", "plaza", "pool", "water"]
LOW = {"garage": 3, "garages": 3, "shed": 2.8, "hut": 2.8, "roof": 3.2, "carport": 2.6, "greenhouse": 3,
       "service": 3.2, "storage_tank": 7, "silo": 11, "barn": 6, "cabin": 3.5}


def number(v):
    try:
        return float(str(v).replace("m", "").replace(",", ".").split(";")[0])
    except ValueError:
        return None


def building_height(t, a, seed):
    kind = t.get("building", "yes")
    h = number(t.get("height"))
    if h:
        return h
    lv = number(t.get("building:levels"))
    if lv:
        return lv * 3 + 1.5
    if kind in LOW:
        return LOW[kind]
    if kind in ("church", "chapel") or t.get("amenity") == "place_of_worship":
        return 15
    if kind == "industrial":
        return 8 + seed % 3
    if kind == "apartments":
        return 12 + seed % 4
    # Untagged buildings: estimate from footprint (assumption, documented in README)
    if a < 35:
        return 3
    if a < 90:
        return 5.5 + seed % 2
    if a < 400:
        return 8 + seed % 4
    return 10 + seed % 4


def main():
    data = json.loads(RAW.read_text())
    els = data["elements"]
    names, name_idx = [], {}

    def nid(n):
        if not n:
            return -1
        if n not in name_idx:
            name_idx[n] = len(names)
            names.append(n)
        return name_idx[n]

    # Nodes shared between roads must survive simplification (routing graph).
    use = collections.Counter()
    for e in els:
        t = e.get("tags", {})
        if e["type"] == "way" and t.get("highway") in ROAD:
            for nd in set(e.get("nodes", [])):
                use[nd] += 1

    roads, areas, buildings, water, rails, walls, trees, pois, addrs, crossings, zones = ([] for _ in range(11))

    for e in els:
        t = e.get("tags", {})
        typ = e["type"]
        if typ == "node":
            x, y = proj(e["lat"], e["lon"])
            if not (0 <= x <= WIDTH and 0 <= y <= HEIGHT):
                continue
            if t.get("natural") == "tree":
                trees.append(flat([(x, y)]))
            elif t.get("amenity") == "fountain":
                pois.append({"x": round(x * 10), "y": round(y * 10), "t": "fountain", "n": t.get("name", "")})
            elif t.get("railway") == "level_crossing":
                crossings.append(flat([(x, y)]))
            elif t.get("name") and (t.get("amenity") or t.get("shop") or t.get("tourism") or t.get("historic")
                                    or t.get("railway") == "station" or t.get("place")):
                kind = (t.get("amenity") or t.get("shop") and "shop" or t.get("tourism") or t.get("historic")
                        or t.get("railway") or t.get("place"))
                pois.append({"x": round(x * 10), "y": round(y * 10), "t": kind, "n": t["name"]})
            continue

        is_building = "building" in t and t["building"] != "no"
        if is_building:
            outer, inner = rings_of(e, 0.35)
            for r in outer:
                a = abs(area(r))
                if a < 6:
                    continue
                seed = e["id"] % 9973
                kind = t["building"]
                if t.get("amenity") == "place_of_worship" or kind in ("church", "chapel"):
                    cls = 1
                elif kind in ("industrial", "warehouse", "hangar", "storage_tank", "silo"):
                    cls = 2
                elif kind == "roof":
                    cls = 3
                elif kind in ("garage", "garages", "shed", "hut", "service", "carport", "barn"):
                    cls = 4
                elif t.get("amenity") in ("townhall", "school", "hospital", "courthouse") or kind in ("school", "civic", "hospital", "public"):
                    cls = 5
                else:
                    cls = 0
                buildings.append({"p": flat(r), "h": round(building_height(t, a, seed), 1), "c": cls, "s": seed,
                                  "n": nid(t.get("name"))})
                cx = sum(p[0] for p in r) / len(r)
                cy = sum(p[1] for p in r) / len(r)
                if t.get("addr:street") and t.get("addr:housenumber"):
                    addrs.append([nid(t["addr:street"]), t["addr:housenumber"], round(cx * 10), round(cy * 10),
                                  nid(t.get("addr:city"))])
                if t.get("name"):
                    pois.append({"x": round(cx * 10), "y": round(cy * 10), "n": t["name"],
                                 "t": t.get("amenity") or t.get("tourism") or "building"})
            continue

        hw = t.get("highway")
        if typ == "way" and hw in ROAD and not (t.get("area") == "yes"):
            if t.get("tunnel") in ("yes", "culvert") or t.get("indoor") == "yes":
                continue
            g = geom(e)
            if len(g) < 2:
                continue
            keep = {i for i, nd in enumerate(e.get("nodes", [])) if use[nd] > 1 and i < len(g)}
            g = dp(g, 0.5, keep)
            kind, width = ROAD[hw]
            w = number(t.get("width"))
            if w and kind < 6:
                width = min(max(w, 3), 14)
            if hw == "service" and t.get("service") in ("parking_aisle", "driveway"):
                width = 3.2
            flags = (1 if t.get("bridge") not in (None, "no") else 0) \
                | (2 if t.get("oneway") == "yes" or t.get("junction") == "roundabout" else 0) \
                | (4 if t.get("access") in ("private", "no") or t.get("motor_vehicle") in ("private", "no") else 0) \
                | (8 if t.get("junction") == "roundabout" else 0)
            roads.append({"p": flat(g), "k": kind, "w": width, "f": flags, "n": nid(t.get("name"))})
            if hw != "pedestrian":
                continue

        if typ == "way" and t.get("waterway") in ("river", "stream", "canal", "ditch", "drain"):
            if t.get("tunnel") not in (None, "no") or t.get("location") == "underground":
                continue
            g = dp(geom(e), 0.8)
            width = number(t.get("width")) or {"river": 18, "canal": 6, "stream": 2.6}.get(t["waterway"], 1.4)
            if len(g) > 1:
                water.append({"p": flat(g), "w": width, "k": t["waterway"], "n": nid(t.get("name"))})
            continue

        if typ == "way" and t.get("railway") in ("rail", "narrow_gauge", "disused"):
            if t.get("tunnel") not in (None, "no"):
                continue
            rails.append({"p": flat(dp(geom(e), 0.5)), "f": 1 if t.get("bridge") not in (None, "no") else 0,
                          "m": 0 if t.get("service") or t["railway"] == "disused" else 1})
            continue

        if typ == "way" and t.get("barrier") in ("wall", "retaining_wall", "hedge", "fence"):
            g = dp(geom(e), 0.5)
            if len(g) > 1:
                walls.append({"p": flat(g), "k": {"wall": 0, "retaining_wall": 0, "hedge": 1, "fence": 2}[t["barrier"]]})
            continue

        if t.get("natural") == "tree_row":
            g = geom(e)
            for (x1, y1), (x2, y2) in zip(g, g[1:]):
                n = int(math.hypot(x2 - x1, y2 - y1) // 7)
                for i in range(n):
                    trees.append(flat([(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n)]))
            continue

        if t.get("landuse") == "military" and t.get("name"):
            outer, _ = rings_of(e, 1.0)
            if outer:
                r = max(outer, key=lambda r: abs(area(r)))
                zones.append({"n": t["name"], "x": round(sum(p[0] for p in r) / len(r) * 10),
                              "y": round(sum(p[1] for p in r) / len(r) * 10), "a": round(abs(area(r)))})
        layer = next((AREAS[(k, v)] for k, v in t.items() if (k, v) in AREAS), None)
        if layer:
            outer, inner = rings_of(e, 1.0 if layer != "water" else 0.6)
            if outer:
                areas.append({"l": ORDER.index(layer), "r": [flat(r) for r in outer + inner]})
            if t.get("name") and outer:
                r = outer[0]
                pois.append({"x": round(sum(p[0] for p in r) / len(r) * 10), "y": round(sum(p[1] for p in r) / len(r) * 10),
                             "n": t["name"], "t": t.get("amenity") or t.get("leisure") or layer})

    areas.sort(key=lambda a: a["l"])
    out = {
        "w": round(WIDTH * 10), "h": round(HEIGHT * 10), "osm": data["osm3s"]["timestamp_osm_base"],
        "bbox": [S, W, N, E], "layers": ORDER, "names": names, "roads": roads, "areas": areas,
        "buildings": buildings, "water": water, "rails": rails, "walls": walls, "trees": trees,
        "pois": pois, "addrs": addrs, "crossings": crossings, "zones": zones,
    }
    OUT.write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False))
    print({k: len(v) for k, v in out.items() if isinstance(v, list)}, OUT.stat().st_size // 1024, "kB",
          round(WIDTH), "x", round(HEIGHT), "m")
    print("waterways:", collections.Counter(w["k"] for w in water))


if __name__ == "__main__":
    main()
