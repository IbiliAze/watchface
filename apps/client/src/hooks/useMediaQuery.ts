import { LAYOUT } from '@watchface/tokens';
import { useSyncExternalStore } from 'react';

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => matchMedia(query).matches,
  );
}

export const useIsPhone = () => useMediaQuery(`(max-width: ${LAYOUT.phone}px)`);
