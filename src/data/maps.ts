/** Géométrie commune aux cartes (unités « monde »). Seul le décor change d'une zone à l'autre. */
export const MAP_W = 3200;
export const MAP_H = 2400;
/** Inclinaison de la vue : un pas vers le fond paraît plus court qu'un pas de côté. */
export const TILT = 0.62;

export type ObstacleKind = 'regle' | 'crayon' | 'gomme' | 'vis' | 'bobine' | 'boite';
export interface Obstacle { x: number; y: number; w: number; h: number; height: number; kind: ObstacleKind }
const o = (kind: ObstacleKind, x: number, y: number, w: number, h: number, height: number): Obstacle => ({ kind, x, y, w, h, height });
export const OBSTACLES: Obstacle[] = [
  o('regle', 520, 1520, 900, 110, 40), o('crayon', 1180, 480, 110, 700, 80), o('crayon', 2050, 880, 780, 100, 75),
  o('gomme', 380, 820, 360, 220, 100), o('vis', 1800, 1560, 260, 260, 70), o('vis', 2380, 260, 180, 180, 60),
  o('bobine', 1620, 160, 250, 250, 170), o('boite', 2560, 1700, 380, 260, 130), o('gomme', 1560, 2060, 280, 170, 90),
  o('bobine', 180, 180, 220, 220, 150), o('boite', 120, 1400, 200, 240, 110), o('regle', 2260, 1340, 620, 90, 35),
];

type Point = [number, number];
export const BASE_POS: Point = [420, 2080];
/** Du plus proche au plus lointain ; l'ordre sert aux niveaux (voir targets.ts). */
export const PATROL_POS: Point[] = [
  [920, 1840], [640, 1270], [1360, 1870],
  [1560, 1240], [900, 560], [2260, 1120],
];
export const DEPOSITS: { kind: 'vis' | 'resine'; pos: Point }[] = [
  { kind: 'vis', pos: [230, 1800] }, { kind: 'resine', pos: [1030, 2180] },
  { kind: 'vis', pos: [800, 240] }, { kind: 'resine', pos: [1700, 700] },
  { kind: 'vis', pos: [2200, 1900] }, { kind: 'resine', pos: [2900, 1180] },
  { kind: 'vis', pos: [2950, 2200] }, { kind: 'resine', pos: [2200, 620] },
];
export const BOSS_POS: Point = [2900, 320];

export const FOG_CELL = 160;
export const RAID = {
  /** Vitesse de marche (unités par seconde, à x1). */
  speed: 240,
  scoutSpeed: 650,
  maxMarches: 3,
  harvestSeconds: 8,
  respawn: { patrouille: 30, boss: 300, vis: 150, resine: 150 },
  /** Rayons de découverte. */
  sight: { base: 1100, squad: 320, scout: 460 },
};
