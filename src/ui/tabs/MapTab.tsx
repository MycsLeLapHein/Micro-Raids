import { BASE_POS, RAID } from '../../data/maps';
import { isFight, levelPower, targets } from '../../game/map/targets';
import { squadPower } from '../../game/team';
import { spriteOfTarget } from '../../render/mapRenderer';
import { spriteUrl } from '../../render/sprites';
import { useRaidHud } from '../../store/raid';
import { act, useGame } from '../../store/useGame';
import { camera, focusOn } from '../camera';
import { SpeedButtons } from '../CombatView';
import { fmt } from '../format';
import { marchStatus } from '../MarchQueue';

export function MapTab({ onPick }: { onPick: (targetId: string) => void }) {
  const { game } = useGame();
  const { speed } = useRaidHud();
  const near = (p: [number, number]) => Math.hypot(p[0] - BASE_POS[0], p[1] - BASE_POS[1]);
  // Les cibles visibles, de la plus proche à la plus lointaine.
  const list = targets(game, game.zone, Date.now())
    .filter((t) => !t.hidden && !(t.wait && t.kind === 'patrouille'))
    .sort((a, b) => near(a.pos) - near(b.pos));
  return (
    <div className="space-y-3">
      <div className="panel p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-black">
            Escouades dehors : {game.raids.length}/{RAID.maxMarches}
            <div className="text-xs font-normal">Puissance de la formation : {fmt(squadPower(game))}</div>
          </div>
          <SpeedButtons />
        </div>
        {game.raids.map((r) => <div key={r.id} className="text-xs font-bold">• {marchStatus(r, speed)}</div>)}
        <label className="mt-2 flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" className="h-5 w-5 accent-amber-600" checked={game.autoRaid}
            onChange={(e) => act((s) => { s.autoRaid = e.target.checked; })} />
          Raids automatiques (utile quand vous laissez le jeu ouvert)
        </label>
      </div>
      <ul className="space-y-2">
        {list.map((t) => (
          <li key={t.id}>
            <button onClick={() => { focusOn(...t.pos); camera.selected = t.pos; onPick(t.id); }}
              className={`panel flex w-full items-center gap-2 p-2 text-left ${t.locked || t.wait || t.busy ? 'opacity-60' : ''}`}>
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
