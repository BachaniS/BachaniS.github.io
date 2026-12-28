import { useEffect, useRef, useState } from 'react';
import { cat as sprite } from '../lib/sprites';
import { composeBars, composeTestCard, runTestCard } from '../lib/testcard';
import { useReducedMotion } from '../lib/useTuner';
import type { Seat, Television } from './television';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seats = {
  // Wide windows have room for the words beside the set. Squarer and taller ones put them underneath.
  opening: (aspect: number): Seat =>
    aspect < 0.9 ? { tall: 0.36, wide: 0.86, x: 0, y: -0.03, turn: -0.3 }
    : aspect < 1.42 ? { tall: 0.42, wide: 0.66, x: 0.01, y: -0.045, turn: -0.38 }
    : { tall: 0.57, wide: 0.46, x: 0.035, y: -0.145, turn: -0.42 },
  closing: (aspect: number): Seat =>
    aspect < 0.9 ? { tall: 0.28, wide: 0.7, x: 0.02, y: 0.17, turn: 0.26 } : { tall: 0.55, wide: 0.46, x: 0.2, y: -0.09, turn: 0.34 },
};

interface Props {
  /** The opening scrolls into the picture. The closing pulls back out of it. */
  scene: 'opening' | 'closing';
  on: boolean;
  catHome?: boolean;
  onPress: () => void;
  onPet?: () => void;
  /** Called as the picture takes over the window, and again as it lets go. */
  onInside?: (inside: boolean) => void;
  /** It's drawn and switched on. */
  onReady?: () => void;
  /** The set could not be drawn after all. */
  onFail: () => void;
}

export function TvSet({ scene, on, catHome = false, onPress, onPet, onInside, onReady, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  // The loop reads these without restarting.
  const live = useRef({ on, onPress, onPet, onInside, onReady, onFail, catHome });
  live.current = { on, onPress, onPet, onInside, onReady, onFail, catHome };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let tv: Television | null = null;
    let gone = false;
    const undo: (() => void)[] = [];

    const start = async () => {
      const { createTelevision } = await import('./television');
      if (gone) return;
      const picture = document.createElement('canvas');
      picture.width = 1024;
      picture.height = 788;
      const catCanvas = document.createElement('canvas');
      catCanvas.width = 24;
      catCanvas.height = 20;

      const section = canvas.closest('section')!;
      if (scene === 'opening') {
        const game = document.createElement('canvas');
        undo.push(runTestCard(game, true, () => {
          if (section.getBoundingClientRect().bottom < 0) return;
          composeTestCard(picture, game);
          tv?.repaint();
        }));
      } else composeBars(picture);

      tv = createTelevision(canvas, picture, scene === 'closing' ? catCanvas : undefined);
      let w = 0;
      let h = 0;
      let power = reduced ? 1 : 0;
      let dim = 0;
      let dial = 0;
      let px = 0;
      let py = 0;
      let mx = 0;
      let my = 0;
      let inside = false;
      let raf = 0;
      let last = performance.now();
      let pose = '';
      let happy = 0;
      let sharp = 2;
      let late = 0;

      const fit = () => {
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        tv!.resize(w, h, sharp);
        queue();
      };
      const drawCat = (now: number) => {
        const name = live.current.catHome ? '' : now < happy ? 'sit_happy' : now % 1800 < 900 ? 'sleep_0' : 'sleep_1';
        if (name === pose) return;
        pose = name;
        const g = catCanvas.getContext('2d')!;
        g.clearRect(0, 0, 24, 20);
        if (name) {
          const s = sprite(name);
          g.drawImage(s, 0, 20 - s.height);
        }
        tv!.repaintCat();
      };

      const frame = (now: number) => {
        raf = 0;
        const r = section.getBoundingClientRect();
        if (r.bottom < -2 || r.top > window.innerHeight + 2 || document.hidden) return;
        const took = now - last;
        const dt = Math.min(0.05, took / 1000);
        last = now;
        // A slow graphics chip gets fewer pixels rather than fewer frames.
        late = took > 28 && took < 250 ? late + 1 : Math.max(0, late - 1);
        if (late > 24 && sharp > 1) {
          sharp = sharp > 1.5 ? 1.5 : 1;
          late = 0;
          tv!.resize(w, h, sharp);
        }
        const { on: lit, onInside: tell } = live.current;

        // The stage sticks for exactly this far.
        const travel = r.height - h;
        let zoom = scene === 'opening' ? (travel > 40 ? clamp(-r.top / travel) : 0) : clamp(r.top / window.innerHeight);
        if (reduced) zoom = 0;
        section.style.setProperty('--p', zoom.toFixed(3));
        section.toggleAttribute('data-inside', zoom > 0.2);
        section.toggleAttribute('data-moving', scene === 'opening' && zoom > 0.1 && zoom < 0.94);
        // Ease the first and last bit of the move, so it starts and lands softly.
        zoom = zoom * zoom * (3 - 2 * zoom);
        power = reduced ? Number(lit) : clamp(power + (lit ? dt / 1.05 : -dt / 0.42));
        dim += ((lit ? 0 : 1) - dim) * (reduced ? 1 : Math.min(1, dt * 7));
        px += (mx - px) * Math.min(1, dt * 5);
        py += (my - py) * Math.min(1, dt * 5);
        dial += (Math.round(zoom * 3) - dial) * Math.min(1, dt * 14);
        if (scene === 'closing') drawCat(now);
        tv!.render({ zoom, power, px, py, dial, time: now / 1000 }, seats[scene](w / h), dim);
        // The menu changes color as the picture slides up behind it.
        const covered = zoom > 0.2 && tv!.top() * h < 26;
        if (covered !== inside) {
          inside = covered;
          tell?.(inside);
        }
        if (!reduced) raf = requestAnimationFrame(frame);
      };
      function queue() {
        raf ||= requestAnimationFrame(frame);
      }

      const listen = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) => {
        window.addEventListener(type, fn, { passive: true });
        undo.push(() => window.removeEventListener(type, fn));
      };
      listen('scroll', queue);
      listen('pointermove', (e) => {
        if (e.pointerType === 'touch' || reduced) return;
        mx = (e.clientX / window.innerWidth) * 2 - 1;
        my = (e.clientY / window.innerHeight) * 2 - 1;
      });
      document.addEventListener('visibilitychange', queue);
      undo.push(() => document.removeEventListener('visibilitychange', queue));

      const under = (e: MouseEvent) => {
        const r = canvas.getBoundingClientRect();
        return tv!.hit(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      };
      const press = (e: MouseEvent) => {
        const what = under(e);
        if (what === 'cat' && !live.current.catHome) {
          happy = performance.now() + 1800;
          live.current.onPet?.();
        } else if (what) live.current.onPress();
        queue();
      };
      const hover = (e: MouseEvent) => {
        canvas.style.cursor = under(e) ? 'pointer' : '';
      };
      canvas.addEventListener('click', press);
      canvas.addEventListener('mousemove', hover);
      undo.push(() => {
        canvas.removeEventListener('click', press);
        canvas.removeEventListener('mousemove', hover);
      });

      const watch = new ResizeObserver(fit);
      watch.observe(canvas);
      fit();
      setReady(true);
      live.current.onReady?.();
      wake.current = queue;
      undo.push(() => {
        watch.disconnect();
        cancelAnimationFrame(raf);
      });
    };

    const begin = () => {
      window.removeEventListener('scroll', hold);
      start().catch((e) => {
        console.warn('The television could not start, so here is the flat card.', e);
        live.current.onFail();
      });
    };
    // Building a set stops the page for a moment. The closing one is built early, while nothing is
    // moving, unless the visitor gets there first.
    let still = 0;
    const hold = () => {
      clearTimeout(still);
      if (canvas.getBoundingClientRect().top < window.innerHeight * 1.1) begin();
      else still = window.setTimeout(begin, 450);
    };
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        window.addEventListener('scroll', hold, { passive: true });
        hold();
      },
      { rootMargin: '400% 0px' },
    );
    near.observe(canvas);
    const lost = () => live.current.onFail();
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      gone = true;
      near.disconnect();
      clearTimeout(still);
      window.removeEventListener('scroll', hold);
      undo.forEach((f) => f());
      tv?.dispose();
    };
  }, [scene, reduced]);

  const wake = useRef<() => void>(() => {});
  useEffect(() => wake.current(), [on, catHome]);

  return <canvas ref={ref} className="tv" data-ready={ready || undefined} aria-hidden="true" />;
}
