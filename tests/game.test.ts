import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { placeChampion, research, selectZone, upgradeBuilding } from '../src/game/actions';
import { equip, forge, salvage } from '../src/game/gear';
import { championStats } from '../src/game/team';
import { step } from '../src/game/combat/engine';
import { deposit, settle } from '../src/game/combat/rewards';
import { blocked, findPath } from '../src/game/map/path';
import { targets } from '../src/game/map/targets';
import { advanceRaid, advanceScout, freeTroops, newRuntime, raidPos, recall, sendScout, startRaid } from '../src/game/raid';
import type { Runtime } from '../src/game/raid';
import { relocate } from '../src/game/map/spawn';
import { buildAt, moveBuilding } from '../src/game/house';
import { BASE_POS, BOSS_POS } from '../src/data/maps';
import { createBattle } from '../src/game/combat/setup';
import { advance, collect, totalRate, troopCapacity, troopTotal } from '../src/game/economy';
import { pull } from '../src/game/gacha';
import { load, newGame, save, SAVE_KEY } from '../src/game/save';
import { synergies } from '../src/game/synergy';
import type { GameState } from '../src/game/types';

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function fight(s: GameState, seed = 1) {
  const rng = seeded(seed), b = createBattle(s, s.cleared + 1, rng);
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
    const syn = synergies([{ id: 'elastika', row: 2, lane: 0 }, { id: 'trombo', row: 2, lane: 1 }], { lanciers: 5, tireurs: 5, sapeurs: 0, porteurs: 0 });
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
    expect(troopTotal(s)).toBe(14 - loot.lost);
    expect(s.resources.vis).toBe(200);
    deposit(s, loot);
    expect(s.resources.vis).toBe(200 + loot.vis);
  });
});

describe('carte et marches', () => {
  const target = (s: GameState, id: string, now = 0) => targets(s, s.zone, now).find((t) => t.id === `${s.zone}:${id}`)!;
  const run = (s: GameState, seconds: number, rng = seeded(3), rts = new Map<number, Runtime>()) => {
    for (let t = 0; t < seconds && s.raids.length; t += 0.1) {
      for (const { id } of [...s.raids]) {
        if (!rts.has(id)) rts.set(id, newRuntime());
        advanceRaid(s, id, rts.get(id)!, 0.1, 1000, rng);
      }
    }
  };
  const solo = (id: 'bouchon' | 'elastika') => ({ team: [{ id, row: 0, lane: 1 }], troops: { lanciers: 4, tireurs: 3, sapeurs: 0, porteurs: 0 } });

  it('chaque cible est atteignable sans traverser un obstacle', () => {
    const s = newGame(0);
    for (const t of targets(s, 'evier', 0)) {
      const path = findPath(BASE_POS, t.pos);
      for (let i = 1; i < path.length; i++) for (let k = 0; k <= 1; k += 0.02) {
        const x = path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, y = path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k;
        expect(blocked(x, y), t.id).toBe(false);
      }
    }
  });
  it('le butin n’arrive qu’au retour à la base', () => {
    const s = newGame(0);
    expect(startRaid(s, target(s, 'p0'))).toBe(true);
    const rt = newRuntime(), rng = seeded(3);
    while (s.raids[0].phase !== 'retour') advanceRaid(s, s.raids[0].id, rt, 0.1, 1000, rng);
    expect(s.cleared).toBe(1);
    expect(s.resources.vis).toBe(200);
    run(s, 400);
    expect(s.resources.vis).toBeGreaterThan(200);
    expect(target(s, 'p0', 1000).pos).not.toEqual(target(newGame(0), 'p0').pos);
  });
  it('deux escouades ne partagent ni champion ni troupes', () => {
    const s = newGame(0);
    expect(startRaid(s, target(s, 'p0'), solo('bouchon'))).toBe(true);
    expect(startRaid(s, target(s, 'p0'), solo('elastika'))).toBe(false);
    expect(startRaid(s, target(s, 'd0'), solo('bouchon'))).toBe(true);
    expect(s.raids[1].squad.team).toHaveLength(0);
    expect(freeTroops(s)).toMatchObject({ lanciers: 0, tireurs: 0 });
    expect(startRaid(s, target(s, 'd1'), solo('elastika'))).toBe(true);
    expect(startRaid(s, target(s, 'p1'))).toBe(false);
    run(s, 400);
    expect(s.raids).toHaveLength(0);
  });
  it('une escouade rappelée rentre sans butin et la cible reste', () => {
    const s = newGame(0);
    startRaid(s, target(s, 'p0'));
    const rt = newRuntime();
    advanceRaid(s, s.raids[0].id, rt, 1, 0);
    const here = raidPos(s.raids[0]);
    recall(s, s.raids[0].id, rt);
    expect(s.raids[0].phase).toBe('retour');
    expect(raidPos(s.raids[0])).toEqual(here);
    expect(s.raids[0].path.at(-1)).toEqual(BASE_POS);
    run(s, 400);
    expect(s.resources.vis).toBe(200);
    expect(target(s, 'p0', 1000).wait).toBe(0);
  });
  it('le brouillard cache le Boss jusqu’à ce que l’éclaireur passe', () => {
    const s = newGame(0);
    s.cleared = 9;
    expect(target(s, 'boss').hidden).toBe(true);
    expect(startRaid(s, target(s, 'boss'))).toBe(false);
    expect(sendScout(s, ...BOSS_POS)).toBe(true);
    advanceScout(s, 600);
    expect(s.scout).toBeNull();
    expect(target(s, 'boss').hidden).toBe(false);
    expect(startRaid(s, target(s, 'boss'))).toBe(true);
  });
  it('un grand saut de temps termine la marche', () => {
    const s = newGame(0);
    startRaid(s, target(s, 'p0'));
    advanceRaid(s, s.raids[0].id, newRuntime(), 600, 0, seeded(5));
    expect(s.raids).toHaveLength(0);
    expect(s.cleared).toBe(1);
  });
});

describe('carte agrandie et maison', () => {
  it('les patrouilles réapparaissent à des endroits libres et atteignables', () => {
    const s = newGame(0), rng = seeded(11);
    for (let i = 0; i < 120; i++) relocate(s, `evier:p${i % 16}`, rng);
    for (const [i, pos] of s.spots.evier!.entries()) {
      expect(blocked(...pos)).toBe(false);
      if (i < 5) expect(Math.hypot(pos[0] - BASE_POS[0], pos[1] - BASE_POS[1])).toBeLessThan(1800);
      const path = findPath(BASE_POS, pos);
      for (let j = 1; j < path.length; j++) for (let k = 0.02; k < 1; k += 0.02) {
        expect(blocked(path[j - 1][0] + (path[j][0] - path[j - 1][0]) * k, path[j - 1][1] + (path[j][1] - path[j - 1][1]) * k)).toBe(false);
      }
    }
  });
  it('construit sur la case choisie et échange deux bâtiments', () => {
    const s = newGame(0);
    s.resources.vis = 1000;
    expect(buildAt(s, 'pile', 5)).toBe(false);
    expect(buildAt(s, 'pile', 15)).toBe(true);
    expect(s.layout.pile).toBe(15);
    moveBuilding(s, 'pile', 5);
    expect(s.layout).toMatchObject({ pile: 5, fonderie: 15 });
  });
  it('replace les bâtiments d’une ancienne sauvegarde et rappelle les marches', () => {
    const old = { ...newGame(0), mapVersion: undefined, layout: undefined, raids: [{ id: 1 }], buildings: { fonderie: 3, caserne: 2, pile: 1, labo: 1, radar: 0 } };
    const s = load(9, { getItem: () => JSON.stringify(old), setItem: () => {}, removeItem: () => {} });
    expect(s.raids).toEqual([]);
    expect(Object.keys(s.layout)).toHaveLength(4);
    expect(new Set(Object.values(s.layout)).size).toBe(4);
  });
});

describe('P1', () => {
  it('complète une ancienne sauvegarde sans perdre la progression', () => {
    const old = { version: 1, lastSaveTime: 5, lancerShare: 0.8, resources: { vis: 777, resine: 1, energie: 0, boulons: 2 }, troops: { lanciers: 9, tireurs: 3 }, buildings: { fonderie: 4, caserne: 2, pile: 1 }, pending: { vis: 1, resine: 0, boulons: 0, xp: 0 }, deploy: { lanciers: 20, tireurs: 15 } };
    const s = load(9, { getItem: () => JSON.stringify(old), setItem: () => {}, removeItem: () => {} });
    expect(s.resources).toMatchObject({ vis: 777, cuivre: 50, chitine: 0 });
    expect(s.buildings).toMatchObject({ fonderie: 4, labo: 0, radar: 0 });
    expect(s.trainWeights).toMatchObject({ lanciers: 8, tireurs: 2 });
    expect(troopTotal(s)).toBe(12);
  });
  it('le Grenier exige le Radar', () => {
    const s = newGame(0);
    s.cleared = 25;
    selectZone(s, 'grenier');
    expect(s.zone).toBe('evier');
    upgradeBuilding(s, 'radar');
    selectZone(s, 'grenier');
    expect(s.zone).toBe('grenier');
  });
  it('forge, équipe et recycle', () => {
    const s = newGame(0);
    Object.assign(s.resources, { vis: 1000, cuivre: 100, chitine: 20 });
    const item = forge(s, seeded(7))!;
    const before = championStats(s, 'bouchon');
    equip(s, item.uid, 'bouchon');
    expect(championStats(s, 'bouchon')).not.toEqual(before);
    salvage(s, 'Légendaire');
    expect(s.items).toHaveLength(1);
    s.items[0].owner = null;
    salvage(s, 'Légendaire');
    expect(s.items).toHaveLength(0);
  });
  it('la recherche est limitée par le niveau du Labo', () => {
    const s = newGame(0);
    Object.assign(s.resources, { vis: 1e6, cuivre: 1e6 });
    research(s, 'degats');
    expect(s.research.degats).toBe(0);
    upgradeBuilding(s, 'labo');
    research(s, 'degats');
    research(s, 'degats');
    expect(s.research.degats).toBe(1);
  });
});
