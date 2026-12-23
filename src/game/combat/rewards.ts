import { BALANCE } from '../../data/balance';
import { BIOMES, MAX_LEVEL } from '../../data/biomes';
import { selectLevel } from '../actions';
import { addItem } from '../gear';
import { researchMult } from '../team';
import type { GameState, Item, Resources } from '../types';
import { survivors } from './engine';
import type { Battle } from './engine';

export interface Loot extends Omit<Resources, 'energie'> { xp: number; lost: number; firstClear: boolean; retreat?: number; item?: Item }

/** Applique butin, pertes de troupes et progression à la fin d'un combat. */
export function settle(s: GameState, b: Battle, rng: () => number = Math.random): Loot {
  let lost = 0;
  for (const u of b.units) {
    if (!u.troop) continue;
    const dead = Math.min(s.troops[u.troop], u.troopCount - survivors(u));
    s.troops[u.troop] -= dead;
    lost += dead;
  }
  const loot: Loot = { vis: 0, resine: 0, boulons: 0, xp: 0, cuivre: 0, chitine: 0, lost, firstClear: false };
  if (b.result === 'win') {
    const boss = b.level === BIOMES[b.biome].last;
    const k = boss ? 4 : 1;
    loot.vis = (15 + 6 * b.level) * k;
    loot.resine = (14 + 5 * b.level) * k;
    loot.xp = (15 + 7 * b.level) * k;
    loot.boulons = boss ? 30 : 2;
    const rare = b.units.some((u) => u.rare);
    loot.cuivre = b.biome === 'grenier' ? 6 + Math.floor((b.level - 26) / 2) : b.biome === 'potager' ? 2 : 0;
    if (boss) loot.cuivre += 25;
    loot.chitine = (boss ? 10 : 0) + (rare ? 3 : 0);
    if (b.level <= s.cleared) {
      for (const key of ['vis', 'resine', 'xp', 'boulons', 'cuivre', 'chitine'] as const) loot[key] = Math.ceil(loot[key] * BALANCE.repeatLoot);
    }
    // Équipement : sur les Boss, les ennemis rares, et parfois au Grenier.
    if (boss || rare || (b.biome === 'grenier' && rng() < 0.15)) loot.item = addItem(s, boss ? 0.5 : 0.2, rng);
    // Recherche « butin » et Porteurs survivants (les Boulons ne sont pas boostés).
    const porters = b.units.find((u) => u.troop === 'porteurs');
    const haul = researchMult(s, 'butin') * (1 + Math.min(BALANCE.porterMax, BALANCE.porterBonus * (porters ? survivors(porters) : 0)));
    for (const key of ['vis', 'resine', 'xp', 'cuivre'] as const) loot[key] = Math.round(loot[key] * haul);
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
  s.resources.cuivre += loot.cuivre;
  s.resources.chitine += loot.chitine;
  s.xp += loot.xp;
  return loot;
}
