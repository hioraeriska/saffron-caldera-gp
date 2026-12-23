// Saffron Caldera GP — renderer: sunset sky, volcano, pseudo-3D road, karts, HUD.
import { SEG_LEN, ROAD_W, wrapZ, aheadOf } from './track.js';

export const W = 1280, H = 720;
const CAM_H = 1180, CAM_DEPTH = 0.64, DRAW = 92, FOG = 5.2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function poly(c, x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  c.fillStyle = fill; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineTo(x4, y4); c.closePath(); c.fill();
}
function rr(c, x, y, w, h, r, fill, stroke) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}
function text(c, s, x, y, size, fill, align = 'center', weight = 900) {
  c.font = `${weight} ${size}px Verdana, Geneva, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.lineWidth = Math.max(3, size / 7); c.strokeStyle = 'rgba(20,6,36,.85)';
  c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y);
}

export function drawSky(c, game) {
  const t = game.track.theme, drift = (game.skyDrift % 1600);
  const g = c.createLinearGradient(0, 0, 0, 430);
  t.sky.forEach((col, i) => g.addColorStop(i / (t.sky.length - 1), col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // sun with halo, low over the sea
  const sx = 950 - drift * 0.06, sy = 238;
  const halo = c.createRadialGradient(sx, sy, 8, sx, sy, 230);
  halo.addColorStop(0, 'rgba(255,240,190,.95)'); halo.addColorStop(0.25, 'rgba(255,190,110,.55)'); halo.addColorStop(1, 'rgba(255,160,90,0)');
  c.fillStyle = halo; c.fillRect(sx - 240, sy - 240, 480, 480);
  c.fillStyle = t.sun; c.beginPath(); c.arc(sx, sy, 52, 0, 7); c.fill();
  // clouds, warm undersides
  c.fillStyle = 'rgba(255,214,190,.85)';
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 263 - drift * (0.25 + i * 0.03)) % 1500 + 1500) % 1500 - 110, cy = 46 + (i % 4) * 42;
    c.beginPath(); c.ellipse(cx, cy, 74, 17, 0, 0, 7); c.ellipse(cx + 44, cy + 6, 52, 13, 0, 0, 7); c.ellipse(cx - 48, cy + 7, 46, 12, 0, 0, 7); c.fill();
  }
  // volcano island, lava seams, smoke plume
  const vx = 300 - drift * 0.12;
  c.fillStyle = '#4a2b5e'; c.beginPath(); c.moveTo(vx - 330, 372); c.lineTo(vx - 62, 150); c.lineTo(vx - 24, 128); c.lineTo(vx + 34, 128); c.lineTo(vx + 82, 158); c.lineTo(vx + 350, 372); c.closePath(); c.fill();
  c.fillStyle = '#5d3872'; c.beginPath(); c.moveTo(vx - 62, 150); c.lineTo(vx - 24, 128); c.lineTo(vx + 6, 128); c.lineTo(vx - 60, 372); c.lineTo(vx - 330, 372); c.closePath(); c.fill();
  c.strokeStyle = t.lava; c.lineWidth = 7; c.lineCap = 'round';
  [[-8, 132, -38, 250], [14, 132, 44, 286], [2, 132, -4, 330]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(vx + a, b); c.quadraticCurveTo(vx + (a + d) / 2 + 12, (b + e) / 2, vx + d, e); c.stroke(); });
  c.fillStyle = 'rgba(255,255,255,.2)';
  for (let i = 0; i < 6; i++) { const r = 11 + i * 6, px = vx + 8 + i * 20 + Math.sin(game.time * 0.7 + i) * 5; c.beginPath(); c.arc(px, 112 - i * 14, r, 0, 7); c.fill(); }
  // far islands + sea sparkle band
  c.fillStyle = '#6b4470';
  [[-80, 356, 260, 26], [1010, 350, 330, 32]].forEach(([x, y, w, h]) => { c.beginPath(); c.ellipse(x + w / 2 - drift * 0.15, y, w / 2, h / 2, 0, Math.PI, 7); c.fill(); });
  const sea = c.createLinearGradient(0, 356, 0, 452); sea.addColorStop(0, '#e8906a'); sea.addColorStop(0.35, t.sea); sea.addColorStop(1, t.sea);
  c.fillStyle = sea; c.fillRect(0, 356, W, 110);
  c.fillStyle = 'rgba(255,230,170,.8)';
  for (let i = 0; i < 46; i++) { const x = (i * 173 + ((game.time * 26) % 173)) % W, y = 364 + (i * 29) % 84; c.fillRect(x, y, 16 + (i % 4) * 7, 2.4); }
  // birds
  c.strokeStyle = 'rgba(30,10,50,.8)'; c.lineWidth = 2.6;
  for (let i = 0; i < 7; i++) { const bx = (i * 211 + game.time * 17) % 1400 - 60, by = 84 + (i % 3) * 34, f = Math.sin(game.time * 7 + i * 2) * 4; c.beginPath(); c.moveTo(bx - 11, by + f); c.quadraticCurveTo(bx, by - 5, bx, by); c.quadraticCurveTo(bx, by - 5, bx + 11, by + f); c.stroke(); }
}

function project(p, camX, camY, camZ) {
  p.scale = CAM_DEPTH / Math.max(1, p.z - camZ);
  p.x = Math.round(W / 2 + p.scale * (p.worldX - camX) * W / 2);
  p.y = Math.round(H / 2 - p.scale * (p.worldY - camY) * H / 2);
  p.w = Math.round(p.scale * ROAD_W * W / 2);
}

export function drawRoad(c, game) {
  const track = game.track, player = game.player, theme = track.theme;
  const camPos = player.z - 1500; // camera sits behind the player kart
  const baseIdx = Math.floor(wrapZ(track, camPos) / SEG_LEN);
  const basePct = (wrapZ(track, camPos) % SEG_LEN) / SEG_LEN;
  const playerSeg = Math.floor(wrapZ(track, player.z) / SEG_LEN);
  const playerY = lerp(track.segs[playerSeg].y, track.segs[(playerSeg + 1) % track.total].y, (wrapZ(track, player.z) % SEG_LEN) / SEG_LEN);
  let maxY = H, x = 0, dx = -(track.segs[baseIdx].curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW; n++) {
    const seg = track.segs[(baseIdx + n) % track.total];
    const looped = baseIdx + n >= track.total;
    const camZ = wrapZ(track, camPos) - (looped ? track.length : 0);
    seg.p1 = { worldX: 0, worldY: seg.y, z: seg.index * SEG_LEN };
    seg.p2 = { worldX: 0, worldY: track.segs[(seg.index + 1) % track.total].y, z: (seg.index + 1) * SEG_LEN };
    seg.clip = maxY; seg.fog = Math.pow(n / DRAW, 2) * FOG;
    project(seg.p1, player.x * ROAD_W - x, CAM_H + playerY, camZ);
    project(seg.p2, player.x * ROAD_W - x - dx, CAM_H + playerY, camZ);
    x += dx; dx += seg.curve;
    seg.screenX = x;
    if (seg.p1.z <= camZ || seg.p2.y >= seg.p1.y || seg.p2.y >= maxY) { seg.hidden = true; continue; }
    seg.hidden = false; drawn.push(seg);
    const alt = Math.floor(seg.index / 3) % 2 === 0;
    const grass = alt ? theme.grassA : theme.grassB, road = alt ? theme.roadA : theme.roadB;
    const rumble = alt ? '#e8323f' : '#f7f3e8', lane = alt ? '#ffe9a8' : road;
    c.fillStyle = grass; c.fillRect(0, seg.p2.y, W, seg.p1.y - seg.p2.y);
    // sandy shoulder + lava channel on the outside of the caldera
    poly(c, seg.p1.x - seg.p1.w * 1.32, seg.p1.y, seg.p1.x + seg.p1.w * 1.32, seg.p1.y, seg.p2.x + seg.p2.w * 1.32, seg.p2.y, seg.p2.x - seg.p2.w * 1.32, seg.p2.y, theme.sand);
    if (seg.shortcut) poly(c, seg.p1.x + seg.p1.w * 1.04, seg.p1.y, seg.p1.x + seg.p1.w * 2.5, seg.p1.y, seg.p2.x + seg.p2.w * 2.5, seg.p2.y, seg.p2.x + seg.p2.w * 1.04, seg.p2.y, theme.lava);
    poly(c, seg.p1.x - seg.p1.w * 1.14, seg.p1.y, seg.p1.x - seg.p1.w, seg.p1.y, seg.p2.x - seg.p2.w, seg.p2.y, seg.p2.x - seg.p2.w * 1.14, seg.p2.y, rumble);
    poly(c, seg.p1.x + seg.p1.w, seg.p1.y, seg.p1.x + seg.p1.w * 1.14, seg.p1.y, seg.p2.x + seg.p2.w * 1.14, seg.p2.y, seg.p2.x + seg.p2.w, seg.p2.y, rumble);
    poly(c, seg.p1.x - seg.p1.w, seg.p1.y, seg.p1.x + seg.p1.w, seg.p1.y, seg.p2.x + seg.p2.w, seg.p2.y, seg.p2.x - seg.p2.w, seg.p2.y, road);
    if (seg.index === 0) { // chequered start line
      for (let i = 0; i < 10; i++) poly(c,
        seg.p1.x - seg.p1.w + i * seg.p1.w * 0.2, seg.p1.y, seg.p1.x - seg.p1.w + (i + 1) * seg.p1.w * 0.2, seg.p1.y,
        seg.p2.x - seg.p2.w + (i + 1) * seg.p2.w * 0.2, seg.p2.y, seg.p2.x - seg.p2.w + i * seg.p2.w * 0.2, seg.p2.y, i % 2 ? '#14141c' : '#ffffff');
    } else if (alt) {
      poly(c, seg.p1.x - seg.p1.w * 0.015, seg.p1.y, seg.p1.x + seg.p1.w * 0.015, seg.p1.y, seg.p2.x + seg.p2.w * 0.015, seg.p2.y, seg.p2.x - seg.p2.w * 0.015, seg.p2.y, lane);
      poly(c, seg.p1.x - seg.p1.w * 0.52, seg.p1.y, seg.p1.x - seg.p1.w * 0.49, seg.p1.y, seg.p2.x - seg.p2.w * 0.49, seg.p2.y, seg.p2.x - seg.p2.w * 0.52, seg.p2.y, 'rgba(255,255,255,.55)');
      poly(c, seg.p1.x + seg.p1.w * 0.49, seg.p1.y, seg.p1.x + seg.p1.w * 0.52, seg.p1.y, seg.p2.x + seg.p2.w * 0.52, seg.p2.y, seg.p2.x + seg.p2.w * 0.49, seg.p2.y, 'rgba(255,255,255,.55)');
    }
    if (seg.fog > 0.04) { c.fillStyle = `rgba(255,178,128,${clamp(seg.fog / 14, 0, 0.42)})`; c.fillRect(0, seg.p2.y, W, seg.p1.y - seg.p2.y); }
    maxY = seg.p1.y;
  }
  // sprites far -> near
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    for (const prop of seg.props) {
      const scale = seg.p1.scale, sx = seg.p1.x + scale * prop.side * prop.off * ROAD_W * W / 2;
      drawProp(c, prop.kind, sx, seg.p1.y, Math.min(seg.p1.w, 980) * 0.36 * prop.scale, game, seg);
    }
    if (seg.boxes) for (const bx of [-0.55, 0, 0.55]) drawItemBox(c, seg.p1.x + seg.p1.scale * bx * ROAD_W * W / 2, seg.p1.y, Math.min(seg.p1.w * 0.17, 96), game.time);
    if (seg.arch) drawArch(c, seg, game);
  }
  // dropped peels + rivals, far -> near
  const sprites = [];
  for (const d of game.drops) sprites.push({ z: d.z + (d.lap - player.lap) * track.length, x: d.x, peel: true });
  for (const k of game.field) if (!k.isPlayer) sprites.push({ z: k.z + (k.lap - player.lap) * track.length, x: k.x, kart: k });
  sprites.sort((a, b) => b.z - a.z);
  for (const s of sprites) {
    const rel = s.z - player.z;
    if (rel < -700 || rel > DRAW * SEG_LEN) continue;
    const seg = track.segs[Math.floor(wrapZ(track, s.z) / SEG_LEN)];
    if (!seg.p1 || seg.hidden) continue;
    const frac = (wrapZ(track, s.z) % SEG_LEN) / SEG_LEN;
    const centreX = lerp(seg.p1.x, seg.p2.x, frac);
    const segScale = lerp(seg.p1.scale, seg.p2.scale, frac);
    const sx = centreX + segScale * (s.x * ROAD_W) * W / 2; // road centre + lane
    const sy = lerp(seg.p1.y, seg.p2.y, frac);
    const ks = CAM_DEPTH / Math.max(240, rel + 1500) * ROAD_W * W / 2 * 0.35;
    if (s.peel) drawPeel(c, sx, sy, ks * 0.5);
    else drawKart(c, sx, sy, ks, s.kart, game, 0);
  }
}

function drawItemBox(c, x, y, s, time) {
  if (s < 4) return;
  const bob = Math.sin(time * 4 + x * 0.01) * s * 0.08, spin = Math.abs(Math.sin(time * 2.6 + x * 0.02));
  c.save(); c.translate(x, y - s * 0.62 + bob); c.scale(0.45 + spin * 0.55, 1);
  const g = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  g.addColorStop(0, '#ffe45e'); g.addColorStop(0.55, '#ffb703'); g.addColorStop(1, '#fb8500');
  rr(c, -s / 2, -s / 2, s, s, s * 0.16, g, '#fff3b0');
  c.restore();
  text(c, '?', x, y - s * 0.62 + bob, s * 0.72, '#7b2d00');
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y + 2, s * 0.42, s * 0.1, 0, 0, 7); c.fill();
}
function drawPeel(c, x, y, s) {
  if (s < 3) return;
  c.strokeStyle = '#ffd23f'; c.lineWidth = Math.max(2, s * 0.16); c.lineCap = 'round';
  for (const a of [-0.9, -0.3, 0.35, 0.95]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(a) * s * 0.6, y - s * 0.55, x + Math.sin(a) * s, y - s * 0.15); c.stroke(); }
}
function drawArch(c, seg, game) {
  const w = seg.p1.w, x = seg.p1.x, y = seg.p1.y, h = w * 0.62;
  if (w < 26) return;
  c.fillStyle = '#2b2b3a'; c.fillRect(x - w * 1.12, y - h, w * 0.09, h); c.fillRect(x + w * 1.03, y - h, w * 0.09, h);
  const g = c.createLinearGradient(x - w, y - h, x + w, y - h * 0.72);
  g.addColorStop(0, '#7b2d8b'); g.addColorStop(0.5, '#e8323f'); g.addColorStop(1, '#ff9f1c');
  rr(c, x - w * 1.16, y - h - w * 0.17, w * 2.32, w * 0.19, w * 0.05, g, '#ffe9a8');
  for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#14141c' : '#fff'; c.fillRect(x - w * 1.16 + i * w * 0.145, y - h + w * 0.02, w * 0.145, w * 0.055); }
  if (w > 90) text(c, game.track.theme.name + ' GP', x, y - h - w * 0.075, clamp(w * 0.11, 12, 44), '#ffffff');
  for (let i = 0; i < 5; i++) { // start lights
    c.fillStyle = game.state === 'count' && game.countStep > i ? '#ff3131' : game.state === 'race' ? '#2ee66b' : '#3a3a4a';
    c.beginPath(); c.arc(x - w * 0.32 + i * w * 0.16, y - h + w * 0.13, w * 0.045, 0, 7); c.fill();
  }
}

function drawProp(c, kind, x, y, s, game, seg) {
  if (s < 5 || x < -s * 2 || x > W + s * 2) return;
  const t = game.time;
  if (kind === 'palm') {
    c.strokeStyle = '#7a4a21'; c.lineWidth = s * 0.055; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.1, y - s * 0.55, x + s * 0.24, y - s * 0.92); c.stroke();
    c.strokeStyle = '#1e9e57'; c.lineWidth = s * 0.045;
    for (let i = 0; i < 7; i++) { const a = -0.25 - i * 0.42 + Math.sin(t * 1.6 + x) * 0.03; c.beginPath(); c.moveTo(x + s * 0.24, y - s * 0.92); c.quadraticCurveTo(x + s * 0.24 + Math.cos(a) * s * 0.42, y - s * 0.92 + Math.sin(a) * s * 0.34, x + s * 0.24 + Math.cos(a) * s * 0.62, y - s * 0.92 + Math.sin(a) * s * 0.34 + s * 0.24); c.stroke(); }
    c.fillStyle = '#8a5a2b'; c.beginPath(); c.arc(x + s * 0.2, y - s * 0.88, s * 0.055, 0, 7); c.arc(x + s * 0.29, y - s * 0.86, s * 0.05, 0, 7); c.fill();
  } else if (kind === 'torch') {
    c.fillStyle = '#5b3a1a'; c.fillRect(x - s * 0.035, y - s * 0.62, s * 0.07, s * 0.62);
    const f = 1 + Math.sin(t * 11 + x) * 0.16;
    const g = c.createRadialGradient(x, y - s * 0.72, 2, x, y - s * 0.72, s * 0.34);
    g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(0.4, 'rgba(255,140,30,.75)'); g.addColorStop(1, 'rgba(255,80,0,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y - s * 0.72, s * 0.2 * f, s * 0.34 * f, 0, 0, 7); c.fill();
  } else if (kind === 'pine') {
    c.fillStyle = '#6b4423'; c.fillRect(x - s * 0.04, y - s * 0.3, s * 0.08, s * 0.3);
    c.fillStyle = '#14663f';
    for (let i = 0; i < 3; i++) { const w = s * (0.62 - i * 0.16), yy = y - s * (0.24 + i * 0.3); c.beginPath(); c.moveTo(x - w / 2, yy); c.lineTo(x + w / 2, yy); c.lineTo(x, yy - s * 0.42); c.closePath(); c.fill(); }
  } else if (kind === 'rock') {
    c.fillStyle = '#6e5a72'; c.beginPath(); c.moveTo(x - s * 0.34, y); c.lineTo(x - s * 0.18, y - s * 0.34); c.lineTo(x + s * 0.14, y - s * 0.46); c.lineTo(x + s * 0.38, y); c.closePath(); c.fill();
    c.fillStyle = '#8a7694'; c.beginPath(); c.moveTo(x - s * 0.18, y - s * 0.34); c.lineTo(x + s * 0.14, y - s * 0.46); c.lineTo(x + s * 0.1, y); c.lineTo(x - s * 0.2, y); c.closePath(); c.fill();
  } else if (kind === 'flower') {
    const cols = ['#ff5d8f', '#ffd23f', '#c77dff', '#ff8c42', '#ffffff'];
    for (let i = 0; i < 9; i++) { const fx = x + ((i * 37) % 11 - 5) * s * 0.07, fy = y - (i % 3) * s * 0.05; c.fillStyle = cols[i % 5]; c.beginPath(); c.arc(fx, fy, s * 0.045, 0, 7); c.fill(); }
    c.fillStyle = '#1e9e57'; c.fillRect(x - s * 0.3, y - s * 0.03, s * 0.6, s * 0.05);
  } else if (kind === 'flag') {
    c.fillStyle = '#e8e8f0'; c.fillRect(x - s * 0.02, y - s * 0.95, s * 0.04, s * 0.95);
    const cols = ['#e8323f', '#ff9f1c', '#ffd23f', '#1faa59', '#2456d6'];
    c.fillStyle = cols[Math.abs(Math.floor(x)) % 5];
    c.beginPath(); c.moveTo(x, y - s * 0.95); c.quadraticCurveTo(x + s * 0.3, y - s * (0.9 + Math.sin(t * 6 + x) * 0.03), x + s * 0.52, y - s * 0.8); c.lineTo(x, y - s * 0.68); c.closePath(); c.fill();
  } else if (kind === 'sign') {
    c.fillStyle = '#5b3a1a'; c.fillRect(x - s * 0.03, y - s * 0.55, s * 0.06, s * 0.55);
    rr(c, x - s * 0.34, y - s * 0.92, s * 0.68, s * 0.4, s * 0.06, '#7b2d8b', '#ffe9a8');
    if (s > 60) text(c, seg && seg.curve > 1 ? '>>>' : seg && seg.curve < -1 ? '<<<' : 'GP', x, y - s * 0.72, s * 0.24, '#ffe9a8');
  } else if (kind === 'shortcutSign') {
    c.fillStyle = '#3a3a4a'; c.fillRect(x - s * 0.04, y - s * 0.8, s * 0.08, s * 0.8);
    rr(c, x - s * 0.52, y - s * 1.28, s * 1.04, s * 0.52, s * 0.08, '#ff6a00', '#ffe9a8');
    if (s > 46) { text(c, 'SHORTCUT', x, y - s * 1.12, s * 0.21, '#ffffff'); text(c, 'lava bridge >>', x, y - s * 0.9, s * 0.15, '#fff3b0'); }
  } else if (kind === 'barrel') {
    rr(c, x - s * 0.17, y - s * 0.44, s * 0.34, s * 0.44, s * 0.07, '#c96a2c', '#7a3c12');
    c.fillStyle = '#e8323f'; c.fillRect(x - s * 0.17, y - s * 0.3, s * 0.34, s * 0.09);
  } else if (kind === 'grandstand') {
    const w = s * 1.5, h = s * 0.86;
    rr(c, x - w / 2, y - h, w, h, s * 0.05, '#3d2b63', '#ffe9a8');
    c.fillStyle = '#e8323f'; c.beginPath(); c.moveTo(x - w / 2 - s * 0.08, y - h); c.lineTo(x + w / 2 + s * 0.08, y - h); c.lineTo(x + w / 2 - s * 0.16, y - h - s * 0.2); c.lineTo(x - w / 2 + s * 0.16, y - h - s * 0.2); c.closePath(); c.fill();
    const cols = ['#ffd23f', '#ff5d8f', '#4dc9ff', '#ffffff', '#5ee0c2', '#ff9f1c'];
    for (let r = 0; r < 5; r++) for (let i = 0; i < 16; i++) {
      c.fillStyle = cols[(i + r * 3) % 6];
      const bob = Math.sin(t * 5 + i * 1.3 + r) * s * 0.012;
      c.beginPath(); c.arc(x - w / 2 + (i + 0.5) * w / 16, y - h + (r + 0.7) * h / 6 + bob, s * 0.032, 0, 7); c.fill();
    }
    if (s > 70) text(c, 'CALDERA GP', x, y - h - s * 0.1, s * 0.13, '#ffffff');
  } else if (kind === 'balloon') {
    const by = y - s * 1.7 + Math.sin(t * 0.8 + x) * s * 0.06;
    const cols = ['#e8323f', '#ffd23f', '#2456d6', '#ffffff'];
    for (let i = 0; i < 4; i++) { c.fillStyle = cols[i]; c.beginPath(); c.ellipse(x, by, s * (0.42 - i * 0.09), s * 0.5, 0, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(40,20,60,.7)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - s * 0.16, by + s * 0.44); c.lineTo(x - s * 0.1, by + s * 0.72); c.moveTo(x + s * 0.16, by + s * 0.44); c.lineTo(x + s * 0.1, by + s * 0.72); c.stroke();
    rr(c, x - s * 0.13, by + s * 0.7, s * 0.26, s * 0.2, 3, '#8a5a2b');
  } else if (kind === 'waterfall') {
    c.fillStyle = '#5d4a6e'; c.beginPath(); c.moveTo(x - s * 0.5, y); c.lineTo(x - s * 0.2, y - s * 1.15); c.lineTo(x + s * 0.42, y - s * 1.15); c.lineTo(x + s * 0.62, y); c.closePath(); c.fill();
    const g = c.createLinearGradient(0, y - s * 1.1, 0, y); g.addColorStop(0, '#bdf3ff'); g.addColorStop(1, '#2ea8e0');
    c.fillStyle = g; c.fillRect(x - s * 0.05, y - s * 1.12, s * 0.3, s * 1.12);
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 5; i++) c.fillRect(x - s * 0.02 + i * s * 0.055, y - s * 1.12 + ((t * 90 + i * 37) % (s * 1.1)), s * 0.022, s * 0.16);
    c.beginPath(); c.ellipse(x + s * 0.1, y, s * 0.42, s * 0.09, 0, 0, 7); c.fill();
  }
}

// Rear-view kart: shaded body, tread tyres, spoiler, helmet + scarf, exhaust.
export function drawKart(c, x, y, s, kart, game, steer) {
  if (s < 7) return;
  const bounce = Math.sin(kart.wobble * 2.2) * s * 0.012 * (kart.speed > 200 ? 1 : 0.25);
  const spinA = kart.spin > 0 ? Math.sin((1.5 - kart.spin) * 9) * 0.55 : 0;
  c.save(); c.translate(x, y + bounce); c.rotate(spinA + steer * 0.05);
  c.fillStyle = 'rgba(10,4,24,.38)'; c.beginPath(); c.ellipse(0, s * 0.03, s * 0.52, s * 0.1, 0, 0, 7); c.fill();
  if (kart.boost > 0 || kart.star > 0) { // exhaust flames
    for (const fx of [-0.2, 0.2]) {
      const fl = s * (0.34 + Math.sin(game.time * 34 + fx * 9) * 0.1);
      const g = c.createLinearGradient(0, 0, 0, fl);
      g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#ff9f1c'); g.addColorStop(1, 'rgba(232,50,63,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(s * fx - s * 0.07, -s * 0.08); c.lineTo(s * fx + s * 0.07, -s * 0.08); c.lineTo(s * fx, fl); c.closePath(); c.fill();
    }
  }
  // rear tyres with tread + hubs
  for (const side of [-1, 1]) {
    const tx = side * s * 0.4;
    rr(c, tx - s * 0.13, -s * 0.34, s * 0.26, s * 0.36, s * 0.09, '#17171f');
    c.fillStyle = '#2c2c38'; for (let i = 0; i < 4; i++) c.fillRect(tx - s * 0.13, -s * 0.3 + i * s * 0.085, s * 0.26, s * 0.035);
    c.fillStyle = kart.trim; c.beginPath(); c.arc(tx, -s * 0.16, s * 0.075, 0, 7); c.fill();
    c.fillStyle = '#17171f'; c.beginPath(); c.arc(tx, -s * 0.16, s * 0.032, 0, 7); c.fill();
  }
  // body shell, gradient + racing stripe
  const bg = c.createLinearGradient(0, -s * 0.62, 0, 0);
  bg.addColorStop(0, kart.body); bg.addColorStop(1, shade(kart.body, -46));
  rr(c, -s * 0.42, -s * 0.5, s * 0.84, s * 0.42, s * 0.14, bg);
  c.fillStyle = kart.trim; c.fillRect(-s * 0.07, -s * 0.5, s * 0.14, s * 0.42);
  rr(c, -s * 0.42, -s * 0.5, s * 0.84, s * 0.13, s * 0.06, 'rgba(255,255,255,.28)');
  // number plate
  rr(c, -s * 0.17, -s * 0.34, s * 0.34, s * 0.26, s * 0.05, '#ffffff', '#2b2b3a');
  text(c, String(kart.index + 1), 0, -s * 0.205, s * 0.21, '#1c1c28');
  // spoiler on struts
  c.fillStyle = '#23232f'; c.fillRect(-s * 0.3, -s * 0.6, s * 0.05, s * 0.14); c.fillRect(s * 0.25, -s * 0.6, s * 0.05, s * 0.14);
  rr(c, -s * 0.48, -s * 0.69, s * 0.96, s * 0.11, s * 0.05, shade(kart.body, -24), kart.trim);
  // driver: suit, arms to wheel, helmet with visor stripe, fluttering scarf
  rr(c, -s * 0.17, -s * 0.7, s * 0.34, s * 0.28, s * 0.11, '#232946');
  c.fillStyle = kart.trim; c.fillRect(-s * 0.035, -s * 0.7, s * 0.07, s * 0.28);
  c.strokeStyle = '#232946'; c.lineWidth = s * 0.065; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-s * 0.15, -s * 0.64); c.lineTo(-s * 0.24, -s * 0.5); c.moveTo(s * 0.15, -s * 0.64); c.lineTo(s * 0.24, -s * 0.5); c.stroke();
  c.strokeStyle = '#14141f'; c.lineWidth = s * 0.035;
  c.beginPath(); c.ellipse(0, -s * 0.52, s * 0.17, s * 0.075, 0, 0, 7); c.stroke();
  const scarf = Math.sin(game.time * 9 + kart.wobble) * s * 0.04;
  c.fillStyle = kart.trim; c.beginPath(); c.moveTo(s * 0.07, -s * 0.78); c.quadraticCurveTo(s * 0.36, -s * 0.74 + scarf, s * 0.5, -s * 0.58 + scarf); c.lineTo(s * 0.36, -s * 0.52 + scarf); c.quadraticCurveTo(s * 0.2, -s * 0.62, s * 0.04, -s * 0.68); c.closePath(); c.fill();
  const hg = c.createRadialGradient(-s * 0.06, -s * 0.96, s * 0.04, 0, -s * 0.87, s * 0.24);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.55, kart.helmet); hg.addColorStop(1, shade(kart.body, 8));
  c.fillStyle = hg; c.beginPath(); c.arc(0, -s * 0.87, s * 0.215, 0, 7); c.fill();
  c.fillStyle = kart.body; c.beginPath(); c.arc(0, -s * 0.87, s * 0.215, Math.PI * 1.08, Math.PI * 1.92); c.lineTo(0, -s * 0.87); c.closePath(); c.fill();
  rr(c, -s * 0.155, -s * 0.925, s * 0.31, s * 0.09, s * 0.045, '#14141f');
  c.fillStyle = 'rgba(140,230,255,.85)'; c.fillRect(-s * 0.12, -s * 0.91, s * 0.13, s * 0.03);
  if (kart.shield > 0) { c.strokeStyle = 'rgba(120,220,255,.9)'; c.lineWidth = Math.max(2, s * 0.03); c.beginPath(); c.arc(0, -s * 0.55, s * 0.66, 0, 7); c.stroke(); c.fillStyle = 'rgba(120,220,255,.14)'; c.fill(); }
  if (kart.star > 0) { c.fillStyle = '#ffe45e'; for (let i = 0; i < 6; i++) { const a = game.time * 5 + i * 1.05; star(c, Math.cos(a) * s * 0.62, -s * 0.55 + Math.sin(a) * s * 0.5, s * 0.09); } }
  c.restore();
  if (s > 112 && !kart.isPlayer) { // name tag
    rr(c, x - 44, y - s * 1.42, 88, 24, 12, 'rgba(16,6,32,.72)');
    text(c, kart.name, x, y - s * 1.42 + 12, 15, '#ffffff');
  }
}
function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rad = i % 2 ? r * 0.45 : r; const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.closePath(); c.fill();
}
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

export function drawPlayer(c, game) {
  const p = game.player;
  if (p.drift > 0.12) { // drift sparks, tier-coloured
    const col = p.drift > 1.5 ? '#c77dff' : p.drift > 0.8 ? '#ff9f1c' : '#4dc9ff';
    c.fillStyle = col;
    for (let i = 0; i < 26; i++) {
      const a = (i * 2.39 + game.time * 22) % 6.28, r = 60 + (i * 53 % 90);
      c.beginPath(); c.arc(W / 2 + Math.cos(a) * r * 1.7, 668 + Math.sin(a) * r * 0.32, 3.4, 0, 7); c.fill();
    }
  }
  if (p.slip > 0) { // slipstream wind lines
    c.strokeStyle = 'rgba(220,250,255,.85)'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const y = 470 + i * 24, off = (game.time * 900 + i * 137) % 520; c.beginPath(); c.moveTo(180 + off, y); c.lineTo(300 + off, y); c.moveTo(1100 - off, y + 9); c.lineTo(980 - off, y + 9); c.stroke(); }
    text(c, 'SLIPSTREAM!', W / 2, 452, 30, '#bdf3ff');
  }
  drawKart(c, W / 2, 706, 252, p, game, game.steer);
}

export function drawHud(c, game) {
  const p = game.player, pos = game.position;
  rr(c, 18, 16, 196, 86, 16, 'rgba(16,6,32,.78)', '#ffd23f');
  text(c, 'LAP', 52, 42, 21, '#ffd23f', 'left');
  text(c, `${Math.max(1, Math.min(p.lap, 3))}/3`, 112, 44, 44, '#ffffff', 'left');
  text(c, fmtTime(game.raceTime) + (game.bestLap ? '  best ' + fmtTime(game.bestLap) : ''), 34, 82, 17, '#bdf3ff', 'left', 700);
  rr(c, W - 214, 16, 196, 86, 16, 'rgba(60,8,40,.82)', '#ff8fab');
  text(c, 'POS', W - 196, 42, 21, '#ffb3c9', 'left');
  text(c, ordinal(pos), W - 140, 44, 46, '#ffffff', 'left');
  text(c, 'of 12 karts', W - 196, 82, 17, '#ffd6e4', 'left', 700);
  // standings tower
  rr(c, W - 196, 116, 178, 12 * 27 + 14, 14, 'rgba(10,20,34,.78)', 'rgba(255,255,255,.35)');
  game.standings.forEach((k, i) => {
    const y = 116 + 20 + i * 27;
    c.fillStyle = k.body; c.beginPath(); c.arc(W - 172, y, 8, 0, 7); c.fill();
    text(c, `${i + 1}. ${k.name}`, W - 156, y, 16.5, k.isPlayer ? '#ffd23f' : '#ffffff', 'left', k.isPlayer ? 900 : 700);
  });
  // item slot
  rr(c, W / 2 - 104, 16, 208, 92, 16, 'rgba(16,6,32,.78)', '#ffd23f');
  if (p.roulette > 0) { text(c, '?', W / 2, 52, 52, '#ffd23f'); text(c, 'rolling…', W / 2, 90, 15, '#ffffff', 'center', 700); }
  else if (p.item) { drawItemIcon(c, p.item.id, W / 2, 46, 44); text(c, p.item.name, W / 2, 82, 17, '#ffffff'); text(c, p.item.hint, W / 2, 126, 15.5, '#ffe9a8', 'center', 700); }
  else { c.strokeStyle = 'rgba(255,255,255,.55)'; c.setLineDash([7, 6]); c.lineWidth = 2.5; rr(c, W / 2 - 30, 28, 60, 56, 10, null, 'rgba(255,255,255,.55)'); c.setLineDash([]); text(c, '?', W / 2, 56, 36, 'rgba(255,255,255,.75)'); text(c, 'grab an item box', W / 2, 96, 14.5, '#ffffff', 'center', 700); }
  // minimap: caldera loop with kart dots
  rr(c, 18, H - 196, 196, 150, 14, 'rgba(10,20,34,.78)', 'rgba(255,255,255,.35)');
  text(c, game.track.theme.name, 116, H - 178, 14.5, '#ffe9a8');
  const cx = 116, cy = H - 112, rx = 74, ry = 46;
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 7; c.beginPath(); c.ellipse(cx, cy, rx, ry, -0.22, 0, 7); c.stroke();
  c.strokeStyle = '#4a4a58'; c.lineWidth = 4.4; c.beginPath(); c.ellipse(cx, cy, rx, ry, -0.22, 0, 7); c.stroke();
  for (const k of game.field) {
    const a = wrapZ(game.track, k.z) / game.track.length * Math.PI * 2 - Math.PI / 2;
    c.fillStyle = k.isPlayer ? '#ffd23f' : k.body;
    c.beginPath(); c.arc(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, k.isPlayer ? 6 : 4.2, 0, 7); c.fill();
    if (k.isPlayer) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
  }
  if (p.drift > 0.05 || game.steer !== 0) {
    text(c, p.drift > 1.5 ? 'PURPLE DRIFT — RELEASE!' : p.drift > 0.8 ? 'ORANGE DRIFT!' : 'DRIFTING…', 116, H - 216, 15, p.drift > 0.8 ? '#ffb703' : '#bdf3ff');
    rr(c, 18, H - 208, 196, 12, 6, 'rgba(255,255,255,.25)');
    const dg = c.createLinearGradient(18, 0, 214, 0); dg.addColorStop(0, '#4dc9ff'); dg.addColorStop(0.55, '#ff9f1c'); dg.addColorStop(1, '#c77dff');
    rr(c, 18, H - 208, 196 * clamp(p.drift / 1.8, 0, 1), 12, 6, dg);
  }
  // speedometer
  const kmh = Math.round(p.speed / 82);
  c.fillStyle = 'rgba(16,6,32,.78)'; c.beginPath(); c.arc(W - 112, H - 112, 84, 0, 7); c.fill();
  c.strokeStyle = p.boost > 0 ? '#ff9f1c' : '#ff5d8f'; c.lineWidth = 8;
  c.beginPath(); c.arc(W - 112, H - 112, 76, Math.PI * 0.75, Math.PI * 0.75 + clamp(kmh / 190, 0, 1) * Math.PI * 1.5); c.stroke();
  text(c, String(kmh), W - 112, H - 124, 52, '#ffffff');
  text(c, 'km/h', W - 112, H - 84, 18, '#ffd23f');
  // message + controls footer
  if (game.message && game.time < game.messageUntil) text(c, game.message, W / 2, 196, 34, '#ffe45e');
  c.fillStyle = 'rgba(10,4,24,.72)'; c.fillRect(0, H - 34, W, 34);
  text(c, 'A/D or ←/→ steer · W/↑ gas · S/↓ brake · SHIFT+steer drift (release = boost) · SPACE item · mouse hold = gas, pointer steers · P pause · M mute · R restart · 1/2/3 circuit', W / 2, H - 17, 15.5, '#e8e2ff', 'center', 700);
}
function drawItemIcon(c, id, x, y, s) {
  c.save(); c.translate(x, y);
  if (id === 'chili') { c.fillStyle = '#e8323f'; c.beginPath(); c.ellipse(0, 4, s * 0.22, s * 0.46, 0.5, 0, 7); c.fill(); c.strokeStyle = '#1faa59'; c.lineWidth = 5; c.beginPath(); c.moveTo(6, -s * 0.34); c.quadraticCurveTo(14, -s * 0.55, 24, -s * 0.5); c.stroke(); }
  else if (id === 'coconut') { c.fillStyle = '#8a5a2b'; c.beginPath(); c.arc(0, 0, s * 0.42, 0, 7); c.fill(); c.fillStyle = '#5b3a1a'; [[-9, -7], [9, -7], [0, 7]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 4.4, 0, 7); c.fill(); }); }
  else if (id === 'bubble') { c.strokeStyle = '#4dc9ff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, s * 0.44, 0, 7); c.stroke(); c.fillStyle = 'rgba(120,220,255,.25)'; c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-s * 0.16, -s * 0.18, s * 0.09, 0, 7); c.fill(); }
  else if (id === 'peel') drawPeel(c, 0, s * 0.3, s * 0.8);
  else if (id === 'starfruit') { c.fillStyle = '#ffb703'; star(c, 0, 0, s * 0.5); }
  else { c.strokeStyle = '#c77dff'; c.lineWidth = 11; c.beginPath(); c.arc(0, -4, s * 0.34, Math.PI, 0); c.lineTo(s * 0.34, s * 0.34); c.moveTo(-s * 0.34, -4); c.lineTo(-s * 0.34, s * 0.34); c.stroke(); c.fillStyle = '#e8e8f0'; c.fillRect(-s * 0.44, s * 0.26, s * 0.2, s * 0.16); c.fillRect(s * 0.24, s * 0.26, s * 0.2, s * 0.16); }
  c.restore();
}
export function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
export function fmtTime(sec) {
  if (!isFinite(sec)) return '0:00.00';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
}

export function drawMenu(c, game) {
  drawSky(c, game); drawRoad(c, game); drawPlayer(c, game);
  c.fillStyle = 'rgba(14,4,30,.42)'; c.fillRect(0, 0, W, H);
  text(c, 'SAFFRON CALDERA GP', W / 2, 128, 76, '#ffd23f');
  text(c, '12 karts · 3 laps · drift boost · slipstream · lava shortcut · comeback items', W / 2, 182, 23, '#ffffff', 'center', 700);
  game.circuits.forEach((ci, i) => {
    const x = W / 2 - 430 + i * 300, sel = i === game.circuitIndex;
    rr(c, x, 452, 272, 104, 16, sel ? 'rgba(255,159,28,.92)' : 'rgba(16,6,32,.82)', sel ? '#ffffff' : '#ffd23f');
    text(c, `${i + 1}  ${ci.name}`, x + 136, 486, 21, sel ? '#2b1055' : '#ffe9a8');
    text(c, ci.sub, x + 136, 522, 14.5, sel ? '#4a2b00' : '#e8e2ff', 'center', 700);
  });
  rr(c, W / 2 - 190, 586, 380, 62, 31, '#e8323f', '#ffffff');
  text(c, '▶  START RACE  (ENTER)', W / 2, 618, 27, '#ffffff');
  text(c, 'A/D steer · W gas · SHIFT drift · SPACE item · mouse works too', W / 2, 676, 17, '#ffffff', 'center', 700);
}
export function drawResults(c, game) {
  rr(c, W / 2 - 330, 74, 660, 520, 22, 'rgba(14,4,30,.88)', '#ffd23f');
  text(c, game.position === 1 ? '🏆 YOU WIN THE CALDERA CUP!' : `FINISHED ${ordinal(game.position)} OF 12`, W / 2, 126, 40, '#ffd23f');
  game.standings.forEach((k, i) => {
    const y = 178 + i * 31;
    c.fillStyle = k.body; c.beginPath(); c.arc(W / 2 - 250, y, 10, 0, 7); c.fill();
    text(c, `${i + 1}. ${k.name}`, W / 2 - 226, y, 20, k.isPlayer ? '#ffd23f' : '#ffffff', 'left', k.isPlayer ? 900 : 700);
    text(c, k.finishTime ? fmtTime(k.finishTime) : '—', W / 2 + 250, y, 18, '#bdf3ff', 'right', 700);
  });
  text(c, 'ENTER = race again · 1/2/3 = circuit', W / 2, 566, 18, '#ffffff', 'center', 700);
}
export function drawConfetti(c, game) {
  const cols = ['#e8323f', '#ffd23f', '#4dc9ff', '#5ee0c2', '#ff5d8f', '#ffffff'];
  for (let i = 0; i < 150; i++) {
    const x = (i * 167 + Math.sin(game.time * 2 + i) * 26) % W;
    const y = (i * 97 + game.time * (120 + (i % 5) * 34)) % (H + 40) - 20;
    c.save(); c.translate(x, y); c.rotate(game.time * 3 + i); c.fillStyle = cols[i % 6]; c.fillRect(-6, -3, 12, 6); c.restore();
  }
}
export { aheadOf };
