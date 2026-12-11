#!/usr/bin/env python3
"""Step 3: public-transport travel times from every village to the nearest target of each type.

Usage: python3 -I build/03_compute.py YYYYMMDD out.json [EXTRA_M] [MORN_CAP_HHMM]
Morning: arrive at the target by 08:00; shown is the travel time of the LATEST possible departure
(walk village -> stop, ride, walk stop -> target). Evening: last departure from the target (door) that
still reaches the village (door) before 24:00. Walking only is a candidate if <= 45 min.
Access stops: the nearest stop with service plus all stops at most EXTRA_M farther (default 300 m;
0 = strictly the nearest stop). All settings are constants below and explained in METHODE.md."""
import json, math, pickle, sys, time
from multiprocessing import Pool
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from raptor_lib import Net, walk_s, INF

ROOT = Path(__file__).resolve().parent.parent
HOME = Path.home() / ".cache/erreichbarkeit-gr"
date = sys.argv[1]
OUT = Path(sys.argv[2])
EXTRA = float(sys.argv[3]) if len(sys.argv) > 3 else 300.0
MORN_LO = 4 * 3600
MORN_CAP = (int(sys.argv[4][:2]) * 3600 + int(sys.argv[4][2:]) * 60) if len(sys.argv) > 4 else 8 * 3600
EVE_LO, EVE_CAP = 12 * 3600, 24 * 3600       # last departure from 12:00 on, arrival in the village until 24:00
WALK_ONLY_MAX = 45 * 60                      # walking-only journeys up to 45 minutes are allowed
NO_STOP_M = 1500                             # crow-fly metres: beyond this, "no stop within walking distance"
TYPES = ["primar", "ober", "mittel", "spital"]

day = pickle.load(open(HOME / f"day_{date}.pkl", "rb"))
NET = Net(day)
FR = json.load(open(ROOT / "data/places_raw.json"))["fraktionen"]
TG = json.load(open(ROOT / "data/targets.json"))


def acc(e, n):
    a = NET.access(e, n, EXTRA)
    return [(i, walk_s(d)) for i, d in a], a[0][1], a[0][0]


for f in FR:
    f["acc"], f["d"], f["st"] = acc(f["e"], f["n"])
    f["w"] = walk_s(f["d"])
TARGETS, PAIRS = {}, {}
for t in TYPES:
    TARGETS[t] = []
    for z in TG[t]:
        a, d, st = acc(z["e"], z["n"])
        TARGETS[t].append(dict(z, acc=a, d=d, st=st))
    by = {}   # (scope, station) -> (walk, target index): the cheapest target per access station
    for zi, z in enumerate(TARGETS[t]):
        for scope in ("all", "gr"):
            if scope == "gr" and not z["in_gr"]:
                continue
            for st, w in z["acc"]:
                k = (scope, st)
                if k not in by or w < by[k][0]:
                    by[k] = (w, zi)
    PAIRS[t] = [(scope, st, w, zi) for (scope, st), (w, zi) in by.items()]


def hhmm(s):
    return f"{s // 3600 % 24:02d}:{s % 3600 // 60:02d}"


def morning(fi):
    f = FR[fi]
    times = NET.start_times(f["acc"], MORN_LO, MORN_CAP)
    cand = {(t, s): None for t in TYPES for s in ("all", "gr")}

    def cb(tm, best, kbest):
        for t in TYPES:
            for scope, st, w, zi in PAIRS[t]:
                if best[st] >= INF or kbest[st] == 0:
                    continue
                arr = best[st] + w
                if arr > MORN_CAP:
                    continue
                dur = arr - tm
                c = cand[(t, scope)]
                if c is None or (dur, -tm) < (c[0], -c[1]):
                    cand[(t, scope)] = (dur, tm, zi, arr, st)

    NET.profile(f["acc"], times, MORN_CAP, on_iter=cb)
    out = {}
    for t in TYPES:
        for scope in ("all", "gr"):
            c = cand[(t, scope)]
            wk = None   # best walking-only target
            for zi, z in enumerate(TARGETS[t]):
                if scope == "gr" and not z["in_gr"]:
                    continue
                d = math.hypot(z["e"] - f["e"], z["n"] - f["n"])
                if d < 3500:
                    ws = walk_s(d)
                    if ws <= WALK_ONLY_MAX and (wk is None or ws < wk[0]):
                        wk = (ws, zi)
            res = None
            if wk and (c is None or wk[0] <= c[0]):
                z = TARGETS[t][wk[1]]
                res = {"mode": "fuss", "min": round(wk[0] / 60, 1), "ziel": z["name"], "zi": wk[1], "in_gr": z["in_gr"], "umst": 0}
            elif c:
                dur, tm, zi, arr, st = c
                z = TARGETS[t][zi]
                best, kb = NET.profile(f["acc"], [tm], MORN_CAP)
                res = {"mode": "oev", "min": round(dur / 60, 1), "ziel": z["name"], "zi": zi, "in_gr": z["in_gr"],
                       "dep": hhmm(tm), "arr": hhmm(arr), "umst": max(kb[st] - 1, 0), "halt_ziel": NET.name[st]}
            out[f"{t}|{scope}"] = res
    return fi, out


def evening(job):
    """job = (type, target index, [village indices]) -> last return per village (door to door)."""
    t, zi, fis = job
    z = TARGETS[t][zi]
    pend = set(fis)
    found = {}
    times = NET.start_times(z["acc"], EVE_LO, EVE_CAP)

    def arrival(best, kbest, f):
        r = None
        for st, w in f["acc"]:
            if best[st] < INF and kbest[st] > 0 and best[st] + w <= EVE_CAP and (r is None or best[st] + w < r):
                r = best[st] + w
        return r

    def cb(tm, best, kbest):
        for fi in list(pend):
            if arrival(best, kbest, FR[fi]) is not None:
                found[fi] = tm
                pend.discard(fi)

    NET.profile(z["acc"], times, EVE_CAP, on_iter=cb)
    out = {}
    for fi, tm in found.items():
        best, kb = NET.profile(z["acc"], [tm], EVE_CAP)
        f = FR[fi]
        r = None
        for st, w in f["acc"]:
            if best[st] < INF and kb[st] > 0 and best[st] + w <= EVE_CAP and (r is None or best[st] + w < r[0]):
                r = (best[st] + w, kb[st])
        out[fi] = {"dep": hhmm(tm), "arr": hhmm(r[0]), "dur": round((r[0] - tm) / 60, 1), "umst": max(r[1] - 1, 0)}
    return (t, zi), out


if __name__ == "__main__":
    t0 = time.time()
    print("net", NET.S, "stations;", len(FR), "villages; extra", EXTRA, "cap", hhmm(MORN_CAP), flush=True)
    with Pool(2) as pool:
        mres = dict(pool.imap_unordered(morning, range(len(FR)), chunksize=4))
        print("morning done", round(time.time() - t0), "s", flush=True)
        need = {}
        for fi, r in mres.items():
            for key, v in r.items():
                if v and v["mode"] == "oev":
                    need.setdefault((key.split("|")[0], v["zi"]), set()).add(fi)
        jobs = [(t, zi, sorted(s)) for (t, zi), s in need.items()]
        print("evening jobs", len(jobs), flush=True)
        eres = dict(pool.imap_unordered(evening, jobs, chunksize=1))
    for fi, r in mres.items():
        for key, v in r.items():
            if v and v["mode"] == "oev":
                v["abend"] = eres.get((key.split("|")[0], v["zi"]), {}).get(fi)
    out = []
    for fi, f in enumerate(FR):
        out.append({"name": f["name"], "alt": f.get("alt", []), "bfs": f["bfs"], "gemeinde": f["gemeinde"], "ew": f["ew"], "e": f["e"], "n": f["n"],
                    "halt": NET.name[f["st"]], "halt_min": round(f["w"] / 60, 1), "halt_m": round(f["d"]),
                    "ohne_halt": f["d"] > NO_STOP_M, "res": mres[fi]})
    OUT.write_text(json.dumps({"date": date, "extra_m": EXTRA, "morn_cap": hhmm(MORN_CAP), "feed": day["feed"], "dorf": out}, ensure_ascii=False))
    print("done", round(time.time() - t0), "s")
