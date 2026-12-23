import { BIOMES } from '../../data/biomes';
import { BOSS_POS, DEPOSITS } from '../../data/maps';
import { patrolSpots } from './spawn';
import { baseLoot, haulMult } from '../combat/rewards';
import { deployedTroops } from '../team';
import type { BiomeId, GameState, TargetKind } from '../types';
import { isExplored } from './fog';
import type { Point } from './path';

export interface Target {
  id: string; kind: TargetKind; level: number; zone: BiomeId; pos: Point; name: string;
  /** Secondes avant réapparition (0 = présent). */
  wait: number;
  locked: boolean;
  /** Encore sous le brouillard. */
  hidden: boolean;
  /** Une escouade s'en occupe déjà. */
  busy: boolean;
}

/** Puissance conseillée par niveau, calée sur des simulations de combat. */
export function levelPower(level: number) {
  const points = [[1, 250], [10, 1000], [11, 1100], [25, 2100], [26, 2200], [40, 3300]];
  const i = Math.max(1, points.findIndex(([l]) => l >= level));
  const [a, pa] = points[i - 1], [b, pb] = points[i];
  return Math.round((pa + ((pb - pa) * (level - a)) / (b - a)) / 10) * 10;
}

export function targets(s: GameState, zone: BiomeId, now: number): Target[] {
  const b = BIOMES[zone];
  const clamp = (l: number) => Math.max(b.first, Math.min(b.last - 1, l));
  const next = clamp(s.cleared + 1);
  const wait = (id: string) => Math.max(0, Math.ceil(((s.respawn[id] ?? 0) - now) / 1000));
  const make = (key: string, kind: TargetKind, level: number, pos: Point, name: string, locked = false): Target => {
    const id = `${zone}:${key}`;
    return { id, kind, level, zone, pos, name, wait: wait(id), locked, hidden: !isExplored(s, zone, ...pos), busy: s.raids.some((r) => r.targetId === id && r.phase !== 'retour') };
  };
  // Écart au niveau suivant, pour que la progression et l'entraînement restent possibles.
  const offsets = [0, 1, 3, 0, 2, 1, 2, 0, 3, 1, 0, 2, 1, 3, 0, 2];
  const spots = patrolSpots(s, zone);
  return [
    ...spots.map((pos, i) => make(`p${i}`, 'patrouille', clamp(next - offsets[i % offsets.length]), pos, `Patrouille : ${b.front.name}`)),
    ...DEPOSITS.map((d, i) => make(`d${i}`, d.kind, next, d.pos, d.kind === 'vis' ? 'Copeaux de métal' : 'Gouttes de résine')),
    make('boss', 'boss', b.last, BOSS_POS, b.boss.name, s.cleared < b.last - 1),
  ];
}

export const isFight = (kind: TargetKind) => kind === 'patrouille' || kind === 'boss';

export function harvestYield(s: GameState, kind: 'vis' | 'resine', level: number, porters: number) {
  const m = haulMult(s, porters);
  return {
    vis: kind === 'vis' ? Math.round((40 + 9 * level) * m) : 0,
    resine: kind === 'resine' ? Math.round((35 + 7 * level) * m) : 0,
    cuivre: kind === 'vis' && level > 10 ? Math.round((2 + level / 8) * m) : 0,
  };
}

export function estimateLoot(s: GameState, t: Target) {
  const porters = deployedTroops(s).porteurs;
  if (!isFight(t.kind)) return { ...harvestYield(s, t.kind as 'vis' | 'resine', t.level, porters), xp: 0, boulons: 0, chitine: 0 };
  const loot = baseLoot(t.level, t.zone, s.cleared), m = haulMult(s, porters);
  for (const k of ['vis', 'resine', 'xp', 'cuivre'] as const) loot[k] = Math.round(loot[k] * m);
  return loot;
}
