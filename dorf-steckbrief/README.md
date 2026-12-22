# Dorf-Steckbrief «Ihre Gemeinde in sechs Zahlen» (Stand 21.12.2026)

Gepusht am 20.12.2026 (nur Ordner `dorf-steckbrief/`), im CMS noch nicht eingebaut. Ein Embed für den Sammelartikel «Graubünden in Zahlen»:
Gemeinde suchen → sechs Kacheln, je mit Punktestreifen aller 100 Gemeinden, Knopf «Ihr Dorf in 3D» (Overlay im Kasten).
Kacheln Häuser, Zweitwohnungen, Alter verlinken den jeweiligen Südostschweiz-Artikel (neuer Tab); URLs aus der Sitemap, geprüft 20.12.2026.

## Dateien
- `build.py` – führt die Projektdaten per BFS-Nummer zusammen → `daten.json`. Aus `graubuenden-stats/` starten:
  `python3 dorf-steckbrief/build.py` (meldet fehlende Werte; prüft Laax 62/942 gegen STAND-2026-12-17.md).
- `index.html` – das Embed, lädt `daten.json`. 3D-Links relativ (`../<ort>-3d/`, `../gemeinden-3d/index.html?g=<BFS>`).

## Kacheln und Quellen
| Kachel | Quelle | Stand |
|---|---|---|
| Wohnhäuser vor 1919 | GWR-Export (nur Wohngebäude mit Bauperiode), `graubuenden-3d/atlas.json` | 20.11.2026 |
| Zweitwohnungen | AWT GR, data.gr.ch dvs_awt_soci_20260112 | März 2026 |
| Einwohner bis 2055 | Wüest Partner / ARE GR, Szenario mittel (`ausgaben/10-bevoelkerung-2055`) | Juni 2025 |
| Durchschnittsalter | AWT GR 2024; Tschiertschen-Praden gewichtet zu Chur gezählt | 2024 |
| Frauenanteil (ersetzt Mittelschule seit 22.12.2026) | AWT GR, ständige Wohnbevölkerung 2024 nach Geschlecht (dvs_awt_soci_202502111, aufbereitet in `ausgaben/03-demografie`); Tschiertschen-Praden zu Chur; Artikel «Wo die Bündner Frauen wohnen» | 2024 |
| Grenzgänger (ersetzt Spital seit 22.12.2026) | AWT GR, data.gr.ch dvs_awt_econ_20250513 (Jahresmittel 2023) + dvs_awt_econ_20250812 (Beschäftigte 2023); Quote = pro 100 Beschäftigte, wie Artikel 15.06.2026; kein Wert: Sagogn, Flerden, Tschappina, Urmein, Rongellen, Ferrera | 2023 |

Spital- und Mittelschul-Werte (`spital_*`, `mittel_*`) bleiben in `daten.json`, werden aber nicht mehr angezeigt.

## Embed-Code (Purple Hub, Kasten «Individuelles HTML»)
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/dorf-steckbrief/"
  title="Graubünden in Zahlen: Ihre Gemeinde in sechs Zahlen" loading="lazy" scrolling="no" allowfullscreen
  style="width:100%; height:890px; border:none; display:block;"></iframe>
```
Gemessen (sechs Testgemeinden, längste Namen): Inhalt 797 px bei 320 px Breite, 747 bei 360, 577 bei 760.
890 px deckt alles (gemessen 22.12.2026, ohne Titelzeilen: 879 px bei 320 px Breite, 754 px bei 760 px); 3D-Vorschau seit 22.12.2026 als breites Band unter den Kacheln.

## Kombiniertes Embed (Karte oben, Steckbrief darunter)
`zusammen.html?embed`: ohne eigenen Titel, weiss; Karte 560 px, Steckbrief füllt den Rest. 1510 px (Steckbrief-Rahmen dann 938 px; gemessener Höchstwert 879 px bei 320 px Breite).
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/dorf-steckbrief/zusammen.html?embed"
  title="Graubünden in Zahlen: Karte und Steckbrief der 100 Gemeinden" loading="lazy" scrolling="no" allowfullscreen
  style="width:100%; height:1510px; border:none; display:block;"></iframe>
```
Ohne `?embed` ist `zusammen.html` eine eigenständige Vorschauseite mit Titel.

## Vorschaubild am 3D-Knopf
`vorschau/<BFS>.jpg`: 99 Gemeinden (alle mit 3D-Modell, auch die 22 Orte mit eigenem Modell), 1100×460, JPEG q72, zusammen 5,2 MB;
22.12.2026 gerendert mit einer Variante von `gemeinden-3d/_shot.js` (Viewport 1100×460, Bedienelemente per CSS ausgeblendet,
bei den 22 eigenen Modellen auch die Beschriftungen). Ganzspaltiges Band unter den Kacheln. Bei Streusiedlungen zeigt die
Startansicht wenig Häuser. Nach Änderungen am Viewer neu rendern.

## Karte (`karte.html`)
Themenwahl mit denselben sechs Kennzahlen, Gemeindegrenzen aus `geo.json` (von `build.py` aus `graubuenden-3d/atlas.json`).
Klassengrenzen fest und gerundet (je rund ein Fünftel der Gemeinden), Bevölkerung symmetrisch um 0.
Antippen einer Gemeinde schaltet den Steckbrief um und umgekehrt (`BroadcastChannel("gr-dorf")` + sessionStorage;
getestet mit zwei Seiten im selben Browser, nicht im echten CMS). Frauen-Klassen: unter 47 / 47–49 / 49–50 / 50–51 / ab 51 %. Grenzgänger-Klassen: unter 0,5 / 0,5–2 / 2–10 / 10–30 / ab 30 %.
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/dorf-steckbrief/karte.html"
  title="Graubünden in Zahlen: Karte der 100 Gemeinden" loading="lazy" scrolling="no"
  style="width:100%; height:560px; border:none; display:block;"></iframe>
```
560 px (seit 22.12.2026 ohne Titelzeilen); die Karte schrumpft, wenn der Rahmen knapp ist.

## Offen
- **Vor Publikation:** Zahlen stichprobenweise gegen Originalartikel prüfen; Freigabe Julian.
- **Hauptort fest gesetzt (21.12.2026):** Vaz/Obervaz = Lenzerheide (vorher zufällig der Weiler Sporz, ohne Spitalwert),
  Tujetsch = Sedrun; `HAUPTORT` in `build.py`. Grund: Schattendaten ohne Einwohnerzahl, kein Ort heisst wie die Gemeinde.
- **Erreichbarkeit:** Entscheide offen (Ziele ausserhalb GR, Frist 08:00). **Arosa: Modell liefert keinen Spitalwert**,
  obwohl Litzirüti um 07:09 in Chur ist → vermutlich Modelllücke im Erreichbarkeits-Atlas, prüfen (Kachel zeigt «kein Wert»).
- **3D-Viewer** ist bisher nicht verlinkt (Julian wollte warten); Knopf verlinkt ihn.
- Sonne fliegt raus, weil sie innerhalb einer Gemeinde stark schwankt (z. B. Bregaglia); der Hauptort wird aber weiter über die Schattendaten bestimmt (`sonne_ort`).
- Ortsnamen zwischen Schattendaten und Erreichbarkeit teils verschieden geschrieben (Davos/Davos Dorf, Samnaun/Ravaisch, Rongellen/Im ussera Gada).
- Arosa-3D ist ein Ausschnitt (ohne Langwies usw.), Overlay-Titel sagt nur «Arosa in 3D».
- Vor weiteren Pushes: `git fetch origin gh-pages` + Diff-Check, nur `dorf-steckbrief/` explizit stagen.
