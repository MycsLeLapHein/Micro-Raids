import type { GearRarity, ResearchId, SetId, Slot } from '../game/types';

export interface Bonus { hp: number; atk: number; def: number; spd: number }
/** Bonus en % d'une pièce Commune ; multiplié par la rareté. */
export const SLOTS: Record<Slot, { name: string; icon: string; bonus: Partial<Bonus> }> = {
  arme: { name: 'Arme', icon: '🗡️', bonus: { atk: 5 } },
  armure: { name: 'Armure', icon: '🛡️', bonus: { def: 6, hp: 3 } },
  gadget: { name: 'Gadget', icon: '⚙️', bonus: { spd: 3, atk: 2 } },
  relique: { name: 'Relique', icon: '💎', bonus: { hp: 4, atk: 2 } },
};
export const SLOT_IDS = Object.keys(SLOTS) as Slot[];
export const RARITIES: Record<GearRarity, { mult: number; color: string; salvage: number }> = {
  Commun: { mult: 1, color: '#e0e0e0', salvage: 1 },
  Rare: { mult: 2, color: '#90caf9', salvage: 3 },
  Épique: { mult: 3.5, color: '#ce93d8', salvage: 7 },
  Légendaire: { mult: 5.5, color: '#ffcc33', salvage: 15 },
};
export const SETS: Record<SetId, { name: string; stat: keyof Bonus }> = {
  capsule: { name: 'Capsule', stat: 'hp' },
  allumette: { name: 'Allumette', stat: 'atk' },
  ressort: { name: 'Ressort', stat: 'spd' },
};
export const SET_BONUS = { two: 8, four: 20 };
export const FORGE_COST = { vis: 150, cuivre: 10, chitine: 5 };
export const INVENTORY_MAX = 60;

export const RESEARCH: Record<ResearchId, { name: string; text: string; perLevel: number }> = {
  blindage: { name: 'Blindage de poche', text: 'PV des troupes', perLevel: 8 },
  degats: { name: 'Poudre concentrée', text: "ATK de toute l'escouade", perLevel: 4 },
  butin: { name: 'Sacs sans fond', text: 'Butin de chasse', perLevel: 5 },
};
export const researchCost = (level: number) => ({ vis: Math.round(120 * 1.6 ** level), cuivre: Math.round(20 * 1.5 ** level) });
