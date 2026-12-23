import { useEffect, useRef, useState } from 'react';
import { BIOMES } from '../data/biomes';
import { BASE_POS, MAP_H, MAP_W, RAID, TILT } from '../data/maps';
import { biomeUnlocked, selectZone } from '../game/actions';
import { exploredRatio, isExplored } from '../game/map/fog';
import { isFight, targets } from '../game/map/targets';
import { raidPos, sendScout } from '../game/raid';
import { squadPower } from '../game/team';
import type { BiomeId, TargetKind } from '../game/types';
import { drawMap, drawMinimap, toScreen, toWorld } from '../render/mapRenderer';
import { useRaidHud, watch } from '../store/raid';
import { act, getGame, useGame } from '../store/useGame';
import { camera, focusOn } from './camera';
import { fmt, RES } from './format';
import { MarchQueue } from './MarchQueue';

const MIN_ZOOM = 0.07, MAX_ZOOM = 1.3;
const SEARCH: { kind: TargetKind; label: string }[] = [
  { kind: 'patrouille', label: '🪳 Patrouille' }, { kind: 'vis', label: `${RES.vis} Métal` },
  { kind: 'resine', label: `${RES.resine} Résine` }, { kind: 'boss', label: '👑 Boss' },
];

export function MapView({ onPick, onEnter }: { onPick: (targetId: string) => void; onEnter: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const { game } = useGame();
  const { report } = useRaidHud();
  const [fogPoint, setFogPoint] = useState<[number, number] | null>(null);
  const [searching, setSearching] = useState(false);

  const zoomAt = (factor: number, sx?: number, sy?: number) => {
    const c = ref.current!;
    const w = c.clientWidth, h = c.clientHeight;
    const px = sx ?? w / 2, py = sy ?? h / 2;
    const before = toWorld(camera, w, h, px, py);
    const fit = Math.min(w / MAP_W, h / (MAP_H * TILT));
    camera.zoom = Math.max(MIN_ZOOM, fit, Math.min(MAX_ZOOM, camera.zoom * factor));
    const after = toWorld(camera, w, h, px, py);
    camera.x += before[0] - after[0];
    camera.y += before[1] - after[1];
  };

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext('2d')!;
    let frame = 0;
    const pointers = new Map<number, [number, number]>();
    let moved = 0;

    const clamp = () => {
      const hw = canvas.clientWidth / 2 / camera.zoom, hh = canvas.clientHeight / 2 / (camera.zoom * TILT);
      camera.x = hw * 2 >= MAP_W ? MAP_W / 2 : Math.max(hw - 60, Math.min(MAP_W - hw + 60, camera.x));
      camera.y = hh * 2 >= MAP_H ? MAP_H / 2 : Math.max(hh - 200, Math.min(MAP_H - hh + 80, camera.y));
    };
    const loop = (now: number) => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      if (!camera.zoom) camera.zoom = w > 700 ? 0.45 : 0.28;
      const s = getGame();
      const followed = s.raids.find((r) => r.id === camera.follow);
      if (followed) [camera.x, camera.y] = raidPos(followed);
      clamp();
      const scene = { state: s, targets: targets(s, s.zone, Date.now()), power: squadPower(s), clock: now / 1000, selected: camera.selected };
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawMap(g, w, h, camera, scene);
      const m = mini.current!;
      drawMinimap(m.getContext('2d')!, m.width, m.height, camera, [w, h], scene);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const local = (e: { clientX: number; clientY: number }): [number, number] => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      if (!pointers.size) moved = 0;
      pointers.set(e.pointerId, local(e));
    };
    // Un doigt : déplacer. Deux doigts : pincer pour zoomer.
    const move = (e: PointerEvent) => {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      const cur = local(e);
      const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
      pointers.set(e.pointerId, cur);
      moved += Math.abs(cur[0] - old[0]) + Math.abs(cur[1] - old[1]);
      camera.follow = null;
      if (other) {
        const d0 = Math.hypot(old[0] - other[0], old[1] - other[1]), d1 = Math.hypot(cur[0] - other[0], cur[1] - other[1]);
        if (d0 > 0) zoomAt(d1 / d0, (cur[0] + other[0]) / 2, (cur[1] + other[1]) / 2);
        moved += 20;
      } else {
        camera.x -= (cur[0] - old[0]) / camera.zoom;
        camera.y -= (cur[1] - old[1]) / (camera.zoom * TILT);
      }
      clamp();
    };
    const up = (e: PointerEvent) => {
      const click = pointers.size === 1 && moved < 8;
      pointers.delete(e.pointerId);
      if (!click) return;
      const [sx, sy] = local(e);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const s = getGame();
      setSearching(false);
      setFogPoint(null);
      camera.selected = null;
      for (const r of s.raids) {
        if (r.zone !== s.zone || r.phase !== 'action' || !isFight(r.kind) || r.result) continue;
        const [x, y] = toScreen(camera, w, h, ...raidPos(r));
        if (Math.hypot(sx - x, sy - y) < 56) { watch(r.id); return; }
      }
      const [bx, by] = toScreen(camera, w, h, ...BASE_POS);
      if (Math.hypot(sx - bx, sy - (by - 90 * camera.zoom)) < Math.max(34, 170 * camera.zoom)) { onEnter(); return; }
      const hit = targets(s, s.zone, Date.now()).find((t) => {
        if (t.hidden || (t.wait && t.kind === 'patrouille')) return false;
        const [x, y] = toScreen(camera, w, h, ...t.pos);
        return Math.hypot(sx - x, sy - (y - 40 * camera.zoom)) < Math.max(28, (t.kind === 'boss' ? 150 : 90) * camera.zoom);
      });
      if (hit) { camera.selected = hit.pos; onPick(hit.id); return; }
      const [x, y] = toWorld(camera, w, h, sx, sy);
      if (x > 0 && y > 0 && x < MAP_W && y < MAP_H && !isExplored(s, s.zone, x, y)) { camera.selected = [x, y]; setFogPoint([x, y]); }
    };
    const cancel = (e: PointerEvent) => { pointers.delete(e.pointerId); };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.follow = null;
      zoomAt(Math.exp(-e.deltaY * 0.0015), ...local(e));
      clamp();
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', cancel);
    canvas.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('wheel', wheel);
    };
  }, [onPick, onEnter]);

  const jump = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    camera.follow = null;
    camera.x = ((e.clientX - r.left) / r.width) * MAP_W;
    camera.y = ((e.clientY - r.top) / r.height) * MAP_H;
  };

  /** Va à la cible disponible la plus proche de la Base (patrouille : la plus forte). */
  const search = (kind: TargetKind) => {
    setSearching(false);
    const near = (p: [number, number]) => Math.hypot(p[0] - BASE_POS[0], p[1] - BASE_POS[1]);
    const found = targets(game, game.zone, Date.now())
      .filter((t) => t.kind === kind && !t.hidden && !t.wait && !t.busy)
      .sort((a, b) => (kind === 'patrouille' ? b.level - a.level : 0) || near(a.pos) - near(b.pos))[0];
    if (!found) return;
    focusOn(...found.pos);
    camera.selected = found.pos;
    onPick(found.id);
  };

  const zones = (Object.keys(BIOMES) as BiomeId[]).filter((z) => biomeUnlocked(game, z));
  const small = 'h-9 min-w-9 rounded-lg border-2 border-black bg-[#fff8e7] px-2 text-sm font-black';

  return (
    <section className="relative h-full min-h-0 overflow-hidden bg-[#1b140e]">
      <canvas ref={ref} aria-label="Carte : glissez pour vous déplacer, pincez ou utilisez la molette pour zoomer" className="absolute inset-0 h-full w-full cursor-grab touch-none select-none" />

      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col items-start gap-1">
          <div className="flex flex-wrap gap-1">
            {zones.map((z, i) => (
              <button key={z} onClick={() => act((s) => selectZone(s, z))} aria-pressed={game.zone === z} title={BIOMES[z].name}
                className={`${small} ${game.zone === z ? '!bg-[#ffd23f]' : ''}`}>
                {game.zone === z ? BIOMES[z].name : `Zone ${i + 1}`}
              </button>
            ))}
          </div>
          <div className="rounded bg-black/60 px-2 text-xs font-bold text-white">Exploré : {Math.round(exploredRatio(game, game.zone) * 100)} %</div>
          <MarchQueue />
        </div>
        <div className="pointer-events-auto flex flex-col items-end gap-1">
          <canvas ref={mini} width={128} height={96} onPointerDown={jump} aria-label="Mini-carte"
            className="h-[72px] w-24 cursor-pointer touch-none rounded-lg border-2 border-black bg-black lg:h-[120px] lg:w-40" />
          <button className={small} aria-label="Zoomer" onClick={() => zoomAt(1.3)}>+</button>
          <button className={small} aria-label="Dézoomer" onClick={() => zoomAt(1 / 1.3)}>−</button>
          <button className={small} aria-label="Centrer sur la Base" onClick={() => focusOn(...BASE_POS)}>🏠</button>
        </div>
      </div>

      <div className="absolute bottom-2 left-2">
        {searching && (
          <div className="mb-1 flex flex-col gap-1">
            {SEARCH.map((x) => <button key={x.kind} className={small} onClick={() => search(x.kind)}>{x.label}</button>)}
          </div>
        )}
        <button className={`${small} !h-11 !min-w-11 text-xl`} aria-label="Chercher une cible" aria-expanded={searching} onClick={() => setSearching(!searching)}>🔍</button>
      </div>

      {fogPoint && (
        <div className="absolute inset-x-0 bottom-2 mx-auto flex w-fit items-center gap-2 panel px-3 py-2 text-sm font-black">
          🌫️ Zone inconnue
          <button className="btn text-sm" disabled={!!game.scout} onClick={() => { act((s) => sendScout(s, ...fogPoint)); setFogPoint(null); camera.selected = null; }}>
            {game.scout ? 'Éclaireur en vol' : `✈️ Explorer (${Math.ceil(Math.hypot(fogPoint[0] - BASE_POS[0], fogPoint[1] - BASE_POS[1]) / RAID.scoutSpeed)} s)`}
          </button>
          <button className="px-1" aria-label="Fermer" onClick={() => { setFogPoint(null); camera.selected = null; }}>✕</button>
        </div>
      )}
      {report && !fogPoint && (
        <div role="status" className="pointer-events-none absolute right-2 bottom-2 max-w-[75%] panel px-3 py-1 text-center text-xs font-black">
          Butin déposé : {report.vis > 0 && `${RES.vis} ${fmt(report.vis)} `}{report.resine > 0 && `${RES.resine} ${fmt(report.resine)} `}
          {report.xp > 0 && `${RES.xp} ${fmt(report.xp)} `}{report.boulons > 0 && `${RES.boulons} ${report.boulons} `}
          {report.cuivre > 0 && `${RES.cuivre} ${report.cuivre} `}{report.chitine > 0 && `${RES.chitine} ${report.chitine}`}
        </div>
      )}
    </section>
  );
}
