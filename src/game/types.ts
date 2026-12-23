export type Faction = 'Rouille' | 'Feu' | 'Méca' | 'Venin' | 'Électricité';
export type Rarity = 'R' | 'SR' | 'SSR';
export type ChampionId = 'bouchon' | 'pyrobic' | 'elastika' | 'docseve' | 'klick' | 'trombo';
export type TroopId = 'lanciers' | 'tireurs';
export type BuildingId = 'fonderie' | 'caserne' | 'pile';
export type BiomeId = 'evier' | 'potager';

export interface Resources { vis: number; resine: number; energie: number; boulons: number }
/** Gains en attente du bouton « Tout récolter ». */
export interface Pending { vis: number; resine: number; boulons: number; xp: number }
export interface OwnedChampion { level: number; stars: number }
/** row : 0 avant-garde, 1 milieu, 2 arrière-garde. lane : 0..2 (haut → bas). */
export interface Placement { id: ChampionId; row: number; lane: number }

export interface GameState {
  version: 1;
  lastSaveTime: number;
  resources: Resources;
  xp: number;
  pending: Pending;
  buildings: Record<BuildingId, number>;
  troops: Record<TroopId, number>;
  /** Fraction d'unité en cours d'entraînement. */
  trainProgress: number;
  /** Part de Lanciers visée par la Caserne (0..1). */
  lancerShare: number;
  /** Nombre maximal de troupes de chaque type envoyées au combat. */
  deploy: Record<TroopId, number>;
  champions: Partial<Record<ChampionId, OwnedChampion>>;
  team: Placement[];
  hunt: { biome: BiomeId; level: number; autoAdvance: boolean };
  /** Plus haut niveau validé (0 = aucun). */
  cleared: number;
  pity: number;
}
