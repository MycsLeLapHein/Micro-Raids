/** Géométrie commune aux cartes (unités « monde »). Seul le décor change d'une zone à l'autre. */
export const MAP_W = 9600;
export const MAP_H = 7200;
export const TILT = 0.62;

export type ObstacleKind = 'regle' | 'crayon' | 'gomme' | 'vis' | 'bobine' | 'boite';
export interface Obstacle { x: number; y: number; w: number; h: number; height: number; kind: ObstacleKind }
const o = (kind: ObstacleKind, x: number, y: number, w: number, h: number, height: number): Obstacle => ({ kind, x, y, w, h, height });
/** Motif de base, répété 3 × 3 avec un décalage pour couvrir la carte. */
const PATTERN: Obstacle[] = [
  o('regle', 520, 1520, 900, 110, 40), o('crayon', 1180, 480, 110, 700, 80), o('crayon', 2050, 880, 780, 100, 75),
  o('gomme', 380, 820, 360, 220, 100), o('vis', 1800, 1560, 260, 260, 70), o('vis', 2380, 260, 180, 180, 60),
  o('bobine', 1620, 160, 250, 250, 170), o('boite', 2560, 1700, 380, 260, 130), o('gomme', 1560, 2060, 280, 170, 90),
  o('bobine', 180, 180, 220, 220, 150), o('boite', 120, 1400, 200, 240, 110), o('regle', 2260, 1340, 620, 90, 35),
];
const SHIFTS = [[0, 0], [130, -90], [-110, 70], [90, 110], [-60, -40], [150, 30], [-140, 100], [40, -120], [-30, 60]];
type Point = [number, number];
export const BASE_POS: Point = [1100, 6300];
export const BOSS_POS: Point = [8700, 800];

/** 16 patrouilles : les 5 premières réapparaissent près de la Base, les autres partout. */
export const PATROL_COUNT = 16;
export const NEAR_PATROLS = 5;
export const DEPOSITS: { kind: 'vis' | 'resine'; pos: Point }[] = ([
  [380, 5650], [1900, 6750], [2500, 5500], [1500, 4400], [3900, 6500], [3300, 3900], [700, 2900], [2400, 1900],
  [5200, 5200], [6900, 6300], [8800, 5900], [8100, 3900], [5900, 3300], [4600, 1500], [6700, 1700], [1000, 800],
] as Point[]).map((pos, i) => ({ kind: i % 2 ? 'resine' : 'vis', pos }));

/** Zones dégagées autour de la Base, du Boss et des gisements. */
export const OBSTACLES: Obstacle[] = SHIFTS.flatMap(([dx, dy], i) => PATTERN.map((p) => ({
  ...p, x: Math.max(60, p.x + (i % 3) * 3200 + dx), y: Math.max(60, p.y + Math.floor(i / 3) * 2400 + dy),
}))).filter((p) => {
  const clearOf = ([x, y]: Point, m: number) => x < p.x - m || x > p.x + p.w + m || y < p.y - m || y > p.y + p.h + m;
  return clearOf(BASE_POS, 380) && clearOf(BOSS_POS, 380) && DEPOSITS.every((d) => clearOf(d.pos, 130));
});

export const FOG_CELL = 320;
export const RAID = {
  /** Vitesse de marche (unités par seconde, à x1). */
  speed: 460,
  scoutSpeed: 1600,
  maxMarches: 3,
  harvestSeconds: 8,
  respawn: { patrouille: 30, boss: 300, vis: 150, resine: 150 },
  /** Rayons de découverte. */
  sight: { base: 1900, squad: 560, scout: 900 },
};
