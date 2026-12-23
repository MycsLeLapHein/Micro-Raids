import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { placeChampion, upgradeBuilding } from '../src/game/actions';
import { step } from '../src/game/combat/engine';
import { settle } from '../src/game/combat/rewards';
import { createBattle } from '../src/game/combat/setup';
import { advance, collect, totalRate, troopCapacity, troopTotal } from '../src/game/economy';
import { pull } from '../src/game/gacha';
import { load, newGame, save, SAVE_KEY } from '../src/game/save';
import { synergies } from '../src/game/synergy';
import type { GameState } from '../src/game/types';

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function fight(s: GameState, seed = 1) {
  const b = createBattle(s), rng = seeded(seed);
  while (!b.result) step(b, 0.05, rng);
  return b;
}

describe('AFK', () => {
  it('plafonne les gains à 12 h', () => {
    const a = newGame(0), b = newGame(0);
    advance(a, BALANCE.afkCapMs);
    advance(b, BALANCE.afkCapMs * 5);
    expect(b.pending.vis).toBeCloseTo(a.pending.vis);
    expect(a.pending.vis).toBeCloseTo(totalRate(a).vis * 720);
  });
  it('ignore une horloge qui recule', () => {
    const s = newGame(10_000);
    expect(advance(s, 0).elapsedMs).toBe(0);
    expect(s.pending.vis).toBe(0);
  });
  it('entraîne jusqu’à la capacité et jamais à crédit', () => {
    const s = newGame(0);
    s.resources.resine = 10_000;
    advance(s, 3600_000);
    expect(troopTotal(s)).toBe(troopCapacity(1));
    const poor = newGame(0);
    poor.resources.resine = 7;
    advance(poor, 3600_000);
    expect(poor.resources.resine).toBeGreaterThanOrEqual(0);
    expect(troopTotal(poor)).toBe(15);
  });
  it('tout récolter verse les gains', () => {
    const s = newGame(0);
    advance(s, 600_000);
    collect(s);
    expect(s.resources.vis).toBe(350);
  });
});

describe('base, gacha, sauvegarde', () => {
  it('améliore un bâtiment seulement si on peut payer', () => {
    const s = newGame(0);
    upgradeBuilding(s, 'pile');
    expect(s.buildings.pile).toBe(1);
    s.resources.vis = 0;
    upgradeBuilding(s, 'pile');
    expect(s.buildings.pile).toBe(1);
  });
  it('x10 coûte 900 et garantit un SR ou mieux', () => {
    const s = newGame(0);
    const res = pull(s, 10, () => 0.99)!;
    const refunded = res.reduce((n, r) => n + r.refund, 0);
    expect(s.resources.boulons).toBe(refunded);
    expect(res.some((r) => r.rarity !== 'R')).toBe(true);
    s.resources.boulons = 99;
    expect(pull(s, 1)).toBeNull();
  });
  it('limite l’escouade à 5 champions', () => {
    const s = newGame(0);
    for (const id of ['pyrobic', 'docseve', 'klick', 'trombo'] as const) s.champions[id] = { level: 1, stars: 1 };
    placeChampion(s, 'pyrobic', 1, 0);
    placeChampion(s, 'docseve', 1, 1);
    placeChampion(s, 'klick', 1, 2);
    placeChampion(s, 'trombo', 2, 0);
    expect(s.team).toHaveLength(5);
  });
  it('synergies : Méca à 3 avec les Tireurs', () => {
    const syn = synergies([{ id: 'elastika', row: 2, lane: 0 }, { id: 'trombo', row: 2, lane: 1 }], { lanciers: 5, tireurs: 5 });
    expect(syn).toEqual([{ faction: 'Méca', count: 3, bonus: 0.2 }]);
  });
  it('relit la sauvegarde et survit à un contenu abîmé', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: () => {} };
    const s = newGame(5);
    s.resources.vis = 1234;
    save(s, store);
    expect(load(9, store).resources.vis).toBe(1234);
    mem.set(SAVE_KEY, '{oups');
    expect(load(9, store).resources.vis).toBe(200);
  });
});

describe('combat', () => {
  it('le niveau 1 est gagné au départ', () => {
    for (let seed = 1; seed <= 20; seed++) expect(fight(newGame(0), seed).result).toBe('win');
  });
  it('la victoire fait progresser et les pertes sont retirées', () => {
    const s = newGame(0);
    const loot = settle(s, fight(s));
    expect(s.cleared).toBe(1);
    expect(s.hunt.level).toBe(2);
    expect(troopTotal(s)).toBe(14 - loot.lost);
  });
});
