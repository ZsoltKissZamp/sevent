import { useSyncExternalStore } from 'react';

export const PHONE_QUERY = '(max-width: 720px)';

function subscribe(query: string) {
  return (cb: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
  };
}

/** True when the viewport matches the query; re-renders on change. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(subscribe(query), () => window.matchMedia(query).matches, () => false);
}

export const useIsPhone = () => useMedia(PHONE_QUERY);
