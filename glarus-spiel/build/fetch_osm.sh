#!/bin/sh
# Fetches the raw OpenStreetMap extract (Glarus, Ennenda, Netstal, Riedern) via Overpass.
# Data (c) OpenStreetMap contributors, ODbL. Output is gitignored; map.json is the derived file.
set -e
OUT="$(dirname "$0")/../data/raw-osm.json"
BBOX="47.022,9.043,47.074,9.092"
Q="[out:json][timeout:180];(
 way[highway]($BBOX); way[building]($BBOX); relation[building]($BBOX);
 way[waterway]($BBOX); way[natural]($BBOX); relation[natural]($BBOX);
 way[landuse]($BBOX); relation[landuse]($BBOX); way[leisure]($BBOX); way[amenity]($BBOX);
 way[railway]($BBOX); way[man_made=bridge]($BBOX); way[barrier]($BBOX);
 node[amenity]($BBOX); node[shop]($BBOX); node[tourism]($BBOX); node[historic]($BBOX);
 node[railway]($BBOX); node[natural=tree]($BBOX); node[place]($BBOX); way[place]($BBOX);
);out body geom qt;"
curl -sf -m 240 -A 'map-game-build/1.0' --data-urlencode "data=$Q" https://overpass-api.de/api/interpreter -o "$OUT"
ls -la "$OUT"
