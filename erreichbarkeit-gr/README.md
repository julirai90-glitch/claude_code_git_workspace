# Erreichbarkeits-Atlas Graubünden – Einstieg für neue Sessions

## Stand (12.12.2026)
- Nachtauftrag 11./12.12.2026 abgeschlossen, **lokal committet, nicht gepusht** (Branch gh-pages, öffentliches Repo; vor Push Julian fragen, nur explizite Pfade stagen).
- 401 Fraktionen, 4 Ziele (Primar, Oberstufe, Mittelschule, Spital), Morgen hin und letzte Rückfahrt abends, Fahrplan 2027 (Dienstag 19.1.2027). Alle Befunde = Modellrechnung, **zu verifizieren**.
- Übergabe mit Entscheidungsliste: `GUTEN-MORGEN.md`. Befunde mit Rechenweg/Prüfstatus: `BEFUNDE.md`.

## Dateien
| Datei | Inhalt |
|---|---|
| `karte.html`, `suche.html`, `erreichbarkeit.json` | CMS-Embeds (allein im iframe lauffähig) und Daten |
| `METHODE.md` | Setzungen, Algorithmus, Validierung, Reproduktion (Abschnitt 11) |
| `BEFUNDE.md`, `KRITIK.md`, `STAND.md` | Befunde, drei Kritikrunden, Arbeitsstand |
| `ABGLEICH.md`, `DATENQUELLEN.md` | Abgleich swissNAMES3D vs. offizielle Listen; Quellenkatalog |
| `build/` | Pipeline 01–07 (Fraktionen, Ziele, GTFS-Filter, RAPTOR, Validierung, Build, Analyse) |
| `data/` | Zwischenergebnisse, Validierungen (Rohdaten/GTFS-Cache wurden gelöscht) |
| `tests/` | Playwright-Prüfungen (`shot.js`, `devices.js`; Aufruf mit `NODE_PATH=/tmp/node_modules`) |

## Fallen
- swissNAMES3D: eine Zeile je Namensvariante → nach Objekt-ID zusammenfassen (445 Zeilen = 401 Orte).
- Gebietsfilter nie über die Ost-Koordinate einschränken (Surselva fehlte).
- Strikt nächste Haltestelle erzeugt Scheinlücken; Hauptlauf nutzt +300 m (Abweichung vom Auftrag, Julian entscheidet).
- Git: Julians lokale Änderungen im Repo; Commits nur mit Pfadangabe (`git commit -m … -- erreichbarkeit-gr/…`).

## Offene Punkte
1. Julian: Ziele ausserhalb GR, Zugangsradius, Schülerkurse-Hinweis, Frist 08:00 (Spital) entscheiden.
2. Claude/Dritte: Schülerkurse erfragen; Notfallstationen belegen; Farbenblind-Prüfung; Test im CMS und auf echten Geräten.
3. Ursache der Abweichungen in 5 Morgen- und 3 Abend-Stichproben klären (METHODE.md, Abschnitt 10).
