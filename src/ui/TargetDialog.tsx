import { useState } from 'react';
import { BALANCE } from '../data/balance';
import { CHAMPION_IDS, CHAMPIONS } from '../data/champions';
import { TROOP_IDS, TROOPS } from '../data/troops';
import { estimateLoot, isFight, levelPower, targets } from '../game/map/targets';
import { squadSize } from '../game/raid';
import { deployedTroops, squadPower } from '../game/team';
import type { ChampionId, Placement, Squad } from '../game/types';
import { spriteOfTarget } from '../render/mapRenderer';
import { spriteUrl } from '../render/sprites';
import { launch } from '../store/raid';
import { useGame } from '../store/useGame';
import { fmt, RES } from './format';
import { Modal } from './Modal';

/** Première case libre, à l'arrière pour les tireurs. */
function freeCell(team: Placement[], id: ChampionId): Placement {
  const rows = CHAMPIONS[id].ranged ? [2, 1, 0] : [0, 1, 2];
  for (const row of rows) for (const lane of [1, 0, 2]) if (!team.some((p) => p.row === row && p.lane === lane)) return { id, row, lane };
  return { id, row: 1, lane: 1 };
}

/** Étape 1 : la cible et son butin. Étape 2 : l'escouade. */
export function TargetDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { game } = useGame();
  const [squad, setSquad] = useState<Squad | null>(null);
  const target = targets(game, game.zone, Date.now()).find((t) => t.id === id);
  if (!target) return null;
  const fight = isFight(target.kind);
  const loot = estimateLoot(game, target);
  const need = levelPower(target.level);
  const reason = target.locked ? `Battez d'abord les patrouilles jusqu'au niveau ${target.level - 1}.`
    : target.wait ? `Réapparaît dans ${target.wait} s.` : game.raid ? 'Votre escouade est déjà en route.' : '';

  const toggle = (c: ChampionId) => setSquad((q) => {
    const has = q!.team.some((p) => p.id === c);
    if (has) return { ...q!, team: q!.team.filter((p) => p.id !== c) };
    if (q!.team.length >= BALANCE.maxTeam) return q;
    const placed = game.team.find((p) => p.id === c && !q!.team.some((x) => x.row === p.row && x.lane === p.lane));
    return { ...q!, team: [...q!.team, placed ?? freeCell(q!.team, c)] };
  });

  return (
    <Modal title={target.name}>
      <img src={spriteUrl[spriteOfTarget(target)]} alt="" className="mx-auto h-20 w-20" />
      {fight && <p className="text-sm font-black">Niveau {target.level} · Puissance conseillée {fmt(need)}</p>}
      <p className="my-1 text-sm">
        Butin estimé : {loot.vis > 0 && `${RES.vis} ${fmt(loot.vis)} `}{loot.resine > 0 && `${RES.resine} ${fmt(loot.resine)} `}
        {loot.xp > 0 && `${RES.xp} ${fmt(loot.xp)} `}{loot.boulons > 0 && `${RES.boulons} ${loot.boulons} `}
        {loot.cuivre > 0 && `${RES.cuivre} ${loot.cuivre} `}{loot.chitine > 0 && `${RES.chitine} ${loot.chitine}`}
      </p>
      {squad && (
        <div className="my-2 text-left">
          <div className={`text-sm font-black ${!fight || squadPower(game, squad.team, squad.troops) >= need ? 'text-green-700' : 'text-red-700'}`}>
            Puissance de l'escouade : {fmt(squadPower(game, squad.team, squad.troops))}
          </div>
          <div className="grid grid-cols-3 gap-1">
            {CHAMPION_IDS.filter((c) => game.champions[c]).map((c) => {
              const on = squad.team.some((p) => p.id === c);
              return (
                <button key={c} onClick={() => toggle(c)} aria-pressed={on} className={`rounded-lg border-2 border-black p-0.5 text-center ${on ? 'bg-amber-300' : 'bg-white opacity-60'}`}>
                  <img src={spriteUrl[c]} alt="" className="mx-auto h-10 w-10" />
                  <div className="truncate text-[10px] font-black">{CHAMPIONS[c].name}</div>
                </button>
              );
            })}
          </div>
          {TROOP_IDS.filter((t) => game.troops[t] > 0).map((t) => (
            <label key={t} className="mt-1 block text-xs font-bold">
              {TROOPS[t].name} : {Math.min(squad.troops[t], game.troops[t])} / {game.troops[t]}
              <input type="range" min={0} max={game.troops[t]} value={Math.min(squad.troops[t], game.troops[t])} className="w-full accent-amber-600"
                onChange={(e) => setSquad({ ...squad, troops: { ...squad.troops, [t]: Number(e.target.value) } })} />
            </label>
          ))}
        </div>
      )}
      {reason && <p className="mb-2 text-sm font-bold text-red-700">{reason}</p>}
      <div className="flex gap-2">
        <button className="btn flex-1 !bg-white" onClick={onClose}>Fermer</button>
        {!squad ? (
          <button className="btn flex-1" disabled={!!reason} onClick={() => setSquad({ team: game.team, troops: deployedTroops(game) })}>Lancer le raid</button>
        ) : (
          <button className="btn flex-1" disabled={!!reason || squadSize(squad) === 0} onClick={() => { launch(id, squad); onClose(); }}>En avant !</button>
        )}
      </div>
    </Modal>
  );
}
