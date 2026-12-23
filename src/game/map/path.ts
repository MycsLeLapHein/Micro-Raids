/** Trajet autour des obstacles : A* sur une grille, puis lissage en lignes droites. */
import { MAP_H, MAP_W, OBSTACLES } from '../../data/maps';

export type Point = [number, number];
const CELL = 80;
const MARGIN = 36;
const COLS = Math.ceil(MAP_W / CELL), ROWS = Math.ceil(MAP_H / CELL);

export const blocked = (x: number, y: number) =>
  OBSTACLES.some((o) => x > o.x - MARGIN && x < o.x + o.w + MARGIN && y > o.y - MARGIN && y < o.y + o.h + MARGIN);

function clear(a: Point, b: Point) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
  for (let i = 1; i < n; i++) {
    if (blocked(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
  }
  return true;
}

const center = (c: number): Point => [(c % COLS) * CELL + CELL / 2, Math.floor(c / COLS) * CELL + CELL / 2];
const cellOf = (p: Point) => Math.floor(p[1] / CELL) * COLS + Math.floor(p[0] / CELL);

export function findPath(from: Point, to: Point): Point[] {
  if (clear(from, to)) return [from, to];
  const start = cellOf(from), goal = cellOf(to);
  const cost = new Map([[start, 0]]), prev = new Map<number, number>();
  const open = new Set([start]);
  const h = (c: number) => Math.hypot(center(c)[0] - to[0], center(c)[1] - to[1]);
  while (open.size) {
    let cur = -1, best = Infinity;
    for (const c of open) if (cost.get(c)! + h(c) < best) { best = cost.get(c)! + h(c); cur = c; }
    if (cur === goal) break;
    open.delete(cur);
    const cx = cur % COLS, cy = Math.floor(cur / COLS);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const x = cx + dx, y = cy + dy;
      if ((!dx && !dy) || x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const n = y * COLS + x;
      const a = cur === start ? from : center(cur), b = n === goal ? to : center(n);
      if ((n !== goal && blocked(...b)) || !clear(a, b)) continue;
      const g = cost.get(cur)! + Math.hypot(dx, dy) * CELL;
      if (g < (cost.get(n) ?? Infinity)) { cost.set(n, g); prev.set(n, cur); open.add(n); }
    }
  }
  if (!prev.has(goal)) return [from, to];
  const cells: Point[] = [];
  for (let c = prev.get(goal)!; c !== start; c = prev.get(c)!) cells.unshift(center(c));
  const raw = [from, ...cells, to];
  const out: Point[] = [from];
  for (let i = 0; i < raw.length - 1; ) {
    let j = raw.length - 1;
    while (j > i + 1 && !clear(raw[i], raw[j])) j--;
    out.push(raw[j]);
    i = j;
  }
  return out;
}

export const pathLength = (p: Point[]) => p.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

/** Position à la fraction `k` (0..1) du trajet. */
export function pointAt(p: Point[], k: number): Point {
  let left = pathLength(p) * Math.max(0, Math.min(1, k));
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (left <= d && d > 0) {
      return [p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * left) / d, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * left) / d];
    }
    left -= d;
  }
  return p[p.length - 1];
}
