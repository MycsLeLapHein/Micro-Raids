import { CHAMPIONS } from '../data/champions';
import { TROOPS } from '../data/troops';
import type { Faction, Placement, TroopId } from './types';

export interface Synergy { faction: Faction; count: number; bonus: number }

/**
 * Compte les factions de l'escouade. Un type de troupe déployé compte pour +1
 * si au moins un Champion de sa faction est présent. 2 : +10 %, 3 : +20 %, 5 : +35 % (PV/ATK).
 */
export function synergies(team: Placement[], troops: Record<TroopId, number>): Synergy[] {
  const count = new Map<Faction, number>();
  for (const p of team) {
    const f = CHAMPIONS[p.id].faction;
    count.set(f, (count.get(f) ?? 0) + 1);
  }
  for (const id of ['lanciers', 'tireurs'] as const) {
    const f = TROOPS[id].faction;
    if (troops[id] > 0 && count.has(f)) count.set(f, count.get(f)! + 1);
  }
  return [...count].map(([faction, n]) => ({ faction, count: n, bonus: n >= 5 ? 0.35 : n >= 3 ? 0.2 : n >= 2 ? 0.1 : 0 }));
}
