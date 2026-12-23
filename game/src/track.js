// Saffron Caldera GP — circuits: segment road, hills, props, item rows, shortcut.
export const SEG_LEN = 200;
export const ROAD_W = 2300;
export const RUMBLE = 3;

export const CIRCUITS = [
  { id: 'caldera', name: 'SAFFRON CALDERA', sub: 'sunset volcano · lava shortcut',
    sky: ['#2b1055', '#7b2d8b', '#e85d75', '#ffb35c'], sun: '#ffe9a8', sea: '#146b8a', sand: '#f2c078',
    grassA: '#2e9e5b', grassB: '#278a4e', roadA: '#4a4a58', roadB: '#434350', lava: '#ff6a00' },
  { id: 'lagoon', name: 'TURQUOISE LAGOON', sub: 'midday atoll · reef shortcut',
    sky: ['#1d6fb8', '#3fa7d6', '#8fd8e8', '#e8fbff'], sun: '#fffbe8', sea: '#0e7c86', sand: '#f7e3ac',
    grassA: '#35b06a', grassB: '#2c9a5b', roadA: '#55555f', roadB: '#4c4c56', lava: '#00c2a8' },
  { id: 'aurora', name: 'AURORA CALDERA', sub: 'night eruption · aurora shortcut',
    sky: ['#050818', '#12204d', '#1d4d5c', '#3fae8a'], sun: '#eafff2', sea: '#0b2a4a', sand: '#cbb8e8',
    grassA: '#1f6e4a', grassB: '#1a5f40', roadA: '#3c3c4a', roadB: '#353544', lava: '#ff8c1a' },
];

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// One lap of segments. curve bends the road, y lifts it over the caldera rim.
export function buildCircuit(circuitIndex) {
  const rand = mulberry(90210 + circuitIndex * 7717);
  const segs = [];
  const add = (n, curve, hill, kind) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 1 : i / (n - 1);
      segs.push({ curve: curve * Math.sin(t * Math.PI * 0.5 + (kind === 'out' ? 0 : Math.PI * 0.5)) * (kind === 'hold' ? 1 : 1),
        hill, index: segs.length, props: [], boxes: false, shortcut: false, arch: false });
    }
  };
  const road = (enter, hold, leave, curve, hill) => { add(enter, curve, hill, 'in'); add(hold, curve, hill, 'hold'); add(leave, curve, hill, 'out'); };
  road(25, 25, 25, 0, 0);            // start straight past the grandstand
  road(30, 30, 30, 2.2, 14);         // climbing right sweeper
  road(25, 25, 25, -3.4, 26);        // caldera rim left, sea below
  road(20, 20, 20, 4.6, -8);         // hairpin over the lava river
  road(30, 35, 30, -1.8, -22);       // downhill S through the palms
  road(25, 25, 25, 3.2, 10);         // torch-lit right, shortcut ramp outside
  road(20, 25, 20, -4.2, 18);        // final left onto the home straight
  road(18, 18, 18, 0.8, -16);
  // Smooth hills into a continuous profile.
  let y = 0;
  for (const s of segs) { y += s.hill; s.y = y; }
  const lift = y / segs.length;
  segs.forEach((s, i) => { s.y -= lift * i; });
  const total = segs.length;
  const propKinds = ['palm', 'torch', 'rock', 'flower', 'flag', 'pine', 'sign', 'barrel'];
  segs.forEach((s, i) => {
    if (i % 3 === 0) s.props.push({ kind: propKinds[Math.floor(rand() * propKinds.length)], side: -1, off: 1.55 + rand() * 2.4, scale: 0.85 + rand() * 0.7 });
    if (i % 3 === 1) s.props.push({ kind: propKinds[Math.floor(rand() * propKinds.length)], side: 1, off: 1.55 + rand() * 2.4, scale: 0.85 + rand() * 0.7 });
    if (i % 7 === 3) s.props.push({ kind: 'flag', side: i % 14 === 3 ? -1 : 1, off: 1.35, scale: 0.9 });
    if (i % 37 === 10) s.boxes = true;                       // item-box rows
    if (i === 6) s.props.push({ kind: 'grandstand', side: -1, off: 3.4, scale: 1.6 });
    if (i === 14) s.props.push({ kind: 'grandstand', side: 1, off: 3.6, scale: 1.5 });
    if (i % 61 === 30) s.props.push({ kind: 'balloon', side: i % 122 === 30 ? -1 : 1, off: 6 + rand() * 4, scale: 1.1 });
    if (i % 53 === 22) s.props.push({ kind: 'waterfall', side: -1, off: 5.2, scale: 1.4 });
  });
  const shortcutAt = Math.floor(total * 0.68);
  for (let i = 0; i < 10; i++) segs[(shortcutAt + i) % total].shortcut = true;
  segs[shortcutAt].props.push({ kind: 'shortcutSign', side: 1, off: 1.55, scale: 1.15 });
  segs[0].arch = true;
  return { segs, total, length: total * SEG_LEN, shortcutAt, theme: CIRCUITS[circuitIndex] };
}

export function segmentAt(track, z) {
  const i = Math.floor(z / SEG_LEN) % track.total;
  return track.segs[(i + track.total) % track.total];
}
export function wrapZ(track, z) { return ((z % track.length) + track.length) % track.length; }
export function aheadOf(track, a, b) { // signed distance a-b along the lap
  let d = wrapZ(track, a) - wrapZ(track, b);
  if (d > track.length / 2) d -= track.length;
  if (d < -track.length / 2) d += track.length;
  return d;
}
