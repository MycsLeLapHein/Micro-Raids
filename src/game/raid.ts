/** Marches : jusqu'à 3 escouades vont combattre ou récolter puis rapportent le butin. */
import { BALANCE } from '../data/balance';
import { CHAMPION_IDS } from '../data/champions';
import { BASE_POS, RAID } from '../data/maps';
import { TROOP_IDS } from '../data/troops';
import { step, survivors } from './combat/engine';
import type { Battle, CombatEvent } from './combat/engine';
import { deposit, settle } from './combat/rewards';
import { createBattle } from './combat/setup';
import { reveal } from './map/fog';
import { findPath, pathLength, pointAt } from './map/path';
import { relocate } from './map/spawn';
import type { Point } from './map/path';
import { harvestYield, isFight, levelPower, targets } from './map/targets';
import type { Target } from './map/targets';
import { squadPower } from './team';
import type { ChampionId, GameState, Loot, Raid, Squad, TroopId } from './types';

const STEP = 0.05;
/** Pause après le combat, pour lire le résultat avant le départ. */
const AFTERMATH = 2;

export interface Runtime { battle: Battle | null; acc: number }
export const newRuntime = (): Runtime => ({ battle: null, acc: 0 });

export const squadSize = (q: Squad) => q.team.length + Object.values(q.troops).reduce((a, b) => a + b, 0);

export const busyChampions = (s: GameState): ChampionId[] => s.raids.flatMap((r) => r.squad.team.map((p) => p.id));

/** Troupes restées à la Base. */
export function freeTroops(s: GameState) {
  return Object.fromEntries(
    TROOP_IDS.map((id) => [id, Math.max(0, s.troops[id] - s.raids.reduce((n, r) => n + r.squad.troops[id], 0))]),
  ) as Record<TroopId, number>;
}

/** Escouade proposée par défaut : la formation enregistrée, moins ceux qui sont déjà dehors. */
export function availableSquad(s: GameState): Squad {
  const busy = new Set(busyChampions(s));
  const free = freeTroops(s);
  return {
    team: s.team.filter((p) => !busy.has(p.id)),
    troops: Object.fromEntries(TROOP_IDS.map((id) => [id, Math.min(free[id], s.deploy[id])])) as Record<TroopId, number>,
  };
}

/** Raison qui empêche d'envoyer une escouade sur la cible, ou chaîne vide. */
export function blockedReason(s: GameState, t: Target): string {
  if (t.hidden) return 'Cette zone est sous le brouillard : envoyez un éclaireur.';
  if (t.locked) return `Battez d'abord les patrouilles jusqu'au niveau ${t.level - 1}.`;
  if (t.wait) return `Réapparaît dans ${t.wait} s.`;
  if (t.busy) return "Une escouade s'en occupe déjà.";
  if (s.raids.length >= RAID.maxMarches) return `Vos ${RAID.maxMarches} escouades sont déjà dehors.`;
  return '';
}

export function startRaid(s: GameState, t: Target, squad: Squad = availableSquad(s)): boolean {
  if (blockedReason(s, t)) return false;
  const busy = new Set(busyChampions(s)), free = freeTroops(s);
  const q: Squad = {
    team: squad.team.filter((p) => s.champions[p.id] && !busy.has(p.id) && CHAMPION_IDS.includes(p.id)).slice(0, BALANCE.maxTeam),
    troops: Object.fromEntries(TROOP_IDS.map((id) => [id, Math.min(squad.troops[id], free[id])])) as Record<TroopId, number>,
  };
  if (squadSize(q) === 0) return false;
  const path = findPath(BASE_POS, t.pos);
  s.raids.push({
    id: s.nextRaid++, targetId: t.id, kind: t.kind, level: t.level, zone: t.zone, squad: structuredClone(q), path,
    phase: 'aller', t: 0, dur: pathLength(path) / RAID.speed, result: null, loot: null,
  });
  return true;
}

/** Position actuelle d'une escouade sur la carte. */
export function raidPos(r: Raid): Point {
  if (r.phase === 'action') return pointAt(r.path, 1);
  return pointAt(r.path, r.dur ? r.t / r.dur : 1);
}

/** Rappel : demi-tour immédiat. En plein combat, les pertes subies restent et il n'y a pas de butin. */
export function recall(s: GameState, id: number, rt?: Runtime) {
  const r = s.raids.find((x) => x.id === id);
  if (!r || r.phase === 'retour' || r.result) return;
  if (rt?.battle) {
    for (const u of rt.battle.units) {
      if (u.troop) s.troops[u.troop] -= Math.min(s.troops[u.troop], u.troopCount - survivors(u));
    }
    rt.battle = null;
  }
  // Le chemin du retour repart exactement d'où se trouve l'escouade.
  const here = raidPos(r);
  let walked = r.phase === 'action' ? Infinity : pathLength(r.path) * (r.dur ? r.t / r.dur : 1);
  const passed: Point[] = [r.path[0]];
  for (let i = 1; i < r.path.length; i++) {
    const d = Math.hypot(r.path[i][0] - r.path[i - 1][0], r.path[i][1] - r.path[i - 1][1]);
    if (walked < d) break;
    walked -= d;
    passed.push(r.path[i]);
  }
  r.path = [here, ...passed.reverse()];
  r.phase = 'retour';
  r.t = 0;
  r.dur = pathLength(r.path) / RAID.speed;
}

export interface RaidStep { events: CombatEvent[]; arrived?: Loot }

/** Fait avancer une escouade de `dt` secondes. `now` sert à la réapparition des cibles. */
export function advanceRaid(s: GameState, id: number, rt: Runtime, dt: number, now: number, rng: () => number = Math.random): RaidStep {
  const out: RaidStep = { events: [] };
  let left = dt;
  while (left > 1e-9) {
    const r = s.raids.find((x) => x.id === id);
    if (!r) break;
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
      if (r.result === 'win') {
        s.respawn[r.targetId] = now + RAID.respawn[r.kind] * 1000;
        s.lossStreak = 0;
        relocate(s, r.targetId, rng);
      }
      else s.lossStreak += 1;
      r.t = 0;
      r.dur = AFTERMATH;
      continue;
    }
    const used = Math.min(left, r.dur - r.t);
    r.t += used;
    left -= used;
    if (r.phase !== 'action') reveal(s, r.zone, ...raidPos(r), RAID.sight.squad);
    if (r.t < r.dur - 1e-9) break;
    if (r.phase === 'aller') {
      reveal(s, r.zone, ...pointAt(r.path, 1), RAID.sight.squad);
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
      s.raids = s.raids.filter((x) => x !== r);
      rt.battle = null;
    }
  }
  return out;
}

/** Envoie l'éclaireur (un avion en papier) découvrir un point de la carte. */
export function sendScout(s: GameState, x: number, y: number): boolean {
  if (s.scout) return false;
  s.scout = { zone: s.zone, from: [...BASE_POS], to: [x, y], t: 0, dur: Math.hypot(x - BASE_POS[0], y - BASE_POS[1]) / RAID.scoutSpeed };
  return true;
}

export function advanceScout(s: GameState, dt: number) {
  const k = s.scout;
  if (!k) return;
  // Découverte le long du trajet, par petits pas (même après une longue absence).
  const end = Math.min(k.dur, k.t + dt);
  for (let t = k.t; ; t = Math.min(end, t + 0.25)) {
    const f = k.dur ? t / k.dur : 1;
    reveal(s, k.zone, k.from[0] + (k.to[0] - k.from[0]) * f, k.from[1] + (k.to[1] - k.from[1]) * f, RAID.sight.scout);
    if (t >= end) break;
  }
  k.t = end;
  if (end >= k.dur) s.scout = null;
}

/** Cible choisie par les raids automatiques. */
export function autoTarget(s: GameState, now: number): Target | null {
  const all = targets(s, s.zone, now).filter((t) => !blockedReason(s, t));
  const power = squadPower(s);
  const boss = all.find((t) => t.kind === 'boss' && t.level > s.cleared);
  if (boss && s.lossStreak < 2 && power >= levelPower(boss.level)) return boss;
  const near = (t: Target) => Math.hypot(t.pos[0] - BASE_POS[0], t.pos[1] - BASE_POS[1]);
  const patrols = all.filter((t) => t.kind === 'patrouille').sort((a, b) => b.level - a.level || near(a) - near(b));
  // Après deux défaites, on vise plus bas.
  const fit = patrols.find((t) => s.lossStreak < 2 || t.level <= Math.max(1, s.cleared));
  const troopsLow = s.resources.resine < BALANCE.surchargeCost;
  const resin = all.find((t) => t.kind === 'resine');
  return (troopsLow && resin) || fit || all.find((t) => t.kind === 'vis') || resin || null;
}
