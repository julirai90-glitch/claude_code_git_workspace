# Befunde (Erreichbarkeits-Atlas Graubünden)

Alle Zahlen stammen aus `data/befunde_zahlen.txt` (Skript `build/07_analyse.py`, Eingabe `data/raw_main.json`) und sind mit dem Rechenweg unten nachvollziehbar. Basis: 401 Fraktionen (swissNAMES3D, ab 20 Einwohnern), Fahrplan 2027, Dienstag 19.1.2027, Ankunft bis 08:00, **Modellrechnung** (METHODE.md).
Prüfstatus: **geprüft** = Zahl aus den Daten nachgerechnet; **Stichprobe** = Einzelwerte gegen transport.opendata.ch verglichen; **Annahme** = hängt von einer Setzung ab; **nicht prüfbar** = mit den vorliegenden Daten nicht belegbar.
Ursachen (Schulschliessungen, Sparrunden, Linienführung) lassen sich aus den Daten nicht ableiten und stehen deshalb nicht in den Aussagen.
Alle Aussagen sind **zu verifizieren**, bevor sie veröffentlicht werden (KI-gestützte Auswertung, keine Primärquelle).

## Die fünf stärksten Befunde

### 1. Mittelschule: Für mehr als jede dritte Fraktion ist der Weg lang oder bis 08:00 nicht machbar
- **Aussage:** Bei 109 von 401 Fraktionen (27 %) dauert der Weg zur nächsten Mittelschule mit dem ÖV über 60 Minuten; weitere 27 (7 %) erreichen bis 08:00 gar keine Mittelschule. Zusammen 136 von 401 (34 %). Median aller 374 Fraktionen mit Verbindung: 38,8 Minuten.
- **Rechenweg:** Je Fraktion die kürzeste Reisezeit Haustür–Mittelschulareal bei Ankunft bis 08:00 (RAPTOR); 109 + 27 = 136; 136 / 401 = 33,9 %.
- **Prüfstatus:** Rechnung geprüft. Stichprobe: Spitzenwert Müstair (105 Min., Lyceum Alpinum Zuoz) bestätigt, Bivio (107 Min.) **nicht bestätigt** (öffentliche Auskunft 35 Min. schneller bis zur Haltestelle), deshalb nicht als Rangliste genannt. Modell eher zu langsam als zu schnell (METHODE.md, Validierung). Annahmen: Frist 08:00 (mit 08:30: 21 statt 27 Fraktionen ohne Verbindung); Mittelschulliste = Amt für Höhere Bildung (geprüft).
- **Mit Vorsicht lesen:** Die nächste Mittelschule kann eine private sein; nicht jede Mittelschule führt ein Gymnasium (ABGLEICH.md).

### 2. Primarschule: Meist kurz; in 30 % der Fraktionen reicht der Fussweg
- **Aussage:** Median 8,6 Minuten. In 121 von 401 Fraktionen (30 %) ist der Fussweg zum Primarareal so kurz oder kürzer als jede ÖV-Verbindung (höchstens 45 Min., davon 110 bis 15 Min.). Über 30 Minuten brauchen nur 11 Fraktionen (3 %), bis 08:00 gar nicht erreichbar sind 2 (Braggio, Lü; beide unter 50 Einwohnern).
- **Rechenweg:** `befunde_zahlen.txt`, Abschnitt Primarschule; 121 / 401 = 30,2 %; 11 / 401 = 2,7 %.
- **Prüfstatus:** Rechnung geprüft. Stichprobe: Bivio 35 Min. (nächstes Primar-Areal «Primarschule Surses» in Savognin), Tschlin, Stierva, Tschierv, Soglio bestätigt. **Hauptgrenze:** Schülerkurse und Gemeindebusse fehlen vermutlich im Fahrplan (nicht prüfbar); die Zeiten können zu lang sein. Das Primar-Areal fehlt in 14 Gemeinden (ABGLEICH.md), die AVS-Liste kennt in Strada einen Standort, den swissNAMES3D nicht hat.

### 3. Spital: Rund jede neunte Fraktion braucht über eine Stunde; manche nächste Spitäler liegen ausserhalb GR
- **Aussage:** Median 28,4 Minuten. 40 von 401 Fraktionen (10 %) brauchen über 60 Minuten, 19 (4 %) erreichen bis 08:00 kein Spital. Bei 27 Fraktionen liegt das nächste Ziel ausserhalb des Kantons (Gemeinden Mesocco, Soazza, Lostallo, Cama, Grono, Roveredo, San Vittore, Buseno, Calanca, Rossa, Santa Maria in Calanca, Castaneda, Maienfeld, Fläsch). Ohne Ziele ausserhalb GR sind es 31 statt 19 Fraktionen ohne Verbindung bis 08:00 (Median 27,7).
- **Rechenweg:** `befunde_zahlen.txt`, Abschnitt Spital (Hauptlauf «alle Ziele» gegen «nur GR»).
- **Prüfstatus:** Rechnung geprüft. Stichprobe: Rueras (72 Min. zum Regionalspital Surselva), Sta. Maria in Calanca, Camischolas bestätigt; Soazza (71 Min., EOC Bellinzona): Abfahrt 6 Min. früher in der Auskunft, Ankunft gleich. **Annahmen:** Spitalliste April 2026 für GR (geprüft); Spitäler ausserhalb GR sind eine Auswahl des Bearbeiters (nicht geprüft); eine Morgenfrist 08:00 ist für ein Spital eine künstliche Setzung; **Notfallstationen nicht belegbar** und nicht markiert. **Entscheid Julian:** Ziele ausserhalb GR mitzählen oder nicht.

### 4. Rückfahrt am Abend: Für einzelne Fraktionen endet der ÖV-Weg vom Ziel früh
- **Aussage:** Von den Fraktionen mit ÖV-Weg zur Mittelschule fährt bei 28 von 367 (8 %) die letzte Verbindung zurück (Ankunft vor 24 Uhr) schon vor 18 Uhr ab Schule; beim Spital 29 von 376 (8 %), bei der Oberstufe 14 von 351 (4 %), bei der Primarschule 12 von 276 (4 %). Median der letzten Abfahrt: 21:38 (Spital) bis 22:04 (Oberstufe).
- **Rechenweg:** Je Fraktion späteste Abfahrt am Areal ab 12:00 mit Ankunft in der Fraktion bis 24:00 (Rückweg für das am Morgen gewählte Ziel); Zählung `befunde_zahlen.txt`, Zeile «Abend».
- **Prüfstatus:** Rechnung geprüft. Stichprobe (25 Rückfahrten stop-zu-stop): Ankunft in 21 von 25 gleich (±2 Min.), in 13 von 25 kennt die öffentliche Auskunft eine spätere Rückfahrt (Fusswege); die Modellwerte sind also eher **zu früh**, die genannten Zahlen eher eine **obere Grenze** der Fraktionen mit frühem Ende. In 3 von 25 bietet die Auskunft eine vom Modell gefundene Fahrt nicht an (Ursache nicht geklärt), Einzelwerte können also in beide Richtungen abweichen. Mit 500 m Fusslinks 1–2 Fraktionen weniger je Zielart (Mittelschule 28 → 27, Spital 29 → 28, Oberstufe 14 → 13, Primarschule 12 → 10). Annahmen: Ankunft bis 24:00; Fraktionen, bei denen das Ziel zu Fuss erreichbar ist, sind nicht enthalten. Die Zahlen sagen nichts darüber, wann die Schule endet.

### 5. Innerhalb einer Gemeinde sind die Unterschiede oft grösser als zwischen Gemeinden
- **Aussage:** In 18 der 55 Gemeinden mit mindestens drei Fraktionen unterscheiden sich die Reisezeiten zur Primarschule um mehr als 20 Minuten zwischen der nächsten und der entferntesten Fraktion, in 37 um mehr als 10 Minuten. Grösste Spannweiten: Brusio 4,7–41,0 Min. (7 Fraktionen), Scuol 0,2–32,6 (11), Vaz/Obervaz 2,9–35,0 (5), Lumnezia 2,8–33,6 (16), Sils im Engadin/Segl 5,2–34,8 (6), Valsot 1,8–30,1 (6).
- **Rechenweg:** je Gemeinde Maximum minus Minimum der Primarschul-Reisezeit über deren Fraktionen.
- **Prüfstatus:** Rechnung geprüft. Stichprobe: Surin (33,6 Min.) und Rossa (35,0 Min.) bestätigt; die übrigen Einzelwerte nicht einzeln gegen die API geprüft. Die Maxima stammen teilweise von Weilern unter 50 Einwohnern (z. B. Li Geri in Brusio) und werden deshalb **nicht als Rangliste mit Namen** genannt; die Zahl der Gemeinden (18 von 55) ist unabhängig davon.

## Weitere Zahlen (Kontext)
| | Primarschule | Oberstufe | Mittelschule | Spital |
|---|---|---|---|---|
| Median (Min.) | 8,6 | 15,6 | 38,8 | 28,4 |
| 90. Perzentil (Min.) | 22,6 | 32,5 | 89,5 | 61,3 |
| bis 08:00 nicht erreichbar | 2 | 11 | 27 | 19 |
| über 60 Min. | 0 | 6 | 109 | 40 |
| Ziel ausserhalb GR | 1 | 1 | 31 | 27 |

Quelle und Rechenweg: `data/befunde_zahlen.txt`. Sensitivitäten (strikte Haltestelle, Frist 08:30, anderer Dienstag, Fusslinks 500 m): METHODE.md und `befunde_zahlen.txt`; die Medianwerte ändern sich höchstens um 0,2 Minuten (Ausnahme: strikte Haltestellenregel, bis 1,9 Minuten, und deutlich mehr «nicht erreichbar»).

## Nicht als Befund verwendet
- **Oberstufe Arosa-Tal (Langwies, Peist, St. Peter; 41–52 Min.):** Die öffentliche Auskunft findet spätere Abfahrten (Fussweg vom Bahnhof Chur); der Modellwert ist zu hoch. Nicht genannt.
- **Bivio Mittelschule (107 Min.):** nicht bestätigt, siehe oben.
- **Strada:** Die AVS-Liste kennt einen Primarstandort in Strada, swissNAMES3D nicht (welches der zwei Strada – Ilanz/Glion oder Valsot –, nicht geprüft). Datenlücke, kein Befund.
