# Hombifahrt

Fahrspiel aus der Vogelperspektive auf dem Ortsplan von Hombrechtikon (mit Feldbach, Uerikon und Lützelsee). Vorerst nur Freie Fahrt, ohne Aufträge und ohne Linienbusse.
Eine Datei: **`index.html` im Browser öffnen**, oder online:
<https://julirai90-glitch.github.io/claude_code_git_workspace/hombrechtikon-spiel/>

Spielkern und Stand: `../glarus-spiel/README.md`. Ortseinstellungen: `../glarus-spiel/towns/hombrechtikon.js`.

| Echt (Quelle) | Erfunden oder vereinfacht |
|---|---|
| Strassen, Gebäude, Adressen, Gewässer, Bahn: © OpenStreetMap-Mitwirkende ([ODbL](https://www.openstreetmap.org/copyright)), Abzug vom 30.11.2026 | Polizei (ein Posten ist in den Kartendaten nicht verzeichnet; Festnahmen enden beim Gemeindehaus), Wohnungen und Mieten, Sammelobjekte (Öpfelchüechli) |
| Geländehöhen im 20-m-Raster: swisstopo (api3.geo.admin.ch), abgerufen 30.11.2026 | Gebäudehöhen meist geschätzt |

```sh
cd ../glarus-spiel
sh build/fetch_osm.sh hombrechtikon && python3 build/build_map.py hombrechtikon
python3 build/fetch_height.py hombrechtikon
python3 build/bundle.py hombrechtikon
```
