import { BALANCE } from '../data/balance';
import { useGame } from '../store/useGame';
import { fmt, RES } from './format';

export function ResourceBar() {
  const { resources: r } = useGame().game;
  const items = [
    ['Vis & Métal', RES.vis, fmt(r.vis)],
    ['Résine & Sirop', RES.resine, fmt(r.resine)],
    ['Énergie 9V', RES.energie, `${Math.floor(r.energie)}/${BALANCE.energyMax}`],
    ['Boulons Dorés', RES.boulons, fmt(r.boulons)],
    ['Cuivre', RES.cuivre, fmt(r.cuivre)],
    ['Chitine', RES.chitine, fmt(r.chitine)],
  ];
  return (
    <header className="grid grid-cols-6 gap-1 bg-[#3d2f22] p-1.5">
      {items.map(([name, icon, value]) => (
        <div key={name} title={name} aria-label={`${name} : ${value}`} className="rounded-lg border-2 border-black bg-[#fff8e7] py-0.5 text-center text-xs font-extrabold sm:text-sm whitespace-nowrap">
          {icon} {value}
        </div>
      ))}
    </header>
  );
}
