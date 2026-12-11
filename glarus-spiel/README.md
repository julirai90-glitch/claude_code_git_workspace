# Zigerkurier

Fahrspiel aus der Vogelperspektive auf dem echten Stadtplan von Glarus, Ennenda, Netstal und Riedern.
Eine Datei, kein Server, keine Bibliotheken: **`index.html` im Browser öffnen**.

## Stand (11.12.2026) – Einstieg für neue Sessions

**11.12.2026, nach Selbstkritik (gepusht, Commit 6eb35be):** Spieluhr `Clock` (`src/00_core.js`, sessionStorage
`clock-offset`) folgt den echten Abfahrts-/Ankunftsminuten des IR 38; Busse und Uhranzeige nutzen sie. Erster Auftrag
in St. Moritz am nächsten Morgen 8.30 (`train.morning`); Finale endet am Bahnhof, Abspann «Mitfahren nach Chur»
(`finale.train`). Zugszene: im Hochformat höhere Berge (`uh`), Rückfahrt kommt aus dem Landwassertunnel (`opts._exit`).
White Turf 2027 (6.–21.2.) und Landwasser mit Quellen im St.-Moritz-README. Gamepad-Abfrage abgesichert (Einbettungen
mit `allow="gamepad 'none'"` warfen SecurityError). **Offen:** echte Lage des Rennplatzes auf dem See unbekannt
(schematisch); St. Moritz hat noch kein `EMBED.md`; Ideen Davos/WEF, Vereina, Glarus via Ziegelbrücke (siehe unten).

**Neu 10.12.2026: Kapitel 2 St. Moritz** (`../stmoritz-spiel/`, Details dort im README). Entscheide des Users:
St. Moritz zuerst (vor Davos), Winter mit befahrbarem See, Geschichte der Volontärin oder des Volontärs geht weiter,
Zug als Szene (nicht spielbar), Zug in Chur nach 5 statt 10 Aufträgen, Geld reist mit. Umsetzung: eigene Seite pro Ort,
Wechsel per Navigation (`#arrive`), gemeinsames Portemonnaie `wallet-gr`. Neue Tests: `test/train.js`, St.-Moritz-Läufe in `run.sh`.
Gepusht 10.12.2026 (Commit 7fe48cb). Push nur auf ausdrücklichen Satz des Users.

**Online (gh-pages, öffentlich), alle vier aus demselben Kern:**
- Glarus «Zigerkurier»: <https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-spiel/>
- Chur «Redaktionsschluss»: <https://julirai90-glitch.github.io/claude_code_git_workspace/chur-spiel/>
- Hombrechtikon «Hombifahrt» (nur Freie Fahrt, ohne Busse): <https://julirai90-glitch.github.io/claude_code_git_workspace/hombrechtikon-spiel/>
- St. Moritz «Redaktionsschluss – Kapitel 2» (per Zug ab Chur): <https://julirai90-glitch.github.io/claude_code_git_workspace/stmoritz-spiel/>

Kern: `src/` (Engine), `towns/*.js` (Orte, Aufträge, Einstellungen). `python3 build/bundle.py` baut alle drei `index.html`.
Entstanden im Nachtauftrag 28./29.11.2026 (`GUTEN-MORGEN.md`, `KRITIK.md`), seither laufend erweitert.
Artikel-Bausteine, redigierter Einstieg und Bildlinks: lokale, nicht eingecheckte `ARTIKEL.md`.

**Neu 30.11.–3.12. (Entscheide des Users)**
- Glarus: Start vor dem Rathaus (Auto + Motorrad). Redaktion Rathausgasse 22 (`medienhaus`, Schild «REDAKTION»):
  Extrablatt (3× hupen), goldenes Velo nach 20 Stöckli, Nebenauftrag «Landsgemeinde-Fotos» (Angebot beim Anhalten),
  Epilog nach dem Finale. Pastete robuster (`sturdy`), Hinweistext freundlicher. «Zigerbrüüt» (nicht «Zigerbrötli»).
- Chur: Frühzustellung zu drei Adressen ~500 m vom Medienhaus; E-Bike auf dem Trottoir (`spawn.at`), weil das Navi
  von der Zufahrt ums Gebäude einen Umweg ums Haus schickt. Eigene Radiosender. Velo-/Motorradplatz Kornplatz (`racks`).
- Alle: mehr parkierte Autos nur an Wohnstrassen (Parkplätze und Hauptstrassen unverändert: sonst scheitern Testaufträge);
  Velos auf Plätzen/Fussgängergassen; Uhrzeit oben rechts; Game over ab CHF 1000 offenen Bussen (Geld, Wohnung,
  Fahrzeuge weg; Aufträge und Fundstücke bleiben); Pflichtaufgabe auch zu Fuss; zwei Radarkästen pro Ort
  (über 53 km/h → 1 Stern, keine Busse – Wunsch des Users); Geleise sperren ausser wo eine Strasse/ein Weg sie berührt;
  Werkstätten an der echten Tankstellenposition (auf Hauptstrassen an den Rand gerückt); Polizei auf der Karte.
- Einbettung: Menü zweispaltig bzw. schlank in niedrigen/schmalen Rahmen; auf dem Handy «Im Vollbild spielen» (iPhone:
  eigener Tab); Seite scrollt über dem Spiel, solange kein Spiel läuft; Spielstart wechselt ins Vollbild.
- Einführung: einmalige Tipps beim ersten Stern und beim ersten Blinken; Kartenführung beim ersten Öffnen der Karte
  (Radar pulsiert bis dahin). Turbo-Knopf im Hochformat oben rechts; Radar rutscht unter die Spalte oben rechts.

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

**Neu 04.12.2026**
- Chur «Live in zwei Minuten»: eigener Balken «Ruhige Fahrt» und Fehlertext (vorher fiel er auf «Pastete» zurück;
  Schritte mit `fragile` brauchen `label` + `broken`). Glarus Nebenauftrag: Balken «Speicherkarte».
- Glarus: Landsgemeinde-Bänke sind fest, solange sie stehen (`World.setBenches`, Kanten mit `b.bench`), ~70 Leute darauf;
  kein Parkieren, kein Verkehr durch den Ring. Sieben weitere Orte auf der Karte (Burgkapelle, Landesbibliothek,
  Gerichtshaus, St. Fridolinskirche, Bourbaki-Denkmal, Güterschuppen, Glarnerhof; Göldi-Museum war schon da).
- Polizei zu Fuss: Polizisten steigen aus (`officers`), folgen der Spur des Spielers, ~23 km/h; Sprint ermüdet nach ~6 s.
  Gehen 14, Sprint 22, Velo 40, E-Bike 49 km/h. Bei Fahndung im Fahrzeug: blaue Pfeile zu den zwei nächsten Werkstätten.
- Social-Clip Glarus (9:16, 1080×1920, 45 s, ohne Ton): Einsteigen am Rathausplatz → Altstadt → Drift neben dem Ring →
  Verfolgung. Generator `build/social_clip.js`; Datei in Julians Google Drive («zigerkurier-social-45s-v6.mp4»).
- Hosting: GitHub Pages, weiches Limit 100 GB/Monat für das ganze Repo (Docs, abgerufen 04.12.2026); ein Aufruf
  ≈ 0,67 MB (Glarus), 0,86 MB (Chur), 0,51 MB (Hombrechtikon) komprimiert → rund 150'000 Glarus-Starts.

**Fallen (neu)**
- `test/lib.js`: `TOWN=<ort>` öffnet `../<ort>-spiel/`. Einige Tests sind Glarus-spezifisch (`edges` Linth, `keyboard`
  Menüreihenfolge, `mobile` erwartet Aufträge); für Hombrechtikon laufen `soak sweep shop tutorial`.
- Der Testfahrer reagiert empfindlich auf jede Änderung an parkierten Fahrzeugen (Chur-Aufträge 3/6 scheiterten
  zeitweise, einzeln wiederholt bestanden). Bei Dichteänderungen immer alle Missionen beider Städte laufen lassen.
- Parkierte Fahrzeuge erscheinen nur ausserhalb des Bildes; Screenshots nach Teleport brauchen `AI.populate(1, pos, true)`.
- Scrollen im Artikel nachgestellt mit Host-Seite + iframe und CDP-Touch (Android): vorher 0 px, nachher ~400 px.

**Offene Punkte**
1. *Erledigt (04.12.2026, laut User):* Einverständnis von Somedia; Test auf echten Geräten im CMS.
2. *Beobachten:* Polizei zu Fuss – seltener Fall, in dem man trotz Polizist entkam, abgesichert (Ausstieg nie im Gebäude,
   Durchzwängen an Ecken), Ursache nie direkt beobachtet. Testfahrer: Chur-Aufträge 3/4/6 scheitern gelegentlich.
3. *User:* Artikel Glarus (Bausteine in `ARTIKEL.md`), später Chur; gegenseitig verlinken.
4. *Claude, ab Dezember 2027:* Fahrplan neu einlesen (eingebaut: 2026 bis 12.12.2026, 2027 bis 11.12.2027).
5. *Ideen, nicht beauftragt:* weitere Orte per Zug (St. Moritz gebaut 10.12.; Davos mit WEF, Vereina-Autoverlad, Glarus über Ziegelbrücke), Aufträge und Busse
   für Hombrechtikon (GTFS-ZIPs neu laden), Linie selbst fahren (Bus Stufe 2), Echtzeit (Stufe 3, braucht Server + Key),
   journalistische Datenfahrt (siehe lokale, nicht eingecheckte `IDEEN.md`).

**Dateien**

| Pfad | Inhalt |
|---|---|
| `src/*.js`, `src/template.html` | Spielkern (Welt, Grafik, Fahrzeuge, KI, Busse, Aufträge, Tutorial, Regeln, Ton, Oberfläche) |
| `towns/glarus.js`, `towns/chur.js`, `towns/hombrechtikon.js` | Ortseinstellungen; Chur-Aufträge in `TOWN.jobs` |
| `ARTIKEL.md` (lokal, gitignored) | Artikel-Bausteine, Titel, Bildlinks |
| `build/fetch_osm.sh`, `build/build_map.py` | OSM-Abzug → `data/map.json` (je Stadt; `raw-osm.json` gitignored) |
| `build/fetch_height.py` | swisstopo-Höhenraster → `../chur-spiel/data/height.json` |
| `build/build_bus.py` | GTFS-ZIPs → `data/bus.json` (je Stadt) |
| `build/check_addresses.py` | Stichprobe Adressen gegen swisstopo |
| `build/bundle.py`, `build/screenshots.js` | Bündeln; Screenshots für die Übergabe |
| `build/social_clip.js` | Hochformat-Clip Glarus rendern (Einzelbilder → ffmpeg) |
| `test/` | `run.sh` (alles, drei Orte), `missions.js`, `shop.js`, `tutorial.js` (je mit `TOWN=chur` für Chur), `modes`, `edges`, `keyboard`, `mobile`, `chur`, `soak`, `sweep` |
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
