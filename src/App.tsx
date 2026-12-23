import { useCallback, useState } from 'react';
import { useRaidHud } from './store/raid';
import { AfkPopup } from './ui/AfkPopup';
import { CombatView } from './ui/CombatView';
import { HouseView } from './ui/HouseView';
import { MapView } from './ui/MapView';
import { ResourceBar } from './ui/ResourceBar';
import { TargetDialog } from './ui/TargetDialog';
import { BaseTab } from './ui/tabs/BaseTab';
import { ChampionsTab } from './ui/tabs/ChampionsTab';
import { GachaTab } from './ui/tabs/GachaTab';
import { MapTab } from './ui/tabs/MapTab';
import { TroopsTab } from './ui/tabs/TroopsTab';
import { useWide } from './ui/useMedia';
import { camera } from './ui/camera';
import { useGame } from './store/useGame';
import { isFight } from './game/map/targets';

const TABS = [
  { id: 'carte', label: 'Carte', icon: '🗺️' },
  { id: 'base', label: 'Base', icon: '🏭' },
  { id: 'troupes', label: 'Troupes', icon: '🪖' },
  { id: 'champions', label: 'Champions', icon: '🦸' },
  { id: 'gacha', label: 'Gacha', icon: '🌀' },
] as const;

/** Mobile : carte ou combat en haut, onglets en bas. PC : carte à gauche, panneaux et combat à droite. */
export function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('carte');
  const [picked, setPicked] = useState<string | null>(null);
  const pick = useCallback((id: string) => setPicked(id), []);
  const [inside, setInside] = useState(false);
  const enter = useCallback(() => setInside(true), []);
  const wide = useWide();
  const { watching } = useRaidHud();
  const { game } = useGame();
  // Le combat choisi, sinon (sur PC) le premier en cours.
  const watched = game.raids.find((r) => r.id === watching);
  const fighting = watched ?? game.raids.find((r) => isFight(r.kind) && r.phase === 'action');

  return (
    <div className="mx-auto flex h-dvh max-w-[1800px] flex-col">
      <ResourceBar />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className={`shrink-0 border-b-4 border-black lg:h-auto lg:flex-1 lg:border-r-4 lg:border-b-0 ${tab === 'carte' || inside ? 'h-[62%]' : 'h-[45%]'}`}>
          {!wide && watched ? <CombatView raidId={watched.id} closable />
            : inside ? <HouseView onExit={() => setInside(false)} />
            : <MapView onPick={pick} onEnter={enter} />}
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:w-[440px] lg:flex-none">
          {wide && fighting && <div className="h-[42%] shrink-0 border-b-4 border-black"><CombatView raidId={fighting.id} closable={false} /></div>}
          <main className="min-h-0 flex-1 overflow-y-auto bg-[#6d5a44] p-3">
            {tab === 'carte' && <MapTab onPick={pick} />}
            {tab === 'base' && <><button className="btn mb-3 w-full" onClick={enter}>🏠 Entrer dans la maison</button><BaseTab /></>}
            {tab === 'troupes' && <TroopsTab />}
            {tab === 'champions' && <ChampionsTab />}
            {tab === 'gacha' && <GachaTab />}
          </main>
          <nav className="grid grid-cols-5 border-t-4 border-black bg-[#3d2f22] pb-[env(safe-area-inset-bottom)]">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`py-1.5 text-center text-[11px] font-black ${tab === t.id ? 'bg-[#ffd23f] text-black' : 'text-white'}`}>
                <div className="text-xl">{t.icon}</div>
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </div>
      {picked && <TargetDialog key={picked} id={picked} onClose={() => { camera.selected = null; setPicked(null); }} />}
      <AfkPopup />
    </div>
  );
}
