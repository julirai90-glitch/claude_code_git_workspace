# Zigerkurier

Fahrspiel aus der Vogelperspektive auf dem echten Stadtplan von Glarus, Ennenda, Netstal und Riedern.
Eine Datei, kein Server, keine Bibliotheken: **`index.html` im Browser öffnen**.

## Stand (29.11.2026) – Einstieg für neue Sessions

**Online (gh-pages, öffentlich):**
- Glarus «Zigerkurier»: <https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-spiel/>
- Chur «Redaktionsschluss»: <https://julirai90-glitch.github.io/claude_code_git_workspace/chur-spiel/>

Beide Spiele teilen den Kern in diesem Ordner: `src/` (Engine), `towns/glarus.js` und `towns/chur.js` (Orte,
Aufträge, Einstellungen). `python3 build/bundle.py` baut beide `index.html`. Entstanden im Nachtauftrag
28./29.11.2026 (`GUTEN-MORGEN.md`, `KRITIK.md` = Verlauf jener Nacht), am 29.11. tagsüber stark erweitert.

**Entscheide des Users (29.11.)**
- Chur ist ein eigenes Spiel (eigener Link), heisst «Redaktionsschluss»: 10 Aufträge als Volontär:in, Basis Medienhaus.
- Medienhaus als Easter Egg: 3× hupen → Extrablatt über eigene Taten (bewusst **ohne** Vermerk «frei erfunden», Wunsch des Users),
  goldenes Redaktionsvelo nach 20 Nusstorten, Zettel an der Tür für Panzer.
- Panzer: nur fahren (kein Schiessen), bricht durch Bauten ≤ 100 m², Areal wie in OSM erfasst.
- Autos doppelt so robust; Polizei im Auto hartnäckig (hält Tempo, schneidet ab ab 2★); Ausnahme: Glarner Auftrag
  «Das falsche Auto» behält die milde Polizei, sonst kaum lösbar.
- Linienbusse Stufe 1 (Fahrplan zur Geräteuhr), Fahrplan nur per Klick aufs H-Schild, Mitfahren (E), Kapern (K/Knopf).
- Mehr Verkehr (50 Desktop/30 Handy), mehr Fussgänger in Churer Altstadt und Poststrasse, E-Bike, Tutorial im Menü.

**Fallen / Erkenntnisse**
- Tests (`sh test/run.sh`): Der Testfahrer (`test/autopilot.js`) fährt «auf Schienen», hält sich seit 29.11. an das
  Höchsttempo jedes Fahrzeugs. Bekannte Testartefakte: Schleife an der Glarner Kreuzung um (2060,4000) in `sweep.js`
  (Kreuzung real passierbar, nachgefahren), Fluchtauftrag braucht teils 2–3 Versuche (Zufall).
- iframe-/Vollbild-Tests nur über einen lokalen Server, nicht über `file://` (Berechtigung wird dort nicht vergeben).
- GTFS (opentransportdata.swiss): enthält **keine** `shapes.txt`; Strecken werden auf dem Strassennetz berechnet.
  Abfahrten am 29.11. gegen transport.opendata.ch geprüft (Chur, Bahnhofplatz, 1.12. 12.10 Uhr: identisch).
- Karten: Hausdurchfahrten und Wände an Strassen sind über einen Fahrkorridor passierbar gemacht (sonst blockierten
  OSM-Grundrisse Strassen); Verkehr meidet Sackgassen.

**Offene Punkte**
1. *User:* Einverständnis von Somedia für Medienhaus/Name, bevor der Chur-Link breit geteilt wird.
2. *User:* auf echtem Handy spielen (Polizei-Härte, Panzerverfolgung Auftrag 7, Länge der Chur-Aufträge, Ton, Mehrverkehr).
3. *User:* Embed im CMS-Entwurf testen (Code in `../chur-spiel/EMBED.md`; Vollbild nur, wenn `allowfullscreen` erhalten bleibt).
4. *Claude, ab Dezember 2027:* Fahrplan neu einlesen (eingebaut: 2026 bis 12.12.2026, 2027 bis 11.12.2027).
5. *Ideen, nicht beauftragt:* Linie selbst fahren (Bus Stufe 2), Echtzeit (Stufe 3, braucht Server + Key),
   journalistische Datenfahrt (siehe lokale, nicht eingecheckte `IDEEN.md`).

**Dateien**

| Pfad | Inhalt |
|---|---|
| `src/*.js`, `src/template.html` | Spielkern (Welt, Grafik, Fahrzeuge, KI, Busse, Aufträge, Tutorial, Regeln, Ton, Oberfläche) |
| `towns/glarus.js`, `towns/chur.js` | Ortseinstellungen; Chur-Aufträge in `TOWN.jobs` |
| `build/fetch_osm.sh`, `build/build_map.py` | OSM-Abzug → `data/map.json` (je Stadt; `raw-osm.json` gitignored) |
| `build/fetch_height.py` | swisstopo-Höhenraster → `../chur-spiel/data/height.json` |
| `build/build_bus.py` | GTFS-ZIPs → `data/bus.json` (je Stadt) |
| `build/check_addresses.py` | Stichprobe Adressen gegen swisstopo |
| `build/bundle.py`, `build/screenshots.js` | Bündeln; Screenshots für die Übergabe |
| `test/` | `run.sh` (alles, beide Städte), `missions.js`, `shop.js`, `tutorial.js` (je mit `TOWN=chur` für Chur), `modes`, `edges`, `keyboard`, `mobile`, `chur`, `soak`, `sweep` |
| `GUTEN-MORGEN.md`, `KRITIK.md`, `IDEE.md`, `STAND.md` | Nachtauftrag 28./29.11. (historisch) |

## Spielen

| | |
|---|---|
| Fahren / Gehen | Pfeile oder WASD |
| Handbremse (Drift) | Leertaste |
| Ziger-Turbo / zu Fuss rennen | Shift |
| Ein- / Aussteigen | E oder Enter |
| Karte und Navi-Ziel | M |
| Hupe / Radio / Vollbild / Pause | H / R / V / Esc oder P |
| Handy | Daumen links in die Fahrtrichtung schieben, Knöpfe rechts |
| Gamepad | Stick, Trigger, A Drift, B Turbo, Y Einsteigen |

Fahrzeuge: Autos, Lieferwagen, Linienbus (nach Fahrplan), Traktor, Velo, E-Bike und Motorrad. Der Kern wird auch von `../chur-spiel/` genutzt
(Ortseinstellungen in `towns/`).

Modi: **Geschichte** (10 Aufträge bis zur Landsgemeinde), **Freie Fahrt** (mit 20 versteckten Zigerstöckli),
**Kurierschicht** (echte Adressen gegen die Uhr), **Stadtrunde** (Zeitfahren mit Geist),
**Strassenkunde** (Adressen ohne Navi finden).

Der Spielstand liegt im Browser (`localStorage`) und lässt sich unter «Steuerung & Infos» löschen.

## Was echt ist und was nicht

| Echt (Quelle) | Erfunden, geschätzt oder vereinfacht |
|---|---|
| Strassen, Gebäudegrundrisse, Adressen, Gewässer, Bahn, viele Bäume und Brunnen: © OpenStreetMap-Mitwirkende, [ODbL](https://www.openstreetmap.org/copyright), Abzug vom 28.11.2026 | Figuren (Vreni, Sepp, Lea, Köbi, Fridli), Aufträge, Radiosender, Polizeiverhalten |
| Dorfnamen bei Adressen (`addr:city`) | Gebäudehöhen: meist aus der Grundfläche geschätzt, wenn OSM keine Stockwerke nennt |
| Landsgemeinde am ersten Maisonntag auf dem Zaunplatz, Beginn 9.30 Uhr; Kalberwurst, Kartoffelstock, Dörrzwetschgen ([SRF](https://www.srf.ch/news/schweiz/landsgemeinde-glarus-2026-diskussionsstoff-mehr-zeit-fuer-kalberwurst-und-bier), [Glarnerland](https://glarnerland.ch/en/glarnerland/landsgemeinde.html), abgerufen 28./29.11.2026 über die Websuche) | Form und Lage des Rings auf dem Zaunplatz |
| Stadtkirche mit zwei Türmen, 1863–66 nach Plänen von Ferdinand Stadler ([KGS-Inventar](https://data.geo.admin.ch/ch.babs.kulturgueter/PDF/kgs_02698_gsk-d.pdf), [European Heritage Awards](https://europeanheritageawards-archive.eu/laureates-1978-2022/detail/the-state-church-glarus)) | Turmform und -höhe (schematisch) |
| | Werkstätten: an Tankstellen und einer Garage, im Spiel ohne Firmennamen. Fahrbahnbreiten nach Strassentyp. Keine Höhenunterschiede, Brücken liegen flach |

Die Faktenangaben stammen aus Suchtreffern, nicht aus vollständig gelesenen Originalseiten: **vor einer Publikation prüfen**.

**Abgleich mit amtlichen Daten:** `python3 build/check_addresses.py 60` sucht zufällige Spieladressen bei
swisstopo (api3.geo.admin.ch). Ergebnis am 29.11.2026: 59 von 60 gefunden, Abweichung Median 5,0 m,
Maximum 13,8 m.

## Neu bauen

```sh
sh build/fetch_osm.sh          # OSM-Abzug (Overpass) nach data/raw-osm.json, gitignored
python3 build/build_map.py     # -> data/map.json
python3 build/bundle.py        # towns/ + src/ + Karte -> index.html (Glarus und Chur)
sh test/run.sh                 # baut und prüft alles (braucht playwright-core + Chromium)
```

`src/` enthält das Spiel in neun Teilen (Kern, Welt, Grafik, Fahrzeuge, KI, Aufträge, Regeln, Ton, Oberfläche,
Hauptschleife), `test/` die automatischen Prüfungen. Nach Änderungen an `src/` immer neu bündeln.

## Veröffentlichen

Wird `data/map.json` mitveröffentlicht (abgeleitete Datenbank), gilt dafür die ODbL; der Hinweis
«© OpenStreetMap-Mitwirkende» ist im Spiel eingebaut und muss bleiben.

## Linienbusse

Busse, Haltestellen und Abfahrtstafel (Klick auf das H-Schild) stammen aus dem Fahrplan von [opentransportdata.swiss](https://opentransportdata.swiss)
(GTFS, Datenstand 25.11.2026: Fahrplan 2026 bis 12.12.2026 und Fahrplan 2027 ab 13.12.2026; die Quellenangabe ist Bedingung der Nutzung).
Die Busse fahren zur Uhrzeit des Geräts. Je ein Referenz-Dienstag, -Samstag und -Sonntag steht für alle Werktage, Samstage
und Sonntage: **Feiertage, Ferienfahrpläne und Freitagnacht-Kurse können abweichen.** Der Datensatz enthält keine
Linienverläufe; die Strecke zwischen zwei Haltestellen berechnet das Spiel auf dem Strassennetz.

Neu einlesen (die ZIP-Dateien sind gross und werden nicht eingecheckt):

```sh
python3 -I build/build_bus.py fahrplan2026.zip fahrplan2027.zip && python3 build/bundle.py
```

**Mitfahren:** Hält ein Linienbus, mit E (Handy: «Ein/Aus») zusteigen; nochmals drücken verlangt Halt. K bzw. «Kapern» übernimmt den Bus. Im Spiel halten die Busse an jeder Haltestelle rund sechs Sekunden (der Fahrplan kennt nur ganze Minuten).

**Tutorial:** im Startmenü wählbar, sieben Schritte (gehen, einsteigen, fahren, Turbo, Drift, Karte, aussteigen), jeder einzeln überspringbar, ohne Polizei und Schaden.

**Geld und Einkaufen:** Kann man eine Busse nicht zahlen, wählt man «Rest anschreiben» (offene Busse, wird von Einnahmen abgezogen) oder eine Pflichtaufgabe (drei Adressen mit dem Velo). Pause → «Einkaufen»: Wohnung mieten (Start, Parkplatz, verliert die Fahndung, wenn die Polizei nicht zuschaut; Miete jede Viertelstunde Spielzeit), Fahrzeuge kaufen (stehen vor der Wohnung), offene Bussen begleichen. In der Werkstatt T bzw. «Tuning»: Lack, Motor, Panzerung, Turbo. Mit offenen Bussen kann man nichts kaufen.
