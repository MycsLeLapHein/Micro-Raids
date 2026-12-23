import { placeBuilt } from './house';
import type { GameState } from './types';

export const SAVE_KEY = 'micro-raids-save-v1';

export function newGame(now: number): GameState {
  return {
    version: 1,
    lastSaveTime: now,
    resources: { vis: 200, resine: 150, energie: 0, boulons: 900, cuivre: 50, chitine: 0 },
    xp: 0,
    pending: { vis: 0, resine: 0, boulons: 0, xp: 0, cuivre: 0 },
    buildings: { fonderie: 1, caserne: 1, pile: 0, labo: 0, radar: 0 },
    troops: { lanciers: 8, tireurs: 6, sapeurs: 0, porteurs: 0 },
    trainProgress: 0,
    trainWeights: { lanciers: 6, tireurs: 4, sapeurs: 0, porteurs: 0 },
    research: { blindage: 0, degats: 0, butin: 0 },
    items: [],
    nextUid: 1,
    deploy: { lanciers: 20, tireurs: 15, sapeurs: 10, porteurs: 10 },
    champions: { bouchon: { level: 1, stars: 1 }, elastika: { level: 1, stars: 1 } },
    team: [ { id: 'bouchon', row: 0, lane: 1 }, { id: 'elastika', row: 2, lane: 1 } ],
    zone: 'evier',
    raids: [],
    nextRaid: 1,
    explored: {},
    scout: null,
    spots: {},
    layout: { fonderie: 5, caserne: 6 },
    mapVersion: 2,
    autoRaid: false,
    lossStreak: 0,
    respawn: {},
    cleared: 0,
    pity: 0,
  };
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** localStorage peut être indisponible (navigation privée) : on joue alors sans sauvegarde. */
export function storage(): Store | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/** Complète une sauvegarde plus ancienne avec les champs ajoutés depuis. */
function migrate(data: GameState & { lancerShare?: number; hunt?: { biome: GameState['zone'] }; raid?: unknown }, now: number): GameState {
  const base = newGame(now);
  const out = { ...base, ...data };
  for (const key of ['resources', 'pending', 'buildings', 'troops', 'deploy', 'trainWeights', 'research'] as const)
    Object.assign(out, { [key]: { ...base[key], ...data[key] } });
  if (!data.trainWeights && data.lancerShare !== undefined) {
    const l = Math.round(data.lancerShare * 10);
    out.trainWeights = { ...base.trainWeights, lanciers: l, tireurs: 10 - l };
  }
  if (!data.zone && data.hunt) out.zone = data.hunt.biome;
  delete (out as { raid?: unknown }).raid;
  // Carte agrandie : les marches en cours rentrent (les troupes sont restées dans la réserve).
  if (data.mapVersion !== 2) Object.assign(out, { raids: [], scout: null, explored: {}, spots: {}, mapVersion: 2 });
  out.layout = placeBuilt(out.buildings, data.layout ?? {});
  return out;
}

export function load(now: number, store: Store | null = storage()): GameState {
  try {
    const raw = store?.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as GameState;
      if (data.version === 1 && Number.isFinite(data.lastSaveTime)) return migrate(data, now);
    }
  } catch { /* sauvegarde illisible : nouvelle partie */ }
  return newGame(now);
}

export function save(s: GameState, store: Store | null = storage()) {
  try { store?.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* quota ou accès refusé */ }
}
