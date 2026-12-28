import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';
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

/** Turns true the first time a good part of the element is on screen, and stays true. On a phone, that can be well after its channel arrives. */
export function useSeen(ref: RefObject<HTMLElement | null>, active: boolean, amount = 0.3) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!active || seen) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: amount });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [ref, active, seen, amount]);
  return seen;
}

let stopGlide: (() => void) | null = null;
export const isGliding = () => stopGlide !== null;

/** Scroll at our own pace, so the move into the picture can be seen. Scrolling by hand takes over. */
function glide(y: number, ms: number) {
  const root = document.documentElement;
  const from = window.scrollY;
  const began = performance.now();
  const byHand = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    stopGlide = null;
    root.style.scrollSnapType = '';
    byHand.forEach((t) => window.removeEventListener(t, taken));
  };
  // The channel keys go through tuneTo, which stops this itself. These are the ones that scroll on their own.
  const taken = (e: Event) => {
    if (!(e instanceof KeyboardEvent) || [' ', 'Home', 'End', 'Tab'].includes(e.key)) stop();
  };
  const step = (now: number) => {
    const t = Math.min(1, (now - began) / ms);
    const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    window.scrollTo({ top: from + (y - from) * eased, behavior: 'instant' });
    if (t < 1) raf = requestAnimationFrame(step);
    else stop();
  };
  root.style.scrollSnapType = 'none';
  byHand.forEach((t) => window.addEventListener(t, taken, { passive: true }));
  stopGlide = stop;
  raf = requestAnimationFrame(step);
}

/**
 * Next door, the page scrolls. Anywhere further, it cuts: snow, then the new channel. Scrolling past
 * everything in between would be slow, and a strobe of light and dark backgrounds.
 */
export function tuneTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  stopGlide?.();
  const to = lineup.findIndex((c) => c.id === id);
  const mid = window.innerHeight / 2;
  const at = lineup.findLastIndex((c) => (document.getElementById(c.id)?.getBoundingClientRect().top ?? Infinity) <= mid);
  // Move focus with the view, so keyboard and screen-reader users land on the channel too.
  const land = () => el.focus({ preventScroll: true });
  const jump = () => {
    el.scrollIntoView({ behavior: 'instant', block: 'start' });
    land();
  };
  if (reducedMotion()) return jump();
  if (Math.abs(to - at) > 1) {
    window.dispatchEvent(new CustomEvent('cut', { detail: jump }));
    return;
  }
  const travel = Math.abs(el.offsetTop - window.scrollY) / window.innerHeight;
  if (Math.min(to, at) === 0 && travel > 0.6) glide(el.offsetTop, 650 + 520 * travel);
  else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  land();
}

/** Which channel fills the middle of the screen, which one is behind the header, and its color while it scrolls under there. */
export function useCurrentChannel() {
  const [current, setCurrent] = useState(0);
  const [overhead, setOverhead] = useState(0);
  const [under, setUnder] = useState<string>();
  useEffect(() => {
    let queued = 0;
    const read = () => {
      queued = 0;
      const mid = window.innerHeight / 2;
      let best = 0;
      let top = 0;
      lineup.forEach((c, i) => {
        const y = document.getElementById(c.id)?.getBoundingClientRect().top ?? Infinity;
        if (y <= mid) best = i;
        if (y <= 32) top = i;
      });
      setCurrent(best);
      setOverhead(top);
      // A channel taller than the window runs its text under the menu. Its first and last 64 px are empty, so the color can come and go unseen.
      const el = document.getElementById(lineup[top].id)!;
      const r = el.getBoundingClientRect();
      const tall = top > 0 && r.height > window.innerHeight + 20;
      setUnder(tall && r.top < -8 && r.bottom > 64 ? getComputedStyle(el).getPropertyValue('--bg') : undefined);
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
  return { current, overhead, under };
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
