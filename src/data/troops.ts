import type { Faction, TroopId } from '../game/types';

export interface TroopDef {
  id: TroopId; name: string; faction: Faction; cost: number;
  hp: number; atk: number; def: number; spd: number; row: number; ranged: boolean; text: string;
}
export const TROOPS: Record<TroopId, TroopDef> = {
  lanciers: { id: 'lanciers', name: 'Lanciers-Épingles', faction: 'Rouille', cost: 5, hp: 120, atk: 15, def: 30, spd: 90, row: 0, ranged: false, text: 'Avant-garde : encaissent les premiers coups.' },
  tireurs: { id: 'tireurs', name: 'Tireurs-Bouchons', faction: 'Méca', cost: 6, hp: 70, atk: 25, def: 10, spd: 100, row: 2, ranged: true, text: 'Arrière-garde : dégâts constants à distance.' },
};
