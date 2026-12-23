/** Trajet autour des obstacles : A* sur une grille, puis lissage en lignes droites. */
import { MAP_H, MAP_W, OBSTACLES } from '../../data/maps';

export type Point = [number, number];
const CELL = 120;
const MARGIN = 44;
const COLS = Math.ceil(MAP_W / CELL), ROWS = Math.ceil(MAP_H / CELL);

export const blocked = (x: number, y: number) =>
  OBSTACLES.some((o) => x > o.x - MARGIN && x < o.x + o.w + MARGIN && y > o.y - MARGIN && y < o.y + o.h + MARGIN);

function clear(a: Point, b: Point) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3);
  for (let i = 1; i < n; i++) {
    if (blocked(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
  }
  return true;
}

const center = (c: number): Point => [(c % COLS) * CELL + CELL / 2, Math.floor(c / COLS) * CELL + CELL / 2];
const cellOf = (p: Point) => Math.floor(p[1] / CELL) * COLS + Math.floor(p[0] / CELL);

/** Passages libres entre cases voisines, calculés à la demande puis gardés. */
const edges = new Map<number, boolean>();
function open(a: number, b: number) {
  const key = a * COLS * ROWS + b;
  let v = edges.get(key);
  if (v === undefined) edges.set(key, (v = !blocked(...center(b)) && clear(center(a), center(b))));
  return v;
}

/** Tas binaire (priorité, case). */
function push(h: [number, number][], item: [number, number]) {
  let i = h.push(item) - 1;
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (h[up][0] <= item[0]) break;
    h[i] = h[up]; i = up;
  }
  h[i] = item;
}
function pop(h: [number, number][]) {
  const top = h[0], tail = h.pop()!;
  if (h.length) {
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= h.length) break;
      if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++;
      if (h[c][0] >= tail[0]) break;
      h[i] = h[c]; i = c;
    }
    h[i] = tail;
  }
  return top;
}

export function findPath(from: Point, to: Point): Point[] {
  if (clear(from, to)) return [from, to];
  const start = cellOf(from), goal = cellOf(to);
  const cost = new Map([[start, 0]]), prev = new Map<number, number>(), done = new Set<number>();
  const heap: [number, number][] = [[0, start]];
  while (heap.length) {
    const cur = pop(heap)[1];
    if (cur === goal) break;
    if (done.has(cur)) continue;
    done.add(cur);
    const cx = cur % COLS, cy = Math.floor(cur / COLS);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const x = cx + dx, y = cy + dy;
      if ((!dx && !dy) || x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const n = y * COLS + x;
      // Les extrémités ne sont pas au centre de leur case : vérifiées à part.
      const ok = cur === start ? clear(from, n === goal ? to : center(n)) : n === goal ? clear(center(cur), to) : open(cur, n);
      if (!ok) continue;
      const g = cost.get(cur)! + Math.hypot(dx, dy) * CELL;
      if (g < (cost.get(n) ?? Infinity)) {
        cost.set(n, g); prev.set(n, cur);
        push(heap, [g + Math.hypot(center(n)[0] - to[0], center(n)[1] - to[1]), n]);
      }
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
