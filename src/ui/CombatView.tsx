import { useEffect, useRef } from 'react';
import { BIOMES } from '../data/biomes';
import { SLOTS } from '../data/gear';
import { BattleRenderer, VIEW_H, VIEW_W } from '../render/battleRenderer';
import { queue, runtimeOf, setSpeed, shown, useRaidHud, watch } from '../store/raid';
import { useGame } from '../store/useGame';
import { fmt, RES } from './format';

export function SpeedButtons() {
  const hud = useRaidHud();
  return (
    <div className="flex gap-1" aria-label="Vitesse">
      {([1, 2, 4] as const).map((v) => (
        <button key={v} aria-pressed={hud.speed === v} onClick={() => setSpeed(v)}
          className={`h-8 w-10 rounded-lg border-2 border-black text-sm font-black ${hud.speed === v ? 'bg-[#ffd23f] text-black' : 'bg-[#6b5a48] text-white'}`}>
          x{v}
        </button>
      ))}
    </div>
  );
}

/** Vue de côté du combat en cours. `closable` : bouton de retour à la carte (mobile). */
export function CombatView({ raidId, closable }: { raidId: number; closable: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { game } = useGame();
  const hud = useRaidHud();
  const speed = useRef(hud.speed);
  speed.current = hud.speed;

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const renderer = new BattleRenderer();
    let last = performance.now(), frame = 0, current = runtimeOf(raidId).battle;
    shown.id = raidId;
    queue.length = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const live = runtimeOf(raidId).battle;
      if (current !== live) { current = live; renderer.reset(); }
      renderer.push(queue.splice(0));
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const s = Math.min(w / VIEW_W, h / VIEW_H);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#1b140e'; g.fillRect(0, 0, w, h);
      if (current) {
        g.setTransform(s, 0, 0, s, (w - VIEW_W * s) / 2, (h - VIEW_H * s) / 2);
        g.save(); g.beginPath(); g.rect(0, 0, VIEW_W, VIEW_H); g.clip();
        renderer.draw(g, current, dt * speed.current);
        g.restore();
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); shown.id = null; };
  }, [raidId]);

  const raid = game.raids.find((r) => r.id === raidId);
  const battle = runtimeOf(raidId).battle;
  const loot = raid?.loot;
  return (
    <section className="flex h-full min-h-0 flex-col bg-[#1b140e]">
      <div className="flex items-center justify-between gap-2 px-2 py-1 text-white">
        {closable && <button onClick={() => watch(null)} className="h-8 rounded-lg border-2 border-black bg-[#fff8e7] px-2 text-sm font-black text-black">← Carte</button>}
        <div className="min-w-0 flex-1 truncate text-sm font-extrabold">
          {battle ? <>Niv. {battle.level} {battle.level === BIOMES[battle.biome].last && <span className="text-red-400">BOSS </span>}· {BIOMES[battle.biome].name}</> : 'Combat'}
        </div>
        <SpeedButtons />
      </div>
      <div className="relative min-h-0 flex-1">
        <canvas ref={ref} className="absolute inset-0 h-full w-full" />
        {!battle && <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm font-bold text-white/70">Aucun combat en cours. Lancez un raid depuis la carte.</p>}
        {raid?.result && loot && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto w-fit -translate-y-1/2 panel px-5 py-2 text-center">
            <div className={`text-2xl font-black ${raid.result === 'win' ? 'text-green-700' : 'text-red-700'}`}>{raid.result === 'win' ? 'VICTOIRE !' : 'DÉFAITE'}</div>
            <div className="text-sm font-bold">
              {loot.vis > 0 && `${RES.vis} ${fmt(loot.vis)}  `}{RES.resine} {fmt(loot.resine)}  {RES.xp} {fmt(loot.xp)}
              {loot.boulons > 0 && `  ${RES.boulons} ${loot.boulons}`}{loot.cuivre > 0 && `  ${RES.cuivre} ${loot.cuivre}`}{loot.chitine > 0 && `  ${RES.chitine} ${loot.chitine}`}
            </div>
            {loot.item && <div className="text-sm font-black">{SLOTS[loot.item.slot].icon} {SLOTS[loot.item.slot].name} {loot.item.rarity} !</div>}
            {loot.lost > 0 && <div className="text-xs">{loot.lost} troupe(s) perdue(s)</div>}
          </div>
        )}
      </div>
    </section>
  );
}
