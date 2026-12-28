import { useEffect, useRef } from 'react';
import { lineup } from '../data/channels';
import { useReducedMotion } from '../lib/useTuner';

/**
 * The snow between channels. It is tied to scroll position, not to a timer: the closer the seam
 * between two channels is to the middle of the screen, the worse the reception. Stop anywhere and
 * the picture locks, so the page is always readable at rest.
 */
export function Static() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduced) return;
    const g = canvas.getContext('2d', { alpha: true })!;
    const W = 192;
    const H = 108;
    canvas.width = W;
    canvas.height = H;
    const image = g.createImageData(W, H);
    const px = new Uint32Array(image.data.buffer);
    let raf = 0;
    let frame = 0;
    let moved = 0;

    const strength = () => {
      const h = window.innerHeight;
      let nearest = Infinity;
      for (let i = 1; i < lineup.length; i++) {
        const el = document.getElementById(lineup[i].id);
        if (el) nearest = Math.min(nearest, Math.abs(el.getBoundingClientRect().top - h / 2));
      }
      const t = Math.max(0, 1 - nearest / (h * 0.42));
      return t * t * (3 - 2 * t);
    };

    const tick = () => {
      const settle = Math.min(1, Math.max(0, 1 - (performance.now() - moved - 110) / 260));
      const s = strength() * settle;
      if (s < 0.01) {
        canvas.style.opacity = '0';
        raf = 0;
        return;
      }
      canvas.style.opacity = String(Math.min(0.94, s));
      // Half frame rate: slower snow reads as analogue and is easier on the eyes.
      if (frame++ % 2 === 0) {
        const roll = (frame * 1.7) % H;
        for (let y = 0; y < H; y++) {
          const band = Math.abs(y - roll) < 7 ? 38 : 0;
          for (let x = 0; x < W; x++) {
            const v = Math.min(240, ((Math.random() * Math.random() * 235) | 0) + band);
            px[y * W + x] = 0xff000000 | ((v + 14) << 16) | (v << 8) | v;
          }
        }
        g.putImageData(image, 0, 0);
      }
      raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      moved = performance.now();
      raf ||= requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', wake, { passive: true });
    return () => {
      window.removeEventListener('scroll', wake);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return <canvas ref={ref} className="static" aria-hidden="true" />;
}
