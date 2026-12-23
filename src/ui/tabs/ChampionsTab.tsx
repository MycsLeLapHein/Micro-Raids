import { useState } from 'react';
import { BALANCE } from '../../data/balance';
import { CHAMPION_IDS, CHAMPIONS } from '../../data/champions';
import { GearPanel } from './GearPanel';
import { levelCost, levelUp, placeChampion, removeChampion } from '../../game/actions';
import { synergies } from '../../game/synergy';
import { championPower, championStats, deployedTroops, squadPower } from '../../game/team';
import type { ChampionId } from '../../game/types';
import { spriteUrl } from '../../render/sprites';
import { act, useGame } from '../../store/useGame';
import { fmt, RARITY_BG, RES } from '../format';

export function ChampionsTab() {
  const { game } = useGame();
  const [selected, setSelected] = useState<ChampionId>('bouchon');
  const id = game.champions[selected] ? selected : game.team[0]?.id ?? 'bouchon';
  const owned = game.champions[id]!, d = CHAMPIONS[id], st = championStats(game, id);
  const inTeam = game.team.some((p) => p.id === id);
  const cost = levelCost(owned.level);
  const syn = synergies(game.team, deployedTroops(game));
  return (
    <div className="space-y-3">
      <div className="panel p-3">
        <div className="flex justify-between text-sm font-black">
          <span>Escouade {game.team.length}/{BALANCE.maxTeam}</span>
          <span>Puissance {fmt(squadPower(game))}</span>
        </div>
        <p className="mb-2 text-xs">Choisissez un Champion, puis touchez une case. Effet au prochain combat.</p>
        {/* Arrière à gauche, avant-garde à droite, comme à l'écran. */}
        <div className="grid grid-cols-3 gap-1.5">
          {['Arrière-garde', 'Milieu', 'Avant-garde'].map((label) => <div key={label} className="text-center text-xs font-bold">{label}</div>)}
          {[0, 1, 2].flatMap((lane) => [2, 1, 0].map((row) => {
            const p = game.team.find((x) => x.row === row && x.lane === lane);
            return (
              <button key={`${row}-${lane}`} onClick={() => act((s) => placeChampion(s, id, row, lane))}
                aria-label={`Rang ${row + 1}, ligne ${lane + 1}${p ? ` : ${CHAMPIONS[p.id].name}` : ' : vide'}`}
                className={`flex h-16 items-center justify-center rounded-xl border-2 border-dashed border-black ${p?.id === id ? 'bg-amber-300' : 'bg-amber-100'}`}>
                {p && <img src={spriteUrl[p.id]} alt="" className="h-14 w-14" />}
              </button>
            );
          }))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1 text-xs font-bold">
          {syn.map((s) => (
            <span key={s.faction} className={`rounded-full border-2 border-black px-2 ${s.bonus ? 'bg-green-300' : 'bg-white'}`}>
              {s.faction} {s.count}{s.bonus ? ` : +${s.bonus * 100} % PV/ATK` : ''}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {CHAMPION_IDS.map((c) => {
          const o = game.champions[c];
          return (
            <button key={c} disabled={!o} onClick={() => setSelected(c)} aria-pressed={c === id}
              className={`panel p-1 text-center ${c === id ? '!bg-amber-300' : ''} ${o ? '' : 'opacity-50 grayscale'}`}>
              <img src={spriteUrl[c]} alt="" className="mx-auto h-14 w-14" />
              <div className="truncate text-xs font-black">{CHAMPIONS[c].name}</div>
              <div className="text-[10px] font-bold">
                <span className="rounded border border-black px-1" style={{ background: RARITY_BG[CHAMPIONS[c].rarity] }}>{CHAMPIONS[c].rarity}</span>{' '}
                {o ? `Niv. ${o.level} ${'★'.repeat(o.stars)}` : 'À recruter'}
              </div>
            </button>
          );
        })}
      </div>

      <div className="panel p-3">
        <div className="font-black">{d.name} <span className="text-sm">· {d.role} · {d.faction}</span></div>
        <div className="text-xs font-bold">PV {st.hp} · ATK {st.atk} · DEF {st.def} · VIT {st.spd} · Puissance {championPower(game, id)}</div>
        <div className="my-1 text-xs"><b>Ultime auto, {d.ultName} :</b> {d.ultText}</div>
        <div className="flex gap-2">
          <button className="btn flex-1 text-sm" disabled={game.xp < cost.xp || game.resources.vis < cost.vis || owned.level >= BALANCE.maxChampionLevel}
            onClick={() => act((s) => levelUp(s, id))}>
            Niveau +1 ({RES.xp} {fmt(cost.xp)} · {RES.vis} {fmt(cost.vis)})
          </button>
          {inTeam && <button className="btn text-sm" onClick={() => act((s) => removeChampion(s, id))}>Retirer</button>}
        </div>
        <div className="mt-1 text-xs">XP disponible : {RES.xp} {fmt(game.xp)}</div>
      </div>

      <GearPanel id={id} />
    </div>
  );
}
