/** Moteur de combat 100 % automatique, sans DOM : utilisable en test. */
import { BALANCE } from '../../data/balance';
import { CHAMPIONS } from '../../data/champions';
import type { BiomeId, ChampionId, Faction, TroopId } from '../types';

export interface Unit {
  id: string; side: 0 | 1; name: string; sprite: string; row: number; lane: number;
  hp: number; maxHp: number; atk: number; def: number; spd: number; ranged: boolean;
  faction: Faction | null; boss: 'scarabee' | 'araignee' | 'guepe' | null; rare: boolean; splash: boolean; champion: ChampionId | null;
  troop: TroopId | null; troopCount: number; unitHp: number;
  gauge: number; cooldown: number; shield: number;
  stun: number; slow: number; taunt: number; atkBuff: number; defBuff: number; dot: number; dotTime: number;
  /** Animation (secondes restantes). */
  lunge: number; flash: number;
}
export interface Battle { units: Unit[]; time: number; result: 'win' | 'lose' | null; level: number; biome: BiomeId }
export type CombatEvent =
  | { type: 'damage' | 'heal'; target: Unit; value: number }
  | { type: 'attack'; from: Unit; to: Unit }
  | { type: 'ultimate'; from: Unit; name: string };

const alive = (b: Battle, side: 0 | 1) => b.units.filter((u) => u.side === side && u.hp > 0);
const pick = <T>(a: T[], rng: () => number) => a[Math.floor(rng() * a.length)];

/** Nombre de soldats encore debout dans une escouade de troupes. */
export const survivors = (u: Unit) => (u.hp <= 0 ? 0 : Math.ceil(u.hp / u.unitHp - 1e-9));

/** Cible normale : le provocateur, sinon la ligne la plus avancée encore en vie. */
function frontTarget(b: Battle, u: Unit, rng: () => number): Unit | undefined {
  const foes = alive(b, u.side === 0 ? 1 : 0);
  const taunter = foes.find((f) => f.taunt > 0);
  if (taunter) return taunter;
  // La Guêpe vise l'arrière-ligne.
  const row = u.boss === 'guepe' ? Math.max(...foes.map((f) => f.row)) : Math.min(...foes.map((f) => f.row));
  return pick(foes.filter((f) => f.row === row), rng);
}

function attackPower(u: Unit) {
  const squad = u.troop ? survivors(u) * 0.3 : 1;
  return u.atk * squad * (u.atkBuff > 0 ? 1.25 : 1);
}

function hit(from: Unit, to: Unit, raw: number, ev: CombatEvent[], ignoreDef = false) {
  const def = ignoreDef ? 0 : to.def * (to.defBuff > 0 ? 1.4 : 1);
  let dmg = (raw * 100 * BALANCE.damageScale) / (100 + def);
  // Carapace du Scarabée : faible au Feu et à l'Électricité.
  if (to.boss === 'scarabee') dmg *= from.faction === 'Feu' || from.faction === 'Électricité' ? 1.35 : 0.85;
  // La Guêpe vole : les tirs la touchent mieux que la mêlée.
  if (to.boss === 'guepe') dmg *= from.ranged ? 1.25 : 0.6;
  dmg = Math.max(1, Math.round(dmg));
  const absorbed = Math.min(to.shield, dmg);
  to.shield -= absorbed;
  to.hp = Math.max(0, to.hp - (dmg - absorbed));
  to.flash = 0.15;
  if (to.champion || to.boss) to.gauge = Math.min(100, to.gauge + 6);
  ev.push({ type: 'damage', target: to, value: dmg });
}

function heal(to: Unit, amount: number, ev: CombatEvent[]) {
  const v = Math.round(Math.min(amount, to.maxHp - to.hp));
  if (v <= 0) return;
  to.hp += v;
  ev.push({ type: 'heal', target: to, value: v });
}

function ultimate(b: Battle, u: Unit, ev: CombatEvent[]) {
  const foes = alive(b, u.side === 0 ? 1 : 0);
  const allies = alive(b, u.side);
  const atk = attackPower(u);
  u.gauge = 0;
  let name = '';
  if (u.boss === 'scarabee') {
    name = 'Charge Blindée';
    const row = Math.min(...foes.map((f) => f.row));
    for (const f of foes.filter((x) => x.row === row)) { hit(u, f, atk * 1.6, ev); f.stun = 1; }
  } else if (u.boss === 'araignee') {
    name = 'Morsure Venimeuse';
    const f = [...foes].sort((a, c) => c.atk - a.atk)[0];
    hit(u, f, atk * 1.2, ev);
    f.stun = 3; f.dot = f.maxHp * 0.05; f.dotTime = 5;
  } else if (u.boss === 'guepe') {
    name = 'Pluie de Dards';
    const row = Math.max(...foes.map((f) => f.row));
    for (const f of foes.filter((x) => x.row === row)) { hit(u, f, atk * 1.3, ev); f.dot = f.maxHp * 0.03; f.dotTime = 4; }
  } else if (u.champion) {
    name = CHAMPIONS[u.champion].ultName;
    switch (u.champion) {
      case 'bouchon':
        u.taunt = 5; u.shield = u.maxHp * 0.3;
        break;
      case 'pyrobic':
        for (const f of foes) { hit(u, f, atk * 1.1, ev); f.dot = atk * 0.3; f.dotTime = 3; }
        break;
      case 'elastika':
        hit(u, [...foes].sort((a, c) => a.hp - c.hp)[0], atk * 3, ev, true);
        break;
      case 'docseve':
        for (const a of allies) { heal(a, atk * 1.6 + a.maxHp * 0.12, ev); a.defBuff = 6; a.dotTime = 0; }
        for (const f of foes) f.slow = 4;
        break;
      case 'klick': {
        const f = [...foes].sort((a, c) => c.row - a.row || a.hp - c.hp)[0];
        u.lunge = 0.35;
        hit(u, f, atk * 2.6, ev);
        f.stun = f.boss ? 1 : 2.5;
        break;
      }
      case 'trombo':
        for (const a of allies) a.atkBuff = 8;
        for (let i = 0; i < 3; i++) {
          const f = pick(foes.filter((x) => x.hp > 0), Math.random);
          if (f) hit(u, f, atk * 0.6, ev);
        }
        break;
    }
  }
  ev.push({ type: 'ultimate', from: u, name });
}

/** Avance le combat de `dt` secondes (dt petit : 0,05 s). */
export function step(b: Battle, dt: number, rng: () => number = Math.random): CombatEvent[] {
  const ev: CombatEvent[] = [];
  if (b.result) return ev;
  b.time += dt;
  for (const u of b.units) {
    u.lunge = Math.max(0, u.lunge - dt);
    u.flash = Math.max(0, u.flash - dt);
    if (u.hp <= 0) continue;
    if (u.dotTime > 0) {
      const tick = Math.min(dt, u.dotTime);
      u.dotTime -= tick;
      const before = Math.ceil((u.dotTime + tick) * 2), after = Math.ceil(u.dotTime * 2);
      // Les dégâts sur la durée s'appliquent toutes les 0,5 s.
      if (after < before) {
        const dmg = Math.max(1, Math.round(u.dot * 0.5));
        u.hp = Math.max(0, u.hp - dmg);
        ev.push({ type: 'damage', target: u, value: dmg });
        if (u.hp <= 0) continue;
      }
    }
    u.taunt = Math.max(0, u.taunt - dt);
    u.atkBuff = Math.max(0, u.atkBuff - dt);
    u.defBuff = Math.max(0, u.defBuff - dt);
    u.slow = Math.max(0, u.slow - dt);
    if (u.stun > 0) { u.stun = Math.max(0, u.stun - dt); continue; }

    const foes = alive(b, u.side === 0 ? 1 : 0);
    if (!foes.length) continue;
    // L'ultime part tout seul dès que la jauge est pleine.
    if (u.gauge >= 100) { ultimate(b, u, ev); continue; }
    u.cooldown -= dt * (u.slow > 0 ? 0.7 : 1);
    if (u.cooldown > 0) continue;
    u.cooldown += 150 / u.spd;
    const target = frontTarget(b, u, rng);
    if (!target) continue;
    u.lunge = 0.2;
    ev.push({ type: 'attack', from: u, to: target });
    const power = attackPower(u) * (0.9 + rng() * 0.2);
    // Les Sapeurs explosent sur toute la ligne visée.
    const targets = u.splash ? foes.filter((f) => f.row === target.row) : [target];
    for (const t of targets) hit(u, t, power, ev);
    if (u.champion || u.boss) u.gauge = Math.min(100, u.gauge + (u.boss ? 12 : 18));
  }
  if (!alive(b, 1).length) b.result = 'win';
  else if (!alive(b, 0).length || b.time >= BALANCE.battleTimeout) b.result = 'lose';
  return ev;
}
