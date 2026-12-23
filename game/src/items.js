// Saffron Caldera GP — comeback items: roulette, firing, hits that spin once.
export const ITEMS = [
  { id: 'chili', name: 'TURBO CHILI', hint: 'SPACE = rocket boost', color: '#e8323f' },
  { id: 'coconut', name: 'COCONUT BOMB', hint: 'SPACE = lob it at the kart ahead', color: '#8a5a2b' },
  { id: 'bubble', name: 'BUBBLE SHIELD', hint: 'SPACE = shield bubble', color: '#4dc9ff' },
  { id: 'peel', name: 'BANANA PEEL', hint: 'SPACE = drop it behind you', color: '#ffd23f' },
  { id: 'starfruit', name: 'STARFRUIT', hint: 'SPACE = star power, untouchable', color: '#ffb703' },
  { id: 'magnet', name: 'MAGNET', hint: 'SPACE = reel in the kart ahead', color: '#c77dff' },
];

// Worse position, better item: the comeback table every kart racer needs.
export function rollItem(position, rng) {
  const pool = position <= 2 ? [0, 2, 3, 3]
    : position <= 5 ? [0, 1, 2, 3, 5]
    : position <= 8 ? [0, 1, 4, 5, 1]
    : [4, 0, 1, 5, 4];
  return ITEMS[pool[Math.floor(rng() * pool.length)]];
}

export function fireItem(player, field, track, drops, say) {
  const item = player.item; if (!item) return false;
  player.item = null;
  const ahead = field.filter(k => !k.isPlayer && !k.finished)
    .map(k => ({ k, d: (k.lap - player.lap) * track.length + (k.z - player.z) }))
    .filter(o => o.d > 0).sort((a, b) => a.d - b.d)[0];
  if (item.id === 'chili') { player.boost = Math.max(player.boost, 1.6); say('TURBO CHILI!'); }
  else if (item.id === 'bubble') { player.shield = 9; say('BUBBLE SHIELD UP'); }
  else if (item.id === 'starfruit') { player.star = 6; player.boost = Math.max(player.boost, 3.2); say('STARFRUIT POWER!'); }
  else if (item.id === 'peel') { drops.push({ z: player.z - 500, x: player.x, lap: player.lap, kind: 'peel' }); say('PEEL DROPPED'); }
  else if (item.id === 'coconut' && ahead) { hitKart(ahead.k, say, 'COCONUT HIT ' + ahead.k.name + '!'); }
  else if (item.id === 'magnet' && ahead) { player.boost = Math.max(player.boost, 2.0); ahead.k.speed *= 0.72; say('MAGNET REELS IN ' + ahead.k.name + '!'); }
  else say(item.name + ' FIZZLES — nobody ahead');
  return true;
}

export function hitKart(k, say, msg) {
  if (k.star > 0) { say(k.name + ' IS UNTOUCHABLE!'); return; }
  if (k.shield > 0) { k.shield = 0; say(k.name + "'S BUBBLE POPS!"); return; }
  k.spin = 1.5; k.speed *= 0.32; if (msg) say(msg);
}
