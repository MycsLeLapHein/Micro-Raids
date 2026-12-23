import { useState } from 'react';
import { AfkPopup } from './ui/AfkPopup';
import { BattleView } from './ui/BattleView';
import { ResourceBar } from './ui/ResourceBar';
import { BaseTab } from './ui/tabs/BaseTab';
import { ChampionsTab } from './ui/tabs/ChampionsTab';
import { GachaTab } from './ui/tabs/GachaTab';
import { HuntTab } from './ui/tabs/HuntTab';
import { TroopsTab } from './ui/tabs/TroopsTab';

const TABS = [
  { id: 'base', label: 'Base', icon: '🏭', Panel: BaseTab },
  { id: 'troupes', label: 'Troupes', icon: '🪖', Panel: TroopsTab },
  { id: 'champions', label: 'Champions', icon: '🦸', Panel: ChampionsTab },
  { id: 'chasse', label: 'Chasse', icon: '🕷️', Panel: HuntTab },
  { id: 'gacha', label: 'Gacha', icon: '🌀', Panel: GachaTab },
] as const;

/** Mobile : combat en haut, onglets en bas. PC (≥ 1024 px) : gestion à gauche, combat à droite. */
export function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('base');
  const { Panel } = TABS.find((t) => t.id === tab)!;
  return (
    <div className="mx-auto flex h-dvh max-w-[1600px] flex-col">
      <ResourceBar />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row-reverse">
        <div className="h-[40%] shrink-0 border-b-4 border-black lg:h-auto lg:flex-1 lg:border-b-0 lg:border-l-4">
          <BattleView />
        </div>
        <div className="flex min-h-0 flex-1 flex-col lg:w-[440px] lg:flex-none">
          <main className="min-h-0 flex-1 overflow-y-auto bg-[#6d5a44] p-3"><Panel /></main>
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
      <AfkPopup />
    </div>
  );
}
