import { useState } from 'react';
import { BUILDING_IDS, BUILDINGS } from '../data/buildings';
import { upgradeBuilding } from '../game/actions';
import { upgradeCost, upgradeCuivre } from '../game/economy';
import { buildAt, buildingAt, HOUSE_COLS, moveBuilding, PLOTS } from '../game/house';
import type { BuildingId, GameState } from '../game/types';
import { spriteUrl } from '../render/sprites';
import { act, useGame } from '../store/useGame';
import { fmt, RES } from './format';
import { Modal } from './Modal';

const price = (s: GameState, id: BuildingId) => {
  const vis = upgradeCost(id, s.buildings[id]), cuivre = upgradeCuivre(id, s.buildings[id]);
  return { ok: s.resources.vis >= vis && s.resources.cuivre >= cuivre, text: `${RES.vis} ${fmt(vis)}${cuivre ? ` ${RES.cuivre} ${fmt(cuivre)}` : ''}` };
};

/** Intérieur de la maison : toucher une case vide pour construire, un bâtiment pour l'améliorer ou le déplacer. */
export function HouseView({ onExit }: { onExit: () => void }) {
  const { game } = useGame();
  const [plot, setPlot] = useState<number | null>(null);
  const [moving, setMoving] = useState<BuildingId | null>(null);
  const selected = plot === null ? undefined : buildingAt(game, plot);
  const unbuilt = BUILDING_IDS.filter((id) => game.buildings[id] === 0);

  const tap = (i: number) => {
    if (moving) { act((s) => moveBuilding(s, moving, i)); setMoving(null); return; }
    setPlot(i);
  };

  return (
    <section className="flex h-full min-h-0 flex-col bg-[#5a3a22]">
      <div className="flex items-center justify-between gap-2 px-2 py-1 text-white">
        <button onClick={onExit} className="h-9 rounded-lg border-2 border-black bg-[#fff8e7] px-2 text-sm font-black text-black">← Carte</button>
        <div className="min-w-0 flex-1 truncate text-sm font-black">{moving ? `Touchez la nouvelle case (${BUILDINGS[moving].name})` : 'Ma maison'}</div>
        {moving && <button onClick={() => setMoving(null)} className="h-9 rounded-lg border-2 border-black bg-[#fff8e7] px-2 text-sm font-black text-black">Annuler</button>}
      </div>
      {/* Plancher carré qui s'ajuste à la place disponible. */}
      <div className="flex min-h-0 flex-1 items-center justify-center p-2 [container-type:size]">
        <div className="grid gap-1 rounded-2xl border-4 border-black bg-[#c99a62] p-2"
          style={{ width: 'min(100cqw, 100cqh)', height: 'min(100cqw, 100cqh)', gridTemplateColumns: `repeat(${HOUSE_COLS}, 1fr)`, gridTemplateRows: `repeat(${PLOTS / HOUSE_COLS}, 1fr)` }}>
          {Array.from({ length: PLOTS }, (_, i) => {
            const id = buildingAt(game, i);
            return (
              <button key={i} onClick={() => tap(i)}
                aria-label={id ? `${BUILDINGS[id].name}, niveau ${game.buildings[id]}` : `Case ${i + 1} vide`}
                className={`relative min-h-0 rounded-lg border-2 ${id ? 'border-black bg-[#e7c48e]' : 'border-dashed border-black/50 bg-[#d8ad74]'} ${moving === id && id ? '!bg-amber-300' : ''}`}>
                {id ? (
                  <>
                    <img src={spriteUrl[`batiment-${id}`]} alt="" className="absolute inset-0 m-auto h-[85%] w-[85%] object-contain" />
                    <span className="absolute right-0.5 bottom-0.5 rounded border border-black bg-[#fff8e7] px-1 text-[10px] font-black">Niv. {game.buildings[id]}</span>
                  </>
                ) : <span className="text-2xl font-black text-black/30">+</span>}
              </button>
            );
          })}
        </div>
      </div>

      {plot !== null && selected && (
        <Modal title={BUILDINGS[selected].name}>
          <img src={spriteUrl[`batiment-${selected}`]} alt="" className="mx-auto h-20 w-20" />
          <p className="text-sm font-black">Niveau {game.buildings[selected]}</p>
          <p className="mb-3 text-sm">{BUILDINGS[selected].text}</p>
          <button className="btn mb-2 w-full" disabled={!price(game, selected).ok} onClick={() => act((s) => upgradeBuilding(s, selected))}>
            Améliorer ({price(game, selected).text})
          </button>
          <div className="flex gap-2">
            <button className="btn flex-1 !bg-white" onClick={() => { setMoving(selected); setPlot(null); }}>Déplacer</button>
            <button className="btn flex-1 !bg-white" onClick={() => setPlot(null)}>Fermer</button>
          </div>
        </Modal>
      )}
      {plot !== null && !selected && (
        <Modal title="Construire ici">
          {unbuilt.length === 0 && <p className="mb-2 text-sm">Tous vos bâtiments sont construits. Touchez-en un puis « Déplacer » pour le mettre ici.</p>}
          {unbuilt.map((id) => (
            <button key={id} className="btn mb-2 flex w-full items-center gap-2 text-left" disabled={!price(game, id).ok}
              onClick={() => { act((s) => buildAt(s, id, plot)); setPlot(null); }}>
              <img src={spriteUrl[`batiment-${id}`]} alt="" className="h-12 w-12" />
              <span className="text-sm">{BUILDINGS[id].name}<br />{price(game, id).text}</span>
            </button>
          ))}
          <button className="btn w-full !bg-white" onClick={() => setPlot(null)}>Fermer</button>
        </Modal>
      )}
    </section>
  );
}
