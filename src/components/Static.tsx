import { useEffect, useRef } from 'react';
import { lineup } from '../data/channels';
import { useReducedMotion } from '../lib/useTuner';

/**
 * The snow between channels. It is tied to scroll position, not to a timer: the closer the seam
 * between two channels is to the middle of the screen, the worse the reception. Stop anywhere and
 * the picture locks, so the page is always readable at rest.
 */
export function Static({ sound }: { sound: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const hiss = useRef<GainNode | null>(null);
  const reduced = useReducedMotion();

  // With the sound on, you can hear it too.
  useEffect(() => {
    if (!sound || reduced) return;
    const ctx = new AudioContext();
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
    const tone = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 3200, Q: 0.4 });
    const gain = new GainNode(ctx, { gain: 0 });
    src.connect(tone).connect(gain).connect(ctx.destination);
    src.start();
    hiss.current = gain;
    return () => {
      hiss.current = null;
      ctx.close();
    };
  }, [sound, reduced]);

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
    let moved = -Infinity;
    // A cut to a distant channel: snow comes up, the page jumps behind it, the snow clears.
    let cutAt = -Infinity;
    let jump: (() => void) | null = null;
    const cutting = (now: number) => {
      const t = now - cutAt;
      if (t > 180 && jump) {
        jump();
        jump = null;
      }
      return t < 160 ? t / 160 : t < 330 ? 1 : Math.max(0, 1 - (t - 330) / 300);
    };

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
      const now = performance.now();
      const settle = Math.min(1, Math.max(0, 1 - (now - moved - 110) / 260));
      const s = Math.max(strength() * settle, cutting(now));
      if (hiss.current) hiss.current.gain.setTargetAtTime(s < 0.01 ? 0 : s * 0.07, hiss.current.context.currentTime, 0.02);
      if (s < 0.01 && !jump) {
        canvas.style.opacity = '0';
        raf = 0;
        return;
      }
      canvas.style.opacity = String(cutAt > now - 700 ? s : Math.min(0.94, s));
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
    const cut = (e: Event) => {
      jump?.();
      jump = (e as CustomEvent<() => void>).detail;
      cutAt = performance.now();
      raf ||= requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('cut', cut);
    return () => {
      window.removeEventListener('scroll', wake);
      window.removeEventListener('cut', cut);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return <canvas ref={ref} className="static" aria-hidden="true" />;
}
