import { BALANCE } from '../data/balance';
import { BUILDINGS } from '../data/buildings';
import { TROOPS } from '../data/troops';
import type { BuildingId, GameState, Pending, TroopId } from './types';

export const pileMultiplier = (s: GameState) => 1 + 0.1 * s.buildings.pile;
/** Vis & Métal par minute, avant bonus de la pile. */
export const foundryRate = (level: number) => (level <= 0 ? 0 : 15 * level * 1.1 ** (level - 1));
export const troopCapacity = (level: number) => (level <= 0 ? 0 : 50 + 15 * (level - 1));
export const trainRate = (level: number) => 4 * level; // troupes / minute
export const energyRate = (pileLevel: number) => pileLevel; // énergie / minute
export const upgradeCost = (id: BuildingId, level: number) =>
  Math.round(BUILDINGS[id].baseCost * BUILDINGS[id].growth ** level);

/** Gains de patrouille par minute, selon le dernier niveau validé. */
export function patrolRate(cleared: number): Pending {
  if (cleared <= 0) return { vis: 0, resine: 0, boulons: 0, xp: 0 };
  return { vis: 4 + 2 * cleared, resine: 3 + cleared, xp: 4 + 2 * cleared, boulons: 0.4 + 0.04 * cleared };
}

/** Production totale par minute (base + patrouille, bonus pile inclus). */
export function totalRate(s: GameState): Pending {
  const m = pileMultiplier(s);
  const p = patrolRate(s.cleared);
  return { vis: (foundryRate(s.buildings.fonderie) + p.vis) * m, resine: p.resine * m, boulons: p.boulons * m, xp: p.xp * m };
}

export const troopTotal = (s: GameState) => s.troops.lanciers + s.troops.tireurs;

/** Entraîne `units` troupes (fractionnaires) tant qu'il reste de la place et de la résine. */
function train(s: GameState, units: number) {
  const cap = troopCapacity(s.buildings.caserne);
  s.trainProgress += units;
  while (s.trainProgress >= 1) {
    if (troopTotal(s) >= cap) { s.trainProgress = 0; return; }
    const share = s.troops.lanciers / Math.max(1, troopTotal(s));
    let id: TroopId = s.lancerShare > 0 && (share < s.lancerShare || s.lancerShare >= 1) ? 'lanciers' : 'tireurs';
    if (s.resources.resine < TROOPS[id].cost) { s.trainProgress = 0; return; }
    s.resources.resine -= TROOPS[id].cost;
    s.troops[id] += 1;
    s.trainProgress -= 1;
  }
}

/**
 * Fait avancer le temps jusqu'à `now` (en ligne comme hors ligne).
 * L'absence prise en compte est plafonnée à 12 h. Modifie l'état en place.
 */
export function advance(s: GameState, now: number): { elapsedMs: number } {
  const elapsedMs = Math.min(Math.max(0, now - s.lastSaveTime), BALANCE.afkCapMs);
  const min = elapsedMs / 60000;
  const rate = totalRate(s);
  // La réserve en attente est elle aussi plafonnée à 12 h de production.
  const capMin = BALANCE.afkCapMs / 60000;
  for (const k of ['vis', 'resine', 'boulons', 'xp'] as const) {
    const cap = rate[k] * capMin;
    s.pending[k] = Math.max(s.pending[k], Math.min(s.pending[k] + rate[k] * min, cap));
  }
  s.resources.energie = Math.min(BALANCE.energyMax, s.resources.energie + energyRate(s.buildings.pile) * min);
  train(s, trainRate(s.buildings.caserne) * min);
  s.lastSaveTime = now;
  return { elapsedMs };
}

/** « Tout récolter » : verse la partie entière des gains en attente. */
export function collect(s: GameState) {
  for (const k of ['vis', 'resine', 'boulons', 'xp'] as const) {
    const n = Math.floor(s.pending[k]);
    s.pending[k] -= n;
    if (k === 'xp') s.xp += n;
    else s.resources[k] += n;
  }
}
