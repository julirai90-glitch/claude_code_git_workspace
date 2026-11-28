# Kritikrunden

## Runde 1 (28.11. 23:52) – erste spielbare Fassung

| # | Schwäche | Behoben durch |
|---|---|---|
| 1 | Gebäude über Strassen (Durchfahrten) sperrten Wege, Missionen unlösbar | Wände entlang durchführender Strassen sind passierbar, Dach wird durchsichtig |
| 2 | Navi sprang bei mehreren Zielen hin und her | Ein Ziel wird nach Strassendistanz gewählt und behalten |
| 3 | Navi-Linie schnitt Kurven ab, Routen starteten am falschen Knoten | Route beginnt am Strassenstück unter dem Auto |
| 4 | Polizei hielt 7 m vor dem Spieler an und konnte nie verhaften | Sie fährt jetzt bis auf Griffweite heran |
| 5 | Stadtrennen 4,1 km, Gegner über 3 Minuten unterwegs | Runde auf 2,8 km gekürzt, Gegner etwas langsamer |
| 6 | Wenig Spielreiz ausser Fahren | Ziger-Turbo, gefüllt durch Drifts und knappes Überholen, mit Kombo bis ×5 |
| 7 | Orientierung: keine Ortsnamen, Ziele auf der Karte unbeschriftet | Beschriftete Orientierungspunkte und Ziele |
| 8 | Freie Fahrt ohne Einstieg in die Geschichte | Orange Auftragsmarke am Gemeindehausplatz |
| 9 | Scheinwerfer als harte helle Dreiecke | Kürzere, weiche Kegel |
| 10 | Zeit und Auftragstext blieben nach Neustart stehen | HUD wird beim Zurücksetzen geleert |

Ausserdem: Wracks explodieren mit Druckwelle (ohne Verletzte), Bänke-Ring auf dem Zaunplatz, parkierte Autos weiter vom Fahrstreifen.

Prüfung: `test/missions.js` (alle 10 Aufträge) lief durch, keine Konsolenfehler. **Berichtigung:** Hier stand zuerst, auch `test/modes.js` laufe durch; der letzte Lauf hatte zwei Fehlschläge (Kurierschicht, Verhaftung). Behoben in Runde 2.

## Runde 2 (29.11. 00:24) – Fahrbarkeit, Handy, Spielgefühl

| # | Schwäche | Behoben durch |
|---|---|---|
| 1 | Autos blieben beim Streifen einer Wand «kleben» | Reibung richtet sich nach der Wucht des Aufpralls |
| 2 | Wände ragten in Strassen, Autos gerieten in Häuser | Garantierter Fahrkorridor auf Strassen, Sicherung gegen Eindringen in Gebäude |
| 3 | Polizei schnitt Kurven und blieb in engen Gassen hängen | Engeres Abfahren der Route, nach Festfahren vorsichtiger Modus |
| 4 | Stau beim Bahnhof (29 % der Verkehrsproben im Stillstand) | Verkehr meidet Sackgassen und löst Blockaden auf (4–7 %) |
| 5 | Flucht gelang durch blosses Stehenbleiben | Abhängen zählt nur richtig, wer sich vom letzten Sichtungsort entfernt |
| 6 | Querformat: Radar überdeckte den Einsteigen-Knopf | Radar oben links, Titelmenü kompakter |
| 7 | «Echter Stadtplan» war beim Fahren nicht lesbar | Strassennamen auf den Strassen |
| 8 | Figuren existierten nur im Auftragstext | Kurze Funksprüche während der Fahrt |
| 9 | Zu schnell durchs Ziel: nichts passiert, ohne Erklärung | Hinweis «Bremsen!», Funkenkranz beim Erfolg |
| 10 | Erstspieler kannten die Tasten nicht; Spielstand nicht löschbar | Tastenhinweis beim ersten Auftrag, «Spielstand löschen» |

Ausserdem: schwerere Fahrzeuge bremsen länger, Drifts behalten mehr Tempo, Glarner Fahnen am Ring.

Prüfung: `missions.js` und `modes.js` je zweimal fehlerfrei, `mobile.js` (iPhone 13 hoch/quer, Pixel 7) bestanden, `sweep.js`: 47–60 Fahrten zu zufälligen Adressen mit 1–2 Hängern.
