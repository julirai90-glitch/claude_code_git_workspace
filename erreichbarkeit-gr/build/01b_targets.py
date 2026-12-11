#!/usr/bin/env python3
"""Step 1b: assign the swissNAMES3D areas to the four target types.

Usage: python3 -I build/01b_targets.py
primar = ISCED 1, ober = ISCED 2 (both taken as labelled in swissNAMES3D),
mittel / spital = curated name lists (swissNAMES3D labels vocational schools as ISCED 3 too and
lists psychiatric / rehab clinics as 'Spitalareal'). The lists and their sources are documented in
ABGLEICH.md. Writes data/targets.json."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
raw = json.load(open(ROOT / "data/places_raw.json"))["ziele"]

MITTEL = {  # exact swissNAMES3D names (Gymnasium / Fachmittelschule / Handelsmittelschule)
    "Academia Engiadina, Mittelschule", "Bildungszentrum Surselva, Fachmittelschule",
    "Bildungszentrum Surselva, Handelsmittelschule", "Bündner Kantonsschule Chur",
    "Bündner Kantonsschule Chur, Fachmittelschule", "Bündner Kantonsschule Chur, Gymnasium",
    "Bündner Kantonsschule Chur, Handelsmittelschule", "Evangelische Mittelschule Schiers EMS",
    "Gymnasium Kloster Disentis", "Hochalpines Institut Ftan HIF", "Lyceum Alpinum Zuoz",
    "Schweizerische Alpine Mittelschule Davos SAMD", "Sport-Gymnasium Davos, Gymnasium",
    "Sport-Gymnasium Davos, Handelsmittelschule",
    # outside Graubuenden
    "Kantonsschule Sargans, Gymnasium", "Kantonsschule Sargans, Fachmittelschule",
    "Kantonsschule Sargans, Wirtschaftsmittelschule", "Kantonsschule Glarus", "Kantonale Mittelschule Uri",
    "Liechtensteinisches Gymnasium LG", "Liceo cantonale di Bellinzona", "Scuola cantonale di commercio Bellinzona SCC",
}
PRIVAT = {  # the eight schools the Amt fuer Hoehere Bildung lists as private Mittelschulen (everything except the Kantonsschule)
    "Academia Engiadina, Mittelschule", "Evangelische Mittelschule Schiers EMS", "Gymnasium Kloster Disentis",
    "Bildungszentrum Surselva, Fachmittelschule", "Bildungszentrum Surselva, Handelsmittelschule", "Hochalpines Institut Ftan HIF",
    "Lyceum Alpinum Zuoz", "Schweizerische Alpine Mittelschule Davos SAMD", "Sport-Gymnasium Davos, Gymnasium",
    "Sport-Gymnasium Davos, Handelsmittelschule"}
# special-needs, boarding, bridge-year and private alternative schools: not part of the regular public Volksschule list of the AVS
EXCLUDE = ("Stiftung Gott hilft", "Schulinternat", "Karlihof", "Bergschule Avrona", "Rudolf Steiner", "Schweizerische Alpine Mittelschule",
           "Schule St. Catharina", "Bildungszentrum Palottis", "Jugendstation", "Neue Tageschule", "Brückenangebote",
           "Berufsvorbereitungsjahr", "Berufswahlschule", "Hochalpines Institut", "Academia Engiadina, Bildungs")
SPITAL = {  # acute / basic-care hospitals (see ABGLEICH.md)
    "Kantonsspital Graubünden Hauptstandort (KSH)", "Spital Davos", "Spital Oberengadin",
    "Ospidal d'Engiadina Bassa Scuol", "Regionalspital Surselva Ilanz", "Spital Thusis", "Spital Schiers",
    "Ospedale San Sisto Poschiavo", "Center da sandà Val Müstair", "Centro Sanitario Bregaglia",
    "Gesundheitszentrum Savognin",
    # outside Graubuenden
    "Kantonsspital Glarus", "Kantonsspital Uri", "Spital Grabs", "Spitalregion Rheintal Werdenberg Sarganserland, Spital Walenstadt",
    "Liechtensteinisches Landesspital Vaduz", "EOC, Ospedale Regionale di Bellinzona, San Giovanni",
    "EOC, Ospedale Regionale di Bellinzona, Faido", "EOC, Ospedale Regionale di Bellinzona, Sede Acquarossa",
}
out = {"primar": [], "ober": [], "mittel": [], "spital": []}
for z in raw:
    art = z["art"]
    t = None
    if art.startswith("Schul"):
        if any(x in z["name"] for x in EXCLUDE): t = None
        elif z["isced"] == "ISCED 1": t = "primar"
        elif z["isced"] == "ISCED 2": t = "ober"
        if z["name"] in MITTEL: t = "mittel"
    elif art.startswith("Spital") and z["name"] in SPITAL:
        t = "spital"
    if t:
        z = dict(z, privat=z["name"] in PRIVAT if t == "mittel" else False)
        out[t].append(z)
json.dump(out, open(ROOT / "data/targets.json", "w"), ensure_ascii=False)
for k, v in out.items():
    print(k, len(v), "in GR:", sum(1 for x in v if x["in_gr"]))
