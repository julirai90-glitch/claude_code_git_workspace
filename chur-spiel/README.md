# Churfahrt

Freie Fahrt aus der Vogelperspektive auf dem Stadtplan von Chur, vom Rossboden bis in die Altstadt.
Eine Datei: **`index.html` im Browser öffnen**, oder online:
<https://julirai90-glitch.github.io/claude_code_git_workspace/chur-spiel/>

Autos, Bus, Traktor, Velo, Motorrad und Panzer; 20 versteckte Nusstorten; Polizei. Vollbild mit `V` oder dem Knopf oben rechts.
Einbetten: siehe `EMBED.md`.

## Was echt ist und was nicht

| Echt (Quelle) | Erfunden, geschätzt oder vereinfacht |
|---|---|
| Strassen, Gebäude, Adressen, Gewässer, Bahn, Umrisse und Namen der Militärflächen: © OpenStreetMap-Mitwirkende ([ODbL](https://www.openstreetmap.org/copyright)), Abzug vom 29.11.2026 | Standorte der Panzer (das Spiel verteilt sechs auf Wege in den Militärflächen), Polizeiverhalten, Radiosender |
| Geländehöhen im 20-m-Raster: swisstopo (api3.geo.admin.ch, Höhenprofil), abgerufen 29.11.2026 | Gebäudehöhen meist geschätzt; Zäune halten nicht auf; alles bleibt 2D, Brücken und Unterführungen liegen flach |
| | Wie steil zu steil ist, was der Panzer zerstört (Bauten bis 100 m² Grundfläche) und was er durchwatet (Plessur) |

## Bauen und prüfen

Der Spielkern liegt in `../glarus-spiel/` (für beide Städte gemeinsam), Chur-Einstellungen in `../glarus-spiel/towns/chur.js`.

```sh
cd ../glarus-spiel
sh build/fetch_osm.sh chur && python3 build/build_map.py chur   # Karte
python3 build/fetch_height.py chur                               # Gelände
python3 build/bundle.py chur                                     # -> ../chur-spiel/index.html
node test/chur.js                                                # Prüfungen
```
