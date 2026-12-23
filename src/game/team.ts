import { CHAMPIONS } from '../data/champions';
import { TROOPS } from '../data/troops';
import { synergies } from './synergy';
import type { ChampionId, GameState, OwnedChampion, TroopId } from './types';

export const levelMult = (o: OwnedChampion) => (1 + 0.08 * (o.level - 1)) * (1 + 0.12 * (o.stars - 1));

export function championStats(id: ChampionId, o: OwnedChampion) {
  const d = CHAMPIONS[id], m = levelMult(o);
  return { hp: Math.round(d.hp * m), atk: Math.round(d.atk * m), def: Math.round(d.def * m), spd: d.spd };
}

export const championPower = (id: ChampionId, o: OwnedChampion) => {
  const s = championStats(id, o);
  return Math.round((s.hp / 5 + s.atk * 1.5 + s.def + s.spd / 2) / 3);
};

export const deployedTroops = (s: GameState): Record<TroopId, number> => ({
  lanciers: Math.min(s.troops.lanciers, s.deploy.lanciers),
  tireurs: Math.min(s.troops.tireurs, s.deploy.tireurs),
});

export function squadPower(s: GameState): number {
  const troops = deployedTroops(s);
  const syn = synergies(s.team, troops);
  const bonus = (f: string) => 1 + (syn.find((x) => x.faction === f)?.bonus ?? 0);
  let total = 0;
  for (const p of s.team) total += championPower(p.id, s.champions[p.id]!) * bonus(CHAMPIONS[p.id].faction);
  for (const id of ['lanciers', 'tireurs'] as const)
    total += troops[id] * (TROOPS[id].hp / 36 + TROOPS[id].atk / 9) * bonus(TROOPS[id].faction);
  return Math.round(total);
}
