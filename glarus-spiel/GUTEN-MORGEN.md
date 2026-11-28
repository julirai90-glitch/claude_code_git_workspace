# Guten Morgen

## Was gebaut wurde

**Zigerkurier**, ein Fahrspiel aus der Vogelperspektive auf dem echten Stadtplan von Glarus, Ennenda, Netstal und Riedern
(OpenStreetMap: rund 8100 Gebäude, 3900 Adressen, Linth, Bahnlinie): zu Fuss gehen, jedes Auto nehmen, durch den Verkehr
fahren, vor der Polizei fliehen, driften und mit dem «Ziger-Turbo» beschleunigen. Die Geschichte führt in zehn Aufträgen
zur Landsgemeinde; dazu kommen Freie Fahrt mit 20 versteckten Zigerstöckli, Kurierschicht, Zeitfahren mit Geist und
«Strassenkunde». Es ist eine einzige Datei ohne Server und läuft mit Tastatur, Gamepad oder auf dem Handy.

## Starten / verwenden / einsetzen / verkaufen

**Spielen:** `glarus-spiel/index.html` im Browser öffnen (Doppelklick genügt). Vom Server auf den eigenen Rechner:

```sh
scp julian@<serveradresse>:claude_code_git_workspace/glarus-spiel/index.html .
```

Nach «Los geht's»: Pfeile oder WASD fahren, E ein/aus, Leertaste Drift, Shift Turbo, M Karte.

**Aufs Handy** braucht es eine Webadresse; eine Datei aus Drive oder dem Mailanhang führt auf dem Handy meist kein Spiel aus.
Dafür müsste gepusht werden (Ihr Entscheid, siehe unten).

**Einsatzideen (Vorschlag, nicht entschieden):**
- Online-Beitrag zur Landsgemeinde 2027 bei der «Südostschweiz», eingebettet als iframe (das CMS entfernt Skripte).
- «Strassenkunde» als kleines Ortskunde-Spiel für Schulen oder Neuzuzüger.
- Andere Orte: Kartenausschnitt in `build/` ändern, Aufträge neu schreiben. Für Chur wäre das der Hauptaufwand, nicht die Technik.

**Vor einer Veröffentlichung redaktionell entscheiden:**
- Im Spiel werden Autos weggenommen und Fussgänger umgestossen (sie stehen wieder auf, niemand wird verletzt).
- Kurierschicht und Strassenkunde nennen echte Wohnadressen aus OpenStreetMap als Ziele.
- Bei einer Verhaftung landet man beim echten Polizeiposten.
- Das Spiel duzt die Spielenden.

## Screenshots

| Datei | Inhalt |
|---|---|
| `screenshots/1-titel.jpg` | Titelbild mit Rundflug |
| `screenshots/2-auftrag.jpg` | Auftrag mit Navi-Linie und Funkspruch |
| `screenshots/3-nacht-fahndung.jpg` | Nacht, Fahndung |
| `screenshots/4-zaunplatz-ring.jpg` | Bänke für den Ring auf dem Zaunplatz |
| `screenshots/5-stadtkirche.jpg` | Stadtkirche |
| `screenshots/6-karte.jpg` | Grosse Karte |
| `screenshots/7-handy.jpg` | Handy-Ansicht |

## Was gut funktioniert, was nicht, was als Nächstes

**Gut (automatisch geprüft, `sh test/run.sh`, letzter Lauf vollständig bestanden):**
- Alle zehn Aufträge sind durchspielbar, die Nebenmodi, Polizei, Werkstatt, Wrack und Speichern funktionieren.
- 40 Fahrten zu zufälligen Adressen ohne Hänger. Am Ende der Prüfungen 4–7 % stehende Verkehrsproben (vorher bis 29 %).
- Linth und Kartenrand halten Autos auf; in 125 Aufprall-Versuchen landete keines in einem Haus.
- 60 Bilder pro Sekunde im Testbrowser am Desktop.
- Unabhängiger Abgleich mit swisstopo: 59 von 60 Zufallsadressen gefunden, Abweichung Median 5,0 m, Maximum 13,8 m.
  Nachprüfen: `python3 build/check_addresses.py 60`.

**Schwächen:**
- **Fahrgefühl und Schwierigkeit hat noch kein Mensch geprüft.** Der Testfahrer fährt «wie auf Schienen». Zeitlimiten,
  Rennen und Fluchtauftrag können zu leicht oder zu schwer sein.
- Der Fluchtauftrag hängt vom Zufall ab: Den einfachen Testfahrer erwischt die Polizei manchmal.
- Gebäude sehen sich ähnlich; nur die Stadtkirche hat eine eigene Form. Kein Rathaus, kein Glärnisch, keine Höhen.
- In engen Gassen wirken Wände manchmal durchlässig (absichtlicher Fahrkorridor, damit nichts stecken bleibt).
- Auf schwachen Handys kann es beim Nachladen der Karte kurz ruckeln.

**Als Nächstes:**
1. Zehn Minuten selber spielen und melden, was sich falsch anfühlt (Lenkung, Tempo, Zeitlimiten).
2. Wahrzeichen zeichnen (Rathaus, Bahnhof, Hänggiturm).
3. Bestenliste für die Stadtrunde (braucht einen Server).

## Annahmen

- **Annahme:** «Wie das alte GTA» meint die Ansicht von oben mit Autos zum Nehmen. Name, Figuren, Grafik, Töne und
  Aufträge sind eigenständig; nichts ist aus einem bestehenden Spiel nachgebaut.
- **Annahme:** «Glarus» umfasst auch Ennenda, Netstal und Riedern, nicht aber Klöntal oder andere Gemeinden.
- **Annahme:** Sprache im Spiel ist Schweizer Hochdeutsch mit wenigen Dialektwörtern; geduzt wird im Spielton.
- **Geschätzt:** Gebäudehöhen (wo OSM nichts angibt), Fahrbahnbreiten, Lage und Form des Rings, Turmhöhe der Kirche.
- **Zu verifizieren:** Die Angaben zu Landsgemeinde und Stadtkirche stammen aus Suchtreffern, nicht aus vollständig
  gelesenen Originalquellen (Links in `README.md`). Alle Texte sind KI-generiert.

## Tatsächliche Arbeitszeit und Unterbrüche

Start am 28.11. gegen 23:22, Übergabe am 29.11. gegen 00:55 Uhr (Europe/Zurich; Git zeigt die Zeiten in UTC, also eine
Stunde früher). Erster Commit 23:24. **Kein Unterbruch.** Kein Weckruf hat gewirkt oder wurde gebraucht; alle drei
habe ich vor ihrem Termin gelöscht.

## Nicht getestet

- Echte Geräte: weder ein richtiges Handy noch Safari, Firefox oder Edge (nur Chromium mit emuliertem iPhone 13 und Pixel 7).
- Wischen und Daumensteuerung in echt; emuliert sind nur Touch-Ereignisse.
- **Ton:** läuft ohne Fehlermeldung, aber niemand hat ihn gehört (Motor, Sirene, drei Radiosender).
- Gamepad.
- Spieldauer und Spielspass.

## Veröffentlichungsstatus

**Nicht gepusht, nichts veröffentlicht, nichts versendet.** Der Versuch, Ihnen Spiel und Bilder direkt in dieser
Sitzung zu schicken, ist gescheitert («this session is not on a project thread»). Alle Commits liegen lokal auf `gh-pages` im Klon `~/claude_code_git_workspace`
(`git log --oneline origin/gh-pages..HEAD`).

Achtung: Der Klon liegt auch hinter dem Remote zurück (dort sind neue `verkehr`-Archivcommits), und Sie haben
uncommittete Änderungen in `.gitignore` und `EMBEDS.md`. Falls Sie veröffentlichen wollen:

```sh
cd ~/claude_code_git_workspace
git fetch origin && git log --oneline HEAD..origin/gh-pages   # was ist neu?
git pull --rebase --autostash && git push origin gh-pages
```

**Annahme:** GitHub Pages liefert den Branch `gh-pages` aus; dann läge das Spiel unter
`https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-spiel/`. Das Repo ist öffentlich.
