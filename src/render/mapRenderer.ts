import { BIOMES } from '../data/biomes';
import { BASE_POS, MAP_H, MAP_W, OBSTACLES } from '../data/maps';
import { pointAt } from '../game/map/path';
import { isFight, levelPower } from '../game/map/targets';
import type { Target } from '../game/map/targets';
import type { BiomeId, GameState } from '../game/types';
import { hasSprite, sprite } from './sprites';

const cache = new Map<BiomeId, HTMLCanvasElement>();
const FLOORS: Record<BiomeId, [string, string]> = { evier: ['#c99a62', '#b8864f'], potager: ['#7a5232', '#6b4529'], grenier: ['#a8875f', '#97764f'] };

/** Décor procédural, dessiné une fois par zone. */
function decor(zone: BiomeId) {
  let c = cache.get(zone);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = MAP_W; c.height = MAP_H;
  const g = c.getContext('2d')!;
  const [base, grain] = FLOORS[zone];
  g.fillStyle = base; g.fillRect(0, 0, MAP_W, MAP_H);
  g.strokeStyle = grain; g.lineWidth = 6;
  for (let y = 30; y < MAP_H; y += 55) {
    g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(400, y - 22, 900, y + 26, MAP_W, y - 6);
    g.stroke();
  }
  g.strokeStyle = '#111';
  const shape = (fill: string, draw: () => void) => {
    g.beginPath(); draw(); g.fillStyle = fill; g.fill(); g.lineWidth = 5; g.stroke();
  };
  for (const o of OBSTACLES) {
    const vertical = o.h > o.w;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(o.x + 12, o.y + 14, o.w, o.h);
    if (o.kind === 'regle') {
      shape(zone === 'potager' ? '#8d6e63' : '#cfd8dc', () => g.roundRect(o.x, o.y, o.w, o.h, 6));
      g.lineWidth = 3;
      for (let x = o.x + 14, i = 0; x < o.x + o.w - 8; x += 18, i++) {
        g.beginPath(); g.moveTo(x, o.y); g.lineTo(x, o.y + (i % 5 ? 14 : 28)); g.stroke();
      }
    } else if (o.kind === 'crayon') {
      const color = zone === 'potager' ? '#43a047' : vertical ? '#fdd835' : '#1e88e5';
      shape(color, () => g.rect(o.x, o.y + (vertical ? 50 : 0), o.w - (vertical ? 0 : 60), o.h - (vertical ? 50 : 0)));
      shape('#ffcc99', () => {
        if (vertical) { g.moveTo(o.x, o.y + 50); g.lineTo(o.x + o.w / 2, o.y); g.lineTo(o.x + o.w, o.y + 50); }
        else { g.moveTo(o.x + o.w - 60, o.y); g.lineTo(o.x + o.w, o.y + o.h / 2); g.lineTo(o.x + o.w - 60, o.y + o.h); }
        g.closePath();
      });
    } else if (o.kind === 'gomme') {
      shape(zone === 'potager' ? '#e53935' : zone === 'grenier' ? '#b98a55' : '#f48fb1', () => g.roundRect(o.x, o.y, o.w, o.h, 24));
      shape('#5c6bc0', () => g.rect(o.x + o.w * 0.55, o.y, o.w * 0.2, o.h));
    } else {
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2, r = Math.min(o.w, o.h) / 2;
      shape(zone === 'potager' ? '#9e9d24' : '#90a4ae', () => g.arc(cx, cy, r, 0, 7));
      shape('#546e7a', () => g.rect(cx - r * 0.6, cy - 10, r * 1.2, 20));
      shape('#546e7a', () => g.rect(cx - 10, cy - r * 0.6, 20, r * 1.2));
    }
  }
  // Parois.
  g.lineWidth = 34; g.strokeStyle = '#5d3b1e'; g.strokeRect(0, 0, MAP_W, MAP_H);
  g.lineWidth = 6; g.strokeStyle = '#111'; g.strokeRect(17, 17, MAP_W - 34, MAP_H - 34);
  cache.set(zone, c);
  return c;
}

function text(g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, color = '#fff') {
  g.font = `900 ${size}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#111';
  g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y);
}

function icon(g: CanvasRenderingContext2D, name: string, x: number, y: number, size: number) {
  const img = sprite(name);
  if (img) g.drawImage(img, x - size / 2, y - size / 2, size, size);
  else { g.fillStyle = '#ef5350'; g.beginPath(); g.arc(x, y, size / 3, 0, 7); g.fill(); }
}

export const spriteOfTarget = (t: Pick<Target, 'kind' | 'zone'>) =>
  t.kind === 'boss' ? BIOMES[t.zone].boss.sprite : t.kind === 'patrouille' ? BIOMES[t.zone].front.sprite : `gisement-${t.kind}`;

export function drawMap(g: CanvasRenderingContext2D, s: GameState, list: Target[], power: number, clock: number) {
  const zone = s.zone;
  const custom = hasSprite(`carte-${zone}`) ? sprite(`carte-${zone}`) : null;
  g.drawImage(custom ?? decor(zone), 0, 0, MAP_W, MAP_H);
  const raid = s.raid?.zone === zone ? s.raid : null;

  if (raid) {
    g.setLineDash([18, 14]); g.lineDashOffset = -clock * 40;
    for (const [w, c] of [[12, '#111'], [6, '#ffe14d']] as const) {
      g.lineWidth = w; g.strokeStyle = c; g.beginPath();
      raid.path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }
    g.setLineDash([]);
  }

  icon(g, 'base', BASE_POS[0], BASE_POS[1], 150);
  text(g, 'Ma Base', BASE_POS[0], BASE_POS[1] + 98, 28, '#ffe14d');

  for (const t of list) {
    const [x, y] = t.pos;
    const size = t.kind === 'boss' ? 170 : isFight(t.kind) ? 100 : 90;
    const gone = t.wait > 0;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath(); g.ellipse(x, y + size * 0.42, size * 0.45, size * 0.13, 0, 0, 7); g.fill();
    g.globalAlpha = gone || t.locked ? 0.35 : 1;
    icon(g, spriteOfTarget(t), x, y + (gone ? 0 : Math.sin(clock * 3 + x) * 4), size);
    g.globalAlpha = 1;
    const top = y - size / 2 - 8;
    if (gone) text(g, `⏳ ${t.wait} s`, x, top, 26, '#ccc');
    else if (isFight(t.kind)) {
      const need = levelPower(t.level);
      text(g, `${t.locked ? '🔒 ' : ''}Niv. ${t.level} · ⚡${need}`, x, top, 28, power >= need ? '#8cff8c' : '#ff8a80');
      if (t.kind === 'boss') text(g, t.locked ? 'Gardien de la sortie' : t.name, x, y + size / 2 + 30, 26, '#ffe14d');
    } else text(g, t.name, x, y + size / 2 + 24, 22);
  }

  if (raid) {
    const k = raid.phase === 'action' ? 1 : raid.dur ? raid.t / raid.dur : 1;
    let [x, y] = pointAt(raid.path, k);
    if (raid.phase === 'action') {
      // Au contact : un peu en retrait de la cible, avec un nuage de bagarre.
      [x, y] = pointAt(raid.path, 0.94);
      if (isFight(raid.kind) && !raid.result) {
        const [tx, ty] = raid.path[raid.path.length - 1];
        text(g, '💥', tx + Math.sin(clock * 17) * 24, ty + Math.cos(clock * 13) * 24, 64);
        text(g, '👁 Voir le combat', tx, ty + 96, 30, '#ffe14d');
      } else if (!isFight(raid.kind)) text(g, '⛏️', x + Math.sin(clock * 10) * 12, y - 60, 46);
    }
    const members = [...raid.squad.team.map((p) => p.id as string)];
    if (!members.length) members.push(...Object.entries(raid.squad.troops).filter(([, n]) => n > 0).map(([id]) => id));
    members.slice(0, 5).reverse().forEach((name, i, a) => icon(g, name, x - (a.length - 1 - i) * 24, y - 8 + Math.sin(clock * 9 + i) * 5, 72));
    if (raid.phase === 'retour' && raid.loot) text(g, '🎒', x + 34, y - 34, 40);
  }
}
