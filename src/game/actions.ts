import { BALANCE } from '../data/balance';
import { BIOMES, MAX_LEVEL } from '../data/biomes';
import { researchCost } from '../data/gear';
import { placeBuilt } from './house';
import { foundryRate, pileMultiplier, upgradeCost, upgradeCuivre } from './economy';
import type { BiomeId, BuildingId, ChampionId, GameState, ResearchId, TroopId } from './types';

export function upgradeBuilding(s: GameState, id: BuildingId) {
  const cost = upgradeCost(id, s.buildings[id]);
  const cuivre = upgradeCuivre(id, s.buildings[id]);
  if (s.resources.vis < cost || s.resources.cuivre < cuivre) return;
  s.resources.vis -= cost;
  s.resources.cuivre -= cuivre;
  s.buildings[id] += 1;
  s.layout = placeBuilt(s.buildings, s.layout);
}

export function research(s: GameState, id: ResearchId) {
  const c = researchCost(s.research[id]);
  if (s.research[id] >= s.buildings.labo || s.resources.vis < c.vis || s.resources.cuivre < c.cuivre) return;
  s.resources.vis -= c.vis;
  s.resources.cuivre -= c.cuivre;
  s.research[id] += 1;
}

export function surcharge(s: GameState) {
  if (s.resources.energie < BALANCE.surchargeCost) return;
  s.resources.energie -= BALANCE.surchargeCost;
  s.resources.vis += Math.floor(foundryRate(s.buildings.fonderie) * pileMultiplier(s) * BALANCE.surchargeMinutes);
}

export const levelCost = (level: number) => ({ xp: Math.round(60 * level ** 1.8), vis: Math.round(40 * level ** 1.6) });

export function levelUp(s: GameState, id: ChampionId) {
  const o = s.champions[id];
  if (!o || o.level >= BALANCE.maxChampionLevel) return;
  const c = levelCost(o.level);
  if (s.xp < c.xp || s.resources.vis < c.vis) return;
  s.xp -= c.xp;
  s.resources.vis -= c.vis;
  o.level += 1;
}

/** Place (ou déplace) un champion sur une case ; échange si la case est occupée. */
export function placeChampion(s: GameState, id: ChampionId, row: number, lane: number) {
  if (!s.champions[id]) return;
  const current = s.team.find((p) => p.id === id);
  const occupant = s.team.find((p) => p.row === row && p.lane === lane);
  if (occupant?.id === id) return;
  if (current) {
    if (occupant) { occupant.row = current.row; occupant.lane = current.lane; }
    current.row = row; current.lane = lane;
  } else {
    if (occupant) s.team = s.team.filter((p) => p !== occupant);
    else if (s.team.length >= BALANCE.maxTeam) return;
    s.team.push({ id, row, lane });
  }
}

export function removeChampion(s: GameState, id: ChampionId) {
  s.team = s.team.filter((p) => p.id !== id);
}

export function setDeploy(s: GameState, id: TroopId, n: number) {
  s.deploy[id] = Math.max(0, Math.min(200, n));
}

/** Plus haut niveau jouable : le suivant du dernier validé. */
export const unlockedLevel = (s: GameState) =>
  Math.min(s.buildings.radar > 0 ? MAX_LEVEL : BIOMES.potager.last, s.cleared + 1);
export const biomeUnlocked = (s: GameState, b: BiomeId) => unlockedLevel(s) >= BIOMES[b].first;

export function selectZone(s: GameState, zone: BiomeId) {
  if (biomeUnlocked(s, zone)) s.zone = zone;
}
