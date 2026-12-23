import { BIOMES } from '../../data/biomes';
import type { EnemyDef } from '../../data/biomes';
import { biomeUnlocked, selectLevel, unlockedLevel } from '../../game/actions';
import { patrolRate } from '../../game/economy';
import { squadPower } from '../../game/team';
import type { BiomeId } from '../../game/types';
import { spriteUrl } from '../../render/sprites';
import { restart } from '../../store/battle';
import { act, useGame } from '../../store/useGame';
import { fmt, RES } from '../format';

export function HuntTab() {
  const { game } = useGame();
  const power = squadPower(game);
  const max = unlockedLevel(game);
  const patrol = patrolRate(game.cleared);
  const go = (level: number) => { act((s) => selectLevel(s, level)); restart(); };
  return (
    <div className="space-y-3">
      <div className="panel p-3 text-sm">
        <div className="font-black">Puissance de l'escouade : {fmt(power)}</div>
        <label className="mt-1 flex items-center gap-2 font-bold">
          <input type="checkbox" className="h-5 w-5 accent-amber-600" checked={game.hunt.autoAdvance}
            onChange={(e) => act((s) => { s.hunt.autoAdvance = e.target.checked; })} />
          Avancer automatiquement après une victoire
        </label>
        <div className="mt-1 text-xs">
          {game.cleared ? `Patrouille hors-ligne (niv. ${game.cleared}) : ${patrol.vis} ${RES.vis}, ${patrol.resine} ${RES.resine}, ${patrol.xp} ${RES.xp} par minute.` : 'Validez un niveau pour lancer la patrouille hors-ligne.'}
        </div>
      </div>
      {(Object.keys(BIOMES) as BiomeId[]).map((key) => {
        const b = BIOMES[key], open = biomeUnlocked(game, key);
        return (
          <div key={key} className={`panel p-3 ${open ? '' : 'opacity-60'}`}>
            <div className="flex items-center gap-2">
              <img src={spriteUrl[(b.boss as EnemyDef).sprite]} alt="" className="h-12 w-12" />
              <div>
                <div className="font-black">{open ? '' : '🔒 '}{b.name}</div>
                <div className="text-xs">Niveaux {b.first} à {b.last} · Boss : {b.boss.name}</div>
                <div className={`text-xs font-bold ${power >= b.power ? 'text-green-700' : 'text-red-700'}`}>Puissance conseillée : {fmt(b.power)}</div>
              </div>
            </div>
            {open ? (
              <div className="mt-2 grid grid-cols-5 gap-1.5">
                {Array.from({ length: b.last - b.first + 1 }, (_, i) => b.first + i).map((l) => (
                  <button key={l} disabled={l > max} onClick={() => go(l)} aria-pressed={l === game.hunt.level}
                    className={`btn !px-0 text-sm ${l === game.hunt.level ? '!bg-orange-500' : l <= game.cleared ? '!bg-green-300' : ''}`}>
                    {l === b.last ? '👑' : l}
                  </button>
                ))}
              </div>
            ) : <p className="mt-2 text-xs">{key === 'grenier' ? "Battez l'Araignée-Loup (niveau 25) et construisez le Radar-Trombone." : "Battez le Scarabée Blindé (niveau 10) pour l'ouvrir."}</p>}
          </div>
        );
      })}
    </div>
  );
}
