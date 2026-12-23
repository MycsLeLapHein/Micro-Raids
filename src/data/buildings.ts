import type { BuildingId } from '../game/types';

export interface BuildingDef { id: BuildingId; name: string; icon: string; baseCost: number; baseCuivre?: number; growth: number; text: string }
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  fonderie: { id: 'fonderie', name: 'Fonderie-Canette', icon: '🔥', baseCost: 50, growth: 1.55, text: 'Produit des Vis & Métal en continu.' },
  caserne: { id: 'caserne', name: "Caserne Boîte d'Allumettes", icon: '📦', baseCost: 80, growth: 1.6, text: 'Entraîne des troupes automatiquement (coûte de la Résine).' },
  pile: { id: 'pile', name: 'Générateur Pile 9V', icon: '🔋', baseCost: 100, growth: 1.65, text: "+10 % de production AFK par niveau et recharge l'Énergie." },
  labo: { id: 'labo', name: 'Labo-Bocal', icon: '🧪', baseCost: 150, baseCuivre: 30, growth: 1.7, text: 'Recherches permanentes, jusqu\'au niveau du Labo.' },
  radar: { id: 'radar', name: 'Radar-Trombone', icon: '📡', baseCost: 200, baseCuivre: 50, growth: 1.8, text: 'Ouvre le Grenier et fait apparaître des ennemis rares.' },
};
export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];
