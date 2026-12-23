# glarus-verkehr (Embeds)

Eine Seite `index.html`, reines JS/SVG, Daten fest eingebaut. Auswahl per `?embed=staustunden|zubringer|fahrzeiten|tempo|tagesgang|autos|zeitleiste`. Codes: `EMBED-CODES.md`.
Projekt, Rohdaten und Skripte: `~/projects/glarus-verkehr/` (README dort). Artikel-Doc: https://claude.ai/artifact/77RRTFaHFkWY9sqbcpLgcB

## Herkunft der Zahlen (am 22.12.2026 nachgeprüft)
| Grafik | Quelle | Prüfung |
|---|---|---|
| Staustunden A17 2021–2025 (25/15/49/392/405; 69/68/68/68/68 Mio. Fzkm) | ASTRA, «Verkehrsentwicklung und Verkehrsfluss 2025» (30.6.2026), Tabellen Staustunden und Fahrleistung | im Originalbericht abgelesen, stimmt |
| Zubringer Oberurnen / Glarus 2016–2025, Werktage Mo–Fr | Kanton Glarus, Antwort vom 21.12.2026 | Zeile für Zeile mit der PDF-Tabelle verglichen, stimmt |
| Fahrzeiten 2022/2024 | Kanton-Präsentation 15.3.2024 | Minuten aus der Folien-Grafik abgelesen (**zu verifizieren**); Prozentwerte der Folien passen (+55/+33/+38/+55 %) |
| Tagesgang Glarus N | Dashboard-Archiv, 30 Werktage 6.11.–20.12.2026 | alle 136 Werte gegen die Auswertungsdatei verglichen, stimmt; Richtungen unverifiziert |
| Autos, Einwohner 2005–2025 | BFS (`daten/fahrzeuge_glarus.csv`, `daten/kanton_glarus_2000-2025.csv`) | alle 63 Werte gegen die CSV verglichen, stimmt |
| Zeitleiste | Protokolle Landsgemeinde, gl.ch, ASTRA, glarus24 | Belege in der Grafik; gl.ch-Meldungen und sda-Artikel noch im Original lesen |

Offene Punkte: Datenquelle Tagesgang nennen, Busspur-Stand, Astra-Einordnung 2025.

## Gestaltung (Neufassung 22.12.2026)
Wie die Sterbezahlen-Embeds: Source Sans 3, Blau `#0068a4`, Orange `#ee7733`, Grau; Beschriftung direkt an den Linien; Quellenzeile im Embed. Die Grafiken zeichnen sich in der echten Pixelbreite und -höhe des Rahmens (feste Schrift, kein Skalieren). Die Zeitleiste ist eine HTML-Liste.
Änderungen gegenüber den Doc-Grafiken: Autos und Zubringer zeigen die «Veränderung in %» statt «Index»; Tagesgang zeigt nur den Verkehrsfluss (Tempo-Teil entfallen); Richtungen als «Richtung Glarus» (positive) und «Richtung Näfels» (negative), Zuordnung unbestätigt (steht in der Quellenzeile).

## Interaktion (22.12.2026)
Tooltips per Maus-Hover und Antippen (Handy): bei Balken pro Balken/Zeile, bei Liniengrafiken senkrechte Hilfslinie mit Punkten und allen Werten des Jahres bzw. der Viertelstunde. Antippen ausserhalb schliesst den Tooltip. Getestet in Chromium (Maus und Touch-Emulation), nicht auf echten Geräten.

## Tempo-Grafik (22.12.2026)
Siebtes Embed `tempo`: mittleres Tempo je Viertelstunde bei Glarus N, Mittel von 30 Werktagen (Dashboard-Archiv, gleiche Daten wie Tagesgang). Tiefpunkte: Richtung Näfels 33 km/h (7:45 Uhr), Richtung Glarus 39 km/h (17:00 Uhr). Kein Vorher-Nachher-Vergleich, nur 2026. Annahme: Zählstelle am Ende der Strecke, Stau entsteht weiter vorn.

## Quellenlinks (22.12.2026)
Quellenzeilen und Zeitleisten-Belege sind verlinkt (Neuer Tab, alle Adressen am 22.12.2026 mit HTTP 200 geprüft): ASTRA-Bericht «Verkehrsentwicklung und Verkehrsfluss 2025» (PDF), Kanton-Präsentation 15.3.2024 (PDF), BFS (Fahrzeuge, Bevölkerung), Landsgemeinde-Seiten 1997/2001/2009, gl.ch-Medienmitteilungen 8599/15986/16549, glarus24 (Stichstrasse), ASTRA-Mitteilung 30.5.2024. Nicht verlinkbar (kein öffentlicher Link): Antwort des Kantons vom 21.12.2026, eigene Verkehrszählungs-Auswertung.
gl.ch-Meldung 25.11.2026 im Original gelesen: Zaunweg-Anschluss (Baugesuch eingereicht, Bau Frühjahr 2027 vorgesehen, zunächst Testbetrieb), «Als besonderer Engpass gilt der Kreisel Wiggispark», «Zwischen Näfels und Netstal wird eine Busspur umgesetzt».

## Schmale Breite im CMS (23.12.2026)
Im Südostschweiz-CMS ist der Embed-Kasten nur ca. 290 px breit (Screenshot Julian 23.12.): Tests nun bei 288 px. Zeitleiste bei 288 px ca. 950 px hoch, Iframe-Höhe daher 1000 px (reicht ab ca. 270 px Breite); kompaktere Schrift unter 420 px. Seite hat transparenten Hintergrund; bei der Zeitleiste endet die weisse Karte mit dem Inhalt, der Rest bleibt grau. Quellenzeilen gekürzt, Achsenbeschriftung bei schmaler Breite reduziert (6/12/18 Uhr).
