// ---------- places, story missions and side modes ----------
// All characters and errands are invented. Places are real (OpenStreetMap).
const Places = (() => {
  const at = (x, y, name) => ({ ...World.snap(x, y), name });
  return {
    start: at(1893, 3812, 'Rathausplatz'),
    rathaus: at(1893, 3812, 'Rathausplatz'),
    gemeindehaus: at(2036, 3839, 'Gemeindehausplatz'),
    bahnhof: at(2128, 3790, 'Bahnhof Glarus'),
    spital: at(1642, 3200, 'Kantonsspital'),
    volksgarten: at(2170, 4060, 'Volksgarten'),
    zaun: at(1890, 3950, 'Zaunplatz'),
    kirche: at(1712, 3765, 'Stadtkirche'),
    goeldi: at(2437, 4080, 'Anna Göldi-Museum'),
    ennenda: at(2790, 4440, 'Ennenda, Dorfstrasse'),
    netstalBhf: at(1248, 1062, 'Bahnhof Netstal'),
    netstal: at(965, 1305, 'Rothausplatz Netstal'),
    riedern: at(640, 2660, 'Riedern'),
    feuerwehr: at(1515, 2665, 'Feuerwehrdepot'),
    badi: at(1884, 3011, 'Badi Glarus'),
    eisbahn: at(1478, 2610, 'Kunsteisbahn'),
  };
})();

const LOOP = ['rathaus', 'volksgarten', 'goeldi', 'bahnhof', 'spital', 'kirche', 'rathaus'];

// tod: 0 = noon, .5 = dusk, 1 = night
const STORY = [
  { title: 'Guten Morgen, Glarus', who: 'Vreni', reward: 100, tod: 0,
    brief: '«Noch eine Woche bis zur Landsgemeinde, und alles bleibt an uns hängen. Du fährst. Mein Kleinwagen steht gleich da vorne – der rote.»',
    done: '«Du findest den Weg. Das ist mehr, als ich erwartet habe.»',
    steps: [
      { k: 'enter', spawn: { type: 'klein', near: 'start', colour: '#c8312b' }, text: 'Steig in Vrenis roten Kleinwagen (E)' },
      { k: 'go', to: 'bahnhof', text: 'Fahr zum Bahnhof Glarus. Folge der gelben Linie.' },
      { k: 'go', to: 'rathaus', text: 'Zurück zum Rathausplatz' },
    ] },
  { title: 'Znüni-Runde', who: 'Vreni', reward: 220, tod: 0,
    brief: '«Drei Säcke Zigerbrötli, drei Adressen, eine Kaffeepause. Die Reihenfolge ist deine Sache – die Uhr läuft.»',
    done: '«Alle satt. Im Spital wollen sie dich jetzt jeden Tag.»',
    steps: [{ k: 'multi', to: ['bahnhof', 'volksgarten', 'spital'], time: 1.0, text: 'Liefere die Zigerbrötli aus' }] },
  { title: 'Die Pastete', who: 'Sepp', reward: 320, tod: .1,
    brief: '«Eine Glarner Pastete für Netstal. Eine einzige. Wenn du irgendwo dagegen fährst, ist sie Kompott.»',
    done: '«Kein Krümel verrutscht. Respekt.»',
    steps: [
      { k: 'go', to: 'rathaus', text: 'Hol die Pastete am Rathausplatz' },
      { k: 'go', to: 'netstalBhf', fragile: true, time: 1.35, text: 'Bring die Pastete heil zum Bahnhof Netstal' },
    ] },
  { title: 'Besuch von auswärts', who: 'Lea', reward: 340, tod: .2,
    brief: '«Ein Gast aus Zürich will Glarus sehen. Er wird schnell bleich. Fahr zügig, aber sanft.»',
    done: '«Er sagt, er komme wieder. Mit dem Zug.»',
    steps: [
      { k: 'go', to: 'bahnhof', pickup: true, text: 'Hol den Gast am Bahnhof Glarus ab' },
      { k: 'go', to: 'goeldi', fragile: 'Gast', time: 1.4, text: 'Zum Anna Göldi-Museum in Ennenda' },
      { k: 'go', to: 'kirche', fragile: 'Gast', time: 1.4, drop: true, text: 'Weiter zur Stadtkirche' },
    ] },
  { title: 'Bänke für den Ring', who: 'Köbi', reward: 300, tod: .3,
    brief: '«Ohne Bänke kein Ring. Der Lieferwagen steht beim Feuerwehrdepot. Er bremst wie ein Sonntagsbraten.»',
    done: '«Die Bänke stehen. Fehlen noch ein paar tausend Leute.»',
    steps: [
      { k: 'enter', spawn: { type: 'transporter', near: 'feuerwehr', colour: '#2f5fae' }, text: 'Hol den blauen Lieferwagen beim Feuerwehrdepot' },
      { k: 'go', to: 'zaun', time: 1.45, sameCar: true, text: 'Bring die Bänke auf den Zaunplatz' },
    ] },
  { title: 'Köbis Traktor', who: 'Köbi', reward: 320, tod: .4,
    brief: '«Mein Traktor steht in Riedern und sollte in Netstal sein. Frag nicht. Wiesen sind für ihn kein Hindernis.»',
    done: '«Er läuft noch. Der Traktor auch.»',
    steps: [
      { k: 'enter', spawn: { type: 'traktor', near: 'riedern', colour: '#3c8a3f' }, text: 'Hol den Traktor in Riedern' },
      { k: 'go', to: 'netstal', time: 1.9, sameCar: true, text: 'Tuckere zum Rothausplatz in Netstal' },
    ] },
  { title: 'Das Stadtrennen', who: 'Lea', reward: 600, tod: .65,
    brief: '«Drei aus Ennenda behaupten, sie seien schneller. Eine Runde, sechs Tore. Der Sportwagen steht am Rathausplatz.»',
    done: '«Ennenda verlangt eine Revanche.»',
    steps: [{ k: 'race', cps: LOOP, rivals: 3, text: 'Gewinne die Runde' }] },
  { title: 'Das falsche Auto', who: 'Cousin Fridli', reward: 450, tod: 1,
    brief: '«Nimm meinen gelben Flitzer, ist alles abgesprochen.» – Abgesprochen hat er es mit niemandem.',
    done: '«Neuer Lack, neues Glück. Wir reden nie mehr darüber.»',
    steps: [
      { k: 'enter', spawn: { type: 'sport', near: 'gemeindehaus', colour: '#e3b419' }, text: 'Hol den gelben Sportwagen am Gemeindehausplatz' },
      { k: 'escape', stars: 2, text: 'Die Polizei sucht diesen Wagen. Häng sie ab – oder fahr in eine Werkstatt.' },
      { k: 'go', to: 'badi', text: 'Stell den Wagen unauffällig bei der Badi ab' },
    ] },
  { title: 'Kalberwurst-Express', who: 'Sepp', reward: 650, tod: 0,
    brief: '«Probeessen in vier Dörfern: Kalberwurst, Kartoffelstock, Dörrzwetschgen. Lauwarm akzeptiert hier niemand.»',
    done: '«Vier Dörfer, viermal Applaus.»',
    steps: [{ k: 'multi', to: ['ennenda', 'spital', 'riedern', 'netstal'], time: 1.05, text: 'Liefere die Kalberwürste warm aus' }] },
  { title: 'Der Ring wartet', who: 'Vreni', reward: 1500, tod: .15, finale: true,
    brief: '«Landsgemeinde-Sonntag. Um halb zehn geht es los, und das Mikrofon liegt noch in Netstal. Sag nichts. Fahr!»',
    done: '«Das Mikrofon steht. Die Landsgemeinde ist eröffnet – und keiner ahnt, wie knapp es war.»',
    steps: [
      { k: 'go', to: 'netstalBhf', time: 1.15, text: 'Hol das Mikrofon beim Bahnhof Netstal' },
      { k: 'go', to: 'riedern', time: 1.2, text: 'Das Kabel! Liegt in Riedern.' },
      { k: 'go', to: 'zaun', time: 1.2, text: 'Jetzt auf den Zaunplatz!' },
    ] },
];
