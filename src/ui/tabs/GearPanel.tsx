import { FORGE_COST, INVENTORY_MAX, RARITIES, SET_BONUS, SETS, SLOT_IDS, SLOTS } from '../../data/gear';
import { CHAMPIONS } from '../../data/champions';
import { canForge, equip, equipBest, forge, gearBonus, salvage } from '../../game/gear';
import type { ChampionId, Item } from '../../game/types';
import { act, useGame } from '../../store/useGame';
import { RES } from '../format';

const label = (i: Item) => `${SLOTS[i.slot].icon} ${i.rarity} · ${SETS[i.set].name}`;

export function GearPanel({ id }: { id: ChampionId }) {
  const { game } = useGame();
  const bonus = gearBonus(game, id);
  return (
    <div className="panel space-y-2 p-3">
      <div className="font-black">Équipement de {CHAMPIONS[id].name}</div>
      <div className="text-xs">PV +{bonus.hp} % · ATK +{bonus.atk} % · DEF +{bonus.def} % · VIT +{bonus.spd} %. Set : 2 pièces +{SET_BONUS.two} %, 4 pièces +{SET_BONUS.four} %.</div>
      {SLOT_IDS.map((slot) => {
        const worn = game.items.find((i) => i.owner === id && i.slot === slot);
        const options = game.items.filter((i) => i.slot === slot && (i.owner === null || i.owner === id));
        return (
          <label key={slot} className="flex items-center gap-2 text-xs font-bold">
            <span className="w-14">{SLOTS[slot].name}</span>
            <select className="min-h-9 flex-1 rounded-lg border-2 border-black px-1" style={{ background: worn ? RARITIES[worn.rarity].color : '#fff' }}
              value={worn?.uid ?? ''} onChange={(e) => act((s) => {
                if (e.target.value) equip(s, Number(e.target.value), id);
                else for (const i of s.items) if (i.owner === id && i.slot === slot) i.owner = null;
              })}>
              <option value="">{options.length ? '(vide)' : 'aucune pièce'}</option>
              {options.map((i) => <option key={i.uid} value={i.uid}>{label(i)}</option>)}
            </select>
          </label>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <button className="btn flex-1 text-xs" disabled={!game.items.length} onClick={() => act((s) => equipBest(s, id))}>Équiper le meilleur</button>
        <button className="btn flex-1 text-xs" disabled={!canForge(game)} onClick={() => act((s) => forge(s))}>
          Forger ({RES.vis} {FORGE_COST.vis} {RES.cuivre} {FORGE_COST.cuivre} {RES.chitine} {FORGE_COST.chitine})
        </button>
        <button className="btn text-xs" disabled={!game.items.some((i) => !i.owner && (i.rarity === 'Commun' || i.rarity === 'Rare'))}
          onClick={() => act((s) => salvage(s, 'Rare'))}>Recycler Communs et Rares libres</button>
      </div>
      <div className="text-xs">Inventaire : {game.items.length}/{INVENTORY_MAX}. Les Boss et ennemis rares lâchent des pièces et de la Chitine.</div>
    </div>
  );
}
