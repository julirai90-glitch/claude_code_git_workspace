#!/usr/bin/env python3
"""Extract the bus timetable inside each town's map from Swiss GTFS feeds (opentransportdata.swiss).

Usage: python3 -I build/build_bus.py feedA.zip [feedB.zip ...]
For every feed a reference Tuesday, Saturday and Sunday are taken from its first full week(s);
writes <town>/data/bus.json with one entry per feed."""
import csv
import datetime as dt
import io
import json
import math
import sys
import zipfile
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent
TOWNS = {  # same boxes as build_map.py: (south, west, north, east)
    "glarus": ((47.022, 9.043, 47.074, 9.092), ENGINE),
    "chur": ((46.836, 9.478, 46.870, 9.545), ENGINE.parent / "chur-spiel"),
    "hombrechtikon": ((47.230, 8.742, 47.272, 8.800), ENGINE.parent / "hombrechtikon-spiel"),
}


def rows(z, name):
    return csv.DictReader(io.TextIOWrapper(z.open(name), encoding="utf-8-sig", newline=""))


def secs(t):
    h, m, s = t.split(":")
    return int(h) * 3600 + int(m) * 60 + int(s)


def reference_days(start, end):
    """A Tuesday, Saturday and Sunday well inside the feed period, as close to today as possible."""
    first, last = (dt.datetime.strptime(x, "%Y%m%d").date() for x in (start, end))
    day = min(max(dt.date.today() + dt.timedelta(days=1), first + dt.timedelta(days=1)), last - dt.timedelta(days=8))
    nxt = lambda wd: day + dt.timedelta(days=(wd - day.weekday()) % 7)
    return {"wd": nxt(1), "sa": nxt(5), "so": nxt(6)}


def process(path):
    z = zipfile.ZipFile(path)
    info = next(rows(z, "feed_info.txt"))
    days = reference_days(info["feed_start_date"], info["feed_end_date"])
    print("feed", info["feed_version"], info["feed_start_date"], info["feed_end_date"], {k: str(v) for k, v in days.items()}, flush=True)

    # stops inside the maps
    stops = {}
    for r in rows(z, "stops.txt"):
        lat, lon = float(r["stop_lat"]), float(r["stop_lon"])
        for town, ((s, w, n, e), _) in TOWNS.items():
            if s < lat < n and w < lon < e:
                mlon = 111320.0 * math.cos(math.radians((s + n) / 2))
                stops[r["stop_id"]] = (town, r["stop_name"], round((lon - w) * mlon), round((n - lat) * 111132.0))
    print("stops in maps:", len(stops), flush=True)

    # calls at those stops (the file is several GB: filter on bytes before decoding)
    wanted = {k.encode() for k in stops}
    calls = {}
    with z.open("stop_times.txt") as f:
        head = f.readline().decode("utf-8-sig").strip().replace('"', "").split(",")
        assert head[:5] == ["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence"], head
        for line in f:
            p = line.split(b'","')
            if p[3] in wanted:
                calls.setdefault(p[0][1:].decode(), []).append((int(p[4]), p[3].decode(), p[2].decode()))
    print("trips touching the maps:", len(calls), flush=True)

    trips = {r["trip_id"]: (r["route_id"], r["service_id"], r["trip_headsign"]) for r in rows(z, "trips.txt") if r["trip_id"] in calls}
    routes = {r["route_id"]: r for r in rows(z, "routes.txt")}
    agencies = {r["agency_id"]: r["agency_name"] for r in rows(z, "agency.txt")}
    is_bus = lambda t: t == "3" or (t.isdigit() and 700 <= int(t) < 800)
    trips = {k: v for k, v in trips.items() if is_bus(routes[v[0]]["route_type"])}

    services = {v[1] for v in trips.values()}
    active = {k: set() for k in days}
    stamp = {k: d.strftime("%Y%m%d") for k, d in days.items()}
    names = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    for r in rows(z, "calendar.txt"):
        if r["service_id"] in services:
            for k, d in days.items():
                if r["start_date"] <= stamp[k] <= r["end_date"] and r[names[d.weekday()]] == "1":
                    active[k].add(r["service_id"])
    for r in rows(z, "calendar_dates.txt"):
        if r["service_id"] in services:
            for k in days:
                if r["date"] == stamp[k]:
                    (active[k].add if r["exception_type"] == "1" else active[k].discard)(r["service_id"])

    result = {}
    for town in TOWNS:
        stop_list, stop_idx, patterns, pat_idx = [], {}, [], {}
        runs = {k: [] for k in days}
        lines, operators = set(), set()
        for trip, (route, service, headsign) in trips.items():
            kinds = [k for k in days if service in active[k]]
            if not kinds:
                continue
            here = sorted(c for c in calls[trip] if stops[c[1]][0] == town)
            # split where the trip leaves the map and comes back
            parts, part = [], []
            for c in here:
                if part and c[0] != part[-1][0] + 1:
                    parts.append(part)
                    part = []
                part.append(c)
            parts.append(part)
            for part in parts:
                if len(part) < 2:
                    continue
                ids = []
                for _, sid, _t in part:
                    _, name, x, y = stops[sid]
                    key = (name, x, y)
                    if key not in stop_idx:
                        stop_idx[key] = len(stop_list)
                        stop_list.append([name, x, y])
                    ids.append(stop_idx[key])
                start = secs(part[0][2])
                offs = [secs(c[2]) - start for c in part]
                short = routes[route]["route_short_name"]
                key = (short, headsign, tuple(ids), tuple(offs))
                if key not in pat_idx:
                    pat_idx[key] = len(patterns)
                    patterns.append({"n": short, "h": headsign, "s": ids, "t": offs})
                lines.add(short)
                operators.add(agencies[routes[route]["agency_id"]])
                for k in kinds:
                    runs[k].append([pat_idx[key], start])
        for k in runs:
            runs[k] = sorted({tuple(r) for r in runs[k]}, key=lambda r: r[1])
        result[town] = {"version": info["feed_version"], "from": info["feed_start_date"], "to": info["feed_end_date"],
                        "days": {k: str(v) for k, v in days.items()}, "stops": stop_list, "patterns": patterns, "runs": runs}
        print(f"{town}: lines {sorted(lines)} ({sorted(operators)}), {len(stop_list)} stop points, {len(patterns)} patterns, "
              f"trips per day { {k: len(v) for k, v in runs.items()} }", flush=True)
    return result


def main():
    feeds = [process(p) for p in sys.argv[1:]]
    for town, (_, root) in TOWNS.items():
        out = {"source": "opentransportdata.swiss", "feeds": [f[town] for f in feeds]}
        (root / "data" / "bus.json").write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False))
        print(town, (root / "data" / "bus.json").stat().st_size // 1024, "kB")


if __name__ == "__main__":
    main()
