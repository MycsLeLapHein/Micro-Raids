import type { Faction, TroopId } from '../game/types';

export interface TroopDef {
  id: TroopId; name: string; faction: Faction | null; cost: number; costVis: number; caserne: number;
  hp: number; atk: number; def: number; spd: number; row: number; ranged: boolean; splash: boolean; text: string;
}
export const TROOPS: Record<TroopId, TroopDef> = {
  lanciers: { id: 'lanciers', name: 'Lanciers-Épingles', faction: 'Rouille', cost: 5, costVis: 0, caserne: 1, hp: 120, atk: 15, def: 30, spd: 90, row: 0, ranged: false, splash: false, text: 'Avant-garde : encaissent les premiers coups.' },
  sapeurs: { id: 'sapeurs', name: 'Sapeurs-Pétards', faction: 'Feu', cost: 10, costVis: 5, caserne: 3, hp: 80, atk: 45, def: 10, spd: 70, row: 1, ranged: false, splash: true, text: "Explosifs : frappent toute une ligne ennemie. Caserne niveau 3." },
  tireurs: { id: 'tireurs', name: 'Tireurs-Bouchons', faction: 'Méca', cost: 6, costVis: 0, caserne: 1, hp: 70, atk: 25, def: 10, spd: 100, row: 2, ranged: true, splash: false, text: 'Arrière-garde : dégâts constants à distance.' },
  porteurs: { id: 'porteurs', name: 'Porteurs de Butin', faction: null, cost: 8, costVis: 0, caserne: 1, hp: 100, atk: 5, def: 10, spd: 80, row: 2, ranged: false, splash: false, text: '+2 % de butin par porteur survivant (50 % max).' },
};
export const TROOP_IDS = Object.keys(TROOPS) as TroopId[];
