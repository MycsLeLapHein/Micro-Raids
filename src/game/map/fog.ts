/** Brouillard de guerre : la carte est découverte case par case. */
import { BASE_POS, FOG_CELL, MAP_H, MAP_W, RAID } from '../../data/maps';
import type { BiomeId, GameState } from '../types';

export const FOG_COLS = Math.ceil(MAP_W / FOG_CELL);
export const FOG_ROWS = Math.ceil(MAP_H / FOG_CELL);

function around(cells: string[], x: number, y: number, radius: number) {
  let changed = false;
  for (let r = 0; r < FOG_ROWS; r++) for (let c = 0; c < FOG_COLS; c++) {
    const i = r * FOG_COLS + c;
    if (cells[i] === '0' && Math.hypot((c + 0.5) * FOG_CELL - x, (r + 0.5) * FOG_CELL - y) <= radius) { cells[i] = '1'; changed = true; }
  }
  return changed;
}

const fresh = () => {
  const cells = Array<string>(FOG_COLS * FOG_ROWS).fill('0');
  around(cells, BASE_POS[0], BASE_POS[1], RAID.sight.base);
  return cells.join('');
};
const initial = fresh();

export const exploredOf = (s: GameState, zone: BiomeId) => {
  const e = s.explored[zone];
  return e?.length === initial.length ? e : initial;
};

export function isExplored(s: GameState, zone: BiomeId, x: number, y: number) {
  const c = Math.max(0, Math.min(FOG_COLS - 1, Math.floor(x / FOG_CELL)));
  const r = Math.max(0, Math.min(FOG_ROWS - 1, Math.floor(y / FOG_CELL)));
  return exploredOf(s, zone)[r * FOG_COLS + c] === '1';
}

export function reveal(s: GameState, zone: BiomeId, x: number, y: number, radius: number) {
  const cells = exploredOf(s, zone).split('');
  if (around(cells, x, y, radius)) s.explored[zone] = cells.join('');
}

export const exploredRatio = (s: GameState, zone: BiomeId) =>
  exploredOf(s, zone).split('').filter((c) => c === '1').length / (FOG_COLS * FOG_ROWS);
