import type { BiomeId } from '../game/types';

export interface EnemyDef { name: string; sprite: string; hp: number; atk: number; def: number; spd: number; ranged?: boolean }
export interface BiomeDef {
  id: BiomeId; name: string; first: number; last: number; power: number;
  front: EnemyDef; back: EnemyDef; boss: EnemyDef & { kind: 'scarabee' | 'araignee' | 'guepe' };
  /** Multiplicateurs de PV / ATK au premier niveau de la zone et croissance par niveau. */
  hpScale: number; atkScale: number; hpGrowth: number; atkGrowth: number;
  colors: { top: string; bottom: string; floor: string; deco: string };
}

export const BIOMES: Record<BiomeId, BiomeDef> = {
  evier: {
    id: 'evier', name: 'Le Sous-Évier Toxique', first: 1, last: 10, power: 500,
    front: { name: 'Cafard Gluant', sprite: 'cafard', hp: 320, atk: 36, def: 25, spd: 85 },
    back: { name: 'Moisissure', sprite: 'moisissure', hp: 220, atk: 40, def: 10, spd: 75, ranged: true },
    boss: { kind: 'scarabee', name: 'Scarabée Blindé', sprite: 'scarabee', hp: 5000, atk: 120, def: 80, spd: 75 },
    hpScale: 1.3, atkScale: 1.7, hpGrowth: 0.34, atkGrowth: 0.27,
    colors: { top: '#1f6f78', bottom: '#8fd8c0', floor: '#5b7f6b', deco: '#a6e22e' },
  },
  potager: {
    id: 'potager', name: 'La Jungle du Potager', first: 11, last: 25, power: 2500,
    front: { name: 'Limace Goulue', sprite: 'limace', hp: 800, atk: 80, def: 50, spd: 80 },
    back: { name: 'Moustique', sprite: 'moustique', hp: 480, atk: 90, def: 25, spd: 120, ranged: true },
    boss: { kind: 'araignee', name: 'Araignée-Loup', sprite: 'araignee', hp: 12000, atk: 210, def: 70, spd: 110 },
    hpScale: 3.5, atkScale: 3.4, hpGrowth: 0.2, atkGrowth: 0.15,
    colors: { top: '#4aa3df', bottom: '#d8f08a', floor: '#8a5a33', deco: '#e0453a' },
  },
  grenier: {
    id: 'grenier', name: 'Les Montagnes du Grenier', first: 26, last: 40, power: 3000,
    front: { name: 'Soldat de Plomb', sprite: 'soldat', hp: 800, atk: 80, def: 80, spd: 80 },
    back: { name: 'Mite Poussiéreuse', sprite: 'mite', hp: 480, atk: 90, def: 35, spd: 105, ranged: true },
    boss: { kind: 'guepe', name: 'Guêpe Mutante', sprite: 'guepe', hp: 25000, atk: 340, def: 90, spd: 115, ranged: true },
    hpScale: 10, atkScale: 8, hpGrowth: 0.1, atkGrowth: 0.08,
    colors: { top: '#3b2d4f', bottom: '#b99a6b', floor: '#a8804f', deco: '#d8c9a3' },
  },
};
export const biomeOfLevel = (level: number): BiomeId =>
  level <= BIOMES.evier.last ? 'evier' : level <= BIOMES.potager.last ? 'potager' : 'grenier';
export const MAX_LEVEL = BIOMES.grenier.last;
