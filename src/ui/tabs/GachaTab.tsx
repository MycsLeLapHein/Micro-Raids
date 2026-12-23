import { useState } from 'react';
import { BALANCE } from '../../data/balance';
import { CHAMPIONS } from '../../data/champions';
import { pull } from '../../game/gacha';
import type { PullResult } from '../../game/gacha';
import { spriteUrl } from '../../render/sprites';
import { act, useGame } from '../../store/useGame';
import { RARITY_BG, RES } from '../format';
import { Modal } from '../Modal';

export function GachaTab() {
  const { game } = useGame();
  const [results, setResults] = useState<PullResult[] | null>(null);
  const go = (n: 1 | 10) => setResults(act((s) => pull(s, n)));
  const pct = (x: number) => `${Math.round(x * 100)} %`;
  return (
    <div className="space-y-3">
      <div className="panel p-4 text-center">
        <div className="text-4xl">🌀</div>
        <h2 className="text-lg font-black">Portail de recrutement</h2>
        <p className="text-xs">SSR {pct(BALANCE.rates.SSR)} · SR {pct(BALANCE.rates.SR)} · R {pct(1 - BALANCE.rates.SSR - BALANCE.rates.SR)}</p>
        <p className="text-xs">x10 : au moins un SR. SSR garanti dans {BALANCE.ssrPity - game.pity} tirage(s).</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="btn" disabled={game.resources.boulons < BALANCE.pull1} onClick={() => go(1)}>Tirage x1<br />{RES.boulons} {BALANCE.pull1}</button>
          <button className="btn !bg-orange-400 disabled:!bg-[#d6d3cb]" disabled={game.resources.boulons < BALANCE.pull10} onClick={() => go(10)}>Tirage x10<br />{RES.boulons} {BALANCE.pull10}</button>
        </div>
        <p className="mt-2 text-xs">Un doublon ajoute une étoile (+12 % de stats, {BALANCE.maxStars} max), puis rembourse {BALANCE.maxStarRefund} {RES.boulons}.</p>
      </div>
      {results && (
        <Modal title="Recrues">
          <div className="grid grid-cols-5 gap-1.5">
            {results.map((r, i) => (
              <div key={i} className="rounded-lg border-2 border-black p-0.5 text-[10px] font-black" style={{ background: RARITY_BG[r.rarity] }}>
                <img src={spriteUrl[r.id]} alt={CHAMPIONS[r.id].name} title={CHAMPIONS[r.id].name} className="w-full" />
                {r.rarity}<br />{r.isNew ? 'NOUVEAU' : r.refund ? `+${r.refund}${RES.boulons}` : `${r.stars}★`}
              </div>
            ))}
          </div>
          <p className="my-2 text-xs">Placez vos recrues dans l'onglet Champions.</p>
          <button className="btn w-full" onClick={() => setResults(null)}>Continuer</button>
        </Modal>
      )}
    </div>
  );
}
