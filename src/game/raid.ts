/** Cycle d'un raid : aller, action (combat ou récolte), retour et dépôt du butin. */
import { BALANCE } from '../data/balance';
import { BASE_POS, RAID } from '../data/maps';
import { step } from './combat/engine';
import type { Battle, CombatEvent } from './combat/engine';
import { deposit, settle } from './combat/rewards';
import { createBattle, currentSquad } from './combat/setup';
import { findPath, pathLength } from './map/path';
import { harvestYield, isFight, levelPower, targets } from './map/targets';
import type { Target } from './map/targets';
import { squadPower } from './team';
import type { GameState, Loot, Squad } from './types';

const STEP = 0.05;
/** Pause après le combat, pour lire le résultat avant le départ. */
const AFTERMATH = 2;

export interface Runtime { battle: Battle | null; acc: number }
export const newRuntime = (): Runtime => ({ battle: null, acc: 0 });

export const squadSize = (q: Squad) => q.team.length + Object.values(q.troops).reduce((a, b) => a + b, 0);

export function startRaid(s: GameState, t: Target, squad: Squad = currentSquad(s)): boolean {
  if (s.raid || t.locked || t.wait > 0 || squadSize(squad) === 0) return false;
  const path = findPath(BASE_POS, t.pos);
  s.raid = {
    targetId: t.id, kind: t.kind, level: t.level, zone: t.zone, squad: structuredClone(squad), path,
    phase: 'aller', t: 0, dur: pathLength(path) / RAID.speed, result: null, loot: null,
  };
  return true;
}

export interface RaidStep { events: CombatEvent[]; arrived?: Loot }

/** Fait avancer le raid de `dt` secondes. `now` sert à la réapparition des cibles. */
export function advanceRaid(s: GameState, rt: Runtime, dt: number, now: number, rng: () => number = Math.random): RaidStep {
  const out: RaidStep = { events: [] };
  let left = dt;
  while (s.raid && left > 1e-9) {
    const r = s.raid;
    if (r.phase === 'action' && isFight(r.kind) && !r.result) {
      // Après un rechargement de page, le combat reprend depuis le début.
      rt.battle ??= createBattle(s, r.level, rng, r.squad);
      rt.acc += left;
      while (rt.acc >= STEP && !rt.battle.result) { out.events.push(...step(rt.battle, STEP, rng)); rt.acc -= STEP; }
      if (!rt.battle.result) return out;
      left = rt.acc;
      rt.acc = 0;
      r.result = rt.battle.result;
      r.loot = settle(s, rt.battle, rng);
      if (r.result === 'win') { s.respawn[r.targetId] = now + RAID.respawn[r.kind] * 1000; s.lossStreak = 0; }
      else s.lossStreak += 1;
      r.t = 0;
      r.dur = AFTERMATH;
      continue;
    }
    const used = Math.min(left, r.dur - r.t);
    r.t += used;
    left -= used;
    if (r.t < r.dur - 1e-9) break;
    if (r.phase === 'aller') {
      r.phase = 'action';
      r.t = 0;
      r.dur = isFight(r.kind) ? 0 : RAID.harvestSeconds;
    } else if (r.phase === 'action') {
      if (!isFight(r.kind)) {
        const got = harvestYield(s, r.kind as 'vis' | 'resine', r.level, Math.min(r.squad.troops.porteurs, s.troops.porteurs));
        r.loot = { ...got, boulons: 0, xp: 0, chitine: 0, lost: 0, firstClear: false };
        r.result = 'win';
        s.respawn[r.targetId] = now + RAID.respawn[r.kind] * 1000;
      }
      r.phase = 'retour';
      r.t = 0;
      r.path = [...r.path].reverse();
      r.dur = pathLength(r.path) / RAID.speed;
    } else {
      if (r.loot) { deposit(s, r.loot); out.arrived = r.loot; }
      s.raid = null;
      rt.battle = null;
    }
  }
  return out;
}

/** Cible choisie par les raids automatiques. */
export function autoTarget(s: GameState, now: number): Target | null {
  const all = targets(s, s.zone, now).filter((t) => !t.locked && t.wait === 0);
  const power = squadPower(s);
  const boss = all.find((t) => t.kind === 'boss' && t.level > s.cleared);
  if (boss && s.lossStreak < 2 && power >= levelPower(boss.level)) return boss;
  const patrols = all.filter((t) => t.kind === 'patrouille').sort((a, b) => b.level - a.level);
  // Après deux défaites, on vise plus bas.
  const fit = patrols.find((t) => s.lossStreak < 2 || t.level <= Math.max(1, s.cleared));
  const troopsLow = s.resources.resine < BALANCE.surchargeCost;
  const resin = all.find((t) => t.kind === 'resine');
  return (troopsLow && resin) || fit || all.find((t) => t.kind === 'vis') || resin || null;
}
