/** Petit store externe : état de partie, sauvegarde automatique et popup AFK. */
import { useSyncExternalStore } from 'react';
import { BALANCE } from '../data/balance';
import { advance, collect, troopTotal } from '../game/economy';
import { load, newGame, save } from '../game/save';
import type { GameState, Pending } from '../game/types';

export interface AfkReport { elapsedMs: number; gains: Pending; troops: number }
interface Snapshot { game: GameState; afk: AfkReport | null }

/** Avance le temps et dit, après une vraie absence, ce qui a été gagné. */
function tickState(game: GameState): AfkReport | null {
  const now = Date.now();
  const away = now - game.lastSaveTime;
  const before = { ...game.pending }, troops = troopTotal(game);
  const { elapsedMs } = advance(game, now);
  if (away < BALANCE.afkPopupMinMs) return null;
  const p = game.pending;
  return {
    elapsedMs,
    troops: troopTotal(game) - troops,
    gains: { vis: p.vis - before.vis, resine: p.resine - before.resine, boulons: p.boulons - before.boulons, xp: p.xp - before.xp, cuivre: p.cuivre - before.cuivre },
  };
}

const first = load(Date.now());
/** Heure de la dernière sauvegarde, pour faire aussi avancer un raid interrompu. */
export const offlineSince = first.lastSaveTime;
const firstReport = tickState(first);
save(first);
let snapshot: Snapshot = { game: first, afk: firstReport };
const listeners = new Set<() => void>();

function publish(game: GameState, afk = snapshot.afk) {
  snapshot = { game, afk };
  listeners.forEach((l) => l());
}

/** Applique une action sur une copie de l'état, puis sauvegarde. */
export function act<T>(fn: (s: GameState) => T): T {
  const game = structuredClone(snapshot.game);
  const report = tickState(game);
  const out = fn(game);
  save(game);
  publish(game, report ?? snapshot.afk);
  return out;
}

export const getGame = () => snapshot.game;
export const closeAfk = (harvest: boolean) => {
  if (harvest) act(collect);
  publish(snapshot.game, null);
};
export const resetGame = () => {
  const game = newGame(Date.now());
  save(game);
  publish(game, null);
};

setInterval(() => act(() => {}), 1000);
// En quittant, on enregistre l'heure exacte du départ.
addEventListener('pagehide', () => act(() => {}));
document.addEventListener('visibilitychange', () => act(() => {}));

export function useGame() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => snapshot,
  );
}
