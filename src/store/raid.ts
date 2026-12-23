/** Fait vivre le raid en cours, hors de React (et même onglet en arrière-plan). */
import { useSyncExternalStore } from 'react';
import type { CombatEvent } from '../game/combat/engine';
import { targets } from '../game/map/targets';
import { advanceRaid, autoTarget, newRuntime, startRaid } from '../game/raid';
import type { Loot, Squad } from '../game/types';
import { act, getGame, offlineSince } from './useGame';

interface Hud { speed: 1 | 2 | 4; watching: boolean; report: Loot | null; events: number }
let hud: Hud = { speed: 1, watching: false, report: null, events: 0 };
const listeners = new Set<() => void>();
const setHud = (patch: Partial<Hud>) => { hud = { ...hud, ...patch }; listeners.forEach((l) => l()); };

export const runtime = newRuntime();
/** Événements de combat à dessiner. */
export const queue: CombatEvent[] = [];
let last = offlineSince;
let reportTimer = 0;
let autoCooldown = 0;

export const setSpeed = (speed: 1 | 2 | 4) => setHud({ speed });
export const watch = (watching: boolean) => setHud({ watching });

export function launch(targetId: string, squad?: Squad): boolean {
  const ok = act((s) => {
    const t = targets(s, s.zone, Date.now()).find((x) => x.id === targetId);
    return !!t && startRaid(s, t, squad);
  });
  if (ok) {
    runtime.battle = null; runtime.acc = 0; queue.length = 0; last = Date.now();
    setHud({ report: null });
  }
  return ok;
}

export function tick() {
  const now = Date.now();
  const elapsed = Math.max(0, (now - last) / 1000);
  last = now;
  const game = getGame();
  if (!game.raid) {
    if (hud.watching) setHud({ watching: false });
    autoCooldown -= elapsed;
    if (game.autoRaid && autoCooldown <= 0) {
      autoCooldown = 3;
      const t = autoTarget(game, now);
      if (t) launch(t.id);
    }
    if (hud.report && now > reportTimer) setHud({ report: null });
    return;
  }
  // Une longue absence termine le raid d'un coup (dix minutes simulées au plus).
  const dt = Math.min(600, elapsed * hud.speed);
  const inAction = game.raid.phase === 'action';
  const res = act((s) => advanceRaid(s, runtime, dt, now));
  if (inAction || res.events.length) {
    queue.push(...res.events);
    if (queue.length > 80) queue.splice(0, queue.length - 80);
  }
  if (res.arrived) { reportTimer = now + 6000; setHud({ report: res.arrived, watching: false }); }
}

setInterval(tick, 100);

export const useRaidHud = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => hud);
