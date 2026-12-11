# Redaktionsschluss – Kapitel 2: St. Moritz

Fahrspiel aus der Vogelperspektive auf dem Ortsplan von St. Moritz, im Winter: Schnee, und der St. Moritzersee ist
gefroren und befahrbar. Sechs Aufträge als Volontär:in am White-Turf-Wochenende, dazu Freie Fahrt mit 20 versteckten Hufeisen.
Eine Datei: **`index.html` im Browser öffnen**, oder online (nach Veröffentlichung):
<https://julirai90-glitch.github.io/claude_code_git_workspace/stmoritz-spiel/>

**Stand, Entscheide und offene Punkte:** im README des gemeinsamen Spielkerns, `../glarus-spiel/README.md` (Abschnitt «Stand»).

## Zug zwischen Chur und St. Moritz

- In Chur öffnet sich der Zug nach Auftrag 5: Ladina schickt einen zum Bahnhof («Der Zug ins Engadin», Countdown).
  Verpasst man ihn, nimmt man «den nächsten» (kein echtes Warten). Danach steht am Bahnhofplatz und im Hauptmenü
  jederzeit «Mit dem Zug nach St. Moritz» bereit; in St. Moritz ebenso zurück nach Chur.
- Die Fahrt ist eine gezeichnete, überspringbare Szene (rund 20 s): Thusis, Filisur und Landwasserviadukt, Bergün,
  Albulatunnel, Samedan. Danach lädt die Seite des anderen Orts im selben Rahmen (`#arrive`); Vollbild muss man beim
  Aussteigen neu bestätigen (Browser-Regel). Auf der Hinfahrt endet das Viadukt in der Felswand mit dem Tunnel,
  auf der Rückfahrt kommt der Zug aus dem Tunnel aufs Viadukt.
- Spieluhr: Beim Erwischen des Zugs stellt sich die Uhr im Spiel so, dass der Countdown genau zur echten Abfahrtsminute
  abläuft; bei der Ankunft zeigt sie die echte Ankunftszeit. Am Abend angekommen, beginnt der erste Auftrag in St. Moritz
  am nächsten Morgen um 8.30 Uhr (Übernachtung im Personalzimmer). Die Uhr gilt nur für diesen Browser-Tab.
- Schluss: Nach dem letzten Auftrag («Die Speicherkarte») erwischt man den Zug zurück und kann im Abspann direkt
  «Mitfahren nach Chur».
- Gemeinsames Portemonnaie (`localStorage`-Schlüssel `wallet-gr`): Geld und offene Bussen reisen mit. Wohnung und
  Fahrzeuge bleiben im jeweiligen Ort. «Spielstand löschen» in einem Ort setzt auch das gemeinsame Geld zurück.

## Was echt ist und was nicht

| Echt (Quelle) | Erfunden, geschätzt oder vereinfacht |
|---|---|
| Strassen, Gebäude, Adressen, See, Bahn und Ortsnamen (Schiefer Turm, Kulm, Badrutt's Palace, Rathaus, Cresta Run, Segantini-Museum, Eisarena Ludains, Badkirche): © OpenStreetMap-Mitwirkende ([ODbL](https://www.openstreetmap.org/copyright)), Abzug vom 10.12.2026 | Figuren (Corina, Men; Ladina und Gian aus Chur), Aufträge, Gerüchte, Radiosender |
| Geländehöhen im 20-m-Raster: swisstopo (api3.geo.admin.ch, Höhenprofil), abgerufen 10.12.2026 (1714–2489 m) | Lage des «Rennplatzes auf dem See» (schematisch, nahe beim Bahnhof), Eis überall gleich tragfähig |
| Zug: IR 38 Chur ab xx.58 (Gleis 10) → St. Moritz an xx.55; zurück St. Moritz ab xx.05 (Gleis 1) → Chur an xx.02; Halte Reichenau-Tamins, Thusis, Tiefencastel, Filisur, Bergün, Preda, Samedan, Celerina. Geprüft auf [transport.opendata.ch](https://transport.opendata.ch) am 10.12.2026 für den 11.12.2026 und den 12.1.2027 | Zugszene schematisch (Landschaft, Zuglänge, Viadukt); Abfahrtszeit nach Geräteuhr, Countdown im Spiel gerafft. Feiertage und Abweichungen nicht berücksichtigt |
| White Turf: Pferderennen auf dem gefrorenen St. Moritzersee; 2027 vom 6. bis 21. Februar ([graubuenden.ch](https://www.graubuenden.ch/de/veranstaltungen/white-turf), [stmoritz.com](https://www.stmoritz.com/en/directory/events/white-turf-st-moritz-2027-horse-racing-on-snow), abgerufen 10.12.2026). Landwasserviadukt führt direkt in den Landwassertunnel ([Wikipedia](https://en.wikipedia.org/wiki/Landwasserviadukt), [Structurae](https://structurae.net/de/bauwerke/landwasserviadukt)) | Im Spiel fahren Autos auf dem See; das ist Spiel, nicht Wirklichkeit |

Keine Linienbusse (kein Fahrplan für St. Moritz eingelesen), keine Panzer, kein Medienhaus.

## Bauen und prüfen

```sh
cd ../glarus-spiel
sh build/fetch_osm.sh stmoritz && python3 build/build_map.py stmoritz   # Karte
python3 build/fetch_height.py stmoritz                                   # Gelände
python3 build/bundle.py stmoritz                                         # -> ../stmoritz-spiel/index.html
TOWN=stmoritz node test/missions.js                                      # sechs Aufträge mit dem Testfahrer
node test/train.js                                                       # Zugreise Chur -> St. Moritz
```

Ortseinstellungen und Aufträge: `../glarus-spiel/towns/stmoritz.js`. Neu im Kern für diesen Ort: `TOWN.winter`, `palette`,
`ground` (Schnee), `ice` (gefrorener See, Punkt im See), `wallet`, `train`, freie Orte (4. Eintrag `true` in `places`,
nicht auf die Strasse gezogen), Fundstück-Form `hufeisen`, Schritt-Option `onFoot`.
