export type Faction = 'Rouille' | 'Feu' | 'Méca' | 'Venin' | 'Électricité';
export type Rarity = 'R' | 'SR' | 'SSR';
export type ChampionId = 'bouchon' | 'pyrobic' | 'elastika' | 'docseve' | 'klick' | 'trombo';
export type TroopId = 'lanciers' | 'tireurs' | 'sapeurs' | 'porteurs';
export type Slot = 'arme' | 'armure' | 'gadget' | 'relique';
export type GearRarity = 'Commun' | 'Rare' | 'Épique' | 'Légendaire';
export type SetId = 'capsule' | 'allumette' | 'ressort';
export type ResearchId = 'blindage' | 'degats' | 'butin';
export interface Item { uid: number; slot: Slot; rarity: GearRarity; set: SetId; owner: ChampionId | null }
export type BuildingId = 'fonderie' | 'caserne' | 'pile' | 'labo' | 'radar';
export type BiomeId = 'evier' | 'potager' | 'grenier';

export interface Resources { vis: number; resine: number; energie: number; boulons: number; cuivre: number; chitine: number }
/** Gains en attente du bouton « Tout récolter ». */
export interface Pending { vis: number; resine: number; boulons: number; xp: number; cuivre: number }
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
  /** Poids de chaque type dans l'entraînement de la Caserne (0..10). */
  trainWeights: Record<TroopId, number>;
  research: Record<ResearchId, number>;
  items: Item[];
  nextUid: number;
  /** Nombre maximal de troupes de chaque type envoyées au combat. */
  deploy: Record<TroopId, number>;
  champions: Partial<Record<ChampionId, OwnedChampion>>;
  team: Placement[];
  /** Carte affichée. */
  zone: BiomeId;
  raids: Raid[];
  nextRaid: number;
  /** Cases découvertes par zone : une chaîne de '0' et '1'. */
  explored: Partial<Record<BiomeId, string>>;
  scout: Scout | null;
  /** Positions des patrouilles par zone, une fois déplacées. */
  spots: Partial<Record<BiomeId, [number, number][]>>;
  /** Case de chaque bâtiment posé dans la maison. */
  layout: Partial<Record<BuildingId, number>>;
  mapVersion: number;
  autoRaid: boolean;
  lossStreak: number;
  /** Instant (ms) à partir duquel une cible vaincue réapparaît. */
  respawn: Record<string, number>;
  /** Plus haut niveau validé (0 = aucun). */
  cleared: number;
  pity: number;
}

export interface Squad { team: Placement[]; troops: Record<TroopId, number> }
export interface Loot {
  vis: number; resine: number; boulons: number; xp: number; cuivre: number; chitine: number;
  lost: number; firstClear: boolean; item?: Item;
}
export type TargetKind = 'patrouille' | 'boss' | 'vis' | 'resine';
export interface Scout { zone: BiomeId; from: [number, number]; to: [number, number]; t: number; dur: number }
export interface Raid {
  id: number;
  targetId: string; kind: TargetKind; level: number; zone: BiomeId; squad: Squad;
  path: [number, number][];
  phase: 'aller' | 'action' | 'retour';
  /** Secondes écoulées et durée de la phase. */
  t: number; dur: number;
  result: 'win' | 'lose' | null;
  loot: Loot | null;
}
