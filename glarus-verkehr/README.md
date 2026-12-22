# glarus-verkehr (Embeds)

Eine Seite `index.html`, reines JS/SVG, Daten fest eingebaut. Auswahl per `?embed=staustunden|zubringer|fahrzeiten|tagesgang|autos|zeitleiste`. Codes: `EMBED-CODES.md`.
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
