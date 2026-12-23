/** Enchaîne les combats en continu, hors de React. */
import { useSyncExternalStore } from 'react';
import { step } from '../game/combat/engine';
import type { Battle, CombatEvent } from '../game/combat/engine';
import { settle } from '../game/combat/rewards';
import type { Loot } from '../game/combat/rewards';
import { createBattle } from '../game/combat/setup';
import { act, getGame } from './useGame';

const STEP = 0.05;
const PAUSE = 2.2; // secondes entre deux combats

interface Hud { speed: 1 | 2 | 4; level: number; loot: Loot | null; result: Battle['result']; run: number }
let hud: Hud = { speed: 1, level: getGame().hunt.level, loot: null, result: null, run: 0 };
const listeners = new Set<() => void>();
const setHud = (patch: Partial<Hud>) => { hud = { ...hud, ...patch }; listeners.forEach((l) => l()); };

export let battle: Battle = createBattle(getGame());
let pause = 0;
let acc = 0;

export function restart() {
  battle = createBattle(getGame());
  pause = 0; acc = 0;
  setHud({ level: battle.level, loot: null, result: null, run: hud.run + 1 });
}
export const setSpeed = (speed: 1 | 2 | 4) => setHud({ speed });

/** `dt` : temps réel écoulé en secondes. Renvoie les événements à dessiner. */
export function update(dt: number): CombatEvent[] {
  const scaled = Math.min(dt, 0.1) * hud.speed;
  if (battle.result) {
    pause += scaled;
    if (pause >= PAUSE) restart();
    return [];
  }
  const events: CombatEvent[] = [];
  acc += scaled;
  while (acc >= STEP && !battle.result) { events.push(...step(battle, STEP)); acc -= STEP; }
  if (battle.result) {
    const done = battle;
    setHud({ loot: act((s) => settle(s, done)), result: done.result });
  }
  return events;
}

export const useBattleHud = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => hud);
