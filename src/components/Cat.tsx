import { useEffect, useRef } from 'react';
import { cat } from '../lib/sprites';
import { useReducedMotion } from '../lib/useTuner';

type Act = 'walk' | 'run' | 'sit' | 'loaf' | 'sleep' | 'groom' | 'wave' | 'happy';

const flip = (t: number, frames: string[], ms: number) => frames[Math.floor(t / ms) % frames.length];
const frameFor = (act: Act, t: number): string => {
  switch (act) {
    case 'walk': return flip(t, ['walk_0', 'walk_1', 'walk_2', 'walk_3'], 130);
    case 'run': return flip(t, ['run_0', 'run_1', 'run_2', 'run_3'], 75);
    case 'groom': return flip(t, ['groom_0', 'groom_1', 'lick'], 260);
    case 'wave': return flip(t, ['wave_0', 'wave_1'], 220);
    case 'sleep': return flip(t, ['sleep_0', 'sleep_1'], 900);
    case 'loaf': return t % 3600 > 3400 ? 'loaf_blink' : 'loaf';
    case 'happy': return flip(t, ['sit_happy', 'sit_happy', 'sit_tail'], 240);
    default: return t % 3000 > 2830 ? 'sit_blink' : flip(t, ['sit', 'sit', 'sit_tail', 'sit'], 420);
  }
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Cato, loose on the page. It's what she does in the Android app: walks along the bottom of
 * whatever you're looking at, sits down, falls asleep. Pet her if you like.
 */
export function Cat({ out, sound, says }: { out: boolean; sound: boolean; says?: string }) {
  const button = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLParagraphElement>(null);
  const speak = useRef<() => void>(() => {});
  const canvas = useRef<HTMLCanvasElement>(null);
  const hearts = useRef<HTMLSpanElement>(null);
  const pet = useRef<() => void>(() => {});
  const reduced = useReducedMotion();
  const soundOn = useRef(sound);
  soundOn.current = sound;

  useEffect(() => {
    const el = button.current;
    const c = canvas.current;
    if (!el || !c || !out) return;
    const g = c.getContext('2d')!;
    let raf = 0;
    let act: Act = 'walk';
    let since = performance.now();
    let until = since + 6000;
    let last = since;
    let dir = 1;
    let x = -80;
    let target = window.innerWidth * rand(0.2, 0.45);
    let shown = '';
    let meow: HTMLAudioElement | null = null;

    // Leave the tuner alone at the right-hand edge.
    const room = () => Math.max(40, window.innerWidth - el.offsetWidth - 84);
    const begin = (next: Act, ms: number) => {
      act = next;
      since = performance.now();
      until = since + ms;
    };
    const wander = () => {
      target = rand(8, room());
      begin(Math.random() < 0.16 ? 'run' : 'walk', 60000);
    };
    const settle = () => {
      const r = Math.random();
      if (r < 0.34) begin('sit', rand(3000, 7000));
      else if (r < 0.56) begin('loaf', rand(6000, 12000));
      else if (r < 0.74) begin('groom', rand(2500, 4500));
      else if (r < 0.88) begin('sleep', rand(8000, 16000));
      else begin('wave', 1800);
    };
    const show = (name: string) => {
      const id = `${name}${dir}`;
      if (id === shown) return;
      shown = id;
      const s = cat(name);
      g.clearRect(0, 0, 24, 20);
      g.save();
      if (dir < 0) {
        g.translate(24, 0);
        g.scale(-1, 1);
      }
      g.drawImage(s, 0, 20 - s.height);
      g.restore();
    };

    pet.current = () => {
      begin('happy', 2600);
      if (soundOn.current) {
        meow ??= new Audio(Math.random() < 0.5 ? '/media/cato-trill.m4a' : '/media/cato-meow.m4a');
        meow.volume = 0.5;
        meow.currentTime = 0;
        meow.play().catch(() => {});
      }
      const h = document.createElement('i');
      h.style.setProperty('--dx', `${rand(-18, 18)}px`);
      h.addEventListener('animationend', () => h.remove());
      hearts.current?.append(h);
      if (reduced) {
        show('sit_happy');
        setTimeout(() => show('loaf'), 1600);
      }
    };

    // What she says goes beside her, on whichever side has room. A phone hasn't room on either, so there
    // it goes over her head and slides along to stay in the window.
    let wide = 0;
    const place = () => {
      const b = bubble.current!;
      const view = window.innerWidth;
      const size = el.offsetWidth;
      if (view > 720) {
        el.dataset.side = x + size + wide > view - 72 ? 'left' : 'right';
        return;
      }
      const left = Math.min(view - 12 - wide, Math.max(12, x + size / 2)) - x;
      b.style.setProperty('--left', `${Math.round(left)}px`);
      b.style.setProperty('--tail', `${Math.round(Math.max(0, size / 2 - left))}px`);
    };
    // She stops to say something, then goes back to what she was doing.
    speak.current = () => {
      wide = bubble.current!.offsetWidth;
      if (!reduced && x > 0) begin('sit', 4200);
      place();
    };

    if (reduced) {
      x = window.innerWidth * 0.3;
      el.style.transform = `translateX(${x}px)`;
      show('loaf');
      return;
    }

    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      if (act === 'walk' || act === 'run') {
        const speed = (act === 'run' ? 0.23 : 0.062) * dt;
        const gap = target - x;
        dir = gap >= 0 ? 1 : -1;
        if (Math.abs(gap) <= speed) settle();
        else x += dir * speed;
      } else if (now > until) {
        wander();
      }
      x = Math.min(x, room());
      show(frameFor(act, now - since));
      el.style.transform = `translateX(${Math.round(x)}px)`;
      if (bubble.current?.dataset.on) place();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [out, reduced]);

  // One line per channel, said once, shortly after the picture settles.
  useEffect(() => {
    const b = bubble.current;
    if (!b || !out) return;
    b.dataset.on = '';
    if (!says) return;
    const show = setTimeout(() => {
      // She can leave in the very moment she was about to speak.
      if (!bubble.current) return;
      b.textContent = says;
      b.dataset.on = 'yes';
      speak.current();
    }, 900);
    const hide = setTimeout(() => (b.dataset.on = ''), 5600);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
      b.dataset.on = '';
    };
  }, [says, out]);

  if (!out) return null;
  return (
    <div className="floor">
      <div ref={button} className="cato">
      <p ref={bubble} className="bubble" aria-hidden="true" />
      <button type="button" className="cat" onClick={() => pet.current()} aria-label="Pet Cato, the cat walking along the bottom of the page">
        <canvas ref={canvas} width={24} height={20} aria-hidden="true" />
        <span ref={hearts} className="hearts" aria-hidden="true" />
      </button>
      </div>
    </div>
  );
}
