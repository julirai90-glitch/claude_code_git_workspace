// Everything that is specific to St. Moritz (chapter 2 of «Redaktionsschluss»). Coordinates are game metres (x east, y south).
// Winter: snow, and the lake is frozen and drivable. Characters and events are invented; places are real (OpenStreetMap).
const TOWN_SNOW = { resid: '#e6eaee', farm: '#eef1f3', meadow: '#f0f3f5', grass: '#edf1f3', park: '#e8edf0', garden: '#e6ebee', cemetery: '#e1e6e9',
  scrub: '#d3dbdf', forest: '#3d5a45', pitch: '#e5ecef', play: '#e7e2da', rock: '#b6babc', gravel: '#d6d4ce', military: '#d9dcd4' };
const TOWN = {
  id: 'stmoritz',
  logo: ['REDAKTIONS', 'SCHLUSS'],
  longLogo: true,
  startRide: { at: [2059, 1160], second: 'velo' }, // free ride: at the station
  homes: [{ rooms: 'Personalzimmer', x: 1330, y: 2380, rent: 180 }, { rooms: '3½ Zimmer im Dorf', x: 1640, y: 960, rent: 420 }, { rooms: 'Chalet bei Suvretta', x: 260, y: 2450, rent: 1200 }],
  crowds: [{ x: 1640, y: 1090, r: 200, factor: 3 }], // village centre
  tagline: 'Kapitel 2: St. Moritz. Pferderennen auf dem gefrorenen See, und du mittendrin.',
  saveKey: 'stmoritz-v1',
  wallet: 'gr', // shared with Chur
  story: true,
  sideModes: false,
  offerPlace: 'rathaus',
  medienhaus: null,
  finale: { title: 'Die Bilder sind im Zug', extra: 'Knapp zwei Stunden später liegen sie in Chur auf dem Tisch. Die Frontseite steht.', train: true },
  towns: ['St. Moritz'],
  places: {
    start: [2059, 1152, 'Bahnhof'], bahnhof: [2059, 1152, 'Bahnhof'], rathaus: [1659, 1134, 'Rathaus'],
    turm: [1787, 919, 'Schiefer Turm'], kulm: [1820, 990, 'Kulm'], palace: [1744, 1195, "Badrutt's Palace"],
    cresta: [2065, 609, 'Cresta Run'], schulhaus: [1590, 1080, 'Schulhausplatz'], segantini: [1173, 1701, 'Segantini-Museum'],
    ludains: [1509, 2046, 'Eisarena Ludains'], badkirche: [1286, 1852, 'Badkirche'], post: [1376, 2433, 'Post St. Moritz Bad'],
    ovaverva: [1405, 2652, 'Hallenbad Ovaverva'], polizei: [1515, 1124, 'Polizei'],
    see: [2060, 1360, 'Rennplatz auf dem See', true], seeBad: [1640, 1700, 'Seeufer bei Bad', true],
  },
  loop: [],
  police: [1515, 1124],
  extraGarages: [],
  landmarks: [['Schiefer Turm', 1787, 919], ['Kulm', 1820, 990], ["Badrutt's Palace", 1744, 1195], ['Bahnhof', 2141, 1109], ['Rathaus', 1659, 1134],
    ['Segantini-Museum', 1173, 1701], ['Eisarena Ludains', 1509, 2046], ['Cresta Run', 2065, 609], ['Badkirche', 1286, 1852],
    ['Suvretta House', 146, 2570], ['St. Moritzersee', 2150, 1640], ['Inn', 938, 2858]],
  waterLabels: ['St. Moritzersee', 'Inn'],
  mapLabels: [['St. Moritz Dorf', 1650, 980], ['St. Moritz Bad', 1350, 2330], ['St. Moritzersee', 2150, 1700], ['Suvretta', 300, 2450]],
  collect: { name: 'Hufeisen', short: 'Hufeisen', shape: 'hufeisen' },
  turbo: 'Maloja-Turbo',
  radio: ['Muntanella Welle', 'Lej Chill', 'Schnee-Express'], // invented stations
  title: { x: 1950, y: 1350, rx: 320, ry: 230 },
  towers: null,
  ring: null,
  fordable: [],
  edgeMarkers: true,
  tanks: false,
  heightNote: 'Gelände: Höhendaten von swisstopo.',
  winter: true,
  palette: TOWN_SNOW,
  ground: '#edf1f4',
  ice: [[2100, 1520]], // St. Moritzersee, frozen
  // Train back to Chur: IR 38, St. Moritz ab xx.05 (Gleis 1), Chur an xx.02 (transport.opendata.ch, checked 10.12.2026).
  train: {
    to: 'Chur', href: '../chur-spiel/', place: 'bahnhof', unlock: 0, line: 'IR 38', platform: '1', minute: 5, minutes: 117, reverse: true,
    via: 'Samedan, den Albulatunnel, Bergün und Filisur',
    captions: [[0, '<b>{line}</b> · St. Moritz ab {dep}, Gleis {platform}'], [2.5, 'Celerina · Samedan'], [4, 'Albulatunnel'], [6.5, 'Preda · Bergün'],
      [9.5, 'Filisur · Landwasserviadukt'], [15, 'Tiefencastel · Thusis · Reichenau-Tamins'], [18.5, '<b>Chur an {arr}</b>']],
    arrival: ['Willkommen in St. Moritz', 'Der Bahnhof liegt unten am See, das Dorf oben am Hang. Es ist kalt, und das Eis trägt. Die Nacht verbringst du im Personalzimmer, morgen früh geht es los.'],
    morning: true, // the first story job starts the next morning
  },
};

// The story: the White Turf weekend. Characters and events are invented.
TOWN.jobs = [
  { title: 'Schief, aber gerade', who: 'Corina', reward: 220, tod: .2, from: 'bahnhof',
    brief: '«Guten Morgen und willkommen im Engadin. Ich bin Corina, ich mache die Bilder. Erstes Motiv: der Schiefe Turm. Fotografier ihn so, dass er schief aussieht und nicht du.»',
    done: '«Der Turm schief, der Horizont gerade. Du darfst bleiben.»',
    steps: [
      { k: 'go', to: 'turm', time: 1.7, text: 'Hinauf ins Dorf, zum Schiefen Turm', say: 'Das Dorf liegt oben. Alles hier liegt oben.' },
      { k: 'photo', to: 'turm', text: 'Stillhalten bis zum Klick' },
    ] },
  { title: 'Aufs Eis', who: 'Corina', reward: 320, tod: .1, from: 'bahnhof',
    brief: '«Die Kamerakisten müssen zur Rennbahn auf dem See. Der Lieferwagen steht beim Bahnhof. Merke: Auf dem Eis bremst nichts so, wie du denkst.»',
    done: '«Alle Objektive heil. Du fährst auf Eis besser als ich auf Schnee.»',
    steps: [
      { k: 'enter', spawn: { type: 'transporter', near: 'bahnhof', colour: '#2f5fae' }, text: 'Steig in den blauen Lieferwagen beim Bahnhof (E)' },
      { k: 'go', to: 'see', fragile: 'Kameras', label: 'Kameras', broken: 'Es hat gescheppert. Die Kameras sind hinüber.', time: 1.6,
        text: 'Bring die Kameras zur Rennbahn auf dem See', say: 'Früh bremsen, sanft lenken. Das Eis verzeiht nichts.' },
    ] },
  { title: 'Dorf und Bad', who: 'Corina', reward: 300, tod: .3, from: 'rathaus',
    brief: '«Eine Geschichte hat in St. Moritz zwei Etagen: oben das Dorf, unten Bad. Hol dir eine Stimme von oben und eine von unten.»',
    done: '«Oben reden sie über die Pferde, unten über den Verkehr. Beides kommt in den Text.»',
    steps: [{ k: 'multi', to: ['kulm', 'badkirche'], time: 1.35, text: 'Triff beide Auskunftspersonen',
      notes: ['«Die Pferde? Die schönsten Tage im Jahr. Schreiben Sie das.»', '«Schön ist es schon. Nur parkieren kann man dieses Wochenende nirgends.»'] }] },
  { title: 'Kopfvoran', who: 'Men', reward: 380, tod: .45, from: 'schulhaus',
    brief: '«Ich bin Men, Fotograf. Beim Cresta Run fahren sie kopfvoran durch den Eiskanal. Ich brauche das letzte Licht. Fahr mich hin, schnell.»',
    done: '«Das Licht war genau eine Minute lang perfekt. Wir waren da.»',
    steps: [
      { k: 'go', to: 'schulhaus', pickup: true, text: 'Hol Men beim Schulhausplatz ab' },
      { k: 'go', to: 'cresta', time: 1.25, drop: true, text: 'Bring Men zum Cresta Run', say: 'Links, rechts, egal. Hauptsache vor Sonnenuntergang.' },
      { k: 'photo', to: 'cresta', text: 'Halte still, Men fotografiert' },
    ] },
  { title: 'Durchs Eis?', who: 'Gian', reward: 360, tod: .6, from: 'rathaus',
    brief: '«Gian aus Chur am Telefon: Im Netz heisst es, ein Pferd sei durchs Eis gebrochen. Prüf das an drei Stellen, bevor wir auch nur ein Wort schreiben.»',
    done: '«Kein Pferd im Wasser. Wir schreiben: Gerücht falsch. Auch das ist eine Nachricht.»',
    steps: [{ k: 'multi', to: ['see', 'ludains', 'polizei'], time: 1.3, text: 'Prüfe das Gerücht an drei Stellen',
      notes: ['«Alle Pferde im Stall. Ich habe sie gerade gezählt.»', '«Bei uns ist nur das Eis in der Halle. Und das ist ganz.»', '«Keine Meldung. Wir hätten es als Erste gewusst.»'] }] },
  { title: 'Die Speicherkarte', who: 'Corina', reward: 1500, tod: 1, from: 'seeBad', finale: true,
    brief: '«Die Speicherkarte mit allen Bildern muss mit dem nächsten Zug nach Chur, und du fährst mit. Sonst gibt es morgen keine Frontseite. Das Motorrad steht hier. Los!»',
    done: '«Gerade noch. Ladina hat geschrieben: ‹Gute Bilder. Gute Arbeit.› Steig ein, der Zug wartet nicht.»',
    steps: [
      { k: 'enter', spawn: { type: 'motorrad', near: 'seeBad', colour: '#c8312b' }, text: 'Nimm das Motorrad am Seeufer' },
      { k: 'go', to: 'bahnhof', time: 1.15, onFoot: true, catchTrain: true, text: 'Zum Bahnhof!', say: 'Über das Eis ist kürzer. Und rutschiger.' },
    ] },
];
