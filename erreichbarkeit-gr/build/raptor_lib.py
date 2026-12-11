"""Minimal RAPTOR (forward, range/profile variant with label reuse) for one GTFS service day.

Written for this project, no third-party dependencies. All times are seconds since midnight."""
import math
import os
from bisect import bisect_left

INF = 10 ** 9
WALK_MPS = 1.25      # 4.5 km/h
DETOUR = 1.3         # crow-fly -> walking distance
FOOT_MAX = float(os.environ.get("ATLAS_FOOT", "300"))   # station-to-station walking links, crow-fly metres (brief: 300)
DEFAULT_BUF = int(os.environ.get("ATLAS_BUF", "120"))   # minimum change time inside a station (s) if transfers.txt has no value
MAX_BUF = int(os.environ.get("ATLAS_MAXBUF", "240"))


def walk_s(dist_m):
    return int(round(dist_m * DETOUR / WALK_MPS))


class Net:
    def __init__(self, day):
        st = day["stations"]
        used = {s for _, _, seq in day["trips"] for s, _, _ in seq}
        self.ids = sorted(used)
        self.ix = {s: i for i, s in enumerate(self.ids)}
        self.S = len(self.ids)
        self.name = [st[s][0] for s in self.ids]
        self.E = [st[s][1] for s in self.ids]
        self.N = [st[s][2] for s in self.ids]
        mt = day["mintrans"]
        self.buf = [min(max(mt.get(s, DEFAULT_BUF), 60), MAX_BUF) for s in self.ids]
        # patterns: identical station sequences
        pats = {}
        for tid, rid, seq in day["trips"]:
            key = tuple(self.ix[s] for s, _, _ in seq)
            pats.setdefault(key, []).append((seq[0][2], tid, rid, [a for _, a, _ in seq], [d for _, _, d in seq]))
        self.pat_stops, self.pat_arr, self.pat_dep, self.pat_depcol, self.pat_trip, self.pat_route = [], [], [], [], [], []
        self.stop_pats = [[] for _ in range(self.S)]
        self.deps = [[] for _ in range(self.S)]
        for key, trips in pats.items():
            trips.sort(key=lambda t: t[0])
            p = len(self.pat_stops)
            self.pat_stops.append(key)
            self.pat_arr.append([t[3] for t in trips])
            self.pat_dep.append([t[4] for t in trips])
            self.pat_depcol.append([[t[4][i] for t in trips] for i in range(len(key))])
            self.pat_trip.append([t[1] for t in trips])
            self.pat_route.append(trips[0][2])
            for i, s in enumerate(key):
                self.stop_pats[s].append((p, i))
                if i < len(key) - 1:
                    self.deps[s].extend(t[4][i] for t in trips)
        for l in self.deps:
            l.sort()
        # walking links
        cell = {}
        for i in range(self.S):
            cell.setdefault((int(self.E[i] // FOOT_MAX), int(self.N[i] // FOOT_MAX)), []).append(i)
        self.foot = [[] for _ in range(self.S)]
        for i in range(self.S):
            cx, cy = int(self.E[i] // FOOT_MAX), int(self.N[i] // FOOT_MAX)
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for j in cell.get((cx + dx, cy + dy), ()):
                        if j != i:
                            d = math.hypot(self.E[i] - self.E[j], self.N[i] - self.N[j])
                            if d < FOOT_MAX:
                                self.foot[i].append((j, walk_s(d)))
        self.cell = cell
        self.has_service = [bool(self.deps[i]) for i in range(self.S)]

    def access(self, e, n, extra=300.0, maxd=1500.0):
        """Stops with service reachable on foot: the nearest one plus every stop that is at most
        `extra` metres (crow-fly) farther away than the nearest one (and not beyond `maxd`, unless it is the nearest).
        Returns [(station index, crow-fly distance m)] sorted by distance."""
        ds = []
        for i in range(self.S):
            if self.has_service[i]:
                dx, dy = self.E[i] - e, self.N[i] - n
                if abs(dx) < 6000 and abs(dy) < 6000:
                    ds.append((dx * dx + dy * dy, i))
        if not ds:  # remote place: widen the search
            for i in range(self.S):
                if self.has_service[i]:
                    ds.append(((self.E[i] - e) ** 2 + (self.N[i] - n) ** 2, i))
        ds.sort()
        d0 = math.sqrt(ds[0][0])
        return [(i, math.sqrt(d2)) for d2, i in ds if math.sqrt(d2) <= d0 + extra and (math.sqrt(d2) <= maxd or i == ds[0][1])]

    def start_times(self, srcs, lo, hi):
        """Candidate departure times T at the origin: a departure at a source station (or a walking neighbour)
        minus the walk to it. srcs = [(station, walk seconds)]."""
        ts = set()
        for s, w0 in srcs:
            for q, w in [(s, 0)] + self.foot[s]:
                dl = self.deps[q]
                a = bisect_left(dl, lo + w0 + w)
                while a < len(dl) and dl[a] - w0 - w <= hi:
                    ts.add(dl[a] - w0 - w)
                    a += 1
        return sorted(ts, reverse=True)

    def profile(self, srcs, times, cap, K=6, on_iter=None):
        """Range-RAPTOR: `times` (departure at the origin) descending, srcs = [(station, walk seconds)].
        After each start time calls on_iter(T, best, kbest).
        best[s] = earliest arrival at s when leaving the origin at or after T (arrivals > cap are pruned);
        kbest[s] = number of rides of that label (0 = on foot)."""
        S = self.S
        tau = [[INF] * S for _ in range(K + 1)]
        board = [[INF] * S for _ in range(K + 1)]
        best = [INF] * S
        kbest = [0] * S
        pat_stops, pat_arr, pat_depcol = self.pat_stops, self.pat_arr, self.pat_depcol
        for t in times:
            marked = set()
            for src, w0 in srcs:
                a0 = t + w0
                if a0 < best[src] and a0 <= cap:
                    tau[0][src] = a0; board[0][src] = a0; best[src] = a0; kbest[src] = 0
                    marked.add(src)
                    for q, w in self.foot[src]:
                        a = a0 + w
                        if a < best[q] and a <= cap:
                            tau[0][q] = a; board[0][q] = a; best[q] = a; kbest[q] = 0
                            marked.add(q)
            for k in range(1, K + 1):
                Q = {}
                for p in marked:
                    for pat, i in self.stop_pats[p]:
                        if pat not in Q or i < Q[pat]:
                            Q[pat] = i
                if not Q:
                    break
                marked = set()
                bprev, tk, bk = board[k - 1], tau[k], board[k]
                for pat, i0 in Q.items():
                    stops = pat_stops[pat]
                    arrs = pat_arr[pat]
                    cols = pat_depcol[pat]
                    trip = -1
                    for i in range(i0, len(stops)):
                        s = stops[i]
                        if trip >= 0:
                            a = arrs[trip][i]
                            if a < best[s] and a <= cap:
                                tk[s] = a; bk[s] = a + self.buf[s]; best[s] = a; kbest[s] = k
                                marked.add(s)
                        bt = bprev[s]
                        if bt < INF and i < len(stops) - 1:
                            col = cols[i]
                            if trip < 0 or bt <= col[trip]:
                                j = bisect_left(col, bt)
                                if j < len(col) and (trip < 0 or j < trip):
                                    trip = j
                # footpaths from stations improved by a ride
                for p in list(marked):
                    ap = tk[p]
                    for q, w in self.foot[p]:
                        a = ap + w
                        if a < best[q] and a <= cap:
                            tk[q] = a; bk[q] = a; best[q] = a; kbest[q] = k
                            marked.add(q)
            if on_iter:
                on_iter(t, best, kbest)
        return best, kbest
