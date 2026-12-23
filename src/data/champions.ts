import type { ChampionId, Faction, Rarity } from '../game/types';

export interface ChampionDef {
  id: ChampionId; name: string; role: string; faction: Faction; rarity: Rarity;
  hp: number; atk: number; def: number; spd: number; ranged: boolean;
  ultName: string; ultText: string;
}

// Statistiques reprises du document de game design (CSV).
export const CHAMPIONS: Record<ChampionId, ChampionDef> = {
  bouchon: { id: 'bouchon', name: 'Bouchon le Rempart', role: 'Tank', faction: 'Rouille', rarity: 'SSR', hp: 1200, atk: 75, def: 110, spd: 80, ranged: false, ultName: 'Mur de Capsule', ultText: 'Provoque les ennemis et gagne un bouclier de 30 % des PV max.' },
  pyrobic: { id: 'pyrobic', name: 'Pyro-Bic', role: 'DPS Feu', faction: 'Feu', rarity: 'SSR', hp: 720, atk: 145, def: 55, spd: 105, ranged: true, ultName: 'Cône de Flammes', ultText: 'Brûle tous les ennemis pendant 3 s.' },
  elastika: { id: 'elastika', name: 'Élastika', role: 'Sniper', faction: 'Méca', rarity: 'SR', hp: 680, atk: 155, def: 50, spd: 120, ranged: true, ultName: 'Épingle Perforante', ultText: "Tir qui ignore la défense sur l'ennemi le plus blessé." },
  docseve: { id: 'docseve', name: 'Doc Sève', role: 'Soigneur', faction: 'Venin', rarity: 'SR', hp: 850, atk: 80, def: 70, spd: 95, ranged: true, ultName: 'Pluie de Sirop', ultText: "Soigne l'équipe, renforce sa défense et ralentit les ennemis." },
  klick: { id: 'klick', name: 'Klick-Ressort', role: 'Assassin', faction: 'Électricité', rarity: 'SSR', hp: 700, atk: 165, def: 45, spd: 135, ranged: false, ultName: 'Bond Électrique', ultText: "Frappe l'ennemi le plus éloigné et l'étourdit." },
  trombo: { id: 'trombo', name: 'Trombo-Mécano', role: 'Support', faction: 'Méca', rarity: 'R', hp: 800, atk: 90, def: 75, spd: 90, ranged: true, ultName: 'Atelier de Campagne', ultText: "Booste l'ATK des alliés de 25 % (troupes comprises)." },
};
export const CHAMPION_IDS = Object.keys(CHAMPIONS) as ChampionId[];
