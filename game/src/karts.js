// Saffron Caldera GP — the 12-kart field: colours, names, rival AI.
export const FIELD = [
  { name: 'YOU', body: '#e8323f', trim: '#ffd23f', helmet: '#ffffff' },
  { name: 'Saffron', body: '#ff9f1c', trim: '#7b2d8b', helmet: '#ffe9a8' },
  { name: 'Vega', body: '#7b2ff7', trim: '#00e5ff', helmet: '#e6ccff' },
  { name: 'Mochi', body: '#ff5d8f', trim: '#ffffff', helmet: '#ffe3ee' },
  { name: 'Basil', body: '#1faa59', trim: '#ffe45e', helmet: '#d8ffd8' },
  { name: 'Indigo', body: '#2456d6', trim: '#7be0ff', helmet: '#d6e6ff' },
  { name: 'Copper', body: '#c96a2c', trim: '#2b2b2b', helmet: '#ffd9b0' },
  { name: 'Peony', body: '#e83e9e', trim: '#5ee0c2', helmet: '#ffd6f2' },
  { name: 'Mint', body: '#12b5a5', trim: '#fff3b0', helmet: '#d2fff6' },
  { name: 'Ember', body: '#d63c14', trim: '#ffd23f', helmet: '#ffe0cc' },
  { name: 'Sky', body: '#2ea8e0', trim: '#ff8fab', helmet: '#e0f4ff' },
  { name: 'Plum', body: '#8e2a6b', trim: '#ffd23f', helmet: '#f3d6ff' },
];

export function makeField(trackLength) {
  return FIELD.map((f, i) => ({
    ...f, index: i, isPlayer: i === 0,
    z: -Math.floor(i / 2) * 620 - 300,          // staggered grid behind the line
    x: (i % 2 === 0 ? -0.42 : 0.42),
    speed: 0, lap: 0, finished: false, finishTime: 0, // lap 0 = on the grid, behind the line
    skill: i === 0 ? 1 : 0.90 + ((i * 37) % 13) / 100,   // 0.90..1.02 spread
    lane: (i % 2 === 0 ? -0.42 : 0.42), laneTimer: 2 + i,
    spin: 0, boost: 0, shield: 0, star: 0, drift: 0, driftDir: 0, slip: 0,
    item: null, roulette: 0, wobble: i * 1.7, progress: 0,
  }));
}

// Rival driving: racing line, gentle rubber-banding, occasional item mischief.
export function updateRival(k, dt, player, track, rng) {
  if (k.finished) { k.speed = Math.max(2400, k.speed - 900 * dt); k.z += k.speed * dt; return; }
  const gap = (player.lap - k.lap) * track.length + (player.z - k.z);
  const catchUp = gap > 9000 ? 1.07 : gap < -9000 ? 0.94 : 1;
  let top = 11200 * k.skill * catchUp;
  if (k.spin > 0) { k.spin -= dt; top = 900; }
  if (k.boost > 0) { k.boost -= dt; top = 14800; }
  k.speed += Math.sign(top - k.speed) * Math.min(Math.abs(top - k.speed), 5200 * dt);
  k.laneTimer -= dt;
  if (k.laneTimer <= 0) { k.laneTimer = 2.5 + rng() * 4; k.lane = (rng() * 1.5 - 0.75); }
  k.x += Math.max(-dt * 0.55, Math.min(dt * 0.55, (k.lane - k.x) * dt * 1.4));
  k.z += k.speed * dt;
  k.wobble += dt * (4 + k.speed / 1600);
  if (rng() < dt * 0.012 && k.boost <= 0 && gap > 2500) k.boost = 1.1; // comeback boost
}
