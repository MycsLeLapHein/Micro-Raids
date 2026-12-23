import { RAID } from '../data/maps';
import { isFight } from '../game/map/targets';
import type { Raid } from '../game/types';
import { marchColor, membersOf } from '../render/mapRenderer';
import { spriteUrl } from '../render/sprites';
import { callBack, useRaidHud, watch } from '../store/raid';
import { useGame } from '../store/useGame';
import { camera } from './camera';

export function marchStatus(r: Raid, speed: number) {
  const left = Math.ceil(Math.max(0, r.dur - r.t) / speed);
  if (r.phase === 'aller') return `Marche ${left} s`;
  if (r.phase === 'retour') return `Retour ${left} s`;
  if (!isFight(r.kind)) return `Récolte ${left} s`;
  return r.result ? (r.result === 'win' ? 'Victoire' : 'Défaite') : 'Combat';
}

/** File des escouades, à gauche de la carte : suivre, regarder, rappeler. */
export function MarchQueue() {
  const { game } = useGame();
  const { speed } = useRaidHud();
  return (
    <ul className="flex flex-col gap-1" aria-label="Escouades en marche">
      {game.raids.map((r) => (
        <li key={r.id} className="flex items-center gap-1 rounded-lg border-2 border-black bg-[#fff8e7] p-0.5" style={{ borderLeftWidth: 8, borderLeftColor: marchColor(r) }}>
          <button className="flex items-center gap-1" title="Suivre cette escouade" onClick={() => { camera.follow = r.id; camera.zoom = Math.max(camera.zoom, 0.45); }}>
            <img src={spriteUrl[membersOf(r)[0]]} alt="" className="h-8 w-8" />
            <span className="w-20 text-left text-[11px] font-black">{marchStatus(r, speed)}</span>
          </button>
          {r.phase === 'action' && isFight(r.kind) && <button className="px-1" aria-label="Voir le combat" onClick={() => watch(r.id)}>👁</button>}
          {r.phase !== 'retour' && !r.result && <button className="px-1" aria-label="Rappeler l'escouade" title="Rappeler" onClick={() => callBack(r.id)}>↩️</button>}
        </li>
      ))}
      {game.raids.length > 0 && <li className="w-fit rounded bg-black/60 px-2 text-[11px] font-bold text-white">{game.raids.length}/{RAID.maxMarches} escouades</li>}
    </ul>
  );
}
