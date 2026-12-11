# STAND (Nachtauftrag Erreichbarkeits-Atlas GR)

Gestartet: 11.12.2026 22:52 (Europe/Zurich). Übergabe: 12.12.2026 07:00.

## Weckrufe (send_later)
- 02:00 trig_01A4Kjk4ggPmFj7SMnLWqc5y
- 04:00 trig_01PZtATPFtNoJpA83wjizyHP
- 06:15 trig_01YXQwjd6F2i8kuKAhgP2V1s
Welcher gewirkt hat: (folgt)

## Aktueller Schritt
Rechenkern fertig (build/01_places, 01b_targets, 02_gtfs_filter, raptor_lib, 03_compute); läuft ~1 min für alle 423 Fraktionen.
Befund: strikt «nächste Haltestelle» (EXTRA=0) ergibt viele Scheinlücken (Mittelschule: 86 Orte ohne Verbindung); mit +300 m Zusatzhaltestellen 24. Beides berechnen und im Bericht zeigen.
Test-API transport.opendata.ch hat 2027-Daten (Chur–Davos 06:01→07:30, 1 Umst. = identisch zu meiner Rechnung).

## Nächste Schritte
1. Validierung gegen API (>=15 Verbindungen) -> data/validierung.json
2. Offizielle Listen (Schulen, Mittelschulen, Spitäler) recherchieren -> ABGLEICH.md; targets in 01b anpassen
3. Aggregation + Embeds karte.html / suche.html
4. METHODE.md, BEFUNDE.md, DATENQUELLEN.md, KRITIK.md, Screenshots
5. Aufräumen Cache (~/.cache/erreichbarkeit-gr), Memory-Eintrag, Weckrufe löschen

## Offene Probleme
- Morgens-Grenze 08:00 macht Arosa/Chur-Mittelschule «nicht erreichbar» (Sensitivität mit 08:30 rechnen)
- swissNAMES3D: «Berufswahlschule Chur» als ISCED 2; Mittelschule/Spital sind kuratierte Listen (vorläufig)

## Regeln
Nur explizite Pfade unter erreichbarkeit-gr/ committen. Nicht pushen.
