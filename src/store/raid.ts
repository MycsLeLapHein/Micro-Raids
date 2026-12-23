/** Fait vivre les escouades et l'éclaireur, hors de React (et même onglet en arrière-plan). */
import { useSyncExternalStore } from 'react';
import type { CombatEvent } from '../game/combat/engine';
import { targets } from '../game/map/targets';
import { advanceRaid, advanceScout, autoTarget, newRuntime, recall, startRaid } from '../game/raid';
import type { Runtime } from '../game/raid';
import type { Loot, Squad } from '../game/types';
import { act, getGame, offlineSince } from './useGame';

interface Hud { speed: 1 | 2 | 4; watching: number | null; report: Loot | null }
let hud: Hud = { speed: 1, watching: null, report: null };
const listeners = new Set<() => void>();
const setHud = (patch: Partial<Hud>) => { hud = { ...hud, ...patch }; listeners.forEach((l) => l()); };

const runtimes = new Map<number, Runtime>();
export const runtimeOf = (id: number) => {
  let rt = runtimes.get(id);
  if (!rt) runtimes.set(id, (rt = newRuntime()));
  return rt;
};
/** Événements du combat regardé, à dessiner. */
export const queue: CombatEvent[] = [];
/** Combat affiché dans le panneau (null : aucun). */
export const shown = { id: null as number | null };
let last = offlineSince;
let reportTimer = 0;
let autoCooldown = 0;

export const setSpeed = (speed: 1 | 2 | 4) => setHud({ speed });
export const watch = (watching: number | null) => { queue.length = 0; setHud({ watching }); };

export function launch(targetId: string, squad?: Squad): boolean {
  return act((s) => {
    const t = targets(s, s.zone, Date.now()).find((x) => x.id === targetId);
    return !!t && startRaid(s, t, squad);
  });
}

export function callBack(id: number) {
  act((s) => recall(s, id, runtimeOf(id)));
  if (hud.watching === id) watch(null);
}

export function tick() {
  const now = Date.now();
  const elapsed = Math.max(0, (now - last) / 1000);
  last = now;
  const game = getGame();
  if (hud.report && now > reportTimer) setHud({ report: null });
  if (!game.raids.length) {
    autoCooldown -= elapsed;
    if (game.autoRaid && autoCooldown <= 0) {
      autoCooldown = 3;
      const t = autoTarget(game, now);
      if (t) launch(t.id);
    }
    if (!game.scout) return;
  }
  // Une longue absence termine les marches d'un coup (dix minutes simulées au plus).
  const dt = Math.min(600, elapsed * hud.speed);
  const arrived = act((s) => {
    advanceScout(s, dt);
    const loots: Loot[] = [];
    for (const { id } of [...s.raids]) {
      const res = advanceRaid(s, id, runtimeOf(id), dt, now);
      if (id === shown.id) queue.push(...res.events);
      if (res.arrived) loots.push(res.arrived);
      if (!s.raids.some((r) => r.id === id)) runtimes.delete(id);
    }
    return loots;
  });
  if (queue.length > 80) queue.splice(0, queue.length - 80);
  if (arrived.length) { reportTimer = now + 6000; setHud({ report: arrived[arrived.length - 1] }); }
  if (hud.watching !== null && !getGame().raids.some((r) => r.id === hud.watching)) watch(null);
}

setInterval(tick, 100);

export const useRaidHud = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => hud);
