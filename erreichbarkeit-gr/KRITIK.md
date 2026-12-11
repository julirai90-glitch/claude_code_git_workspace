# Kritikrunden (Erreichbarkeits-Atlas Graubünden)

Uhrzeiten Europe/Zurich aus `date` bzw. Git-Zeitstempeln. Alle Aussagen sind Selbstprüfung durch das Modell, keine unabhängige Prüfung durch Menschen.

## Runde 1: Daten und Methode (ca. 23:30–23:50)
Gefunden und behoben:
1. **Gebietsfilter-Fehler:** Fraktionen mit E < 2 720 000 (Disentis, Sedrun, Sumvitg, Medel) fehlten, 96 statt 100 Gemeinden. Behoben, alles neu gerechnet.
2. **Namensdubletten:** swissNAMES3D führt jeden Ort pro Namensvariante (Chur/Cuira, Bivio/Beiva, Müstair/Münster). 445 Zeilen waren nur 401 Orte, Spitzenwerte wären doppelt genannt worden. Zusammengefasst nach Objekt-ID, Alternativnamen bleiben in der Suche auffindbar. Alle Zahlen neu.
3. **Scheinlücken durch strikte «nächste Haltestelle»-Regel** (z. B. Flims Dorf: Haltestelle mit 20 Abfahrten). Zugangsradius +300 m, als Abweichung vom Auftrag dokumentiert, strikte Variante als Sensitivität (77 statt 27 «nicht erreichbar» bei der Mittelschule).
4. **Nicht bestätigte Spitzenwerte** (Langwies/Peist/St. Peter Oberstufe, Bivio Mittelschule) gegen transport.opendata.ch: nicht als Befund genannt, in BEFUNDE.md unter «Nicht als Befund verwendet».
5. **Abendrichtung eher zu früh** (13 von 25 Stichproben: spätere Rückfahrt in der öffentlichen Auskunft), aber in 3 von 25 kennt die Auskunft eine Modellfahrt nicht (Ursache nicht geklärt): als obere Grenze formuliert, Abweichung in beide Richtungen genannt. Lehre: Die erste Auswertung der Validierung stammte noch aus einem unfertigen Lauf; die Zahlen in METHODE.md stammen aus den endgültigen Dateien (Stand 23:50).
6. **Schul-Ausschlüsse** (Internate, Brückenangebote, Privatschulen mit Sonderangebot): explizite Liste in `build/01b_targets.py`; Setzung des Bearbeiters, nicht geprüft.
7. **Mittelschulliste:** Amt-für-Höhere-Bildung-Liste (9 GR-Schulen) belegt; private Schulen zählen mit. Nicht jede ist ein Gymnasium (Hinweis in BEFUNDE.md).
8. **Spital = Spitalliste Akutsomatik April 2026** (11 GR-Häuser); Notfallstationen nicht belegbar, deshalb nicht markiert; Spitäler ausserhalb GR sind eine Auswahl des Bearbeiters.
9. **Strada** existiert zweimal (Ilanz/Glion, Valsot); ein früher im Text genannter Wert war nach der Zusammenfassung nicht mehr haltbar. Textstelle korrigiert, Zuordnung zum AVS-Standort nicht geprüft.
10. **Ranglisten:** nur Fraktionen ab 100 Einwohnern (Kategorie); Spannweiten nennen keine Weiler.
Offen (nicht behebbar in dieser Nacht): Schülerkurse im Fahrplan (nicht prüfbar), Fussweg-Näherung, Frist 08:00 beim Spital.

## Runde 2: Darstellung und Verständlichkeit (ca. 23:50)
Gefunden und behoben:
1. Kopfzeile der Karte: «Reisezeit zu die Mittelschule» (Grammatik) → «zur/zum».
2. Kopfzeile bei «Rückfahrt abends» zeigte noch die Morgen-Reisezeit → zeigt jetzt die Erklärung der Farbe.
3. Legende der Abendrichtung: Skala nach Abfahrtszeit statt Reisezeit (geprüft im Screenshot, lesbar).
4. Hinweis «Achtung: Reine Schülerkurse fehlen …» bei Primar/Oberstufe sichtbar in Karte und Suche (nicht versteckt).
5. Suche findet jetzt auch Alternativnamen («Cuira», «Glion») und zeigt «(auch «…»)».
6. Quelle und Stand in der Fusszeile beider Seiten.
Nicht behoben: Farbskala nicht farbenblind-getestet (nicht geprüft); Punkte in dichten Tälern überlappen bei vollem Kanton, Zoom hilft.

## Runde 3: Geräte, Randfälle, Leistung (ca. 23:55)
`tests/devices.js` (iPhone 13, Pixel 7, 360 px, feste iframe-Höhe): Tippziele ≥ 36 px (Legenden-Checkbox-Zeile von 28 auf 36 px erhöht), kein horizontaler Überlauf, keine Konsolenfehler, Tippen auf einen Kartenpunkt zeigt die Fraktion, Ladezeit 50–135 ms (ohne CPU-Drosselung; nicht mit Drosselung gemessen). Suche: leer, Leerzeichen, «ä», Grossbuchstaben, HTML-Eingabe, Mehrwortnamen ohne Fehler.
**Nicht testbar headless:** echte Wischgesten/Pinch auf der Karte, echte Geräte, Einbettung im Südostschweiz-CMS.
