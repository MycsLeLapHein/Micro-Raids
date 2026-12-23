export const fmt = (n: number) => {
  const v = Math.floor(n);
  return v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${(v / 1e3).toFixed(1)}k` : String(v);
};
export const duration = (ms: number) => {
  const m = Math.floor(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`;
};
export const RES = { vis: '🔩', resine: '🍯', energie: '🔋', boulons: '🟡', xp: '⭐', cuivre: '🟠', chitine: '🪲' } as const;
export const RARITY_BG = { R: '#90caf9', SR: '#ce93d8', SSR: '#ffcc33' } as const;
