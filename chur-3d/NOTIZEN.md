# Chur 3D – Notizen

Arbeitsgedächtnis für spätere Sessions. Stand 23.10.2026.

## Entscheide (Julian, 23.10.2026)

- Zweck: Demo. Ausschnitt: nur Stadt Chur. Ebenen: «alle möglichen Infos», kein Anlass.
- Technik: **Three.js** (Weg B), Baujahr-Ebene mit Zeitreise-Schieber.
- Gebiet (Annahme, von Julian noch nicht bestätigt): Gemeinde Chur in den Grenzen von **2019**,
  also ohne Maladers (Fusion 2020), Haldenstein (2021) und die Fusion 2025 (seither 82 km²).

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | Three.js-Seite (three@0.160.0 via jsDelivr, MapControls) |
| `gebaeude.bin.gz` | Dreiecke: uint16-Koordinaten (x Ost, y Nord, z Höhe) + uint16 Gebäudeindex pro Ecke |
| `gebaeude.json` | Ursprung, Skalierung, Attribute pro Gebäude, Grenze 2019 |
| `gelaende.bin.gz` / `.json` | 20-m-Höhenraster 12 × 12 km (2754–2766 / 1185–1197 km LV95), uint16 Dezimeter |
| `_bau_gebaeude.py` | Baut die Gebäudedateien (fiona, shapely, numpy, mapbox-earcut) |
| `_bau_gelaende.py` | Baut das Gelände (numpy, tifffile, imagecodecs) |
| `boden.jpg` | Bodenkarte 4096 × 4096 px (≈ 2,9 m/px), deckt das Geländenetz exakt ab |
| `orte.json` | 23 Quartiernamen + 11 Wahrzeichen für die Beschriftung |
| `_bau_boden.py` | Baut `boden.jpg` und `orte.json` (mapbox-vector-tile, pyproj, pillow, shapely) |

Bauskripte laden Rohdaten nach `~/.cache/orte-3d` (nie ins Repo, nie ins Scratchpad). Laufzeit ca. 1¼ min bzw. 40 s.
**Serverplatte ist knapp** (23.10.2026 voll gelaufen): Zips werden nach dem Entpacken gelöscht, vom GWR nur
die drei CSV behalten (nicht buildings.geojson, data.sqlite), Geländekacheln nach dem Einlesen gelöscht.
Cache aktuell ca. 165 MB. gzip ohne Zeitstempel (`mtime=0`), damit ein Neubau ohne Datenänderung keinen Diff erzeugt.
Playwright: nur `chromium-1243` vorhanden.

## Mehrere Orte (25.10.2026: Davos, St. Moritz)

- Alles Ortsspezifische steht in `<ort>/ort.json` (Name, BFS-Nr., Grenzjahr oder "aktuell", optional
  `clip`-Rechteck, Geländeausschnitt, Startpunkt, Gebietstext, Ortsnamen-Klassen, Wahrzeichen).
- Bauskripte liegen nur in `chur-3d/` und nehmen den Ortsordner als Argument, Reihenfolge:
  `_bau_gelaende.py <ort>` → `_bau_gebaeude.py <ort>` → `_bau_boden.py <ort> [--list]`.
  `--list` zeigt alle Namen aus der Basiskarte im Gebiet, daraus die `landmarks` wählen.
- Kartenblätter werden über STAC gesucht (neueste Ausgabe ≤ 2022 je Blatt). Chur bekam dadurch zwei
  Blätter mehr (1195-42, 1196-31) und ein Gebäude mehr (4096 statt 4095) – die alte feste Liste war unvollständig.
- `index.html` ist in allen Ortsordnern identisch bis auf `<title>` und den Ortsnamen im Starttext
  (wird ohnehin aus ort.json gesetzt). Änderungen in `chur-3d/index.html` machen und kopieren:
  `sed -e "s|<title>Chur 3D</title>|<title>Davos 3D</title>|" -e 's|"ortname">Chur<|"ortname">Davos<|g'`.
- Cache: `~/.cache/orte-3d` (gemeinsam, GWR GR nur einmal). Kartenblätter von Davos/St. Moritz nach dem
  Bau gelöscht (Platz); ein Neubau lädt sie neu.
- **Davos:** nur Ausschnitt Platz/Dorf (`clip` 2778500–2787000 / 1181500–1189500), Gemeinde ist 284 km².
  2636 Gebäude; bei 701 (27 %) hat das GWR nur eine Bauperiode → diese erscheinen am Periodenbeginn und
  überhöhen im Diagramm die Jahrzehnte 1910/1940/1960 usw. Grenze im Bild nur dort, wo sie echt ist.
- **St. Moritz:** ganze Gemeinde, 1078 Gebäude, 1009 mit Baujahr, keine Nur-Perioden.

## Video (25.10.2026)

- `_video/flug.html`: Render-Seite (Flug mit Zeitreise, 29 s, 1080×1920, Szenenzeiten und Kamera-Keyframes
  oben im Script). `_video/render_pipe.js` rendert und schickt JPEG-Bilder direkt in ffmpeg.
- Ergebnis `chur-flug-social.mp4` (31 MB) **nicht im Repo** (öffentlich, würde es aufblähen), liegt nur lokal.
- Dauer: 870 Bilder in 18 min (≈ 1,2 s/Bild, SwiftShader, 2 Kerne), weil keine Kacheln nachgeladen werden.
  PNG-Einzelbilder wären ≈ 1,6 GB gewesen → deshalb die Pipe.
- Kamera: anfangs zu steil/nah (wirkte wie eine flache Karte); gut: Blickwinkel 52°, Neigung 32–38°,
  von Südosten Richtung Calanda.

## Datenquellen – geprüft

- **swissBUILDINGS3D 3.0, Ausgabe 2022**, File-GDB pro Kartenblatt über STAC
  (`data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissbuildings3d_3_0/items?bbox=…`).
  Blätter für Chur: 1195-22, 1195-24, 1196-11, 1196-13, 1175-44, 1176-33. Ab 2023 nur noch eine
  Gesamtschweiz-Datei.
  - pyogrio kann die GDB **nicht** lesen («Geometry type 1016», TIN/Multipatch). **fiona** geht.
  - Layer `Building_solid` enthält alle Flächen als Dreiecke (sonst Roof, Wall, Floor einzeln).
  - **Feld EGID ist in den Chur-Blättern leer.** Verknüpfung mit dem GWR deshalb über die Lage:
    GWR-Koordinate im Grundriss (Bodenflächen), sonst nächster Grundriss ≤ 3 m.
  - 4095 Gebäude im Gebiet (ohne «Gebaeude unsichtbar», «Mauer gross»), 589 000 Dreiecke roh.
    Gleichebene Dreiecke zusammenfassen und neu triangulieren → 219 000 (Datei 5,3 MB, gzip 1,3 MB).
    Stolperstein: Ebenenabstand in LV95-Millionen gerundet → kaum zusammengefasst; erst lokal rechnen.
- **swissBUILDINGS3D als 3D Tiles** ebenfalls abrufbar (für Weg A / Cesium):
  `https://3d.geo.admin.ch/ch.swisstopo.swissbuildings3d.3d/v1/tileset.json` → `20260520/tileset.json`,
  CORS offen. Batch-Tabelle ohne EGID.
- **GWR**: `https://public.madd.bfs.admin.ch/gr.zip` (täglich, Export 23.10.2026). Tab-getrennt, UTF-8.
  `GGDENR` 3901 = Chur (heutige Grenzen). Nur `GSTAT` 1004 (bestehend) verknüpft.
  Ergebnis: 3381 Gebäude mit Baujahr, 37 nur mit Bauperiode, 677 ohne (davon 647 ohne GWR-Treffer).
- **swissALTI3D 2 m**, Kacheln je 1 km über STAC, neueste Ausgabe pro Kachel (2023–2026), 1,1 MB/Kachel.
- **Gemeindegrenze**: geo.admin `find` auf `ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill`,
  liefert alle Jahre seit 1850 (`jahr`, `is_current_jahr`).
- geo.admin SearchServer: `x` = Nord, `y` = Ost (vertauscht!). St. Martinsplatz 1: 2759669 / 1190711.

## Design (23.10.2026, nach Julians Feedback «wie Lenzburg»)

- Hell, Karte als Boden, Steildächer rot, Flachdächer grau, Fassaden hell. Baujahr und Nutzung als Ebenen.
- Bodenkarte selbst gezeichnet aus der **swisstopo-Basiskarte (Vektor)**:
  `https://vectortiles0.geo.admin.ch/tiles/ch.swisstopo.base.vt/v1.0.0/{z}/{x}/{y}.pbf`, max. Zoom 14,
  Antwort gzip-komprimiert. Farben angelehnt an den Stil `ch.swisstopo.lightbasemap.vt`.
  Eine fertige helle Rasterkarte gibt es im WMTS nicht (nur Landeskarte farbig/grau, zu unruhig).
- Ortsnamen aus derselben Quelle: Layer `place` (class `neighbourhood`, innerhalb Grenze 2019) und
  ausgewählte `poi` (Liste `LANDMARKS` im Skript, Name exakt wie in der Basiskarte).
- **Stolperstein Flächenausrichtung:** swissBUILDINGS3D speichert Flachdächer oft nach unten zeigend
  und Böden nach oben. Böden deshalb über die Höhe erkennen (waagrecht und < 1 m über Gebäudeunterkante),
  nicht über die Ausrichtung – sonst fehlen die Flachdächer und man sieht in leere Gebäude.
  Im Browser beidseitig beleuchten (`DoubleSide`), Dach/Wand über |Normale.y|.

## Bekannte Lücken (auch auf der Seite genannt)

- Zeitreise zeigt nur heute bestehende Gebäude; Abbrüche fehlen (GWR Chur-heute: 460 abgebrochene Einträge).
- **Häuserzeilen werden seit 27.10.2026 nach Hausgrundriss geteilt** (Variante 2, ersetzt die Streifen).
  Quelle: amtliche Vermessung GR, geodienste.ch WFS `https://geodienste.ch/db/av_0/deu`, Layer `ms:LCSF`
  (`Art = Gebaeude`, `BFSNr`, Feld `GWR_EGID`), Cache `~/.cache/orte-3d/av_<bfs>.json` mit Abrufdatum.
  - Ablauf im Build: AV-Grundrisse, die zu mehr als der Hälfte in einem 3D-Körper liegen (> 4 m²); ab zwei
    davon wird der Körper geteilt. Zellen = AV-Grundriss selbst, Rest (Dachüberstand, Lücken) per Voronoi.
    Dach-/Schrägflächen werden in 2D geschnitten, Wände entlang der Wand (s, z). Trennwände zwischen den
    Teilen bis zum tieferen der beiden Dächer, damit ein Haus in der Zeitreise allein geschlossen wirkt.
  - GWR-Verknüpfung jetzt zuerst per EGID aus der AV, sonst wie bisher über die Lage.
  - Chur: 706 Körper → 2214 Häuser, total 5604 statt 4096 Gebäude, 4608 per EGID. Davos: 341 → 851
    (3146 total, 3055 per EGID). St. Moritz: 120 → 320 (1278 total, 1205 per EGID).
  - **Chur «ohne Baujahr» stieg von 678 auf 1030:** Altstadthäuser ohne GBAUJ/GBAUP im GWR waren vorher
    im Körper des Nachbarn mit Jahr versteckt. 920 lebende EGIDs in Chur haben kein GBAUJ. Ehrlicher, aber
    mehr Grau in der Altstadt.
  - Dreiecke Chur 239k → 357k, gebaeude.bin.gz 1,5 → 2,0 MB.
  - Grenzen: Schnitte und Trennwände abgeleitet, nicht gemessen; wo die Stufe im 3D-Dach nicht genau auf der
    AV-Grenze liegt, fällt ein Dachstreifen dem Nachbarn zu. AV ist tagesaktuell, 3D-Modell von 2022.
  - Streifen-Code (`ys`, `mix`, `uStripe`) bleibt für Körper, bei denen nur die Lage-Verknüpfung mehrere
    Einträge findet (Legende erscheint nur, wenn es solche gibt).
  - Nutzungsbedingungen (gelesen 27.10.2026, geo.gr.ch war down → Web-Archiv-Kopie vom 13.08.2026 und
    PDF `Nutzungsbestimmungen.pdf`, Stand 24.03.2017): Nutzung frei, Pflicht sind Quelle mit Datum
    («Quelle: Amtliche Vermessung (AV), Kanton Graubünden, tt.mm.jjjj») und der Vermerk «Diese Informationen
    der amtlichen Vermessung erfolgen ohne Gewähr …». Beides steht auf der Seite.
- 47 Gebäude haben ein GWR-Baujahr nach 2022, das Modell ist von 2022 (evtl. Vorgängerbau in der Form).
- Bauperiode «vor 1919» ohne Jahr: steht in jedem Jahr der Zeitreise.

## Test

- Lokal: `python3 -m http.server 8766` im Repo-Root, `http://localhost:8766/chur-3d/`.
- Headless-Screenshots (Playwright, Chromium aus `~/.cache/ms-playwright/chromium-1243`, SwiftShader):
  `goto(..., wait_until="commit")`, sonst Timeout (Seite lädt Module mit Top-Level-await).

## Offen / nicht geprüft

- Auf echtem Handy nicht getestet (Ladezeit ca. 2 MB, 220 000 Dreiecke).
- Lizenz: swisstopo- und GWR-Daten gelten als OGD (frei mit Quellenangabe); GWR-Lizenz `license.pdf` im ZIP nicht gelesen.
- Nächste Ebenen (Phase 2+): ÖV (transport.opendata.ch), Wetter, Verkehr (Astra-Webhook), Ortsnamen.

## Überarbeitung 04.11.2026 (nach Gesamtprüfung)
- Titeltext: «So ist X gewachsen» war falsch (nur heutiger Bestand, Abgerissene fehlen) → «Wann wurden die heutigen
  Gebäude gebaut? Abgerissene fehlen.» Videotexte haben dasselbe Problem, Video nicht neu gerendert.
- **GBAUJ 1900 = Sammelwert** (Annahme, nicht beim BFS/Kanton bestätigt): GWR GR, lebende Gebäude, Davos 1395× 1900,
  1899: 0, 1901: 1; Chur 417× (Nachbarjahre 3–8); ähnlich in vielen GR-Gemeinden. Build setzt `sx: 1`, Seite zeigt sie
  wie «vor 1919» (stehen in jedem Jahr, Farbe von 1900, erster Histogrammbalken). Betroffen: Chur 111, Davos 604, St. Moritz 39.
- Aufteilung nur noch nach AV-Grundrissen **mit EGID**; Anbauten ohne EGID gehen per Voronoi ans nächste Haus.
  Chur: 515 Körper → 1654 Häuser, 5235 Gebäude, ohne Baujahr 662 (vorher 1030, vor der Aufteilung 678).
- Handy: Infobox ersetzt während der Anzeige das untere Feld; Legende und Methode einklappbar; Quellenzeile immer sichtbar.
- Einbettung (iframe oder `?embed`): Karte erst nach Antippen bedienbar, sperrt sich wieder, wenn sie aus dem Bild
  gescrollt wird. Getestet mit Mausrad in Chromium (gesperrt scrollt die Seite, entsperrt zoomt die Karte); Touch auf
  echtem Handy nicht getestet.
- Fehleranzeige statt ewigem «Wird geladen»: ohne WebGL, alter Browser (DecompressionStream/Importmap), Download-Fehler.
- Offen aus der Prüfung: EGID doppelt (ein Haus in zwei 3D-Körpern; Chur 20), Höhe am Hang ab tiefstem Punkt,
  Stichprobe ~20 Gebäude/Ort (verdächtig: Davos Promenade 159 «Hotel 1420»), Ladegrösse (Chur ~4,8 MB + three.js),
  three.js selbst hosten, Textalternative.
- **Adresssuche (04.11.2026):** Feld im Kopf, Vorschläge ab 2 Zeichen (Wortanfänge, «str»/«str.» = «strasse»,
  Umlaute egal), Enter/Klick fliegt zum Haus und öffnet die Infobox; liegt das Haus nach dem gewählten Jahr, springt
  die Zeit auf heute. Läuft nur im Browser auf den geladenen Daten, kein externer Dienst, keine Protokollierung.
  Build speichert jetzt alle Adressen pro Gebäude (vorher max. 3): Chur 5025, Davos 3083, St. Moritz 1839.
  Nicht auffindbar: Gebäude ohne GWR-Eintrag. «ue» statt «ü» wird nicht erkannt. Kein teilbarer Link pro Haus (bewusst).

- **Felder ein-/ausblenden (04.11.2026):** Auge-Knopf blendet alle Felder aus (kleine Quellenzeile bleibt), Kreuz-Knopf
  das Steuerkreuz, ▾ im unteren Feld verkleinert es auf Zeile + Schieber + Quelle. Zustand in localStorage `k3d-ui`
  (nur dieser Browser).

## Nachtauftrag 20./21.11.2026: 15 weitere Orte, Atlas
- Neu: Landquart, Domat/Ems, Thusis, Ilanz, Scuol, Klosters, Poschiavo, Guarda, Soglio, Vals, Zuoz, Arosa, Flims,
  Maienfeld, Bergün (je `<ort>-3d/`). Einstieg: `graubuenden-3d/` (Bauzeit-Atlas aller 100 Gemeinden + Kacheln).
- Neue optionale Felder in ort.json: `gemeinde` (Gemeindename für die Grenzabfrage, wenn der Ort eine Fraktion ist,
  z. B. Guarda → Scuol), `start_zoom` (Faktor für die Startdistanz, kleine Dörfer 0,4–0,6).
- gebaeude.json hat neu `areas` (alle Teilflächen); _bau_boden sucht Ortsnamen in allen. Grund: Thusis – die
  Exklave Mutten ist grösser als der Hauptteil, vorher erschienen nur Namen aus Mutten.
- Soglio: swissALTI3D endet an der Landesgrenze → `terrain_km` so wählen, dass alle 1-km-Kacheln existieren
  (sonst KeyError im Geländeskript). 332 von 644 Gebäuden ohne GWR-Treffer (meist Ställe/Rustici).
- Flächenangaben in `area_text` immer gegen das Polygon prüfen (atlas.json `flaeche_km2`), nicht schätzen.
- Python-Umgebung auf dem Server: `~/.cache/orte-3d-venv` (fiona usw.); System-Python hat die Pakete nicht.
- Vorschaubilder für den Atlas: /tmp-Skript mit CSS `body > *:not(#scene):not(#labels){display:none}`.

## Lücken im 3D-Modell gefüllt (21.11.2026, nach Julians Hinweis «Wo ist Bahnhof Thusis?»)
- Bahnhofgebäude Thusis (EGID 1183060) und Viamala-Zentrum stehen in GWR und AV, fehlen aber in swissBUILDINGS3D 2022
  (Blatt 1215-41, Erfassung 2016). Grund nicht geprüft.
- Build ergänzt jetzt jedes AV-Gebäude mit lebender GWR-EGID, das keinem 3D-Körper zugeordnet ist und zu weniger als
  30 % von 3D-Grundrissen bedeckt wird (≥ 10 m², im Gebiet): Flachdach-Block über dem AV-Grundriss, Unterkante = tiefster
  Geländepunkt, Oberkante = mittleres Gelände + Geschosse (GASTW) × 3 m; ohne GASTW Wohnbau 2, sonst 1 Geschoss.
  Meta `f: 1`, Statistik `vereinfacht`. Seite: grau-blau auf der Karte, Infobox «Form vereinfacht», Höhe «geschätzt».
- Ergänzt: 1'396 Gebäude in 18 Orten (Davos 210, Domat/Ems 162, Maienfeld 136, Klosters 129, Scuol 117, Ilanz 113,
  Thusis 107 … Chur 60, Soglio 2). Chur/Davos/St. Moritz dabei mit GWR-Export 20.11.2026 neu gebaut.

## Zeitstrahl: Startjahr je Ort (08.12.2026)
- Regel (Setzung, mit Julian abgesprochen): Hat mindestens die Hälfte der Gebäude von vor 1919 ein genaues Baujahr,
  beginnt der Zeitstrahl 1850 (Arosa, Chur, Maienfeld, Scuol, St. Moritz, Zuoz); sonst 1919 (`"start_year": 1919` in
  `ort.json`, die übrigen 12). Bei neuen Orten diesen Anteil prüfen.
- Ab 1850: «vor 1919» ohne Jahr und Sammelwert 1900 sind grau («ohne genaues Jahr») und in keinem Balken.
- Ab 1919: alles Ältere in einem Balken «vor 1919».
- Anlass: Der alte erste Balken «vor 1800» enthielt auch Gebäude ohne genaues Jahr.
