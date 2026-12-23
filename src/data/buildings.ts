import type { BuildingId } from '../game/types';

export interface BuildingDef { id: BuildingId; name: string; icon: string; baseCost: number; growth: number; text: string }
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  fonderie: { id: 'fonderie', name: 'Fonderie-Canette', icon: '🔥', baseCost: 50, growth: 1.55, text: 'Produit des Vis & Métal en continu.' },
  caserne: { id: 'caserne', name: "Caserne Boîte d'Allumettes", icon: '📦', baseCost: 80, growth: 1.6, text: 'Entraîne des troupes automatiquement (coûte de la Résine).' },
  pile: { id: 'pile', name: 'Générateur Pile 9V', icon: '🔋', baseCost: 100, growth: 1.65, text: "+10 % de production AFK par niveau et recharge l'Énergie." },
};
export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];
