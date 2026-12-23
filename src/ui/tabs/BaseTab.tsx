import { useState } from 'react';
import { BALANCE } from '../../data/balance';
import { BUILDING_IDS, BUILDINGS } from '../../data/buildings';
import { surcharge, upgradeBuilding } from '../../game/actions';
import { collect, energyRate, foundryRate, pileMultiplier, totalRate, trainRate, troopCapacity, upgradeCost } from '../../game/economy';
import type { BuildingId, GameState } from '../../game/types';
import { act, resetGame, useGame } from '../../store/useGame';
import { restart } from '../../store/battle';
import { fmt, RES } from '../format';
import { Modal } from '../Modal';

function effect(s: GameState, id: BuildingId, lvl: number) {
  if (id === 'fonderie') return `${(foundryRate(lvl) * pileMultiplier(s)).toFixed(0)} ${RES.vis}/min`;
  if (id === 'caserne') return `${troopCapacity(lvl)} places, ${trainRate(lvl)}/min`;
  return `+${lvl * 10} %, ${energyRate(lvl)} ${RES.energie}/min`;
}

export function BaseTab() {
  const { game } = useGame();
  const [confirm, setConfirm] = useState(false);
  const rate = totalRate(game), p = game.pending;
  const ready = Math.floor(p.vis) + Math.floor(p.resine) + Math.floor(p.boulons) + Math.floor(p.xp);
  return (
    <div className="space-y-3">
      <div className="panel p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-bold">
            <div>{RES.vis} {fmt(p.vis)} · {RES.resine} {fmt(p.resine)} · {RES.boulons} {fmt(p.boulons)} · {RES.xp} {fmt(p.xp)}</div>
            <div className="text-xs font-normal">
              Par minute : {rate.vis.toFixed(0)} {RES.vis} · {rate.resine.toFixed(0)} {RES.resine} · {rate.boulons.toFixed(1)} {RES.boulons}
              {game.cleared === 0 && ' (gagnez un combat pour lancer la patrouille)'}
            </div>
          </div>
          <button className="btn shrink-0" disabled={!ready} onClick={() => act(collect)}>Tout récolter</button>
        </div>
      </div>
      {BUILDING_IDS.map((id) => {
        const b = BUILDINGS[id], lvl = game.buildings[id], cost = upgradeCost(id, lvl);
        return (
          <div key={id} className="panel flex items-center gap-3 p-3">
            <div className="text-3xl">{b.icon}</div>
            <div className="min-w-0 flex-1">
              <div className="font-black">{b.name} <span className="text-sm">Niv. {lvl}</span></div>
              <div className="text-xs">{b.text}</div>
              <div className="text-xs font-bold">{effect(game, id, lvl)} → {effect(game, id, lvl + 1)}</div>
            </div>
            <button className="btn shrink-0 text-sm" disabled={game.resources.vis < cost} onClick={() => act((s) => upgradeBuilding(s, id))}>
              {lvl === 0 ? 'Construire' : 'Améliorer'}<br />{RES.vis} {fmt(cost)}
            </button>
          </div>
        );
      })}
      <div className="panel flex items-center justify-between gap-2 p-3">
        <div className="text-xs"><b className="text-sm">Surcharge 9V</b><br />{BALANCE.surchargeMinutes} min de Fonderie immédiatement.</div>
        <button className="btn text-sm" disabled={game.resources.energie < BALANCE.surchargeCost || game.buildings.fonderie === 0} onClick={() => act(surcharge)}>
          {RES.energie} {BALANCE.surchargeCost}
        </button>
      </div>
      <button className="w-full py-2 text-xs text-white/70 underline" onClick={() => setConfirm(true)}>Recommencer une nouvelle partie</button>
      {confirm && (
        <Modal title="Effacer la sauvegarde ?">
          <p className="mb-3 text-sm">Toute la progression sera perdue.</p>
          <div className="flex gap-2">
            <button className="btn flex-1" onClick={() => setConfirm(false)}>Annuler</button>
            <button className="btn flex-1 !bg-red-400" onClick={() => { resetGame(); restart(); setConfirm(false); }}>Effacer</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
