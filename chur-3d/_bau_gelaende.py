"""Build <ort>/gelaende.bin.gz + gelaende.json: a 20 m height grid (extent: terrain_km in ort.json).

Source: swisstopo swissALTI3D, 2 m tiles (latest release per tile), via the STAC API.
Needs:  numpy, tifffile, imagecodecs, pyproj
Run:    python chur-3d/_bau_gelaende.py <ort-folder> [cache_dir]
"""
import gzip, json, os, sys, urllib.request

import numpy as np
import tifffile

HERE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[2] if len(sys.argv) > 2 else os.path.expanduser("~/.cache/orte-3d")
E0, E1, N0, N1 = json.load(open(os.path.join(HERE, "ort.json")))["terrain_km"]  # km, LV95
STEP = 10  # pixels of 2 m -> 20 m grid
STAC = "https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items"


def tile_urls():
    """Latest 2 m GeoTIFF per 1 km tile, from the STAC listing."""
    best = {}
    from pyproj import Transformer
    to_wgs = Transformer.from_crs(2056, 4326, always_xy=True)
    lo0, la0 = to_wgs.transform(E0 * 1000 + 50, N0 * 1000 + 50)
    lo1, la1 = to_wgs.transform(E1 * 1000 - 50, N1 * 1000 - 50)
    url = f"{STAC}?bbox={lo0},{la0},{lo1},{la1}&limit=100"
    while url:
        d = json.load(urllib.request.urlopen(url))
        for f in d["features"]:
            _, year, en = f["id"].split("_")
            for k, a in f["assets"].items():
                if k.endswith("_2_2056_5728.tif") and en not in best or (k.endswith("_2_2056_5728.tif") and int(year) > best[en][0]):
                    best[en] = (int(year), a["href"])
        url = next((l["href"] for l in d.get("links", []) if l["rel"] == "next"), None)
    return best


def pack(here):
    """gelaende.bin.gz -> gelaende.v2.bin.gz, the file the page loads: same heights, about half the size.

    Every value is stored as the difference to a prediction from its west, north and north-west neighbours (zigzag
    coded), low bytes first, then high bytes. gelaende.bin.gz stays as input for the other build scripts."""
    t = json.load(open(os.path.join(here, "gelaende.json")))
    h = np.frombuffer(gzip.open(os.path.join(here, "gelaende.bin.gz")).read(), dtype=np.uint16)
    h = h.reshape(t["rows"], t["cols"]).astype(np.int64)
    p = np.zeros_like(h)
    p[1:, 1:] = h[1:, :-1] + h[:-1, 1:] - h[:-1, :-1]
    p[0, 1:], p[1:, 0] = h[0, :-1], h[:-1, 0]
    d = h - p
    z = np.where(d < 0, -2 * d - 1, 2 * d).ravel()
    assert z.max() < 65536
    with gzip.GzipFile(os.path.join(here, "gelaende.v2.bin.gz"), "wb", compresslevel=9, mtime=0) as f:
        f.write((z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes())


def main():
    os.makedirs(CACHE, exist_ok=True)
    urls = tile_urls()
    px = 500 // STEP  # samples per km
    grid = np.full(((N1 - N0) * px, (E1 - E0) * px), np.nan, dtype=np.float32)
    years = set()
    missing = 0
    for e in range(E0, E1):
        for n in range(N0, N1):
            if f"{e}-{n}" not in urls:  # outside Switzerland (border municipalities): no tile, filled in below
                missing += 1
                continue
            year, href = urls[f"{e}-{n}"]
            years.add(year)
            path = os.path.join(CACHE, os.path.basename(href))
            if not os.path.exists(path):
                urllib.request.urlretrieve(href, path)
            a = tifffile.imread(path)  # 500 x 500, row 0 = north edge
            os.remove(path)  # 144 tiles = 160 MB; re-downloading takes under a minute
            sub = a[STEP // 2::STEP, STEP // 2::STEP].astype(np.float32)
            sub[sub < 0] = np.nan  # border tiles hold -9999 outside the country
            r = (N1 - 1 - n) * px
            c = (e - E0) * px
            grid[r:r + px, c:c + px] = sub
    if np.isnan(grid).any():  # fill gaps outside the country with the nearest known height
        gaps = int(np.isnan(grid).sum())
        while np.isnan(grid).any():  # grow the known heights into the gap, one cell per pass
            p = np.pad(grid, 1, constant_values=np.nan)
            nb = np.stack([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])
            cnt = (~np.isnan(nb)).sum(0)
            fill = np.where(cnt > 0, np.nansum(nb, 0) / np.maximum(cnt, 1), np.nan)
            grid = np.where(np.isnan(grid), fill, grid)
        print("tiles without swissALTI3D (filled with nearest height):", missing, "cells filled:", gaps)
    assert not np.isnan(grid).any()
    zmin = float(np.floor(grid.min()))
    q = np.round((grid - zmin) * 10).astype(np.uint16)  # decimetres
    with gzip.GzipFile(os.path.join(HERE, "gelaende.bin.gz"), "wb", compresslevel=9, mtime=0) as f:
        f.write(q.tobytes())
    meta = {"west": E0 * 1000, "north": N1 * 1000, "cell": STEP * 2, "cols": grid.shape[1],
            "rows": grid.shape[0], "zmin": zmin, "zscale": 0.1,
            "first_cell_centre_offset": STEP,  # metres from the tile edge
            "source": f"swisstopo swissALTI3D, Ausgaben {min(years)}–{max(years)}"}
    json.dump(meta, open(os.path.join(HERE, "gelaende.json"), "w"), ensure_ascii=False)
    pack(HERE)
    print(meta, "z", grid.min(), grid.max())


if __name__ == "__main__":
    if "--pack" in sys.argv:  # <folder> [<folder> ...] --pack: only convert the existing grids
        for a in sys.argv[1:]:
            if a != "--pack":
                pack(a)
    else:
        main()
