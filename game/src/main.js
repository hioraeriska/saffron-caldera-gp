// Saffron Caldera GP — race director: input, physics, laps, items, finish.
import { buildCircuit, CIRCUITS, segmentAt, wrapZ, SEG_LEN } from './track.js';
import { makeField, updateRival } from './karts.js';
import { rollItem, fireItem, hitKart } from './items.js';
import { drawSky, drawRoad, drawPlayer, drawHud, drawMenu, drawResults, drawConfetti, ordinal, W, H } from './render.js';
import { ensureAudio, engineNote, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rng = Math.random;
const MAX_SPEED = 11800, BOOST_SPEED = 15600, LAPS = 3;

const game = {
  circuits: CIRCUITS, circuitIndex: 0, track: null, field: [], player: null,
  state: 'menu', time: 0, raceTime: 0, countStep: 0, countTimer: 0,
  steer: 0, skyDrift: 0, drops: [], standings: [], position: 12,
  message: '', messageUntil: 0, bestLap: 0, lapStart: 0, paused: false,
  keys: {}, mouse: { down: false, x: W / 2 }, shot: params.get('shot'), sim: params.has('sim'),
};
window.__caldera = game;

function say(msg) { game.message = msg; game.messageUntil = game.time + 2.4; }
function resetRace(circuitIndex) {
  game.circuitIndex = circuitIndex;
  game.track = buildCircuit(circuitIndex);
  game.field = makeField(game.track.length);
  // Compressed staggered grid, player last: the comeback is the game.
  const order = [...game.field.slice(1), game.field[0]];
  order.forEach((k, slot) => {
    if (k.isPlayer) { k.z = -2950; k.x = 0; }
    else { k.z = -420 - Math.floor(slot / 2) * 440; k.x = slot % 2 ? 0.34 : -0.34; }
    k.lane = k.x;
  });
  game.player = game.field[0];
  game.drops = []; game.raceTime = 0; game.bestLap = 0; game.lapStart = 0;
  game.skyDrift = 0; updateStandings();
}
function progressOf(k) { return (k.lap - 1) * game.track.length + k.z; }
function updateStandings() {
  game.standings = [...game.field].sort((a, b) => progressOf(b) - progressOf(a));
  game.position = game.standings.indexOf(game.player) + 1;
}
function startCountdown() {
  resetRace(game.circuitIndex);
  game.state = 'count'; game.countStep = 0; game.countTimer = 0.9;
  say(game.track.theme.name + ' — 3 laps · you start 12th');
}
function crossLine(k) {
  k.lap++;
  if (k.lap > LAPS && !k.finished) {
    k.finished = true; k.finishTime = game.raceTime;
    if (k.isPlayer) {
      updateStandings();
      game.state = 'finish'; sfx.fanfare();
      say(game.position === 1 ? 'YOU WIN!' : 'FINISHED ' + ordinal(game.position));
    }
  } else if (k.isPlayer && game.state === 'race' && k.lap > 1) {
    const lapTime = game.raceTime - game.lapStart; game.lapStart = game.raceTime;
    if (!game.bestLap || lapTime < game.bestLap) game.bestLap = lapTime;
    sfx.lap();
    say(k.lap === LAPS ? 'FINAL LAP — shortcut open, send it!' : 'LAP ' + k.lap + '/3 — lava shortcut is OPEN');
  }
}
function moveKart(k, dt) {
  const before = wrapZ(game.track, k.z);
  k.z += k.speed * dt;
  const after = wrapZ(game.track, k.z);
  if (before > game.track.length - SEG_LEN * 2 && after < SEG_LEN * 2 && k.speed > 0) crossLine(k);
}

function updatePlayer(dt) {
  const p = game.player, seg = segmentAt(game.track, p.z);
  const left = game.keys.ArrowLeft || game.keys.KeyA, right = game.keys.ArrowRight || game.keys.KeyD;
  const gas = game.keys.ArrowUp || game.keys.KeyW || game.mouse.down || game.sim;
  const brake = game.keys.ArrowDown || game.keys.KeyS;
  let steer = (right ? 1 : 0) - (left ? 1 : 0);
  if (game.mouse.down) steer = Math.max(-1, Math.min(1, (game.mouse.x - W / 2) / 260));
  if (game.sim) steer = Math.max(-1, Math.min(1, (-seg.curve * 0.16 - p.x) * 1.6));
  game.steer = steer;
  const drifting = (game.keys.ShiftLeft || game.keys.ShiftRight || (game.sim && Math.abs(seg.curve) > 3)) && steer !== 0 && p.speed > 5200;
  if (drifting) {
    p.drift = Math.min(1.9, p.drift + dt); p.driftDir = steer;
    if (p.drift > 0.8 && p.drift - dt <= 0.8) say('drift boost charged — let go!');
  } else if (p.drift > 0) {
    if (p.drift > 0.45) { p.boost = Math.max(p.boost, 0.7 + p.drift * 0.75); sfx.boost(); say(p.drift > 1.5 ? 'PURPLE DRIFT BOOST!' : 'DRIFT BOOST!'); }
    p.drift = 0;
  }
  const offRoad = Math.abs(p.x) > 1.02;
  let top = p.boost > 0 || p.star > 0 ? BOOST_SPEED : MAX_SPEED;
  if (p.spin > 0) { p.spin -= dt; top = 1100; }
  if (offRoad && p.boost <= 0) top = Math.min(top, 4600);
  if (p.boost > 0) p.boost -= dt;
  if (p.shield > 0) p.shield -= dt;
  if (p.star > 0) p.star -= dt;
  if (gas) p.speed += (top - p.speed) * Math.min(1, dt * (p.boost > 0 ? 1.5 : 0.62));
  else p.speed -= 2600 * dt;
  if (brake) p.speed -= 8200 * dt;
  p.speed = Math.max(0, Math.min(BOOST_SPEED, p.speed));
  const steerPower = 2.05 * (0.35 + 0.65 * Math.min(1, p.speed / MAX_SPEED)) * (drifting ? 1.45 : 1);
  p.x += steer * steerPower * dt - seg.curve * dt * (p.speed / MAX_SPEED) * 0.62;
  p.x = Math.max(-1.85, Math.min(1.85, p.x));
  p.wobble += dt * (4 + p.speed / 1500);
  // slipstream: tucked behind a rival, the air itself pushes you
  p.slip = 0;
  for (const k of game.field) {
    if (k.isPlayer) continue;
    const d = progressOf(k) - progressOf(p);
    if (d > 500 && d < 2100 && Math.abs(k.x - p.x) < 0.34 && p.speed > 7000) {
      p.slip = 1; p.speed = Math.min(BOOST_SPEED, p.speed + 2400 * dt);
      if (!p.slipSaid || game.time - p.slipSaid > 6) { p.slipSaid = game.time; say('SLIPSTREAM — slingshot past ' + k.name + '!'); }
    }
    if (Math.abs(d) < 330 && Math.abs(k.x - p.x) < 0.4 && p.spin <= 0) { // shoulder bump
      if (p.star > 0) hitKart(k, say, 'STAR POWER flattens ' + k.name + '!');
      else { p.speed *= 0.94; p.x += (p.x < k.x ? -0.22 : 0.22); }
    }
  }
  // item boxes
  if (seg.boxes && !p.item && p.roulette <= 0 && p.speed > 1500) {
    p.roulette = 0.85; sfx.pickup();
  }
  if (p.roulette > 0) {
    p.roulette -= dt;
    if (p.roulette <= 0) { p.item = rollItem(game.position, rng); say(p.item.name + ' — ' + p.item.hint); }
  }
  // lava shortcut: outside line on lap 2+, over the bridge, huge gain, real risk
  if (seg.shortcut && p.lap >= 2 && p.x > 0.92 && !p.shortcutUsedLap) {
    p.shortcutUsedLap = p.lap;
    p.z += SEG_LEN * 16; p.boost = Math.max(p.boost, 1.5); sfx.boost();
    say('LAVA BRIDGE SHORTCUT!');
  }
  if (p.shortcutUsedLap && p.shortcutUsedLap !== p.lap) p.shortcutUsedLap = 0;
  // dropped peels
  for (const d of game.drops) {
    if (d.lap === p.lap && Math.abs(d.z - p.z) < 260 && Math.abs(d.x - p.x) < 0.36 && p.spin <= 0) {
      d.z = -99999; hitKart(p, say, 'PEEL! You spin once — recover!');
      if (p.spin > 0) sfx.hit();
    }
  }
  moveKart(p, dt);
  game.skyDrift += seg.curve * dt * p.speed * 0.004 + dt * 6;
  engineNote(p.speed / BOOST_SPEED, p.boost > 0);
}

function update(dt) {
  game.time += dt;
  if (game.paused) return;
  if (game.state === 'count') {
    game.countTimer -= dt;
    if (game.countTimer <= 0) {
      game.countStep++; game.countTimer = 0.78;
      if (game.countStep <= 3) sfx.count();
      if (game.countStep > 3) { game.state = 'race'; game.lapStart = 0; sfx.go(); say('GO!'); }
    }
    for (const k of game.field) k.wobble += dt * 3;
    return;
  }
  if (game.state !== 'race' && game.state !== 'finish') return;
  if (game.state === 'race') game.raceTime += dt;
  updatePlayer(dt);
  for (const k of game.field) if (!k.isPlayer) { updateRival(k, dt, game.player, game.track, rng); moveKart(k, dt); }
  updateStandings();
}

function render() {
  if (game.state === 'menu' && !game.shot) { drawMenu(ctx, game); return; }
  drawSky(ctx, game);
  drawRoad(ctx, game);
  drawPlayer(ctx, game);
  drawHud(ctx, game);
  if (game.state === 'count') {
    const label = game.countStep === 0 ? 'READY' : String(4 - game.countStep);
    ctx.save(); ctx.translate(W / 2, 336);
    ctx.font = '900 104px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(20,6,36,.9)'; ctx.strokeText(label, 0, 0);
    ctx.fillStyle = '#ffd23f'; ctx.fillText(label, 0, 0); ctx.restore();
  }
  if (game.state === 'finish') { drawConfetti(ctx, game); drawResults(ctx, game); }
  if (game.paused) {
    ctx.fillStyle = 'rgba(10,4,24,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.font = '900 64px Verdana'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText('PAUSED — P to resume', W / 2, H / 2);
  }
}

// Deterministic screenshot staging: real game state, posed mid-action.
function stageShot(name) {
  resetRace(0);
  const p = game.player, rivals = game.field.slice(1);
  if (name === 'grid') {
    game.state = 'count'; game.countStep = 1; game.raceTime = 0;
  } else if (name === 'race') {
    game.state = 'race'; game.raceTime = 31.42; game.bestLap = 29.86;
    p.lap = 2; p.z = game.track.length * 0.30; p.x = 0.18; p.speed = 11800; p.drift = 1.15; game.steer = 1;
    p.item = { id: 'chili', name: 'TURBO CHILI', hint: 'SPACE = rocket boost' };
    rivals.forEach((k, i) => { k.lap = 2; k.z = p.z + [1450, 720, -900, -1900, -2900, -3900, -4900, -5900, -6900, -7900, -8900][i]; k.x = [-0.38, 0.42, -0.55, 0.5, -0.2, 0.65, -0.65, 0.15, -0.45, 0.4, -0.1][i]; k.speed = 10800; });
    say('drift boost charged — let go!');
  } else if (name === 'item') {
    game.state = 'race'; game.raceTime = 58.2; game.bestLap = 28.94;
    p.lap = 2; p.z = game.track.segs[game.track.shortcutAt - 7].index * SEG_LEN; p.x = 0.62; p.speed = 12400; p.boost = 1.2;
    p.item = { id: 'coconut', name: 'COCONUT BOMB', hint: 'SPACE = lob it at the kart ahead' };
    rivals.forEach((k, i) => { k.lap = 2; k.z = p.z + [820, 340, -1700, -2700, -3700, -4700, -5700, -6700, -7700, -8700, -9700][i]; k.x = [0.18, -0.3, 0.55, -0.25, 0.1, -0.65, 0.45, -0.4, 0.6, -0.15, 0.25][i]; k.speed = 10400; });
    rivals[1].spin = 1.1;
    say('COCONUT HIT Vega! · LAVA BRIDGE SHORTCUT >>');
  } else if (name === 'finish') {
    game.state = 'finish'; game.raceTime = 91.37; game.bestLap = 28.94;
    p.lap = 4; p.finished = true; p.finishTime = 91.37; p.z = 2800; p.x = 0; p.speed = 9800; p.boost = 0.8;
    rivals.forEach((k, i) => { k.lap = 4; k.finished = true; k.z = 2800 - 1400 - i * 800; k.x = (i % 2 ? 0.45 : -0.45); k.speed = 10200; k.finishTime = 92.4 + i * 1.37; });
  }
  game.time = 12.5; game.messageUntil = 99;
  updateStandings();
  if (name === 'race') game.position = 3;
  if (name === 'item') game.position = 2;
  if (name === 'finish') game.position = 1;
}

addEventListener('keydown', e => {
  ensureAudio();
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  game.keys[e.code] = true;
  if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') { resetRace(Number(e.code.slice(-1)) - 1); if (game.state !== 'menu') startCountdown(); }
  if (e.code === 'Enter' && (game.state === 'menu' || game.state === 'finish')) startCountdown();
  if (e.code === 'KeyR' && game.state !== 'menu') startCountdown();
  if (e.code === 'KeyP') game.paused = !game.paused;
  if (e.code === 'KeyM') say(toggleMute() ? 'MUTED' : 'SOUND ON');
  if (e.code === 'Space' && game.state === 'race' && game.player.item) {
    if (fireItem(game.player, game.field, game.track, game.drops, say)) sfx.boost();
  }
});
addEventListener('keyup', e => { game.keys[e.code] = false; });
canvas.addEventListener('pointerdown', e => { ensureAudio(); game.mouse.down = true; game.mouse.x = e.offsetX / canvas.clientWidth * W; if (game.state === 'menu') startCountdown(); });
addEventListener('pointerup', () => { game.mouse.down = false; });
canvas.addEventListener('pointermove', e => { game.mouse.x = e.offsetX / canvas.clientWidth * W; });

resetRace(0);
if (game.shot) stageShot(game.shot);
else if (game.sim) { startCountdown(); game.state = 'race'; game.player.boost = 1; }
let last = performance.now(), simTime = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (game.shot) { render(); requestAnimationFrame(frame); return; }
  if (game.sim) { for (let i = 0; i < 8; i++) update(Math.min(dt, 0.033)); }
  else update(dt);
  render();
  if (game.sim) {
    simTime += dt;
    if (game.player.item) fireItem(game.player, game.field, game.track, game.drops, say);
    if (game.state === 'finish' || simTime > 240) {
      document.title = `SIM place=${game.position} time=${game.raceTime.toFixed(2)} lap=${game.player.lap}`;
      window.__simDone = { place: game.position, time: game.raceTime, lap: game.player.lap };
      return;
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
