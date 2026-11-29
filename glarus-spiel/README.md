# Zigerkurier

Fahrspiel aus der Vogelperspektive auf dem echten Stadtplan von Glarus, Ennenda, Netstal und Riedern.
Eine Datei, kein Server, keine Bibliotheken: **`index.html` im Browser öffnen**.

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

Fahrzeuge: Autos, Lieferwagen, Bus, Traktor, Velo und Motorrad. Der Kern wird auch von `../chur-spiel/` genutzt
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
