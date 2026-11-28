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

Prüfung: `test/missions.js` (alle 10 Aufträge) und `test/modes.js` (Nebenmodi, Polizei, Werkstatt, Speichern) laufen durch, keine Konsolenfehler.
