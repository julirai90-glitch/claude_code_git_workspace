// Everything that is specific to Hombrechtikon. Coordinates are game metres (x east, y south).
// Free ride only for now: no story, no side modes.
const TOWN = {
  id: 'hombrechtikon',
  logo: ['HOMBI', 'FAHRT'],
  tagline: 'Hombrechtikon, Feldbach und der Lützelsee. Freie Fahrt, so weit die Karte reicht.',
  saveKey: 'hombifahrt-v1',
  story: false,
  sideModes: false,
  startRide: { at: [2110, 2195], second: 'velo' }, // free ride: at the post office in the village centre
  crowds: [{ x: 1950, y: 2280, r: 220, factor: 1.6 }],
  homes: [{ rooms: '2½ Zimmer', x: 2300, y: 2450, rent: 160 }, { rooms: '4½ Zimmer', x: 3300, y: 3550, rent: 260 }, { rooms: 'Haus am Lützelsee', x: 2100, y: 1650, rent: 380 }],
  offerPlace: 'rathaus',
  medienhaus: null,
  finale: null,
  towns: ['Hombrechtikon', 'Feldbach', 'Uerikon', 'Wolfhausen'],
  places: {
    start: [2110, 2195, 'Post Hombrechtikon'], rathaus: [1856, 2397, 'Gemeindehaus'], post: [2123, 2205, 'Post'],
    kirche: [1662, 2115, 'Reformierte Kirche'], feldbach: [3103, 3648, 'Bahnhof Feldbach'], uerikon: [803, 4012, 'Bahnhof Uerikon'],
    luetzelsee: [2348, 1544, 'Badi Lützelsee'], feuerwehr: [1957, 2525, 'Feuerwehr'],
  },
  loop: ['rathaus', 'post', 'kirche', 'rathaus'],
  police: [1856, 2397], // no police post in the map data: arrests end at the Gemeindehaus (game simplification)
  extraGarages: [],
  landmarks: [['Gemeindehaus', 1856, 2397], ['Reformierte Kirche', 1662, 2115], ['Kath. Kirche St. Niklaus', 2238, 2105], ['Post', 2123, 2205],
    ['Bahnhof Feldbach', 3103, 3648], ['Bahnhof Uerikon', 803, 4012], ['Lützelsee', 2425, 1334], ['Zürichsee', 2425, 4065]],
  waterLabels: ['Zürichsee', 'Lützelsee'],
  mapLabels: [['Hombrechtikon', 2000, 2050], ['Feldbach', 3250, 3500], ['Lützelsee', 2400, 1250], ['Uerikon', 900, 3900]],
  collect: { name: 'Öpfelchüechli', short: 'Chüechli', shape: 'torte' },
  turbo: 'Seebueb-Turbo',
  radio: ['Feldbacher Welle', 'Seestrasse Nachtfahrt', 'Lützelsee Chill'], // invented stations
  title: { x: 2000, y: 2250, rx: 300, ry: 260 },
  towers: null,
  ring: null,
  fordable: [],
  edgeMarkers: true,
  tanks: false,
  heightNote: 'Gelände: Höhendaten von swisstopo.',
};
