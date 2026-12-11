# Methode: Erreichbarkeits-Atlas Graubünden

Modellrechnung, keine Messung. Jede Setzung ist mit Begründung aufgeführt; **«Entscheid»** markiert Setzungen, die Julian bestätigen oder ändern soll.
Reproduktion: Befehle am Ende. Rohdaten liegen ausschliesslich in `~/.cache/erreichbarkeit-gr/`, nicht im Repo.

## 1. Fragestellung
Für jede bewohnte Fraktion in Graubünden: Wie lange dauert der Weg mit ÖV und zu Fuss am Werktagmorgen zum nächsten Ziel jeder Art (Primarschule, Oberstufe, Mittelschule/Gymnasium, Spital)? Wann fährt abends die letzte Verbindung vom Ziel zurück?

## 2. Fraktionen
- swissNAMES3D 2026, Objektart Ort oder Ortsteil, Einwohnerkategorie ab «20 bis 49», Punkt innerhalb der Gemeindegrenzen: 401 Fraktionen (367 Orte, 34 Ortsteile), alle 100 Gemeinden vertreten. swissNAMES3D führt jeden Ort pro Namensvariante (deutsch/romanisch/italienisch, z. B. Chur/Cuira) als eigene Zeile; Zeilen mit gleicher Objekt-ID wurden zu einer Fraktion zusammengefasst, die weiteren Namen sind als Suchbegriffe in der Suche hinterlegt (445 Zeilen → 401 Orte).
- **Orte unter 20 Einwohnern sind weggelassen** (Weiler, Einzelhöfe). Begründung: Auftrag; die Kategorie ist die kleinste, die swissNAMES3D als bewohnt ausweist.
- Jede Fraktion zählt gleich, unabhängig von ihrer Einwohnerzahl (die Daten kennen nur Kategorien). Aussagen wie «jede dritte Fraktion» sind keine Aussagen über Einwohner.
- Startpunkt ist der Punkt des Ortsnamens in swissNAMES3D (kein Siedlungsschwerpunkt aus Gebäudedaten).

## 3. Ziele
- Primarschule = Schul- und Hochschulareal mit ISCED 1; Oberstufe = ISCED 2; Mittelschule/Gymnasium = Areale der neun Mittelschulen laut Amt für Höhere Bildung; Spital = die 11 Akutspitäler/Gesundheitszentren der Spitalliste (Stand April 2026). Ausschlüsse (Sonder-, Internats-, Brückenschulen; Berufsschulen; Psychiatrie, Reha, Privatkliniken): ABGLEICH.md.
- Ein Areal ist in den Daten **ein Punkt** (nicht der Umriss).
- «Nächstes Ziel» heisst: das Ziel mit der kürzesten Reisezeit. Das ist **nicht** die Schule, die ein Kind tatsächlich besucht (Schulkreise, Schulverbände, Zuteilungen sind nicht modelliert).
- **Entscheid – Ziele ausserhalb GR:** Mit gerechnet (Bellinzona/Biasca-Region, Sargans/Grabs/Walenstadt, Vaduz, Glarus, Altdorf), auf Karte (dicker Punktrand), Suche («ausserhalb GR, TI») und im Text markiert; die Karte hat einen Schalter «nur Ziele in GR». Ziele in Italien sind nicht in den Daten und fehlen. Auswirkung: BEFUNDE.md.

## 4. Fusswege
- Fussweg = Luftlinie × 1,3 bei 4,5 km/h (1,25 m/s), also 1,04 Sekunden je Meter Luftlinie. **Entscheid** (Setzung des Auftrags; Begründung: übliche Näherung ohne Wegenetz; Höhenunterschiede und Schnee sind nicht berücksichtigt).
- Haltestellen gleicher Station (Perrons, Steige) sind zu einer Station zusammengefasst (GTFS-`parent_station`). Fussverbindungen zwischen Stationen bis 300 m Luftlinie sind erlaubt (Auftrag).
- Fraktionen, deren nächste Haltestelle mehr als 1,5 km Luftlinie entfernt ist, gelten als «ohne Haltestelle in Gehdistanz» und sind eigens markiert. Es betrifft **1 Fraktion** (Crasta, Gemeinde Sils im Engadin/Segl). Diese Fraktion wird trotzdem gerechnet.
- Zu Fuss allein (ohne ÖV) wird als Möglichkeit zugelassen, wenn der Weg höchstens 45 Minuten dauert (Ergänzung zum Auftrag, der «ÖV und zu Fuss» nennt). Gewählt wird die schnellere Möglichkeit.

## 5. Zugangshaltestellen (Abweichung vom Auftrag)
- Auftrag: «Fussweg zur nächsten Haltestelle». Umgesetzt: nächste Haltestelle **mit Fahrplanangebot** plus alle Haltestellen, die höchstens 300 m (Luftlinie) weiter weg liegen als die nächste (höchstens 1,5 km). Ebenso am Ziel.
- Begründung: Mit der strikt nächsten Haltestelle ergab sich ein Artefakt. Beispiel Flims Dorf: Die nächste Haltestelle («Flims Dorf, Dorfbrunnen», 166 m) hat nur 20 Abfahrten am Tag; mit der strikten Regel erschien der Ort bis 08:00 ohne Mittelschul- und Spitalverbindung, mit Zusatzhaltestellen (u. a. «Flims Dorf, Post» mit 231 Abfahrten) sind es 40,0 und 36,6 Minuten. Vergleich der beiden Regeln (Median Minuten / Fraktionen, die bis 08:00 nicht erreichbar sind):

| Regel | Primarschule | Oberstufe | Mittelschule | Spital |
|---|---|---|---|---|
| nächste + 300 m (Hauptlauf) | 8,6 / 2 | 15,6 / 11 | 38,8 / 27 | 28,4 / 19 |
| strikt nächste Haltestelle | 8,8 / 5 | 15,9 / 18 | 40,3 / 77 | 30,3 / 24 |

  Quelle: `data/befunde_zahlen.txt`. **Entscheid:** Hauptlauf oder strikte Regel? (Empfehlung: Hauptlauf; die strikte Regel erzeugt bei der Mittelschule 77 Scheinlücken.)

## 6. Tag und Fahrplan
- Fahrplan 2027 (GTFS-Feed 20261210, gültig ab 13.12.2026), **Dienstag, 19. Januar 2027** (kein Feiertag; Annahme: Schulwoche). Vergleichslauf: Dienstag, 9. März 2027. Ergebnis fast identisch (Median ±0,2 Min., 1 Fraktion mehr ohne Verbindung bei der Oberstufe).
- Nur Fahrten dieses Kalendertags. Nachtkurse des Vortags nach Mitternacht sind für Morgen (ab 04:00) und Abend (bis 24:00) nicht relevant.

## 7. Morgen und Abend
- **Morgen:** Ankunft am Ziel (inklusive Fussweg ins Areal) bis 08:00. Abfahrten ab 04:00. Gezeigt wird die Reisezeit des Weges Haustür-Areal ab der **spätestmöglichen** Abfahrt, mit der Ankunft vor 08:00 erreicht wird (keine Wartezeit am Ziel). Gewählt wird das Ziel mit der kürzesten Reisezeit. Angegeben: Abfahrt, Ankunft, Zahl der Umstiege.
- **Abend:** Für das am Morgen gewählte Ziel: späteste Abfahrt vom Areal (ab 12:00), mit der die Fraktion (inklusive Fussweg) bis 24:00 erreicht wird. Wo das Ziel zu Fuss gewählt wurde, ist kein Fahrplan nötig.
- Die Grenze 08:00 ist eine Setzung des Auftrags. **Entscheid.** Sensitivität: Mit 08:30 sind bei der Oberstufe 6 statt 11, bei der Mittelschule 21 statt 27, beim Spital 16 statt 19 Fraktionen nicht erreichbar (Medianänderung höchstens 0,2 Min.). Für das Spital ist eine Morgenfrist wenig sinnvoll; erwägen Sie dafür eine andere Frage.

## 8. Algorithmus
- Eigene Implementierung von RAPTOR (Range-Variante, `build/raptor_lib.py`), keine Abhängigkeiten ausser der Python-Standardbibliothek. Bis zu 6 Fahrten (5 Umstiege).
- Mindestumsteigezeit innerhalb einer Station: Wert aus `transfers.txt` (höchstens 240 s), sonst 120 s. Kein Zuschlag beim Verlassen der Haustür.
- Ausgelassen: frequenzbasierte Fahrten (302 im Zuschnitt, vor allem Stadt- oder Seilbahnen), Reservierungspflicht, Saisonangebote ausser dem, was am 19.1.2027 im Fahrplan fährt.

## 9. Grenzen (deutlich sagen)
1. **Reine Schülerkurse und Gemeindebusse fehlen vermutlich im Fahrplan.** Das ist die Hauptgrenze für Primarschule und Oberstufe: Der tatsächliche Schulweg kann kürzer sein. Die Karte und die Suche sagen es in jeder Ansicht. Nicht prüfbar mit den vorliegenden Daten, ob und wie viele solche Kurse fehlen. (Ein Beleg dafür, dass die Datenlage lückenhaft sein kann: Bei einer Kontrollabfrage fand die öffentliche Auskunft für Surcuolm eine Direktverbindung, die der Feed nicht kennt; dort gab die Auskunft allerdings einen Fussweg zu einer anderen Haltestelle an, die Ursache bleibt unklar.)
2. Die Modellwerte sind eher **zu lang** als zu kurz (siehe Validierung): Fussweg-Verbindungen über 300 m und manche Umsteigeregeln der öffentlichen Auskunft fehlen. Der Median ändert sich bei Fusslinks von 500 m kaum (≤ 0,1 Min.), einzelne Fraktionen aber deutlich (bis rund 35 Min.).
3. Schulkreise, Zuteilung, Stundenpläne und Ferien sind nicht modelliert.
4. swissNAMES3D ist keine Schulstatistik: Fehlende oder zusätzliche Areale sind möglich (ABGLEICH.md).
5. Fraktionen sind nach Einwohnern nicht gewichtet.

## 10. Validierung
- **Stop-zu-Stop-Vergleich mit transport.opendata.ch** (öffentliche Auskunft, Fahrplan 2027), 40 Verbindungen, aufgelistet in `data/validierung.json`: Das Modell wird ohne Fusswege stop-zu-stop gerechnet und mit der ersten Verbindung ab der berechneten spätesten Abfahrt der API verglichen. Ergebnis: Abfahrtszeit gleich in 37 von 40; Ankunft innerhalb ±2 Minuten in 35 von 40; in 5 Fällen ist die Auskunft schneller (Isla −8, Tartar −15 Min.; Pürt, Clugin, Farden je −49 Min.: Modell 3 Umstiege, Auskunft 1); in **keinem** Fall ist das Modell schneller; Umstiegszahl gleich in 34 von 40; in 11 Fällen kennt die Auskunft eine spätere Abfahrt, die noch vor 08:00 ankommt (Modell zu konservativ). Geprüfte Ursache in zwei früheren Fällen: die Auskunft nutzt Fusswege von mehr als 300 m (Thusis Dorf – Thusis Spital 6 Min.). Für die übrigen Fälle, auch die drei mit −49 Min., wurde die Ursache nicht geklärt (**nicht geprüft**). Die Stichprobe ist kein Zufallssample (jede n-te Verbindung der Ergebnisliste).
- **Spitzenwerte** (Fraktionen ab 100 Einwohnern, je Zielart die 6 längsten, 14 Prüfungen nach Dubletten-Zusammenfassung, `data/validierung_spitzen.json`): bestätigt (Ankunft gleich, keine spätere Verbindung): Bivio, Tschlin, Stierva, Tschierv, Soglio (Primarschule), Müstair (Mittelschule, Lyceum Alpinum Zuoz), Rueras, Camischolas, Sta. Maria in Calanca (Spital); Soazza (Spital): Ankunft gleich, Auskunft fährt 6 Minuten später ab. **Nicht bestätigt:** Langwies, Peist, St. Peter (Oberstufe; Auskunft findet spätere Abfahrt, bei Peist und St. Peter zusätzlich 9 Min. schneller) und Bivio (Mittelschule: Auskunft 35 Minuten schneller). Nicht bestätigte Werte werden nicht als Rangliste genannt.

- **Rückrichtung (Abend)**, 25 Stop-zu-Stop-Vergleiche (`data/validierung_abend.json`, `build/04b_validate_evening.py`): Abfahrt gleich in 14 von 25; Ankunft innerhalb ±2 Minuten in 21 von 25; in 13 von 25 kennt die öffentliche Auskunft eine **spätere** Rückfahrt am selben Tag (meist mit einem Fussweg zu einer anderen Haltestelle oder über eine andere Haltestelle des Ortes). Die Rückfahrtzeiten sind also eher **zu früh** als zu spät. **Drei Abweichungen in die andere Richtung** (Modell kennt eine Fahrt, die die Auskunft nicht anbietet): Cantone (Oberstufe; Modell 18:15, Auskunft 18:57), Poschiavo/S. Carlo (Primarschule; Modell 22:05, Auskunft erst am nächsten Morgen) und Vattiz/Vella (Oberstufe; Modell 22:08, Auskunft erst am nächsten Morgen); die beiden letzten betreffen Fahrten von 1–3 Minuten. Ursache nicht geklärt (**nicht geprüft**; möglich: Haltestellenzuordnung oder Unterschiede zwischen GTFS-Feed und Auskunft). Einzelne Abendwerte können also in beide Richtungen abweichen. Aggregat: Mit Fusslinks von 500 m statt 300 m ändert sich die Zahl der Fraktionen mit letzter Rückfahrt vor 18 Uhr nur um 1–2 je Zielart (Mittelschule 28 → 27, Spital 29 → 28, Oberstufe 14 → 13, Primarschule 12 → 10).

## 11. Reproduktion
```
~/.cache/orte-3d-venv/bin/python -I build/01_places.py     # Fraktionen und Ziele aus swissNAMES3D
python3 -I build/01b_targets.py                            # Zielarten
python3 -I build/02_gtfs_filter.py 20270119                # GTFS zuschneiden (streamt, entpackt nichts)
python3 -I build/03_compute.py 20270119 data/raw_main.json 300 0800
~/.cache/orte-3d-venv/bin/python -I build/06_build_data.py # erreichbarkeit.json für die Embeds
python3 -I build/07_analyse.py                             # Zahlen für BEFUNDE.md
python3 -I build/04_validate.py data/raw_main.json data/validierung.json
```
Variationen: `03_compute.py … 0 0800` (strikte Haltestelle), `… 300 0830` (Frist 08:30), `ATLAS_FOOT=500` (Fusslinks 500 m).
Tests: `NODE_PATH=/tmp/node_modules node tests/shot.js` (Konsole, Bildschirmfotos, Überlauf).
