import { useEffect, useRef } from 'react';
import { BIOMES } from '../data/biomes';
import { BASE_POS, MAP_H, MAP_W } from '../data/maps';
import { biomeUnlocked, selectZone } from '../game/actions';
import { targets } from '../game/map/targets';
import { isFight } from '../game/map/targets';
import { squadPower } from '../game/team';
import type { BiomeId } from '../game/types';
import { drawMap } from '../render/mapRenderer';
import { useRaidHud, watch } from '../store/raid';
import { act, getGame, useGame } from '../store/useGame';
import { fmt, RES } from './format';

/** La caméra survit au passage carte ↔ combat. */
const camera = { x: BASE_POS[0], y: BASE_POS[1], zoom: 0 };

export function MapView({ onPick }: { onPick: (targetId: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { game } = useGame();
  const { report } = useRaidHud();

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    let frame = 0, scale = 1;
    let drag: { x: number; y: number; moved: number } | null = null;

    const clamp = () => {
      const w = canvas.clientWidth / scale, h = canvas.clientHeight / scale;
      camera.x = w >= MAP_W ? MAP_W / 2 : Math.max(w / 2, Math.min(MAP_W - w / 2, camera.x));
      camera.y = h >= MAP_H ? MAP_H / 2 : Math.max(h / 2, Math.min(MAP_H - h / 2, camera.y));
    };
    const loop = (now: number) => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      // Zoom par défaut : lisible sur téléphone, carte presque entière sur PC.
      scale = camera.zoom || Math.max(0.45, Math.min(1, Math.min(w / MAP_W, h / MAP_H)));
      clamp();
      const s = getGame();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#1b140e'; g.fillRect(0, 0, canvas.width, canvas.height);
      g.setTransform(scale * dpr, 0, 0, scale * dpr, (w / 2 - camera.x * scale) * dpr, (h / 2 - camera.y * scale) * dpr);
      drawMap(g, s, targets(s, s.zone, Date.now()), squadPower(s), now / 1000);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const down = (e: PointerEvent) => { canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: 0 }; };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
      camera.x -= dx / scale; camera.y -= dy / scale;
      clamp();
    };
    const up = (e: PointerEvent) => {
      const click = drag && drag.moved < 8;
      drag = null;
      if (!click) return;
      const r = canvas.getBoundingClientRect();
      const x = camera.x + (e.clientX - r.left - r.width / 2) / scale;
      const y = camera.y + (e.clientY - r.top - r.height / 2) / scale;
      const s = getGame();
      const raid = s.raid;
      if (raid && raid.zone === s.zone && raid.phase === 'action' && isFight(raid.kind)) {
        const [tx, ty] = raid.path[raid.path.length - 1];
        if (Math.hypot(x - tx, y - ty) < 130) { watch(true); return; }
      }
      const hit = targets(s, s.zone, Date.now()).find((t) => Math.hypot(x - t.pos[0], y - t.pos[1]) < (t.kind === 'boss' ? 100 : 70));
      if (hit) onPick(hit.id);
    };
    const cancel = () => { drag = null; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
    };
  }, [onPick]);

  const zoom = (k: number) => {
    const c = ref.current!;
    const now = camera.zoom || Math.max(0.45, Math.min(1, Math.min(c.clientWidth / MAP_W, c.clientHeight / MAP_H)));
    camera.zoom = Math.max(0.3, Math.min(1.4, now * k));
  };
  const zones = (Object.keys(BIOMES) as BiomeId[]).filter((z) => biomeUnlocked(game, z));
  const small = 'h-9 min-w-9 rounded-lg border-2 border-black bg-[#fff8e7] px-2 text-sm font-black';

  return (
    <section className="relative h-full min-h-0 overflow-hidden bg-[#1b140e]">
      <canvas ref={ref} aria-label="Carte : glissez pour vous déplacer, touchez une cible" className="absolute inset-0 h-full w-full cursor-grab touch-none select-none" />
      <div className="pointer-events-none absolute inset-x-2 top-2 flex flex-wrap items-start justify-between gap-1">
        <div className="pointer-events-auto flex flex-wrap gap-1">
          {zones.map((z, i) => (
            <button key={z} onClick={() => act((s) => selectZone(s, z))} aria-pressed={game.zone === z} title={BIOMES[z].name}
              className={`${small} ${game.zone === z ? '!bg-[#ffd23f]' : ''}`}>
              {game.zone === z ? BIOMES[z].name : `Zone ${i + 1}`}
            </button>
          ))}
        </div>
        <div className="pointer-events-auto flex gap-1">
          <button className={small} aria-label="Dézoomer" onClick={() => zoom(0.8)}>−</button>
          <button className={small} aria-label="Zoomer" onClick={() => zoom(1.25)}>+</button>
          <button className={small} aria-label="Centrer sur la Base" onClick={() => { camera.x = BASE_POS[0]; camera.y = BASE_POS[1]; }}>🏠</button>
        </div>
      </div>
      {report && (
        <div role="status" className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit max-w-[95%] panel px-4 py-1 text-center text-sm font-black">
          Butin déposé : {report.vis > 0 && `${RES.vis} ${fmt(report.vis)} `}{report.resine > 0 && `${RES.resine} ${fmt(report.resine)} `}
          {report.xp > 0 && `${RES.xp} ${fmt(report.xp)} `}{report.boulons > 0 && `${RES.boulons} ${report.boulons} `}
          {report.cuivre > 0 && `${RES.cuivre} ${report.cuivre} `}{report.chitine > 0 && `${RES.chitine} ${report.chitine}`}
        </div>
      )}
    </section>
  );
}
