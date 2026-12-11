#!/usr/bin/env python3
"""Step 2: stream the Swiss GTFS feed and cut it down to one service day inside Graubuenden + border area.

Usage: python3 -I build/02_gtfs_filter.py YYYYMMDD
Reads ~/.cache/erreichbarkeit-gr/gtfs/gtfs.zip WITHOUT unpacking it (stop_times.txt is 1.6 GB).
Writes ~/.cache/erreichbarkeit-gr/day_YYYYMMDD.pkl:
  stations: station_id -> (name, E, N)  (stops are merged to their parent station)
  stop2st : stop_id -> station_id
  trips   : list of (trip_id, route_id, [(station_id, arr_s, dep_s), ...])
  routes  : route_id -> (short_name, route_type)
  mintrans: station_id -> minimum transfer seconds inside the station (from transfers.txt, if given)
Only trips running on that date (calendar + calendar_dates) are kept; stop sequences are reduced to
stops inside the bounding box (trips leaving the box are cut, order is kept)."""
import csv, datetime as dt, io, math, pickle, sys, zipfile
from pathlib import Path

HOME = Path.home() / ".cache/erreichbarkeit-gr"
ZIP = HOME / "gtfs/gtfs.zip"
# bounding box in WGS84: Graubuenden plus margin (Sargans/Liechtenstein, Glarus, Uri, Ticino, Tirano)
LAT0, LAT1, LON0, LON1 = 46.05, 47.35, 8.30, 10.75


def lv95(lat, lon):
    """Approximate WGS84 -> LV95 (swisstopo formulas, error ~1 m)."""
    p = (lat * 3600 - 169028.66) / 10000
    l = (lon * 3600 - 26782.5) / 10000
    e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p ** 2 - 44.54 * l ** 3
    n = 1200147.07 + 308807.95 * p + 3745.25 * l ** 2 + 76.63 * p ** 2 - 194.56 * l ** 2 * p + 119.79 * p ** 3
    return e, n


def rows(z, name):
    return csv.DictReader(io.TextIOWrapper(z.open(name), encoding="utf-8-sig", newline=""))


def secs(t):
    h, m, s = t.split(":")
    return int(h) * 3600 + int(m) * 60 + int(s)


def main(date):
    z = zipfile.ZipFile(ZIP)
    d = dt.datetime.strptime(date, "%Y%m%d").date()
    wd = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"][d.weekday()]
    info = next(rows(z, "feed_info.txt"))
    print("feed", info["feed_version"], info["feed_start_date"], info["feed_end_date"], "day", date, wd, flush=True)

    active = set()
    for r in rows(z, "calendar.txt"):
        if r["start_date"] <= date <= r["end_date"] and r[wd] == "1":
            active.add(r["service_id"])
    for r in rows(z, "calendar_dates.txt"):
        if r["date"] == date:
            (active.add if r["exception_type"] == "1" else active.discard)(r["service_id"])
    print("active services", len(active), flush=True)

    # stops inside the box -> merged to parent station
    stations, stop2st = {}, {}
    allstops = {r["stop_id"]: r for r in rows(z, "stops.txt")}
    for sid, r in allstops.items():
        lat, lon = float(r["stop_lat"]), float(r["stop_lon"])
        if LAT0 < lat < LAT1 and LON0 < lon < LON1:
            par = r["parent_station"] or sid
            stop2st[sid] = par
            if par not in stations:
                pr = allstops.get(par, r)
                plat, plon = float(pr["stop_lat"]), float(pr["stop_lon"])
                stations[par] = (pr["stop_name"], *lv95(plat, plon))
    print("stops in box", len(stop2st), "stations", len(stations), flush=True)

    freq = {r["trip_id"] for r in rows(z, "frequencies.txt")}
    trips = {}
    for r in rows(z, "trips.txt"):
        if r["service_id"] in active:
            trips[r["trip_id"]] = r["route_id"]
    print("active trips (whole Switzerland)", len(trips), "of which frequency-based", len(freq & trips.keys()), flush=True)

    wanted_trips = {t.encode() for t in trips}
    wanted_stops = {s.encode(): sid for sid, s in ((s, s) for s in stop2st)}
    calls = {}
    with z.open("stop_times.txt") as f:
        f.readline()
        for line in f:
            p = line.split(b'","')
            t = p[0][1:]
            if t in wanted_trips and p[3] in wanted_stops:
                calls.setdefault(t.decode(), []).append((int(p[4]), p[3].decode(), p[1].decode(), p[2].decode()))
    print("trips touching the box", len(calls), flush=True)

    out = []
    for t, cs in calls.items():
        cs.sort()
        seq = [(stop2st[s], secs(a), secs(dep)) for _, s, a, dep in cs]
        if len(seq) >= 2:
            out.append((t, trips[t], seq))
    used = {r for _, r, _ in out}
    routes = {r["route_id"]: (r["route_short_name"], r["route_type"]) for r in rows(z, "routes.txt") if r["route_id"] in used}

    # in-station minimum transfer times (platform to platform), seconds
    mint = {}
    for r in rows(z, "transfers.txt"):
        a, b = r["from_stop_id"], r["to_stop_id"]
        if a in stop2st and b in stop2st and stop2st[a] == stop2st[b] and r["min_transfer_time"]:
            mint[stop2st[a]] = max(mint.get(stop2st[a], 0), int(r["min_transfer_time"]))
    freq_in = len(freq & {t for t, _, _ in out})
    print("trips kept", len(out), "frequency-based among them", freq_in, "stations with min transfer", len(mint), flush=True)
    with open(HOME / f"day_{date}.pkl", "wb") as fh:
        pickle.dump({"date": date, "feed": info["feed_version"], "stations": stations, "stop2st": stop2st,
                     "trips": out, "routes": routes, "mintrans": mint, "freq_trips": freq_in}, fh)


if __name__ == "__main__":
    main(sys.argv[1])
