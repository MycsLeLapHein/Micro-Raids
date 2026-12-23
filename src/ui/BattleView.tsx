import { useEffect, useRef } from 'react';
import { BIOMES } from '../data/biomes';
import { SLOTS } from '../data/gear';
import { BattleRenderer, VIEW_H, VIEW_W } from '../render/battleRenderer';
import { battle, restart, setSpeed, update, useBattleHud } from '../store/battle';
import { fmt, RES } from './format';

export function BattleView() {
  const ref = useRef<HTMLCanvasElement>(null);
  const hud = useBattleHud();

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    const renderer = new BattleRenderer();
    let last = performance.now(), frame = 0, current = battle;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const events = update(dt);
      if (current !== battle) { current = battle; renderer.reset(); }
      renderer.push(events);
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      // La scène garde ses proportions, centrée dans la zone disponible.
      const s = Math.min(w / VIEW_W, h / VIEW_H);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#1b140e'; g.fillRect(0, 0, w, h);
      g.setTransform(s, 0, 0, s, (w - VIEW_W * s) / 2, (h - VIEW_H * s) / 2);
      g.save(); g.beginPath(); g.rect(0, 0, VIEW_W, VIEW_H); g.clip();
      renderer.draw(g, battle, dt * hud.speed);
      g.restore();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [hud.speed]);

  const boss = hud.level === BIOMES[battle.biome].last;
  return (
    <section className="flex h-full min-h-0 flex-col bg-[#1b140e]">
      <div className="flex items-center justify-between gap-2 px-2 py-1 text-white">
        <div className="min-w-0 truncate text-sm font-extrabold">
          Niv. {hud.level} {boss && <span className="text-red-400">BOSS </span>}· {BIOMES[battle.biome].name}
        </div>
        <div className="flex gap-1">
          {([1, 2, 4] as const).map((v) => (
            <button key={v} aria-pressed={hud.speed === v} onClick={() => setSpeed(v)}
              className={`h-8 w-10 rounded-lg border-2 border-black text-sm font-black ${hud.speed === v ? 'bg-[#ffd23f] text-black' : 'bg-[#6b5a48]'}`}>
              x{v}
            </button>
          ))}
          <button onClick={restart} title="Relancer avec l'escouade actuelle" aria-label="Relancer le combat" className="h-8 w-9 rounded-lg border-2 border-black bg-[#6b5a48] text-sm">↻</button>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <canvas ref={ref} className="absolute inset-0 h-full w-full" />
        {hud.result && hud.loot && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto w-fit -translate-y-1/2 panel px-5 py-2 text-center">
            <div className={`text-2xl font-black ${hud.result === 'win' ? 'text-green-700' : 'text-red-700'}`}>
              {hud.result === 'win' ? 'VICTOIRE !' : 'DÉFAITE'}
            </div>
            <div className="text-sm font-bold">
              {hud.loot.vis > 0 && `${RES.vis} ${fmt(hud.loot.vis)}  `}{RES.resine} {fmt(hud.loot.resine)}  {RES.xp} {fmt(hud.loot.xp)}
              {hud.loot.boulons > 0 && `  ${RES.boulons} ${hud.loot.boulons}`}
              {hud.loot.cuivre > 0 && `  ${RES.cuivre} ${hud.loot.cuivre}`}{hud.loot.chitine > 0 && `  ${RES.chitine} ${hud.loot.chitine}`}
            </div>
            {hud.loot.item && <div className="text-sm font-black">{SLOTS[hud.loot.item.slot].icon} {SLOTS[hud.loot.item.slot].name} {hud.loot.item.rarity} !</div>}
            {hud.loot.retreat && <div className="text-xs font-bold">Repli au niveau {hud.loot.retreat} pour refaire des forces.</div>}
            {hud.loot.lost > 0 && <div className="text-xs">{hud.loot.lost} troupe(s) perdue(s)</div>}
          </div>
        )}
      </div>
    </section>
  );
}
