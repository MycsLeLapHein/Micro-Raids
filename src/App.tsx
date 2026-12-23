import { useCallback, useState } from 'react';
import { useRaidHud } from './store/raid';
import { AfkPopup } from './ui/AfkPopup';
import { CombatView } from './ui/CombatView';
import { MapView } from './ui/MapView';
import { ResourceBar } from './ui/ResourceBar';
import { TargetDialog } from './ui/TargetDialog';
import { BaseTab } from './ui/tabs/BaseTab';
import { ChampionsTab } from './ui/tabs/ChampionsTab';
import { GachaTab } from './ui/tabs/GachaTab';
import { MapTab } from './ui/tabs/MapTab';
import { TroopsTab } from './ui/tabs/TroopsTab';
import { useWide } from './ui/useMedia';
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
  const wide = useWide();
  const { watching } = useRaidHud();
  const { game } = useGame();
  const raid = game.raid;
  const showCombat = !!raid && isFight(raid.kind) && raid.phase !== 'aller';

  return (
    <div className="mx-auto flex h-dvh max-w-[1800px] flex-col">
      <ResourceBar />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="h-[45%] shrink-0 border-b-4 border-black lg:h-auto lg:flex-1 lg:border-r-4 lg:border-b-0">
          {!wide && watching && raid ? <CombatView closable /> : <MapView onPick={pick} />}
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:w-[440px] lg:flex-none">
          {wide && showCombat && <div className="h-[42%] shrink-0 border-b-4 border-black"><CombatView closable={false} /></div>}
          <main className="min-h-0 flex-1 overflow-y-auto bg-[#6d5a44] p-3">
            {tab === 'carte' && <MapTab onPick={pick} />}
            {tab === 'base' && <BaseTab />}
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
      {picked && <TargetDialog key={picked} id={picked} onClose={() => setPicked(null)} />}
      <AfkPopup />
    </div>
  );
}
