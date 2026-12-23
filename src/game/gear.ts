import { FORGE_COST, INVENTORY_MAX, RARITIES, SET_BONUS, SETS, SLOT_IDS, SLOTS } from '../data/gear';
import type { Bonus } from '../data/gear';
import type { ChampionId, GameState, GearRarity, Item, SetId } from './types';

const SET_IDS = Object.keys(SETS) as SetId[];
const RANKS: GearRarity[] = ['Commun', 'Rare', 'Épique', 'Légendaire'];
const pick = <T>(a: T[], rng: () => number) => a[Math.min(a.length - 1, Math.floor(rng() * a.length))];

/** `luck` (0..1) pousse vers les raretés hautes. */
export function rollRarity(luck: number, rng: () => number): GearRarity {
  const r = rng();
  const leg = 0.02 + 0.1 * luck, epic = 0.08 + 0.2 * luck, rare = 0.3 + 0.1 * luck;
  return r < leg ? 'Légendaire' : r < leg + epic ? 'Épique' : r < leg + epic + rare ? 'Rare' : 'Commun';
}

/** Ajoute une pièce ; inventaire plein, elle est directement recyclée en Chitine. */
export function addItem(s: GameState, luck: number, rng: () => number = Math.random): Item {
  const item: Item = { uid: s.nextUid++, slot: pick(SLOT_IDS, rng), rarity: rollRarity(luck, rng), set: pick(SET_IDS, rng), owner: null };
  if (s.items.length >= INVENTORY_MAX) s.resources.chitine += RARITIES[item.rarity].salvage;
  else s.items.push(item);
  return item;
}

export const canForge = (s: GameState) =>
  s.buildings.fonderie > 0 && s.items.length < INVENTORY_MAX && s.resources.vis >= FORGE_COST.vis &&
  s.resources.cuivre >= FORGE_COST.cuivre && s.resources.chitine >= FORGE_COST.chitine;

export function forge(s: GameState, rng: () => number = Math.random): Item | null {
  if (!canForge(s)) return null;
  s.resources.vis -= FORGE_COST.vis;
  s.resources.cuivre -= FORGE_COST.cuivre;
  s.resources.chitine -= FORGE_COST.chitine;
  return addItem(s, Math.min(1, s.buildings.fonderie / 15), rng);
}

/** Bonus total en % des pièces portées, bonus de set compris. */
export function gearBonus(s: GameState, id: ChampionId): Bonus {
  const total: Bonus = { hp: 0, atk: 0, def: 0, spd: 0 };
  const sets: Partial<Record<SetId, number>> = {};
  for (const item of s.items) {
    if (item.owner !== id) continue;
    for (const [k, v] of Object.entries(SLOTS[item.slot].bonus)) total[k as keyof Bonus] += v * RARITIES[item.rarity].mult;
    sets[item.set] = (sets[item.set] ?? 0) + 1;
  }
  for (const [set, n] of Object.entries(sets)) {
    const stat = SETS[set as SetId].stat;
    total[stat] += n >= 4 ? SET_BONUS.four : n >= 2 ? SET_BONUS.two : 0;
  }
  return total;
}

export function equip(s: GameState, uid: number, id: ChampionId) {
  const item = s.items.find((i) => i.uid === uid);
  if (!item || !s.champions[id]) return;
  for (const other of s.items) if (other.owner === id && other.slot === item.slot) other.owner = null;
  item.owner = id;
}

/** Équipe la pièce la plus rare disponible sur chaque emplacement. */
export function equipBest(s: GameState, id: ChampionId) {
  for (const slot of SLOT_IDS) {
    const best = s.items
      .filter((i) => i.slot === slot && (i.owner === null || i.owner === id))
      .sort((a, b) => RANKS.indexOf(b.rarity) - RANKS.indexOf(a.rarity) || (b.owner === id ? 1 : 0) - (a.owner === id ? 1 : 0))[0];
    if (best) equip(s, best.uid, id);
  }
}

/** Recycle les pièces non portées jusqu'à la rareté donnée. */
export function salvage(s: GameState, upTo: GearRarity) {
  const max = RANKS.indexOf(upTo);
  s.items = s.items.filter((i) => {
    const drop = i.owner === null && RANKS.indexOf(i.rarity) <= max;
    if (drop) s.resources.chitine += RARITIES[i.rarity].salvage;
    return !drop;
  });
}
