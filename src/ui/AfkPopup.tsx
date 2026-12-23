import { closeAfk, useGame } from '../store/useGame';
import { duration, fmt, RES } from './format';
import { Modal } from './Modal';

export function AfkPopup() {
  const { afk } = useGame();
  if (!afk) return null;
  const g = afk.gains;
  return (
    <Modal title="Récolte AFK">
      <p className="text-sm">Absence prise en compte : <b>{duration(afk.elapsedMs)}</b> (12 h maximum)</p>
      <ul className="my-3 space-y-1 text-lg font-extrabold">
        <li>{RES.vis} Vis & Métal +{fmt(g.vis)}</li>
        <li>{RES.resine} Résine +{fmt(g.resine)}</li>
        <li>{RES.boulons} Boulons Dorés +{fmt(g.boulons)}</li>
        <li>{RES.xp} XP +{fmt(g.xp)}</li>
        {g.cuivre >= 1 && <li>{RES.cuivre} Cuivre +{fmt(g.cuivre)}</li>}
        <li>🪖 Troupes entraînées +{afk.troops}</li>
      </ul>
      <button className="btn w-full text-lg" onClick={() => closeAfk(true)}>Tout récolter</button>
    </Modal>
  );
}
