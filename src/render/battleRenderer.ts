import { BIOMES } from '../data/biomes';
import { survivors } from '../game/combat/engine';
import type { Battle, CombatEvent, Unit } from '../game/combat/engine';
import type { BiomeId } from '../game/types';
import { hasSprite, sprite } from './sprites';

export const VIEW_W = 480;
export const VIEW_H = 330;

interface Floater { x: number; y: number; text: string; color: string; t: number; size: number }
interface Shot { x1: number; y1: number; x2: number; y2: number; t: number; color: string }

export function position(u: Unit) {
  const dx = u.troop ? { lanciers: 207, sapeurs: 150, tireurs: 93, porteurs: 40 }[u.troop] : [195, 125, 55][u.row];
  const x = u.side === 0 ? dx : VIEW_W - dx;
  const y = u.lane === 3 ? 292 : 100 + u.lane * 66;
  return { x, y };
}
const sizeOf = (u: Unit) => (u.boss ? 120 : u.troop ? 36 : 62);

export class BattleRenderer {
  private floaters: Floater[] = [];
  private shots: Shot[] = [];
  private banner: { text: string; t: number; side: 0 | 1 } | null = null;
  private bg = new Map<BiomeId, HTMLCanvasElement>();
  private clock = 0;

  reset() { this.floaters = []; this.shots = []; this.banner = null; }

  push(events: CombatEvent[]) {
    for (const e of events) {
      if (e.type === 'attack') {
        if (!e.from.ranged) continue;
        const a = position(e.from), b = position(e.to);
        this.shots.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, t: 0.15, color: e.from.side === 0 ? '#fff176' : '#ff5252' });
      } else if (e.type === 'ultimate') {
        this.banner = { text: `${e.from.name} : ${e.name} !`, t: 1.1, side: e.from.side };
      } else {
        const p = position(e.target);
        const heal = e.type === 'heal';
        this.floaters.push({
          x: p.x + (Math.random() - 0.5) * 30, y: p.y - 26, t: 0.9,
          text: (heal ? '+' : '') + e.value,
          color: heal ? '#69f06e' : e.target.side === 0 ? '#ff6b6b' : '#fff',
          size: e.value >= 200 ? 22 : 15,
        });
      }
    }
    if (this.floaters.length > 40) this.floaters.splice(0, this.floaters.length - 40);
  }

  /** Décor dessiné une seule fois par biome. */
  private background(id: BiomeId) {
    let c = this.bg.get(id);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = VIEW_W * 2; c.height = VIEW_H * 2;
    const g = c.getContext('2d')!;
    g.scale(2, 2);
    const col = BIOMES[id].colors;
    const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, col.top); grad.addColorStop(0.55, col.bottom);
    g.fillStyle = grad; g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.lineWidth = 3; g.strokeStyle = '#111';
    const shape = (fill: string, draw: () => void) => { g.beginPath(); draw(); g.fillStyle = fill; g.fill(); g.stroke(); };
    if (id === 'evier') {
      // Parois du tiroir, règle et vis.
      shape('#c8955a', () => g.rect(-5, 10, 490, 40));
      shape('#cfd8dc', () => g.rect(40, 34, 170, 20));
      for (let x = 50; x < 200; x += 14) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x, 43); g.stroke(); }
      for (const [x, y] of [[300, 40], [420, 28]]) { shape(col.deco, () => g.arc(x, y, 18, 0, 7)); g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + 10, y); g.stroke(); }
    } else if (id === 'grenier') {
      for (const [x, y, w, h] of [[10, 20, 80, 60], [40, -10, 50, 32], [390, 30, 90, 50], [300, 48, 60, 30]]) shape('#b98a55', () => g.rect(x, y, w, h));
      g.beginPath(); for (let k = 0; k <= 4; k++) { g.moveTo(480, 0); g.lineTo(390 + k * 18, 70 - k * 14); } g.strokeStyle = col.deco; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = '#111'; g.lineWidth = 3;
    } else {
      for (let x = -10; x < VIEW_W; x += 34) shape('#4f9d3a', () => { g.moveTo(x, 80); g.quadraticCurveTo(x + 6, 20, x + 26, 4 + (x % 5) * 6); g.quadraticCurveTo(x + 18, 40, x + 22, 80); });
      for (const [x, y] of [[70, 46], [390, 36]]) shape(col.deco, () => g.arc(x, y, 24, 0, 7));
    }
    shape(col.floor, () => { g.moveTo(-5, 76); g.quadraticCurveTo(240, 62, 485, 76); g.lineTo(485, 335); g.lineTo(-5, 335); });
    this.bg.set(id, c);
    return c;
  }

  draw(g: CanvasRenderingContext2D, b: Battle, dt: number) {
    this.clock += dt;
    // Un fichier assets/sprites/fond-<zone>.png remplace le décor dessiné.
    const custom = hasSprite(`fond-${b.biome}`) ? sprite(`fond-${b.biome}`) : null;
    g.drawImage(custom ?? this.background(b.biome), 0, 0, VIEW_W, VIEW_H);
    const order = [...b.units].sort((a, c) => position(a).y - position(c).y);
    for (const u of order) this.unit(g, u);

    this.shots = this.shots.filter((s) => (s.t -= dt) > 0);
    for (const s of this.shots) {
      const k = 1 - s.t / 0.15;
      const x = s.x1 + (s.x2 - s.x1) * k, y = s.y1 + (s.y2 - s.y1) * k;
      g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = s.color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke();
    }

    this.floaters = this.floaters.filter((f) => (f.t -= dt) > 0);
    g.textAlign = 'center';
    for (const f of this.floaters) {
      this.text(g, f.text, f.x, f.y - (0.9 - f.t) * 32, f.size, f.color, Math.min(1, f.t * 3));
    }
    if (this.banner && (this.banner.t -= dt) > 0) {
      this.text(g, this.banner.text, VIEW_W / 2, 42, 20, this.banner.side === 0 ? '#ffe14d' : '#ff8a80', 1);
    }
  }

  private text(g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, color: string, alpha: number) {
    g.globalAlpha = alpha;
    g.font = `900 ${size}px system-ui, sans-serif`;
    g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#111';
    g.strokeText(t, x, y); g.fillStyle = color; g.fillText(t, x, y);
    g.globalAlpha = 1;
  }

  private bar(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ratio: number, color: string) {
    g.fillStyle = '#111'; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
    g.fillStyle = '#444'; g.fillRect(x, y, w, h);
    g.fillStyle = color; g.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
  }

  private unit(g: CanvasRenderingContext2D, u: Unit) {
    const p = position(u), size = sizeOf(u), dir = u.side === 0 ? 1 : -1;
    if (u.hp <= 0) {
      g.globalAlpha = 0.6; g.font = `${size * 0.4}px system-ui`; g.textAlign = 'center';
      g.fillText('💥', p.x, p.y + 8); g.globalAlpha = 1;
      return;
    }
    const x = p.x + Math.sin((Math.min(u.lunge, 0.2) / 0.2) * Math.PI) * 14 * dir;
    const y = p.y + Math.sin(this.clock * 4 + p.x) * 1.5;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath(); g.ellipse(x, p.y + size * 0.42, size * 0.38, 6, 0, 0, 7); g.fill();

    const img = sprite(u.sprite);
    const draw = (cx: number, cy: number, s: number) => {
      if (img) g.drawImage(img, cx - s / 2, cy - s / 2, s, s);
      else {
        g.fillStyle = u.side === 0 ? '#42a5f5' : '#ef5350';
        g.beginPath(); g.arc(cx, cy, s * 0.35, 0, 7); g.fill();
      }
    };
    g.globalAlpha = u.flash > 0 ? 0.55 : 1;
    if (u.troop) {
      const n = Math.min(2, survivors(u));
      for (let i = n - 1; i >= 0; i--) draw(x - i * 14 * dir, y, size);
    } else draw(x, y, size);
    g.globalAlpha = 1;

    if (u.shield > 0) {
      g.strokeStyle = '#80d8ff'; g.lineWidth = 4;
      g.beginPath(); g.arc(x, y, size * 0.55, 0, 7); g.stroke();
    }
    const w = u.boss ? 100 : u.troop ? 40 : 48, top = p.y - size / 2 - 6;
    this.bar(g, p.x - w / 2, top, w, 5, u.hp / u.maxHp, u.side === 0 ? '#4ade80' : '#ef4444');
    if (u.champion || u.boss) this.bar(g, p.x - w / 2, top + 8, w, 3, u.gauge / 100, '#ffd600');
    g.textAlign = 'center';
    if (u.troop) this.text(g, `×${survivors(u)}`, p.x, p.y + 30, 12, '#fff', 1);
    if (u.rare) this.text(g, '✨ RARE', p.x, top - 6, 13, '#ffe14d', 1);
    const status = (u.stun > 0 ? '💫' : '') + (u.dotTime > 0 ? (u.side === 0 ? '☠️' : '🔥') : '') + (u.atkBuff > 0 ? '⚔️' : '') + (u.defBuff > 0 ? '🛡️' : '');
    if (status) { g.font = '12px system-ui'; g.fillText(status, p.x, top - 4); }
  }
}
