/** Intérieur de la maison : chaque bâtiment construit occupe une case. */
import { BUILDING_IDS } from '../data/buildings';
import { upgradeBuilding } from './actions';
import type { BuildingId, GameState } from './types';

export const HOUSE_COLS = 4;
export const HOUSE_ROWS = 4;
export const PLOTS = HOUSE_COLS * HOUSE_ROWS;

export const buildingAt = (s: GameState, plot: number) => BUILDING_IDS.find((id) => s.layout[id] === plot);

/** Donne une case à chaque bâtiment construit qui n'en a pas (anciennes sauvegardes, onglet Base). */
export function placeBuilt(levels: GameState['buildings'], layout: GameState['layout']): GameState['layout'] {
  const out = { ...layout };
  for (const id of BUILDING_IDS) {
    if (levels[id] <= 0 || out[id] !== undefined) continue;
    const used = new Set(Object.values(out));
    out[id] = [5, 6, 9, 10, 1, 2, ...Array(PLOTS).keys()].find((p) => !used.has(p))!;
  }
  return out;
}

/** Construit un bâtiment sur une case libre. */
export function buildAt(s: GameState, id: BuildingId, plot: number): boolean {
  if (s.buildings[id] > 0 || buildingAt(s, plot) || plot < 0 || plot >= PLOTS) return false;
  upgradeBuilding(s, id);
  if (s.buildings[id] === 0) return false;
  s.layout[id] = plot;
  return true;
}

/** Déplace un bâtiment ; échange les places si la case est prise. */
export function moveBuilding(s: GameState, id: BuildingId, plot: number) {
  const from = s.layout[id];
  if (from === undefined || plot < 0 || plot >= PLOTS) return;
  const other = buildingAt(s, plot);
  if (other && other !== id) s.layout[other] = from;
  s.layout[id] = plot;
}
