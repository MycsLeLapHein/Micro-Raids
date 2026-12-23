/**
 * Grande carte vue en biais : le sol est aplati (TILT), les objets ont une hauteur,
 * les personnages restent debout et se masquent selon leur profondeur.
 */
import { BIOMES } from '../data/biomes';
import { BASE_POS, FOG_CELL, MAP_H, MAP_W, OBSTACLES, TILT } from '../data/maps';
import type { Obstacle } from '../data/maps';
import { FOG_COLS, FOG_ROWS, exploredOf } from '../game/map/fog';
import { pointAt } from '../game/map/path';
import { isFight, levelPower } from '../game/map/targets';
import type { Target } from '../game/map/targets';
import { raidPos } from '../game/raid';
import type { BiomeId, GameState, Raid } from '../game/types';
import { hasSprite, sprite } from './sprites';

export interface Camera { x: number; y: number; zoom: number }
export const toScreen = (c: Camera, w: number, h: number, x: number, y: number): [number, number] =>
  [w / 2 + (x - c.x) * c.zoom, h / 2 + (y - c.y) * c.zoom * TILT];
export const toWorld = (c: Camera, w: number, h: number, sx: number, sy: number): [number, number] =>
  [c.x + (sx - w / 2) / c.zoom, c.y + (sy - h / 2) / (c.zoom * TILT)];

export const MARCH_COLORS = ['#ffe14d', '#5ee7ff', '#ff8ad8'];
export const marchColor = (r: Raid) => MARCH_COLORS[r.id % MARCH_COLORS.length];

const FLOORS: Record<BiomeId, [string, string, string]> = {
  evier: ['#c99a62', '#b8864f', '#8d6235'], potager: ['#7f9a45', '#6c8739', '#546b2a'], grenier: ['#a8875f', '#97764f', '#735737'],
};
const tiles = new Map<BiomeId, HTMLCanvasElement>();
const TILE = 1200;
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Texture de sol répétée : nette à tous les zooms et peu gourmande en mémoire. */
function tile(zone: BiomeId) {
  let c = tiles.get(zone);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = TILE;
  const g = c.getContext('2d')!;
  const [base, grain, dark] = FLOORS[zone];
  const rng = seeded(zone.length * 977);
  g.fillStyle = base; g.fillRect(0, 0, TILE, TILE);
  const inside = (r: number) => r + rng() * (TILE - 2 * r);
  for (let i = 0; i < 16; i++) {
    const r = 90 + rng() * 170, x = inside(r), y = inside(r);
    const spot = g.createRadialGradient(x, y, 0, x, y, r);
    spot.addColorStop(0, i % 2 ? 'rgba(255,235,190,.2)' : 'rgba(60,30,10,.2)');
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = spot; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = grain; g.lineWidth = 7;
  for (let y = 50; y < TILE; y += 100) {
    g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(400, y - 30, 800, y + 30, TILE, y);
    g.stroke();
  }
  for (let i = 0; i < 70; i++) {
    const kind = rng();
    g.save(); g.translate(inside(45), inside(45)); g.rotate(rng() * 6.3);
    g.lineCap = 'round';
    if (kind < 0.5) { g.fillStyle = dark; g.beginPath(); g.ellipse(0, 0, 4 + rng() * 10, 3 + rng() * 5, 0, 0, 7); g.fill(); }
    else if (kind < 0.85) { g.strokeStyle = '#f0d9a8'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 12 + rng() * 12, 0, 3.6); g.stroke(); }
    else { g.strokeStyle = '#90a4ae'; g.lineWidth = 5; g.beginPath(); g.roundRect(-30, -10, 60, 20, 10); g.moveTo(-18, -3); g.lineTo(22, -3); g.stroke(); }
    g.restore();
  }
  tiles.set(zone, c);
  return c;
}

const fog = { canvas: null as HTMLCanvasElement | null, key: '' };
const FOG_PX = 8;
/** Voile de brouillard en basse résolution : l'agrandissement adoucit ses bords. */
function fogLayer(explored: string) {
  fog.canvas ??= Object.assign(document.createElement('canvas'), { width: FOG_COLS * FOG_PX, height: FOG_ROWS * FOG_PX });
  if (fog.key !== explored) {
    fog.key = explored;
    const g = fog.canvas.getContext('2d')!;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, fog.canvas.width, fog.canvas.height);
    g.fillStyle = 'rgba(28,24,40,.93)'; g.fillRect(0, 0, fog.canvas.width, fog.canvas.height);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < explored.length; i++) {
      if (explored[i] !== '1') continue;
      const x = ((i % FOG_COLS) + 0.5) * FOG_PX, y = (Math.floor(i / FOG_COLS) + 0.5) * FOG_PX;
      const hole = g.createRadialGradient(x, y, FOG_PX * 0.4, x, y, FOG_PX * 1.3);
      hole.addColorStop(0, '#000'); hole.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = hole; g.fillRect(x - FOG_PX * 2, y - FOG_PX * 2, FOG_PX * 4, FOG_PX * 4);
    }
  }
  return fog.canvas;
}

const OBSTACLE_COLORS: Record<Obstacle['kind'], [string, string]> = {
  regle: ['#dfe6ea', '#90a4ae'], crayon: ['#fdd835', '#c49000'], gomme: ['#f48fb1', '#c2557a'],
  vis: ['#b0bec5', '#607d8b'], bobine: ['#e53935', '#8e1c1a'], boite: ['#c89a62', '#8a6236'],
};

/** Un objet en relief : ombre, flancs puis dessus, en coordonnées écran. */
function obstacle(g: CanvasRenderingContext2D, o: Obstacle, cam: Camera, w: number, h: number) {
  const [x, y] = toScreen(cam, w, h, o.x, o.y);
  const ow = o.w * cam.zoom, od = o.h * cam.zoom * TILT, up = o.height * cam.zoom;
  const [top, side] = OBSTACLE_COLORS[o.kind];
  g.lineWidth = Math.max(1.5, 4 * cam.zoom); g.strokeStyle = '#111';
  const paint = (fill: string, path: () => void) => { g.beginPath(); path(); g.fillStyle = fill; g.fill(); g.stroke(); };
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.fillRect(x + up * 0.35, y + up * 0.25, ow, od);
  if (o.kind === 'vis' || o.kind === 'bobine') {
    const cx = x + ow / 2, cy = y + od / 2, rx = ow / 2, ry = od / 2;
    paint(side, () => { g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); g.lineTo(cx - rx, cy - up); g.ellipse(cx, cy - up, rx, ry, 0, Math.PI, 0, true); g.closePath(); });
    paint(top, () => g.ellipse(cx, cy - up, rx, ry, 0, 0, 7));
    if (o.kind === 'vis') { paint(side, () => g.rect(cx - rx * 0.6, cy - up - ry * 0.12, rx * 1.2, ry * 0.24)); paint(side, () => g.rect(cx - rx * 0.12, cy - up - ry * 0.6, rx * 0.24, ry * 1.2)); }
    else { paint('#d7a86e', () => g.ellipse(cx, cy - up, rx * 0.5, ry * 0.5, 0, 0, 7)); paint('#5d4037', () => g.ellipse(cx, cy - up, rx * 0.18, ry * 0.18, 0, 0, 7)); }
    return;
  }
  paint(side, () => g.rect(x, y + od - up, ow, up));
  paint(top, () => g.roundRect(x, y - up, ow, od, o.kind === 'gomme' ? 18 * cam.zoom : 4 * cam.zoom));
  if (o.kind === 'regle') {
    for (let i = 1; i * 26 < o.w - 10; i++) { const tx = x + i * 26 * cam.zoom; g.beginPath(); g.moveTo(tx, y - up); g.lineTo(tx, y - up + od * (i % 5 ? 0.25 : 0.5)); g.stroke(); }
  } else if (o.kind === 'crayon') {
    const vertical = o.h > o.w, tip = 90 * cam.zoom * (vertical ? TILT : 1);
    paint('#ffcc99', () => {
      if (vertical) { g.moveTo(x, y - up); g.lineTo(x + ow / 2, y - up - tip); g.lineTo(x + ow, y - up); }
      else { g.moveTo(x + ow, y - up); g.lineTo(x + ow + tip, y - up + od / 2); g.lineTo(x + ow, y - up + od); }
      g.closePath();
    });
  } else if (o.kind === 'gomme') paint('#5c6bc0', () => g.rect(x + ow * 0.55, y - up, ow * 0.18, od));
  else { paint(side, () => g.rect(x + ow * 0.44, y - up, ow * 0.12, od)); paint('#fff3d6', () => g.rect(x + ow * 0.12, y - up + od * 0.2, ow * 0.25, od * 0.3)); }
}

function label(g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, color = '#fff') {
  g.font = `900 ${size}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.lineWidth = Math.max(3, size / 4); g.lineJoin = 'round'; g.strokeStyle = '#111';
  g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y);
}

/** Image posée debout sur le sol : (x, y) est le point d'appui. */
function stand(g: CanvasRenderingContext2D, name: string, x: number, y: number, size: number) {
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath(); g.ellipse(x, y, size * 0.4, size * 0.14, 0, 0, 7); g.fill();
  const img = sprite(name);
  if (img) g.drawImage(img, x - size / 2, y - size * 0.9, size, size);
  else { g.fillStyle = '#ef5350'; g.beginPath(); g.arc(x, y - size / 3, size / 4, 0, 7); g.fill(); }
}

export const spriteOfTarget = (t: Pick<Target, 'kind' | 'zone'>) =>
  t.kind === 'boss' ? BIOMES[t.zone].boss.sprite : t.kind === 'patrouille' ? BIOMES[t.zone].front.sprite : `gisement-${t.kind}`;
export const membersOf = (r: Raid): string[] =>
  r.squad.team.length ? r.squad.team.map((p) => p.id) : Object.entries(r.squad.troops).filter(([, n]) => n > 0).map(([id]) => id);

export interface Scene {
  state: GameState; targets: Target[]; power: number; clock: number; selected: [number, number] | null;
}

export function drawMap(g: CanvasRenderingContext2D, w: number, h: number, cam: Camera, scene: Scene) {
  const { state: s, targets: list, power, clock } = scene;
  const zone = s.zone, z = cam.zoom;
  g.fillStyle = '#1b140e'; g.fillRect(0, 0, w, h);
  const [ox, oy] = toScreen(cam, w, h, 0, 0);
  const custom = hasSprite(`carte-${zone}`) ? sprite(`carte-${zone}`) : null;
  if (custom) g.drawImage(custom, ox, oy, MAP_W * z, MAP_H * z * TILT);
  else {
    const pattern = g.createPattern(tile(zone), 'repeat')!;
    pattern.setTransform(new DOMMatrix([z, 0, 0, z * TILT, ox, oy]));
    g.fillStyle = pattern;
    const left = Math.max(0, ox), up = Math.max(0, oy);
    g.fillRect(left, up, Math.max(0, Math.min(w, ox + MAP_W * z) - left), Math.max(0, Math.min(h, oy + MAP_H * z * TILT) - up));
  }
  // Parois du tiroir : fond haut, bord avant bas.
  const wall = 110 * z, bw = MAP_W * z, bd = MAP_H * z * TILT;
  g.lineWidth = Math.max(2, 5 * z); g.strokeStyle = '#111'; g.fillStyle = '#6d4523';
  for (const [rx, ry, rw, rh] of [[ox - wall / 2, oy - wall, bw + wall, wall], [ox - wall / 2, oy, wall / 2, bd], [ox + bw, oy, wall / 2, bd], [ox - wall / 2, oy + bd, bw + wall, wall * 0.5]]) {
    g.fillRect(rx, ry, rw, rh); g.strokeRect(rx, ry, rw, rh);
  }

  const raids = s.raids.filter((r) => r.zone === zone);
  // Tracés de marche, au sol.
  for (const r of raids) {
    const k = r.phase === 'action' ? 1 : r.dur ? r.t / r.dur : 1;
    const points = [raidPos(r), ...r.path.filter((_, i) => i > 0 && pathLengthUntil(r, i) > k)];
    if (r.phase === 'action') continue;
    g.setLineDash([14, 10]); g.lineDashOffset = -clock * 36;
    for (const [lw, color] of [[7, '#111'], [3.5, marchColor(r)]] as const) {
      g.lineWidth = lw; g.strokeStyle = color; g.beginPath();
      points.forEach(([x, y], i) => { const p = toScreen(cam, w, h, x, y); if (i) g.lineTo(...p); else g.moveTo(...p); });
      g.stroke();
    }
    g.setLineDash([]);
  }
  if (scene.selected) {
    const [x, y] = toScreen(cam, w, h, ...scene.selected);
    const pulse = 1 + Math.sin(clock * 6) * 0.08;
    g.lineWidth = 4; g.strokeStyle = '#ffe14d';
    g.beginPath(); g.ellipse(x, y, 90 * z * pulse, 90 * z * TILT * pulse, 0, 0, 7); g.stroke();
  }

  // Objets debout, du fond vers l'avant.
  const far = z < 0.3;
  // Seuls les éléments proches de l'écran sont dessinés.
  const seen = (x: number, y: number, m = 420) => {
    const [sx, sy] = toScreen(cam, w, h, x, y);
    return sx > -m * z - 60 && sx < w + m * z + 60 && sy > -m * z - 60 && sy < h + m * z + 60;
  };
  const items: { y: number; draw: () => void }[] = OBSTACLES.filter((o) => seen(o.x + o.w / 2, o.y + o.h / 2, o.w + o.h))
    .map((o) => ({ y: o.y + o.h, draw: () => obstacle(g, o, cam, w, h) }));
  items.push({ y: BASE_POS[1], draw: () => stand(g, 'base', ...toScreen(cam, w, h, ...BASE_POS), Math.max(56, 260 * z)) });
  for (const t of list) {
    if (t.hidden || (t.wait && t.kind === 'patrouille') || !seen(...t.pos)) continue;
    items.push({
      y: t.pos[1],
      draw: () => {
        const [x, y] = toScreen(cam, w, h, ...t.pos);
        const size = Math.max(far ? 24 : 34, (t.kind === 'boss' ? 300 : isFight(t.kind) ? 170 : 140) * z);
        g.globalAlpha = t.wait || t.locked ? 0.4 : 1;
        stand(g, spriteOfTarget(t), x, y - (t.wait ? 0 : Math.abs(Math.sin(clock * 2 + x)) * 4 * z), size);
        g.globalAlpha = 1;
      },
    });
  }
  for (const r of raids) {
    const [wx, wy] = raidPos(r);
    items.push({
      y: wy + 1,
      draw: () => {
        const fighting = r.phase === 'action' && isFight(r.kind) && !r.result;
        let [x, y] = toScreen(cam, w, h, wx, wy);
        if (r.phase === 'action') { x -= 90 * z; y += 24 * z; }
        const names = membersOf(r).slice(0, 5);
        const size = Math.max(30, 120 * z);
        // Anneau de couleur et bannière de l'escouade.
        g.lineWidth = 3; g.strokeStyle = marchColor(r);
        g.beginPath(); g.ellipse(x, y, size * 0.85, size * 0.32, 0, 0, 7); g.stroke();
        names.slice().reverse().forEach((name, i, a) => {
          const k = a.length - 1 - i;
          const bob = r.phase === 'action' && !fighting ? 0 : Math.abs(Math.sin(clock * 8 + k)) * 6 * z;
          stand(g, name, x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * size * 0.34, y + (k % 2) * size * 0.1 - bob, size * (k ? 0.8 : 1));
        });
        g.fillStyle = marchColor(r); g.strokeStyle = '#111'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, y - size * 1.35); g.lineTo(x + size * 0.4, y - size * 1.22); g.lineTo(x, y - size * 1.08); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(x, y - size * 1.35); g.lineTo(x, y - size * 0.9); g.stroke();
        if (r.phase === 'retour' && r.loot) label(g, '🎒', x + size * 0.5, y - size * 0.7, Math.max(16, 50 * z));
        if (r.phase === 'action' && !isFight(r.kind)) label(g, '⛏️', x + size * 0.6 + Math.sin(clock * 10) * 4, y - size * 0.8, Math.max(18, 60 * z));
      },
    });
  }
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());

  // Brouillard par-dessus le monde, puis informations lisibles.
  g.imageSmoothingEnabled = true;
  g.drawImage(fogLayer(exploredOf(s, zone)), ox, oy, FOG_COLS * FOG_CELL * z, FOG_ROWS * FOG_CELL * z * TILT);

  const [bx, by] = toScreen(cam, w, h, ...BASE_POS);
  label(g, '🏠 Entrer', bx, by + 18, 14, '#ffe14d');
  for (const t of list) {
    const [x, y] = toScreen(cam, w, h, ...t.pos);
    if (t.hidden) {
      // Le Boss se devine dans la brume : un but à atteindre.
      if (t.kind === 'boss') label(g, '❓', x, y, 26);
      continue;
    }
    if ((t.wait && t.kind === 'patrouille') || !seen(...t.pos)) continue;
    const size = Math.max(far ? 24 : 34, (t.kind === 'boss' ? 300 : isFight(t.kind) ? 170 : 140) * z);
    const top = y - size * 0.95;
    if (t.wait) label(g, `⏳${t.wait}`, x, top, 12, '#ccc');
    else if (isFight(t.kind)) {
      const need = levelPower(t.level);
      label(g, far ? `${t.level}` : `${t.locked ? '🔒 ' : ''}Niv.${t.level} ⚡${need}`, x, top, far ? 12 : 13, power >= need ? '#8cff8c' : '#ff8a80');
      if (t.kind === 'boss' && !far) label(g, t.name, x, y + 16, 13, '#ffe14d');
    } else if (z > 0.45) label(g, t.name, x, y + 14, 11);
  }
  for (const r of raids) {
    if (r.phase !== 'action' || !isFight(r.kind) || r.result) continue;
    const [x, y] = toScreen(cam, w, h, ...pointAt(r.path, 1));
    label(g, '💥', x - 40 * z + Math.sin(clock * 17) * 10, y - 60 * z + Math.cos(clock * 13) * 10, Math.max(24, 80 * z));
    label(g, '👁 Voir', x, y + 34, 14, '#ffe14d');
  }
  const k = s.scout;
  if (k && k.zone === zone) {
    const f = k.dur ? k.t / k.dur : 1;
    const [x, y] = toScreen(cam, w, h, k.from[0] + (k.to[0] - k.from[0]) * f, k.from[1] + (k.to[1] - k.from[1]) * f);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, 16, 6, 0, 0, 7); g.fill();
    const dir = k.to[0] >= k.from[0] ? 1 : -1, lift = y - 50 - Math.sin(clock * 5) * 5;
    g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x + 24 * dir, lift); g.lineTo(x - 18 * dir, lift - 16); g.lineTo(x - 6 * dir, lift); g.lineTo(x - 18 * dir, lift + 12); g.closePath(); g.fill(); g.stroke();
  }
}

/** Fraction du trajet parcourue en arrivant au point `i`. */
function pathLengthUntil(r: Raid, i: number) {
  const d = r.path.slice(1).map((q, j) => Math.hypot(q[0] - r.path[j][0], q[1] - r.path[j][1]));
  const total = d.reduce((a, b) => a + b, 0);
  return total ? d.slice(0, i).reduce((a, b) => a + b, 0) / total : 1;
}

/** Mini-carte : sol, zones découvertes, cibles, escouades et cadre de la vue. */
export function drawMinimap(g: CanvasRenderingContext2D, w: number, h: number, cam: Camera, view: [number, number], scene: Scene) {
  const { state: s } = scene;
  const k = w / MAP_W, ky = h / MAP_H;
  g.fillStyle = FLOORS[s.zone][0]; g.fillRect(0, 0, w, h);
  g.fillStyle = FLOORS[s.zone][2];
  for (const o of OBSTACLES) g.fillRect(o.x * k, o.y * ky, o.w * k, o.h * ky);
  g.drawImage(fogLayer(exploredOf(s, s.zone)), 0, 0, FOG_COLS * FOG_CELL * k, FOG_ROWS * FOG_CELL * ky);
  const dot = (x: number, y: number, color: string, r: number) => {
    g.fillStyle = color; g.strokeStyle = '#111'; g.lineWidth = 1;
    g.beginPath(); g.arc(x * k, y * ky, r, 0, 7); g.fill(); g.stroke();
  };
  for (const t of scene.targets) {
    if (!t.hidden && !(t.wait && t.kind === 'patrouille')) dot(...t.pos, t.kind === 'boss' ? '#b71c1c' : t.kind === 'patrouille' ? '#ef5350' : t.kind === 'vis' ? '#cfd8dc' : '#ffb300', t.kind === 'boss' ? 4 : 2.5);
  }
  dot(...BASE_POS, '#42a5f5', 4);
  for (const r of s.raids.filter((x) => x.zone === s.zone)) dot(...raidPos(r), marchColor(r), 3);
  g.strokeStyle = '#fff'; g.lineWidth = 1.5;
  g.strokeRect((cam.x - view[0] / 2 / cam.zoom) * k, (cam.y - view[1] / 2 / (cam.zoom * TILT)) * ky, (view[0] / cam.zoom) * k, (view[1] / (cam.zoom * TILT)) * ky);
}

