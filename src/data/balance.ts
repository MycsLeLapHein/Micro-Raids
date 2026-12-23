/** Tous les réglages d'équilibrage au même endroit. */
export const BALANCE = {
  afkCapMs: 12 * 3600 * 1000,
  afkPopupMinMs: 60 * 1000,
  energyMax: 100,
  surchargeCost: 50,
  surchargeMinutes: 30,
  maxTeam: 5,
  maxChampionLevel: 50,
  maxStars: 5,
  pull1: 100,
  pull10: 900,
  rates: { SSR: 0.08, SR: 0.32 },
  ssrPity: 40,
  maxStarRefund: 30,
  bossFirstKillBoulons: 300,
  firstClearBoulons: 25,
  battleTimeout: 90,
  /** Ralentit tous les combats pour qu'ils restent lisibles. */
  damageScale: 0.5,
  /** Part du butin conservée quand on refarme un niveau déjà validé. */
  repeatLoot: 0.35,
  /** Chance d'ennemi rare par niveau de Radar. */
  rarePerRadar: 0.05,
  rareMax: 0.3,
  porterBonus: 0.02,
  porterMax: 0.5,
};
