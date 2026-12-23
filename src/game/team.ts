import { CHAMPIONS } from '../data/champions';
import { RESEARCH } from '../data/gear';
import { TROOP_IDS, TROOPS } from '../data/troops';
import { gearBonus } from './gear';
import { synergies } from './synergy';
import type { ChampionId, GameState, OwnedChampion, TroopId } from './types';

export const levelMult = (o: OwnedChampion) => (1 + 0.08 * (o.level - 1)) * (1 + 0.12 * (o.stars - 1));

export const researchMult = (s: GameState, id: 'blindage' | 'degats' | 'butin') => 1 + (s.research[id] * RESEARCH[id].perLevel) / 100;

/** Statistiques avec niveau, étoiles, équipement et recherches. */
export function championStats(game: GameState, id: ChampionId) {
  const d = CHAMPIONS[id], m = levelMult(game.champions[id]!), g = gearBonus(game, id);
  return {
    hp: Math.round(d.hp * m * (1 + g.hp / 100)),
    atk: Math.round(d.atk * m * (1 + g.atk / 100) * researchMult(game, 'degats')),
    def: Math.round(d.def * m * (1 + g.def / 100)),
    spd: Math.round(d.spd * (1 + g.spd / 100)),
  };
}

export const championPower = (game: GameState, id: ChampionId) => {
  const s = championStats(game, id);
  return Math.round((s.hp / 5 + s.atk * 1.5 + s.def + s.spd / 2) / 3);
};

export const deployedTroops = (s: GameState) =>
  Object.fromEntries(TROOP_IDS.map((id) => [id, Math.min(s.troops[id], s.deploy[id])])) as Record<TroopId, number>;

export function squadPower(s: GameState, team = s.team, troops = deployedTroops(s)): number {
  const syn = synergies(team, troops);
  const bonus = (f: string) => 1 + (syn.find((x) => x.faction === f)?.bonus ?? 0);
  let total = 0;
  for (const p of team) total += championPower(s, p.id) * bonus(CHAMPIONS[p.id].faction);
  for (const id of TROOP_IDS)
    total += troops[id] * ((TROOPS[id].hp * researchMult(s, 'blindage')) / 36 + (TROOPS[id].atk * researchMult(s, 'degats')) / 9) * bonus(TROOPS[id].faction ?? '');
  return Math.round(total);
}
