import { useSyncExternalStore } from 'react';

export function useWide() {
  return useSyncExternalStore(
    (l) => { const m = matchMedia('(min-width: 1024px)'); m.addEventListener('change', l); return () => m.removeEventListener('change', l); },
    () => matchMedia('(min-width: 1024px)').matches,
  );
}
