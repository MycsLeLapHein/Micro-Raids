import { TROOP_IDS, TROOPS } from '../../data/troops';
import { setDeploy } from '../../game/actions';
import { troopCapacity, troopTotal } from '../../game/economy';
import { spriteUrl } from '../../render/sprites';
import { act, useGame } from '../../store/useGame';
import { RES } from '../format';

export function TroopsTab() {
  const { game } = useGame();
  return (
    <div className="space-y-3">
      <div className="panel p-3">
        <div className="font-black">Réserve : {troopTotal(game)} / {troopCapacity(game.buildings.caserne)}</div>
        <p className="text-xs">La Caserne entraîne seule tant qu'il reste de la place et de la Résine.</p>
      </div>
      {TROOP_IDS.map((id) => {
        const t = TROOPS[id];
        return (
          <div key={id} className="panel flex items-center gap-3 p-3">
            <img src={spriteUrl[id]} alt="" className="h-14 w-14" />
            <div className="min-w-0 flex-1">
              <div className="font-black">{t.name} <span className="text-sm">×{game.troops[id]}</span></div>
              <div className="text-xs">{t.text}</div>
              <div className="text-xs font-bold">{RES.resine} {t.cost}{t.costVis > 0 && ` ${RES.vis} ${t.costVis}`} · PV {t.hp} · ATK {t.atk}{t.faction && ` · ${t.faction}`}</div>
              {game.buildings.caserne >= t.caserne ? (
                <label className="block text-xs">
                  Priorité d'entraînement : {game.trainWeights[id]}
                  <input type="range" min={0} max={10} value={game.trainWeights[id]} className="w-full accent-amber-600"
                    onChange={(e) => act((s) => { s.trainWeights[id] = Number(e.target.value); })} />
                </label>
              ) : <div className="text-xs font-bold text-red-700">🔒 Caserne niveau {t.caserne}</div>}
            </div>
            <div className="text-center">
              <div className="text-xs font-bold">En chasse, max</div>
              <div className="flex items-center gap-1">
                <button className="btn !px-3" aria-label={`Moins de ${t.name}`} onClick={() => act((s) => setDeploy(s, id, s.deploy[id] - 5))}>−</button>
                <span className="w-8 font-black">{game.deploy[id]}</span>
                <button className="btn !px-3" aria-label={`Plus de ${t.name}`} onClick={() => act((s) => setDeploy(s, id, s.deploy[id] + 5))}>+</button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
