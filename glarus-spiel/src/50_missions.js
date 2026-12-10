// ---------- places, story missions and side modes ----------
// All characters and errands are invented. Places are real (OpenStreetMap).
// a fourth entry `true` keeps the point where it is (e.g. out on a frozen lake) instead of snapping it to the nearest road
const Places = Object.fromEntries(Object.entries(TOWN.places).map(([key, [x, y, name, free]]) => [key, { ...(free ? { x, y } : World.snap(x, y)), name }]));

const LOOP = TOWN.loop;

// tod: 0 = noon, .5 = dusk, 1 = night
const STORY = TOWN.jobs ? TOWN.jobs : !TOWN.story ? [] : [
  { title: 'Guten Morgen, Glarus', who: 'Vreni', reward: 100, tod: 0,
    brief: '«Noch eine Woche bis zur Landsgemeinde, und alles bleibt an uns hängen. Du fährst. Mein Kleinwagen steht gleich da vorne – der rote.»',
    done: '«Du findest den Weg. Das ist mehr, als ich erwartet habe.»',
    steps: [
      { k: 'enter', spawn: { type: 'klein', near: 'start', colour: '#c8312b' }, text: 'Steig in Vrenis roten Kleinwagen (E)',
        say: 'Er springt an, wenn man ihm gut zuredet.' },
      { k: 'go', to: 'bahnhof', text: 'Fahr zum Bahnhof Glarus. Folge der gelben Linie.',
        say: 'Gelbe Linie heisst Navi. Im gelben Kreis langsam werden, sonst zählt es nicht.' },
      { k: 'go', to: 'rathaus', text: 'Zurück zum Rathausplatz',
        say: 'Mit Shift gibt es Ziger-Turbo. Aber sag nicht, du hättest das von mir.' },
    ] },
  { title: 'Znüni-Runde', who: 'Vreni', reward: 220, tod: 0, from: TOWN.medienhaus ? 'medienhaus' : undefined,
    brief: '«Drei Säcke Zigerbrüüt, drei Adressen, eine Kaffeepause. Die Reihenfolge ist deine Sache – die Uhr läuft.»',
    done: '«Alle satt. Im Spital wollen sie dich jetzt jeden Tag.»',
    steps: [{ k: 'multi', to: ['bahnhof', 'volksgarten', 'spital'], time: 1.0, text: 'Liefere die Zigerbrüüt aus',
      say: 'Drei Säcke, und wehe, du isst einen selber.' }] },
  { title: 'Die Pastete', who: 'Sepp', reward: 320, tod: .1,
    brief: '«Eine Glarner Pastete für Netstal. Eine einzige. Gut eingepackt, aber wenn du zu oft irgendwo dagegen fährst, ist sie Matsch.»',
    done: '«Kein Krümel verrutscht. Respekt.»',
    steps: [
      { k: 'go', to: 'rathaus', text: 'Hol die Pastete am Rathausplatz' },
      { k: 'go', to: 'netstalBhf', fragile: true, sturdy: 2, time: 1.55, text: 'Bring die Pastete heil zum Bahnhof Netstal',
        say: 'Sanft bremsen, sanft lenken. Die Pastete dankt es dir.' },
    ] },
  { title: 'Besuch von auswärts', who: 'Lea', reward: 340, tod: .2,
    brief: '«Ein Gast aus Zürich will Glarus sehen. Er wird schnell bleich. Fahr zügig, aber sanft.»',
    done: '«Er sagt, er komme wieder. Mit dem Zug.»',
    steps: [
      { k: 'go', to: 'bahnhof', pickup: true, text: 'Hol den Gast am Bahnhof Glarus ab' },
      { k: 'go', to: 'goeldi', fragile: 'Gast', time: 1.4, text: 'Zum Anna Göldi-Museum in Ennenda',
        say: 'Er hält sich schon am Griff fest. Ihr steht noch.' },
      { k: 'go', to: 'kirche', fragile: 'Gast', time: 1.4, drop: true, text: 'Weiter zur Stadtkirche' },
    ] },
  { title: 'Bänke für den Ring', who: 'Köbi', reward: 300, tod: .3,
    brief: '«Ohne Bänke kein Ring. Der Lieferwagen steht beim Feuerwehrdepot. Er bremst wie ein Sonntagsbraten.»',
    done: '«Die Bänke stehen. Fehlen noch ein paar tausend Leute.»',
    steps: [
      { k: 'enter', spawn: { type: 'transporter', near: 'feuerwehr', colour: '#2f5fae' }, text: 'Hol den blauen Lieferwagen beim Feuerwehrdepot' },
      { k: 'go', to: 'zaun', time: 1.45, sameCar: true, text: 'Bring die Bänke auf den Zaunplatz',
        say: 'Nicht driften. Die Bänke sind nur gestapelt.' },
    ] },
  { title: 'Köbis Traktor', who: 'Köbi', reward: 320, tod: .4,
    brief: '«Mein Traktor steht in Riedern und sollte in Netstal sein. Frag nicht. Wiesen sind für ihn kein Hindernis.»',
    done: '«Er läuft noch. Der Traktor auch.»',
    steps: [
      { k: 'enter', spawn: { type: 'traktor', near: 'riedern', colour: '#3c8a3f' }, text: 'Hol den Traktor in Riedern' },
      { k: 'go', to: 'netstal', time: 1.9, sameCar: true, text: 'Tuckere zum Rothausplatz in Netstal',
        say: 'Querfeldein ist erlaubt. Sag ich jetzt einfach.' },
    ] },
  { title: 'Das Stadtrennen', who: 'Lea', reward: 600, tod: .65,
    brief: '«Drei aus Ennenda behaupten, sie seien schneller. Eine Runde, fünf Tore. Der Sportwagen steht am Rathausplatz.»',
    done: '«Ennenda verlangt eine Revanche.»',
    steps: [{ k: 'race', cps: LOOP, rivals: 3, text: 'Gewinne die Runde', say: 'Turbo erst auf der Geraden, nicht vor der Kurve.' }] },
  { title: 'Das falsche Auto', who: 'Cousin Fridli', reward: 450, tod: 1,
    brief: '«Nimm meinen gelben Flitzer, ist alles abgesprochen.» – Abgesprochen hat er es mit niemandem.',
    done: '«Neuer Lack, neues Glück. Wir reden nie mehr darüber.»',
    steps: [
      { k: 'enter', spawn: { type: 'sport', near: 'gemeindehaus', colour: '#e3b419' }, text: 'Hol den gelben Sportwagen am Gemeindehausplatz' },
      { k: 'escape', stars: 2, text: 'Die Polizei sucht diesen Wagen. Häng sie ab – oder fahr in eine Werkstatt.',
        say: 'Ähm. Wegen der Absprache …' },
      { k: 'go', to: 'badi', text: 'Stell den Wagen unauffällig bei der Badi ab',
        say: 'Bei der Badi sucht im Moment garantiert niemand.' },
    ] },
  { title: 'Kalberwurst-Express', who: 'Sepp', reward: 650, tod: 0,
    brief: '«Probeessen in vier Dörfern: Kalberwurst, Kartoffelstock, Dörrzwetschgen. Lauwarm akzeptiert hier niemand.»',
    done: '«Vier Dörfer, viermal Applaus.»',
    steps: [{ k: 'multi', to: ['ennenda', 'spital', 'riedern', 'netstal'], time: 1.05, text: 'Liefere die Kalberwürste warm aus', say: 'Reihenfolge ist deine Sache. Lauwarm ist meine.' }] },
  { title: 'Der Ring wartet', who: 'Vreni', reward: 1500, tod: .15, finale: true,
    brief: '«Landsgemeinde-Sonntag. Um halb zehn geht es los, und das Mikrofon liegt noch in Netstal. Sag nichts. Fahr!»',
    done: '«Das Mikrofon steht. Die Landsgemeinde ist eröffnet – und keiner ahnt, wie knapp es war.»',
    steps: [
      { k: 'go', to: 'netstalBhf', time: 1.15, text: 'Hol das Mikrofon beim Bahnhof Netstal' },
      { k: 'go', to: 'riedern', time: 1.2, text: 'Das Kabel! Liegt in Riedern.',
        say: 'Welches Kabel? DAS Kabel. Riedern. Frag nicht.' },
      { k: 'go', to: 'zaun', time: 1.2, text: 'Jetzt auf den Zaunplatz!',
        say: 'Der Ring füllt sich. Ich halte sie mit Smalltalk hin.' },
    ] },
];
