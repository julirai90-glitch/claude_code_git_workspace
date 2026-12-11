# Befunde (Erreichbarkeits-Atlas Graubünden)

Alle Zahlen stammen aus `data/befunde_zahlen.txt` (Skript `build/07_analyse.py`, Eingabe `data/raw_main.json`) und sind mit dem Rechenweg unten nachvollziehbar. Basis: 445 Fraktionen (swissNAMES3D, ab 20 Einwohnern), Fahrplan 2027, Dienstag 19.1.2027, Ankunft bis 08:00, **Modellrechnung** (METHODE.md).
Prüfstatus: **geprüft** = Zahl aus den Daten nachgerechnet; **Stichprobe** = Einzelwerte gegen transport.opendata.ch verglichen; **Annahme** = hängt von einer Setzung ab; **nicht prüfbar** = mit den vorliegenden Daten nicht belegbar.
Ursachen (Schulschliessungen, Sparrunden, Linienführung) lassen sich aus den Daten nicht ableiten und stehen deshalb nicht in den Aussagen.
Alle Aussagen sind **zu verifizieren**, bevor sie veröffentlicht werden (KI-gestützte Auswertung, keine Primärquelle).

## Die fünf stärksten Befunde

### 1. Mittelschule: Für mehr als jede dritte Fraktion ist der Weg lang oder bis 08:00 nicht machbar
- **Aussage:** Bei 132 von 445 Fraktionen (30 %) dauert der Weg zur nächsten Mittelschule mit dem ÖV über 60 Minuten; weitere 27 (6 %) erreichen bis 08:00 gar keine Mittelschule. Zusammen 159 von 445 (36 %). Median aller 418 Fraktionen mit Verbindung: 40 Minuten.
- **Rechenweg:** Je Fraktion die kürzeste Reisezeit Haustür–Mittelschulareal bei Ankunft bis 08:00 (RAPTOR); 132 + 27 = 159; 159 / 445 = 35,7 %.
- **Prüfstatus:** Rechnung geprüft. Stichprobe: Spitzenwerte Müstair/Münster (105 Min., Lyceum Alpinum Zuoz) bestätigt, Bivio/Beiva (107 Min.) **nicht bestätigt** (öffentliche Auskunft 35 Min. schneller bis zur Haltestelle), deshalb nicht als Rangliste genannt. Modell eher zu langsam als zu schnell (METHODE.md, Validierung). Annahmen: Frist 08:00 (mit 08:30: 21 statt 27 Fraktionen ohne Verbindung); Mittelschulliste = Amt für Höhere Bildung (geprüft).
- **Mit Vorsicht lesen:** Die nächste Mittelschule kann eine private sein; nicht jede Mittelschule führt ein Gymnasium (ABGLEICH.md).

### 2. Primarschule: Meist kurz; in 30 % der Fraktionen reicht der Fussweg
- **Aussage:** Median 8,8 Minuten. In 135 von 445 Fraktionen (30 %) ist der Fussweg zum Primarareal so kurz oder kürzer als jede ÖV-Verbindung (höchstens 45 Min., davon 124 bis 15 Min.). Über 30 Minuten brauchen nur 12 Fraktionen (3 %), bis 08:00 gar nicht erreichbar sind 2 (Braggio, Lü; beide unter 50 Einwohnern).
- **Rechenweg:** `befunde_zahlen.txt`, Abschnitt Primarschule; 135 / 445 = 30,3 %; 12 / 445 = 2,7 %.
- **Prüfstatus:** Rechnung geprüft. Stichprobe: Bivio 35 Min. (nächstes Primar-Areal «Primarschule Surses» in Savognin), Tschlin, Stierva, Tschierv bestätigt. **Hauptgrenze:** Schülerkurse und Gemeindebusse fehlen vermutlich im Fahrplan (nicht prüfbar); die Zeiten können zu lang sein. Das Primar-Areal fehlt in 14 Gemeinden (ABGLEICH.md), die AVS-Liste kennt in Strada einen Standort, den swissNAMES3D nicht hat.

### 3. Spital: Rund jede neunte Fraktion braucht über eine Stunde; manche nächste Spitäler liegen ausserhalb GR
- **Aussage:** Median 27,7 Minuten. 40 von 445 Fraktionen (9 %) brauchen über 60 Minuten, 19 (4 %) erreichen bis 08:00 kein Spital. Bei 27 Fraktionen liegt das nächste Ziel ausserhalb des Kantons (Gemeinden Mesocco, Soazza, Lostallo, Cama, Grono, Roveredo, San Vittore, Buseno, Calanca, Rossa, Santa Maria in Calanca, Castaneda, Maienfeld, Fläsch). Ohne Ziele ausserhalb GR sind es 31 statt 19 Fraktionen ohne Verbindung bis 08:00 (Median 27,5).
- **Rechenweg:** `befunde_zahlen.txt`, Abschnitt Spital (Hauptlauf «alle Ziele» gegen «nur GR»).
- **Prüfstatus:** Rechnung geprüft. Stichprobe: Rueras (72 Min. zum Regionalspital Surselva), Sta. Maria in Calanca (68 Min., EOC San Giovanni Bellinzona), Camischolas bestätigt. **Annahmen:** Spitalliste April 2026 für GR (geprüft); Spitäler ausserhalb GR sind eine Auswahl des Bearbeiters (nicht geprüft); eine Morgenfrist 08:00 ist für ein Spital eine künstliche Setzung; **Notfallstationen nicht belegbar** und nicht markiert. **Entscheid Julian:** Ziele ausserhalb GR mitzählen oder nicht.

### 4. Rückfahrt am Abend: Für einzelne Fraktionen endet der ÖV-Weg vom Ziel früh
- **Aussage:** Von den Fraktionen mit ÖV-Weg zur Mittelschule fährt bei 33 von 410 (8 %) die letzte Verbindung zurück (Ankunft vor 24 Uhr) schon vor 18 Uhr ab Schule; beim Spital 31 von 419 (7 %), bei der Oberstufe 15 von 389 (4 %), bei der Primarschule 13 von 306 (4 %). Median der letzten Abfahrt: 21:38 (Spital) bis 22:07 (Oberstufe).
- **Rechenweg:** Je Fraktion späteste Abfahrt am Areal ab 12:00 mit Ankunft in der Fraktion bis 24:00 (Rückweg für das am Morgen gewählte Ziel); Zählung `befunde_zahlen.txt`, Zeile «Abend».
- **Prüfstatus:** Rechnung geprüft. Stichprobe (25 Rückfahrten stop-zu-stop): Ankunft in 23 von 25 gleich (±2 Min.), aber in 16 von 25 kennt die öffentliche Auskunft eine spätere Rückfahrt (Fusswege); die Modellwerte sind also eher **zu früh**, die genannten Zahlen eher eine **obere Grenze** der Fraktionen mit frühem Ende. Mit 500 m Fusslinks 1–2 Fraktionen weniger je Zielart. Annahmen: Ankunft bis 24:00; Fraktionen, bei denen das Ziel zu Fuss erreichbar ist, sind nicht enthalten. Die Zahlen sagen nichts darüber, wann die Schule endet.

### 5. Innerhalb einer Gemeinde sind die Unterschiede oft grösser als zwischen Gemeinden
- **Aussage:** In 18 der 61 Gemeinden mit mindestens drei Fraktionen unterscheiden sich die Reisezeiten zur Primarschule um mehr als 20 Minuten zwischen der nächsten und der entferntesten Fraktion, in 39 um mehr als 10 Minuten. Grösste Spannweiten: Brusio 4,7–41,0 Min. (7 Fraktionen), Scuol 0,2–32,6 (11), Vaz/Obervaz 2,9–35,0 (5), Lumnezia 2,8–33,6 (17), Sils im Engadin/Segl 5,2–34,8 (6), Valsot 1,8–30,1 (7).
- **Rechenweg:** je Gemeinde Maximum minus Minimum der Primarschul-Reisezeit über deren Fraktionen.
- **Prüfstatus:** Rechnung geprüft. Stichprobe: Surin (33,6 Min.) und Rossa (35,0 Min.) bestätigt; die übrigen Einzelwerte nicht einzeln gegen die API geprüft. Die Maxima stammen teilweise von Weilern unter 50 Einwohnern (z. B. Li Geri in Brusio) und werden deshalb **nicht als Rangliste mit Namen** genannt; die Zahl der Gemeinden (18 von 61) ist unabhängig davon.

## Weitere Zahlen (Kontext)
| | Primarschule | Oberstufe | Mittelschule | Spital |
|---|---|---|---|---|
| Median (Min.) | 8,8 | 15,6 | 40,2 | 27,7 |
| 90. Perzentil (Min.) | 22,4 | 31,9 | 90,3 | 58,0 |
| bis 08:00 nicht erreichbar | 2 | 11 | 27 | 19 |
| über 60 Min. | 0 | 6 | 132 | 40 |
| Ziel ausserhalb GR | 1 | 1 | 31 | 27 |

Quelle und Rechenweg: `data/befunde_zahlen.txt`. Sensitivitäten (strikte Haltestelle, Frist 08:30, anderer Dienstag, Fusslinks 500 m): METHODE.md und `befunde_zahlen.txt`; die Medianwerte ändern sich höchstens um 0,2 Minuten (Ausnahme: strikte Haltestellenregel, bis 2,2 Minuten, und deutlich mehr «nicht erreichbar»).

## Nicht als Befund verwendet
- **Oberstufe Arosa-Tal (Langwies, Peist, St. Peter; 41–52 Min.):** Die öffentliche Auskunft findet spätere Abfahrten (Fussweg vom Bahnhof Chur); der Modellwert ist zu hoch. Nicht genannt.
- **Bivio/Beiva Mittelschule (107 Min.):** nicht bestätigt, siehe oben.
- **Strada (Primarschule 30 Min.):** AVS-Liste kennt einen Primarstandort in Strada, swissNAMES3D nicht. Datenlücke, kein Befund.
