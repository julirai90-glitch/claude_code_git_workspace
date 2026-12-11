# Datenquellen (Katalog)

Stand der Abrufe: 11.12.2026 (Nacht auf 12.12.2026). Alle Abrufe automatisiert mit `curl` bzw. Python ohne API-Key und mit dem Standard-User-Agent.
Nicht abgerufen, weil laut Auftrag bekannt blockiert: opendata.swiss-API und e-newspaperarchives.ch (beide antworten automatischen Abrufen mit 403, nicht umgangen).

Hinweis zur Lizenz-Spalte: Die Quellenpflichten stammen aus dem Auftrag bzw. aus dem Gedächtnis des Bearbeiters; die Nutzungsbedingungen wurden in dieser Nacht **nicht** im Wortlaut neu gelesen. Vor Veröffentlichung prüfen (zu verifizieren).

## 1. Fahrplan 2027 (GTFS)
| | |
|---|---|
| URL | https://data.opentransportdata.swiss/en/dataset/timetable-2027-gtfs2020/permalink (leitet auf `…/download/gtfs_fp2027_20261210.zip` weiter) |
| Herausgeber | opentransportdata.swiss (Feed-Herausgeber im Feed: SBB) |
| Lizenz / Quellenpflicht | Quellenangabe «opentransportdata.swiss» ist Pflicht (laut Auftrag). Nutzungsbedingungen: zu verifizieren |
| Format | ZIP mit GTFS-CSV (UTF-8 mit BOM, Werte in Anführungszeichen); 130 MB (129 963 429 Byte), `stop_times.txt` entpackt 1,6 GB, `trips.txt` 168 MB, `calendar_dates.txt` 81 MB, `transfers.txt` 147 MB |
| Stand | `feed_version` 20261210; gültig 13.12.2026 bis 11.12.2027 |
| Zugang | kein Key. Der Permalink antwortet mit 302 auf eine **signierte Cloudflare-R2-URL, die nur 60 Sekunden gültig ist**. Ein `HEAD` auf die Weiterleitung ergibt 403, ein normaler `GET` auf den Permalink (mit `-L`) funktioniert |
| Fallen | Stop-IDs sind SLOIDs (`ch:1:sloid:9000:…`), Plattformen hängen an `parent_station` («Parent…»); keine `shapes.txt`; 582 frequenzbasierte Trips landesweit (302 davon im Zuschnitt), im Modell nicht berücksichtigt; Schülerkurse und Gemeindebusse fehlen vermutlich (nicht prüfbar, siehe METHODE.md); `transfers.txt` nennt Mindestumsteigezeiten nur für 1115 Stationen; Fusswege zwischen Haltestellen sind **nicht** enthalten (nur Umsteigen innerhalb derselben Station) |

## 2. Ortsnamen, Schul- und Spitalareale: swissNAMES3D 2026
| | |
|---|---|
| URL | https://data.geo.admin.ch/ch.swisstopo.swissnames3d/swissnames3d_2026/swissnames3d_2026_2056.csv.zip |
| Herausgeber | swisstopo |
| Lizenz / Quellenpflicht | swisstopo Open Government Data, Quellenangabe nötig («swisstopo, swissNAMES3D»). Wortlaut zu verifizieren |
| Format | ZIP mit drei CSV (`swissNAMES3D_PKT/LIN/PLY.csv`), Trennzeichen `;`, UTF-8 mit BOM, LV95 (E/N); 32 619 390 Byte |
| Stand | Datei vom 29.04.2026 (Last-Modified) |
| Zugang | frei, kein Key, `HEAD` und `GET` funktionieren |
| Fallen | Flächen (PLY) tragen nur **einen** Punkt (E/N) pro Areal, nicht den Umriss; `EINWOHNERKATEGORIE` ist Text («20 bis 49», «1'000 bis 1'999»); `k_W` = keine Angabe; ISCED-Zuordnung unvollständig: Berufsschulen, Sonderschulen, Internate und Brückenangebote sind mit ISCED 1–3 etikettiert (siehe ABGLEICH.md); mehrere Areale für dieselbe Schule (z. B. Kantonsschule Chur); Spitalareale enthalten Psychiatrie, Reha und Privatkliniken; enthält neben der Schweiz auch Liechtenstein, aber kein italienisches Gebiet (Ziele in Italien sind nicht darstellbar) |

## 3. Schulstandorte laut Kanton (AVS)
| | |
|---|---|
| URL | https://www.gr.ch/DE/institutionen/verwaltung/ekud/avs/Schulbetrieb/schulen/Seiten/Standorte.aspx |
| Herausgeber | Amt für Volksschule und Sport Graubünden |
| Lizenz | keine ausdrückliche Angabe gesehen; nur zum Abgleich verwendet, nichts übernommen |
| Format | HTML-Tabelle (Ort, PLZ, Schulhaus, Adresse, Stufe KG/P/Sek I, Schulträgerschaft, Inspektoratsbezirk), 309 Zeilen |
| Zugang | frei, Standard-User-Agent genügt (Hinweis: in einem ersten Versuch wurde irrtümlich ein «Mozilla/5.0 (compatible; research-script)»-User-Agent gesendet; ein Nachtest zeigt, dass er nicht nötig war) |
| Fallen | «Ort» ist die Postleitzahl-Ortschaft, nicht immer das Dorf der Schule; Schulträgerschaft kann ein Schulverband sein; Stand der Seite nicht angegeben |

## 4. Mittelschulen laut Kanton (Amt für Höhere Bildung)
| | |
|---|---|
| URL | https://www.gr.ch/DE/institutionen/verwaltung/ekud/ahb/mittelschulen/uberuns/mittelschulen/Seiten/default.aspx |
| Inhalt | Verzeichnis der Mittelschulen: Academia Engiadina (Samedan), Evangelische Mittelschule Schiers, Gymnasium Kloster Disentis, Bildungszentrum Surselva (Ilanz), Hochalpines Institut Ftan, Lyceum Alpinum Zuoz, Schweizerische Alpine Mittelschule Davos, Stiftung Sport-Gymnasium Davos, Schweizerschule Mailand (Patronat); dazu die Bündner Kantonsschule (Chur) auf der Übersichtsseite https://www.gr.ch/DE/institutionen/verwaltung/ekud/ahb/mittelschulen/uberuns/Seiten/default.aspx |
| Zugang | frei. Fall: Die Seite `…/mittelschulen/Seiten/default.aspx` antwortet mit 401 |
| Fallen | Seite nennt Schulen, aber keine Abteilungen je Standort; Seitenname «Amt für Mittelschulen und Tertiärbildung» im Text, «Amt für Höhere Bildung» in der URL |

## 5. Spitalliste Akutsomatik
| | |
|---|---|
| URL | https://gr.ch/DE/institutionen/verwaltung/djsg/ga/InstitutionenGesundeitswesens/Spitaeler/Dok%20Spitler/Spitalliste_Akutsomatik.pdf |
| Herausgeber | Gesundheitsamt Graubünden |
| Format | PDF (810 481 Byte), Stand «April 2026» (Titelblatt) |
| Inhalt | A: 11 Spitäler mit Standort in GR; B: 3 «übrige Kliniken»; C: Spitäler ausserhalb |
| Fallen | Die Liste kennt **keine Angabe zur Notfallstation** (Kapitel 3 regelt nur die Notfallbehandlung allgemein); Notfallstationen lassen sich daraus nicht markieren. Neuplanung «Spitalliste 2028» ist eröffnet (Medien nicht geprüft) |

## 6. Kontrollabfragen: transport.opendata.ch
| | |
|---|---|
| URL | https://transport.opendata.ch/v1/connections |
| Lizenz | Dienst von Dritten auf Basis von Fahrplandaten; Nutzungsbedingungen zu verifizieren |
| Zugang | kein Key. Eingehalten: höchstens 1 Anfrage pro Sekunde |
| Stand | liefert bereits den **Fahrplan 2027** (Dienstag, 19.1.2027 abfragbar) |
| Fallen | Station kann per Name mehrdeutig sein, IDs (`85`+SLOID) sind eindeutiger; liefert nach Abfahrtszeit, nicht nach frühester Ankunft sortierte Verbindungen; HAFAS erlaubt Fusswege über 300 m (siehe VALIDIERUNG in METHODE.md) |

## 7. Gemeindegrenzen und Einwohner (bereits im Repo)
- `graubuenden-3d/atlas.json`: Gemeindegrenzen (swisstopo swissBOUNDARIES3D, laut `meta`), Koordinaten in km relativ LV95 2700/1100, BFS-Nummern, Einwohner BFS STATPOP 2025.
- `graubuenden-3d/pop_gr.json`: BFS STATPOP 2025 (px-x-0102010000_101).
- Falle: Umrisse sind auf 10 m gerundet; Zuordnung eines Punktes zu einer Gemeinde nahe der Grenze kann um wenige Meter abweichen (Rückfall: nächste Gemeinde innerhalb 300 m).

## 8. Websuche (nur zum Auffinden)
Die Adressen der Quellen 3–5 wurden über eine Websuche gefunden; Inhalte stammen ausschliesslich aus den oben genannten Originalseiten.
