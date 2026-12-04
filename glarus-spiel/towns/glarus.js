// Everything that is specific to Glarus. Coordinates are game metres (x east, y south).
const TOWN = {
  id: 'glarus',
  logo: ['ZIGER', 'KURIER'],
  tagline: 'Glarus, die Woche vor der Landsgemeinde. Du hast einen Führerausweis. Mehr braucht es nicht.',
  saveKey: 'zigerkurier-v1',
  story: true,
  sideModes: true,
  startRide: { at: [1879, 3795], second: 'motorrad' }, // free ride: in front of the Rathaus
  crowds: [],
  // flats for rent (street names come from the map; rent is charged every quarter hour of play)
  homes: [{ rooms: '2½ Zimmer', x: 2750, y: 4450, rent: 120 }, { rooms: '3½ Zimmer', x: 1950, y: 3700, rent: 200 }, { rooms: 'Attika', x: 1000, y: 1250, rent: 320 }],
  offerPlace: 'gemeindehaus',
  medienhaus: [1793, 3678], // newsroom, Rathausgasse 22
  houseSign: 'REDAKTION',
  // side job offered at the newsroom door (all invented)
  sideJob: { title: 'Landsgemeinde-Fotos', who: 'Redaktion Glarus', reward: 250, tod: .3, from: 'medienhaus',
    brief: '«Unser Fotograf steht auf dem Zaunplatz, der Akku vom Laptop ist leer. Hol die Speicherkarte – und fall nicht hin, die Bilder sind fürs Titelblatt.»',
    done: '«Titelbild gerettet. Die Druckerei hat nicht einmal gemerkt, wie knapp es war.»',
    steps: [
      { k: 'go', to: 'zaun', text: 'Hol die Speicherkarte beim Fotografen auf dem Zaunplatz' },
      { k: 'go', to: 'medienhaus', fragile: true, label: 'Speicherkarte', broken: 'Die Speicherkarte ist im Dreck gelandet. Kein Titelbild.', time: 1.3, text: 'Bring die Karte heil in die Redaktion – Redaktionsschluss!' },
    ] },
  finale: { title: 'Die Landsgemeinde ist eröffnet', extra: 'Danach gibt es traditionell Kalberwurst, Kartoffelstock und Dörrzwetschgen.',
    epilogue: ['Ring voll, Mikrofon an', 'Am Montag liegt die Zeitung in der Redaktion an der Rathausgasse: Die Landsgemeinde verlief ohne Zwischenfälle. Dass das Mikrofon erst in letzter Minute aus Netstal kam, steht nirgends. Vreni hat dafür gesorgt.'] },
  towns: ['Glarus', 'Netstal', 'Ennenda', 'Riedern'],
  places: {
    start: [1893, 3812, 'Rathausplatz'], rathaus: [1893, 3812, 'Rathausplatz'], gemeindehaus: [2036, 3839, 'Gemeindehausplatz'],
    bahnhof: [2128, 3790, 'Bahnhof Glarus'], spital: [1642, 3200, 'Kantonsspital'], volksgarten: [2170, 4060, 'Volksgarten'],
    zaun: [1890, 3950, 'Zaunplatz'], kirche: [1712, 3765, 'Stadtkirche'], goeldi: [2437, 4080, 'Anna Göldi-Museum'],
    ennenda: [2790, 4440, 'Ennenda, Dorfstrasse'], netstalBhf: [1248, 1062, 'Bahnhof Netstal'], netstal: [965, 1305, 'Rothausplatz Netstal'],
    medienhaus: [1793, 3678, 'Redaktion, Rathausgasse'], riedern: [640, 2660, 'Riedern'], feuerwehr: [1515, 2665, 'Feuerwehrdepot'], badi: [1884, 3011, 'Badi Glarus'], eisbahn: [1478, 2610, 'Kunsteisbahn'],
  },
  loop: ['rathaus', 'volksgarten', 'bahnhof', 'spital', 'kirche', 'rathaus'],
  police: [1769, 3507],
  racks: [{ x: 1769, y: 3507, n: 8, types: ['velo', 'motorrad', 'velo', 'ebike'] }], // by the police
  extraGarages: [[1950, 3979]],
  landmarks: [['Rathaus', 1857, 3795], ['Stadtkirche', 1693, 3752], ['Bahnhof', 2162, 3778], ['Kunsthaus', 2163, 3926], ['Zaunplatz', 1893, 3962],
    ['Volksgarten', 2196, 4057], ['Kantonsspital', 1652, 3262], ['Anna Göldi-Museum', 2437, 4074], ['Kunsteisbahn', 1478, 2608], ['Badi', 1884, 3011],
    ['Bahnhof Netstal', 1248, 1062], ['Linth', 2283, 3880],
    // added 04.12.2026 (names and positions from OpenStreetMap)
    ['Burgkapelle', 1951, 3392], ['Landesbibliothek', 1829, 3614], ['Gerichtshaus', 1817, 3548],
    ['St. Fridolinskirche', 1663, 3887], ['Bourbaki-Denkmal', 1623, 3848], ['Güterschuppen', 2199, 3921], ['Glarnerhof', 2085, 3814]],
  waterLabels: ['Linth'],
  mapLabels: [['Netstal', 1000, 1250], ['Riedern', 640, 2500], ['Glarus', 1800, 3600], ['Ennenda', 2850, 4520]],
  collect: { name: 'Zigerstöckli', short: 'Stöckli', shape: 'ziger' },
  turbo: 'Ziger-Turbo',
  title: { x: 1880, y: 3830, rx: 230, ry: 320 },
  towers: [[1716.8, 3729.6], [1725.4, 3747.2]],
  ring: { x: 1893, y: 3962 },
  fordable: [],
  edgeMarkers: false,
  tanks: false,
  heightNote: '',
};
