import type { GameState } from './types';

export const SAVE_KEY = 'micro-raids-save-v1';

export function newGame(now: number): GameState {
  return {
    version: 1,
    lastSaveTime: now,
    resources: { vis: 200, resine: 150, energie: 0, boulons: 900 },
    xp: 0,
    pending: { vis: 0, resine: 0, boulons: 0, xp: 0 },
    buildings: { fonderie: 1, caserne: 1, pile: 0 },
    troops: { lanciers: 8, tireurs: 6 },
    trainProgress: 0,
    lancerShare: 0.6,
    deploy: { lanciers: 20, tireurs: 15 },
    champions: { bouchon: { level: 1, stars: 1 }, elastika: { level: 1, stars: 1 } },
    team: [ { id: 'bouchon', row: 0, lane: 1 }, { id: 'elastika', row: 2, lane: 1 } ],
    hunt: { biome: 'evier', level: 1, autoAdvance: true },
    cleared: 0,
    pity: 0,
  };
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** localStorage peut être indisponible (navigation privée) : on joue alors sans sauvegarde. */
export function storage(): Store | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function load(now: number, store: Store | null = storage()): GameState {
  try {
    const raw = store?.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as GameState;
      if (data.version === 1 && Number.isFinite(data.lastSaveTime)) return { ...newGame(now), ...data };
    }
  } catch { /* sauvegarde illisible : nouvelle partie */ }
  return newGame(now);
}

export function save(s: GameState, store: Store | null = storage()) {
  try { store?.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* quota ou accès refusé */ }
}
