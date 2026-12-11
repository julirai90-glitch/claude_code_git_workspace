# Redaktionsschluss

Fahrspiel aus der Vogelperspektive auf dem Stadtplan von Chur: zehn Aufträge als Volontär:in bis zum Redaktionsschluss, dazu Freie Fahrt.
Eine Datei: **`index.html` im Browser öffnen**, oder online:
<https://julirai90-glitch.github.io/claude_code_git_workspace/chur-spiel/>

Autos, Linienbusse nach Fahrplan, Traktor, Velo, E-Bike, Motorrad und Panzer; Tutorial; 20 versteckte Nusstorten; Polizei. Vollbild mit `V` oder dem Knopf oben rechts.
Einbetten: siehe `EMBED.md`.

**Stand, Entscheide und offene Punkte:** im README des gemeinsamen Spielkerns, `../glarus-spiel/README.md` (Abschnitt «Stand»).

## Zug nach St. Moritz (Kapitel 2)

Nach Auftrag 5 schickt Ladina einen zum Bahnhof: Mit dem IR 38 geht es nach St. Moritz (gezeichnete Fahrszene,
danach die St.-Moritz-Seite). Geld und Bussen reisen mit. Details, Fahrplan und Quellen: `../stmoritz-spiel/README.md`.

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

## Medienhaus und Easter Eggs (nicht weitersagen)

Das Medienhaus (Sommeraustrasse 32; Adresse laut [Impressum der «Südostschweiz»](https://www.suedostschweiz.ch/impressum/), Websuche vom 29.11.2026)
trägt ein eigenes Dachschild und ist Start vieler Aufträge.

- Im Fahrzeug davor dreimal hupen (H oder Knopf «Hupe»): ein «Extrablatt» über die eigenen Taten.
- Alle 20 Nusstorten finden, dann vorbeigehen: das goldene Redaktionsvelo steht bereit.
- Mit dem Panzer vorfahren: ein Zettel an der Tür.

Figuren (Ladina, Gian, Reto, Flurina) und Ereignisse sind erfunden. Marke und Name «Somedia» bzw. Medienhaus: Einverständnis des Hauses einholen.

## Linienbusse

Busse, Haltestellen und Abfahrtstafel (Klick auf das H-Schild) stammen aus dem Fahrplan von [opentransportdata.swiss](https://opentransportdata.swiss)
(GTFS, Datenstand 25.11.2026: Fahrplan 2026 bis 12.12.2026 und Fahrplan 2027 ab 13.12.2026; die Quellenangabe ist Bedingung der Nutzung).
Die Busse fahren zur Uhrzeit des Geräts. Je ein Referenz-Dienstag, -Samstag und -Sonntag steht für alle Werktage, Samstage
und Sonntage: **Feiertage, Ferienfahrpläne und Freitagnacht-Kurse können abweichen.** Der Datensatz enthält keine
Linienverläufe; die Strecke zwischen zwei Haltestellen berechnet das Spiel auf dem Strassennetz.

Neu einlesen (die ZIP-Dateien sind gross und werden nicht eingecheckt):

```sh
cd ../glarus-spiel && python3 -I build/build_bus.py fahrplan2026.zip fahrplan2027.zip && python3 build/bundle.py
```

**Mitfahren:** Hält ein Linienbus, mit E (Handy: «Ein/Aus») zusteigen; nochmals drücken verlangt Halt. K bzw. «Kapern» übernimmt den Bus. Im Spiel halten die Busse an jeder Haltestelle rund sechs Sekunden (der Fahrplan kennt nur ganze Minuten).

**Tutorial:** im Startmenü wählbar, sieben Schritte (gehen, einsteigen, fahren, Turbo, Drift, Karte, aussteigen), jeder einzeln überspringbar, ohne Polizei und Schaden.

**Geld und Einkaufen:** Kann man eine Busse nicht zahlen, wählt man «Rest anschreiben» (offene Busse, wird von Einnahmen abgezogen) oder eine Pflichtaufgabe (drei Adressen mit dem Velo). Pause → «Einkaufen»: Wohnung mieten (Start, Parkplatz, verliert die Fahndung, wenn die Polizei nicht zuschaut; Miete jede Viertelstunde Spielzeit), Fahrzeuge kaufen (stehen vor der Wohnung), offene Bussen begleichen. In der Werkstatt T bzw. «Tuning»: Lack, Motor, Panzerung, Turbo. Mit offenen Bussen kann man nichts kaufen.
