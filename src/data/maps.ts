/** Géométrie commune aux cartes (unités « monde »). Seul le décor change d'une zone à l'autre. */
export const MAP_W = 1400;
export const MAP_H = 1000;

export interface Obstacle { x: number; y: number; w: number; h: number; kind: 'regle' | 'crayon' | 'gomme' | 'vis' }
export const OBSTACLES: Obstacle[] = [
  { x: 300, y: 620, w: 470, h: 64, kind: 'regle' },
  { x: 540, y: 200, w: 56, h: 310, kind: 'crayon' },
  { x: 880, y: 370, w: 370, h: 54, kind: 'crayon' },
  { x: 190, y: 300, w: 170, h: 110, kind: 'gomme' },
  { x: 830, y: 640, w: 140, h: 140, kind: 'vis' },
  { x: 990, y: 110, w: 90, h: 130, kind: 'vis' },
];

type Point = [number, number];
export const BASE_POS: Point = [130, 870];
export const PATROL_POS: Point[] = [[730, 430], [450, 800], [220, 560]];
export const DEPOSITS: { kind: 'vis' | 'resine'; pos: Point }[] = [
  { kind: 'vis', pos: [160, 150] }, { kind: 'resine', pos: [720, 130] },
  { kind: 'vis', pos: [1220, 560] }, { kind: 'resine', pos: [1040, 870] },
];
export const BOSS_POS: Point = [1260, 160];

export const RAID = {
  /** Vitesse de marche (unités par seconde, à x1). */
  speed: 130,
  harvestSeconds: 6,
  respawn: { patrouille: 30, boss: 300, vis: 150, resine: 150 },
};
