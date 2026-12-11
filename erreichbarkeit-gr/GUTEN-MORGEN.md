# Guten Morgen – Erreichbarkeits-Atlas Graubünden («Wie weit ist es bis zur Schule?»)

Alle Befunde und Zahlen sind eine **Modellrechnung** des Bearbeiters (KI) und **zu verifizieren**, bevor sie veröffentlicht werden. Sie sind keine Primärquelle.

## 1. Was gebaut wurde
Für 401 bewohnte Fraktionen (swissNAMES3D, ab 20 Einwohnern; alle 100 Gemeinden) habe ich mit einer eigenen RAPTOR-Rechnung über den Fahrplan 2027 (GTFS, Dienstag 19.1.2027) die Reisezeit am Morgen zum nächsten Ziel berechnet (Primarschule, Oberstufe, Mittelschule, Spital; Ankunft bis 08:00) und die letzte Rückfahrt am Abend. Daraus entstanden zwei Embeds für das CMS: `karte.html` (Karte, Farbe = Reisezeit, Umschalter Ziel und Morgen/Abend, Antippen zeigt Details, Gemeinde-Spannweite) und `suche.html` («Und Ihr Dorf?», Suche nach Fraktion, Gemeinde und Alternativnamen wie «Cuira»). Dazu METHODE.md, BEFUNDE.md, ABGLEICH.md, DATENQUELLEN.md und KRITIK.md.

## 2. Verwenden
- Beide Seiten laufen allein im iframe (Karte ca. 560 px, Suche ca. 500 px hoch, 360 px breit getestet), ohne Aussenlinks, mit Quelle und Stand in der Fusszeile. Daten: `erreichbarkeit.json` (329 KB) muss neben den Seiten liegen. Das CMS-Verhalten selbst konnte ich nicht testen.
- Neu rechnen: Befehle in METHODE.md Abschnitt 11 (braucht den GTFS-Feed, nicht im Repo).
- Geschäftsidee (Vorschlag, nicht entschieden): Serie «Und Ihr Dorf?» mit einem Embed pro Region; Datenstory zu Mittelschule und Spital. Keine Marktzahlen erfasst.

## 3. Screenshots
`screenshots/` (12 JPEG, Desktop 700 px und mobil 360 px, doppelte Auflösung): Karte (Primar, Mittelschule abends, Tipp auf Fraktion) und Suche (leer, tippen, Ergebnis).

## 4. Was gut funktioniert, was nicht, nächste Schritte
- Funktioniert: Rechnung und Embeds; keine Konsolenfehler; Tippziele ≥ 36 px; kein horizontaler Überlauf (iPhone 13, Pixel 7 emuliert); Stichproben gegen transport.opendata.ch.
- Die fünf stärksten Befunde (Details, Rechenweg und Prüfstatus in BEFUNDE.md):
  1. **Mittelschule:** 109 von 401 Fraktionen (27 %) über 60 Minuten, 27 weitere bis 08:00 gar nicht erreichbar; zusammen 136 (34 %). Rechnung geprüft, Stichprobe Müstair bestätigt; Bivio nicht bestätigt (nicht als Rangliste genannt).
  2. **Primarschule:** Median 8,6 Min.; in 121 Fraktionen (30 %) reicht der Fussweg; nur 11 über 30 Min. Rechnung geprüft, 5 Spitzenwerte bestätigt. **Hauptgrenze:** Schülerkurse und Gemeindebusse fehlen vermutlich im Fahrplan (nicht prüfbar).
  3. **Spital:** Median 28,4 Min., 40 Fraktionen über 60 Min., 19 bis 08:00 nicht erreichbar; bei 27 Fraktionen liegt das nächste Spital ausserhalb GR. Rechnung geprüft; Frist 08:00 und Auswahl der Spitäler ausserhalb GR sind Setzungen.
  4. **Rückfahrt abends:** Von den Fraktionen mit ÖV-Weg fährt bei 28 von 367 (Mittelschule) bzw. 29 von 376 (Spital) die letzte Rückfahrt vor 18 Uhr ab. Rechnung geprüft; Stichprobe zeigt eher zu frühe Werte, in 3 von 25 aber auch Fahrten, die die Auskunft nicht kennt: als Grössenordnung lesen.
  5. **Spannweite in Gemeinden:** In 18 von 55 Gemeinden mit ≥ 3 Fraktionen weichen die Primarschul-Reisezeiten um über 20 Min. ab, in 37 um über 10 Min. Rechnung geprüft, Einzelwerte teils Weiler (nicht als Rangliste mit Namen).
- Nicht gut: Die Modellzeiten sind meist eher zu lang (Fusswege > 300 m fehlen; 5 von 40 Stichproben langsamer, bis 49 Min., Ursache nicht geklärt). Abendwerte schwanken in beide Richtungen.
- Nächste Schritte: Schülerkurse bei Gemeinden/Schulen erfragen; Notfallstationen aus einer BAG-Quelle belegen; Kartenfarben farbenblind prüfen; Echtgeräte- und CMS-Test.

## Entscheidungen für Sie (Setzungen)
1. **Ziele ausserhalb GR** (Bellinzona, Sargans, Glarus, Uri, Liechtenstein, Faido usw.) sind im Hauptlauf enthalten und markiert; «nur Ziele in GR» ist in der Karte wählbar. Effekt: Mittelschule 27 → 39 nicht erreichbar, Spital 19 → 31. Auswahl der Ziele ausserhalb GR: durch mich, nicht geprüft.
2. **Fussweg:** Luftlinie × 1,3 bei 4,5 km/h (Auftrag). Dazu meine **Abweichung:** Zugangshaltestellen = nächste + alle bis 300 m weiter (sonst Scheinlücken, z. B. Flims Dorf); strikte Regel: Mittelschule 77 statt 27 nicht erreichbar. Empfehlung: Hauptlauf.
3. **Schülerkurse:** fehlen vermutlich im Feed; die Karte warnt bei Primar/Oberstufe. Soll der Warnhinweis so stehen bleiben?
4. **Frist 08:00:** bei 08:30 sind es 21 statt 27 (Mittelschule), 16 statt 19 (Spital). Für das Spital ist eine Morgenfrist eigentlich unpassend.
5. **Ausschlüsse und Auswahl:** private Mittelschulen zählen mit (nicht jede ein Gymnasium); Gesundheitszentren (Savognin, Val Müstair, Bregaglia) werden nicht als Spital gezählt; Berufsschulen, Internate und Brückenangebote ausgeschlossen.

## Abweichungen swissNAMES3D gegenüber den offiziellen Listen (Details: ABGLEICH.md)
- Schulstandorte laut AVS-Standortliste (309 Zeilen) gegenüber swissNAMES3D: Chur 12/13, Davos 7/6, Klosters 4/3, Mesocco 2/1, Surses 2/1, Thusis 1/2; Oberstufe Davos 2/1, Scuol 3/2; Strada hat laut AVS einen Primarstandort, in swissNAMES3D nicht; Ftan Oberstufe nur privat (HIF).
- 14 Gemeinden ohne Primar-Areal (Schmitten, Rothenbrunnen, Tschappina, Urmein, Sufers, Rongellen, Zillis-Reischen, Ferrera, Madulain, Buseno, Rossa, Santa Maria in Calanca, Calanca, Medel); nicht einzeln geprüft.
- Mittelschulen: alle 9 Schulen der AHB-Liste in GR sind vorhanden. Spital: die 11 Häuser der Spitalliste April 2026 sind vorhanden; 13 weitere Spitalareale (Psychiatrie, Reha, Privatkliniken) nicht gezählt. Notfallstation nicht belegbar.
- Dubletten: «rund 410 Orte» im Auftrag waren 410 Zeilen mit Namensvarianten; es sind 367 Orte + 34 Ortsteile = 401.

## 5. Annahmen und Unsicherheiten
- Annahme: Fahrplanwechsel am 13.12.2026; Dienstag 19.1.2027 ist ein Schultag (Vergleich 9.3.2027: Mediane ±0,2 Min.).
- Annahme: Fussgeschwindigkeit und Umwegfaktor ohne Höhenunterschiede/Schnee.
- Nicht sicher: ob und wie viele Schülerkurse im Feed fehlen; ob die Auskunft in den abweichenden Stichproben (Morgen: Pürt, Clugin, Farden; Abend: Cantone, S. Carlo, Vella) Fusswege nutzt oder ein Zuordnungsfehler vorliegt.
- Nicht belegt: Notfallstationen; Zuteilung der Schulkreise; Schulzeiten.
- Zugriff: Die gesperrten Quellen (opendata.swiss-API, e-newspaperarchives.ch: 403) wurden nicht umgangen; in DATENQUELLEN.md vermerkt, dass ich bei einem gr.ch-Abruf kurz einen unnötigen Browser-User-Agent gesendet habe (Standard genügt).

## 6. Arbeitszeit und Unterbrüche
Erster Commit 22:52, letzter Fachcommit ca. 23:50 (Git-Zeitstempel, Europe/Zurich), also rund eine Stunde Arbeit; die Sitzung lief ohne Limit-Unterbruch durch. **Kein Weckruf war nötig oder ausgelöst**; die drei geplanten (02:00, 04:00, 06:15) habe ich am Ende gelöscht. Danach keine weitere Arbeit, auch wenn bis 07:00 Zeit gewesen wäre: Die Auswertung der Kritikrunden ist in KRITIK.md.

## 7. Nicht getestet
Wischgesten und Pinch auf der Karte (headless nicht echt testbar), echte Geräte, Einbettung im Südostschweiz-CMS (Purple Hub), CPU-gedrosselte Ladezeit, Farbenblind-Simulation, Barrierefreiheit mit Screenreader.

## 8. Veröffentlichungsstatus
**Nicht gepusht**, nur lokal committet (Branch gh-pages). Commits in `erreichbarkeit-gr/` (Auszug): 64b75e9 Gerüst, 36e6af3 Rechenkern, 365df96 erste Karte, 2e34005 Suche, 10fa379 Gebietsfilter-Fix und Quellenliste, 2e6ee9d Methode, f3dca1b Befunde, 0271d6c Abendvalidierung, 94317b3 Dubletten (401), 840e5f1 Kritik, Geräte, Screenshots, ce0dba8 Validierung final, danach Übergabe. Rohdaten (180 MB) lagen nur in `~/.cache/erreichbarkeit-gr/` und wurden aufgeräumt.
