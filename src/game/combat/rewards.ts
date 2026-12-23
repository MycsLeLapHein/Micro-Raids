import { BALANCE } from '../../data/balance';
import { BIOMES } from '../../data/biomes';
import { addItem } from '../gear';
import { researchMult } from '../team';
import type { GameState, Loot } from '../types';
import { survivors } from './engine';
import type { Battle } from './engine';

/** Butin d'une première victoire, avant bonus et aléas. */
export function baseLoot(level: number, biome: Battle['biome'], cleared: number) {
  const boss = level === BIOMES[biome].last;
  const k = boss ? 4 : 1;
  const loot = {
    vis: (15 + 6 * level) * k, resine: (14 + 5 * level) * k, xp: (15 + 7 * level) * k,
    boulons: boss ? 30 : 2,
    cuivre: (biome === 'grenier' ? 6 + Math.floor((level - 26) / 2) : biome === 'potager' ? 2 : 0) + (boss ? 25 : 0),
    chitine: boss ? 10 : 0,
  };
  if (level <= cleared) {
    for (const key of ['vis', 'resine', 'xp', 'boulons', 'cuivre', 'chitine'] as const) loot[key] = Math.ceil(loot[key] * BALANCE.repeatLoot);
  } else loot.boulons += boss ? BALANCE.bossFirstKillBoulons : BALANCE.firstClearBoulons;
  return loot;
}

export const haulMult = (s: GameState, porters: number) =>
  researchMult(s, 'butin') * (1 + Math.min(BALANCE.porterMax, BALANCE.porterBonus * porters));

/**
 * Fin de combat : pertes, progression et équipement sont appliqués tout de suite.
 * Les ressources ne sont versées qu'au retour à la base (voir `deposit`).
 */
export function settle(s: GameState, b: Battle, rng: () => number = Math.random): Loot {
  let lost = 0;
  for (const u of b.units) {
    if (!u.troop) continue;
    const dead = Math.min(s.troops[u.troop], u.troopCount - survivors(u));
    s.troops[u.troop] -= dead;
    lost += dead;
  }
  if (b.result !== 'win') {
    return { vis: 0, resine: 5 + b.level, boulons: 0, xp: 5 + b.level, cuivre: 0, chitine: 0, lost, firstClear: false };
  }
  const boss = b.level === BIOMES[b.biome].last;
  const rare = b.units.some((u) => u.rare);
  const loot: Loot = { ...baseLoot(b.level, b.biome, s.cleared), lost, firstClear: b.level > s.cleared };
  if (rare) loot.chitine += 3;
  // Équipement : sur les Boss, les ennemis rares, et parfois au Grenier.
  if (boss || rare || (b.biome === 'grenier' && rng() < 0.15)) loot.item = addItem(s, boss ? 0.5 : 0.2, rng);
  // Recherche « butin » et Porteurs survivants (les Boulons ne sont pas boostés).
  const porters = b.units.find((u) => u.troop === 'porteurs');
  const haul = haulMult(s, porters ? survivors(porters) : 0);
  for (const key of ['vis', 'resine', 'xp', 'cuivre'] as const) loot[key] = Math.round(loot[key] * haul);
  if (loot.firstClear) s.cleared = b.level;
  return loot;
}

export function deposit(s: GameState, loot: Loot) {
  for (const key of ['vis', 'resine', 'boulons', 'cuivre', 'chitine'] as const) s.resources[key] += loot[key];
  s.xp += loot.xp;
}
