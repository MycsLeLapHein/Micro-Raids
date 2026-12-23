import { BALANCE } from '../../data/balance';
import { BIOMES, MAX_LEVEL } from '../../data/biomes';
import { selectLevel } from '../actions';
import type { GameState, Resources } from '../types';
import { survivors } from './engine';
import type { Battle } from './engine';

export interface Loot extends Omit<Resources, 'energie'> { xp: number; lost: number; firstClear: boolean; retreat?: number }

/** Applique butin, pertes de troupes et progression à la fin d'un combat. */
export function settle(s: GameState, b: Battle): Loot {
  let lost = 0;
  for (const u of b.units) {
    if (!u.troop) continue;
    const dead = Math.min(s.troops[u.troop], u.troopCount - survivors(u));
    s.troops[u.troop] -= dead;
    lost += dead;
  }
  const loot: Loot = { vis: 0, resine: 0, boulons: 0, xp: 0, lost, firstClear: false };
  if (b.result === 'win') {
    const boss = b.level === BIOMES[b.biome].last;
    const k = boss ? 4 : 1;
    loot.vis = (15 + 6 * b.level) * k;
    loot.resine = (14 + 5 * b.level) * k;
    loot.xp = (15 + 7 * b.level) * k;
    loot.boulons = boss ? 30 : 2;
    if (b.level <= s.cleared) {
      for (const key of ['vis', 'resine', 'xp', 'boulons'] as const) loot[key] = Math.ceil(loot[key] * BALANCE.repeatLoot);
    }
    if (b.level > s.cleared) {
      loot.firstClear = true;
      loot.boulons += boss ? BALANCE.bossFirstKillBoulons : BALANCE.firstClearBoulons;
      s.cleared = b.level;
      if (s.hunt.autoAdvance) selectLevel(s, Math.min(MAX_LEVEL, b.level + 1));
    }
  } else {
    loot.resine = 5 + b.level;
    loot.xp = 5 + b.level;
    // En progression automatique, on recule d'un niveau pour farmer au lieu de s'entêter.
    if (s.hunt.autoAdvance && b.level > 1) {
      selectLevel(s, b.level - 1);
      loot.retreat = s.hunt.level;
    }
  }
  s.resources.vis += loot.vis;
  s.resources.resine += loot.resine;
  s.resources.boulons += loot.boulons;
  s.xp += loot.xp;
  return loot;
}
