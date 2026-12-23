import { BALANCE } from '../data/balance';
import { CHAMPIONS, CHAMPION_IDS } from '../data/champions';
import type { ChampionId, GameState, Rarity } from './types';

export interface PullResult { id: ChampionId; rarity: Rarity; isNew: boolean; stars: number; refund: number }

function rollRarity(rng: () => number): Rarity {
  const r = rng();
  if (r < BALANCE.rates.SSR) return 'SSR';
  return r < BALANCE.rates.SSR + BALANCE.rates.SR ? 'SR' : 'R';
}

/** 1 ou 10 tirages. Retourne null si les Boulons sont insuffisants. */
export function pull(s: GameState, count: 1 | 10, rng: () => number = Math.random): PullResult[] | null {
  const cost = count === 10 ? BALANCE.pull10 : BALANCE.pull1;
  if (s.resources.boulons < cost) return null;
  s.resources.boulons -= cost;
  const results: PullResult[] = [];
  let gotSrPlus = false;
  for (let i = 0; i < count; i++) {
    let rarity = rollRarity(rng);
    s.pity += 1;
    if (s.pity >= BALANCE.ssrPity) rarity = 'SSR';
    // Un tirage x10 garantit au moins un SR.
    if (count === 10 && i === 9 && !gotSrPlus && rarity === 'R') rarity = 'SR';
    if (rarity === 'SSR') s.pity = 0;
    if (rarity !== 'R') gotSrPlus = true;
    const pool = CHAMPION_IDS.filter((id) => CHAMPIONS[id].rarity === rarity);
    const id = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
    const owned = s.champions[id];
    let refund = 0;
    if (!owned) s.champions[id] = { level: 1, stars: 1 };
    else if (owned.stars < BALANCE.maxStars) owned.stars += 1;
    else { refund = BALANCE.maxStarRefund; s.resources.boulons += refund; }
    results.push({ id, rarity, isNew: !owned, stars: s.champions[id]!.stars, refund });
  }
  return results;
}
