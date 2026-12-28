import { useEffect, useState, useSyncExternalStore } from 'react';
import { lineup } from '../data/channels';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const q = window.matchMedia('(prefers-reduced-motion: reduce)');
      q.addEventListener('change', cb);
      return () => q.removeEventListener('change', cb);
    },
    reducedMotion,
    () => false,
  );
}

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const q = window.matchMedia(query);
      q.addEventListener('change', cb);
      return () => q.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export function tuneTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  // Move focus with the view, so keyboard and screen-reader users land on the channel too.
  el.focus({ preventScroll: true });
}

/** Which channel fills the middle of the screen. */
export function useCurrentChannel() {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    let queued = 0;
    const read = () => {
      queued = 0;
      const mid = window.innerHeight / 2;
      let best = 0;
      lineup.forEach((c, i) => {
        const el = document.getElementById(c.id);
        if (el && el.getBoundingClientRect().top <= mid) best = i;
      });
      setCurrent(best);
    };
    const onScroll = () => (queued ||= requestAnimationFrame(read));
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return current;
}

/** Keep the address bar on the current channel, so a link opens where you left off. */
export function useChannelUrl(current: number) {
  useEffect(() => {
    const id = lineup[current].id;
    const want = current === 0 ? window.location.pathname : `#${id}`;
    const t = setTimeout(() => history.replaceState(null, '', want), 250);
    return () => clearTimeout(t);
  }, [current]);
}
