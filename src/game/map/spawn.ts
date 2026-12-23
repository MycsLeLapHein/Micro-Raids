/** Positions aléatoires des patrouilles. */
import { BASE_POS, BOSS_POS, DEPOSITS, MAP_H, MAP_W, NEAR_PATROLS, PATROL_COUNT } from '../../data/maps';
import type { BiomeId, GameState } from '../types';
import { blocked, findPath } from './path';
import type { Point } from './path';

const far = (a: Point, b: Point, d: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) > d;

/** Point libre, atteignable et à l'écart des autres cibles. */
export function randomSpot(index: number, others: Point[], rng: () => number): Point {
  for (let tries = 0; tries < 200; tries++) {
    let p: Point;
    if (index < NEAR_PATROLS) {
      const angle = rng() * Math.PI * 2, dist = 500 + rng() * 1200;
      p = [BASE_POS[0] + Math.cos(angle) * dist, BASE_POS[1] + Math.sin(angle) * dist];
    } else p = [200 + rng() * (MAP_W - 400), 250 + rng() * (MAP_H - 450)];
    if (p[0] < 200 || p[1] < 250 || p[0] > MAP_W - 200 || p[1] > MAP_H - 200 || blocked(...p)) continue;
    if (!far(p, BASE_POS, 450) || !far(p, BOSS_POS, 600)) continue;
    if (!others.every((q) => far(p, q, 330)) || !DEPOSITS.every((d) => far(p, d.pos, 300))) continue;
    // Un point enfermé entre des obstacles donnerait un trajet en ligne droite à travers eux.
    const path = findPath(BASE_POS, p);
    if (path.length === 2 && path.some((_, i) => i && crosses(path[0], path[1]))) continue;
    return [Math.round(p[0]), Math.round(p[1])];
  }
  return [BASE_POS[0] + 500 + index * 40, BASE_POS[1] - 300];
}

function crosses(a: Point, b: Point) {
  for (let k = 0.01; k < 1; k += 0.01) if (blocked(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)) return true;
  return false;
}

function initialSpots(seed: number) {
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out: Point[] = [];
  for (let i = 0; i < PATROL_COUNT; i++) out.push(randomSpot(i, out, rng));
  return out;
}

const cache = new Map<BiomeId, Point[]>();
const defaults = (zone: BiomeId) => {
  let d = cache.get(zone);
  if (!d) cache.set(zone, (d = initialSpots(zone.length * 7919)));
  return d;
};

export const patrolSpots = (s: GameState, zone: BiomeId): Point[] => s.spots[zone] ?? defaults(zone);

/** La patrouille vaincue reviendra ailleurs. */
export function relocate(s: GameState, targetId: string, rng: () => number) {
  const [zone, key] = targetId.split(':') as [BiomeId, string];
  if (!key.startsWith('p')) return;
  const index = Number(key.slice(1));
  const spots = [...patrolSpots(s, zone)];
  spots[index] = randomSpot(index, spots, rng);
  s.spots[zone] = spots;
}
