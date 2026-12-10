#!/bin/sh
# Fetches the raw OpenStreetMap extract of one town via Overpass.
# Data (c) OpenStreetMap contributors, ODbL. Output is gitignored; map.json is the derived file.
set -e
# Usage: sh build/fetch_osm.sh [glarus|chur|hombrechtikon]
case "${1:-glarus}" in
  glarus) OUT="$(dirname "$0")/../data/raw-osm.json"; BBOX="47.022,9.043,47.074,9.092" ;;
  chur) OUT="$(dirname "$0")/../../chur-spiel/data/raw-osm.json"; BBOX="46.836,9.478,46.870,9.545" ;;
  stmoritz) OUT="$(dirname "$0")/../../stmoritz-spiel/data/raw-osm.json"; BBOX="46.481,9.818,46.508,9.866" ;;
  hombrechtikon) OUT="$(dirname "$0")/../../hombrechtikon-spiel/data/raw-osm.json"; BBOX="47.230,8.742,47.272,8.800" ;;
  *) echo "unknown town" >&2; exit 1 ;;
esac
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
