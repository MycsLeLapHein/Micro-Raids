import { levelPower, isFight, targets } from '../../game/map/targets';
import { squadPower } from '../../game/team';
import { spriteOfTarget } from '../../render/mapRenderer';
import { spriteUrl } from '../../render/sprites';
import { useRaidHud, watch } from '../../store/raid';
import { act, useGame } from '../../store/useGame';
import { SpeedButtons } from '../CombatView';
import { fmt } from '../format';

const PHASES = { aller: 'En route vers la cible', action: 'Sur place', retour: 'Retour à la Base' };

export function MapTab({ onPick }: { onPick: (targetId: string) => void }) {
  const { game } = useGame();
  const { watching } = useRaidHud();
  const raid = game.raid;
  const list = targets(game, game.zone, Date.now());
  const fighting = raid && raid.phase === 'action' && isFight(raid.kind);
  return (
    <div className="space-y-3">
      <div className="panel p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-black">
            {raid ? (fighting ? (raid.result ? 'Combat terminé' : 'Combat en cours') : PHASES[raid.phase]) : "L'escouade est à la Base"}
            <div className="text-xs font-normal">Puissance : {fmt(squadPower(game))}</div>
          </div>
          <SpeedButtons />
        </div>
        {fighting && !watching && <button className="btn mt-2 w-full lg:hidden" onClick={() => watch(true)}>👁 Voir le combat</button>}
        <label className="mt-2 flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" className="h-5 w-5 accent-amber-600" checked={game.autoRaid}
            onChange={(e) => act((s) => { s.autoRaid = e.target.checked; })} />
          Raids automatiques (utile quand vous laissez le jeu ouvert)
        </label>
      </div>
      <ul className="space-y-2">
        {list.map((t) => (
          <li key={t.id}>
            <button onClick={() => onPick(t.id)} className={`panel flex w-full items-center gap-2 p-2 text-left ${t.locked || t.wait ? 'opacity-60' : ''}`}>
              <img src={spriteUrl[spriteOfTarget(t)]} alt="" className="h-10 w-10" />
              <span className="min-w-0 flex-1 text-sm font-black">{t.locked && '🔒 '}{t.name}</span>
              <span className="text-xs font-bold">{t.wait ? `⏳ ${t.wait} s` : isFight(t.kind) ? `Niv. ${t.level} · ⚡${fmt(levelPower(t.level))}` : 'Récolte'}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
