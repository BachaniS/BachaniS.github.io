import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../lib/useTuner';

/** 650 squares, one for each workbook and data source, crossing from the old warehouse to the new. */
const COUNT = 650;
const COLS = 25;
const ROWS = COUNT / COLS;
const TRIP = 1.5;
const SPREAD = 9;
const REST = 3;

export function Migration({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = canvas.getContext('2d')!;
    let raf = 0;
    let start = 0;
    let w = 0;
    let h = 0;
    // A fixed shuffle, so tables leave in clumps rather than in reading order.
    const leave = Array.from({ length: COUNT }, (_, i) => {
      const col = i % COLS;
      const wobble = Math.sin(i * 12.9898) * 43758.5453;
      return ((COLS - 1 - col) / COLS) * 0.72 + (wobble - Math.floor(wobble)) * 0.28;
    });

    const size = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const paint = (t: number) => {
      g.clearRect(0, 0, w, h);
      const side = w > h * 1.15;
      const boxW = side ? w * 0.42 : w * 0.8;
      const boxH = side ? h : h * 0.44;
      const cell = Math.min(boxW / COLS, boxH / ROWS);
      const dot = cell * 0.74;
      const gridW = cell * COLS;
      const gridH = cell * ROWS;
      const ax = side ? 0 : (w - gridW) / 2;
      const ay = side ? (h - gridH) / 2 : 0;
      const bx = side ? w - gridW : (w - gridW) / 2;
      const by = side ? (h - gridH) / 2 : h - gridH;
      let landed = 0;
      for (let i = 0; i < COUNT; i++) {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const p = Math.min(1, Math.max(0, (t - leave[i] * SPREAD) / TRIP));
        const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
        if (p >= 1) landed++;
        const x = ax + col * cell + (bx - ax) * e;
        const y = ay + row * cell + (by - ay) * e;
        const lift = Math.sin(Math.PI * e) * (side ? -cell * 2.2 * Math.sin(i) : 0);
        // The empty slot it left, or the one it's headed for.
        g.fillStyle = 'rgba(255,255,255,.09)';
        if (p > 0) g.fillRect(ax + col * cell, ay + row * cell, dot, dot);
        if (p < 1) g.fillRect(bx + col * cell, by + row * cell, dot, dot);
        g.fillStyle = p === 0 ? '#ff8a4c' : p >= 1 ? '#5cd6ff' : '#ffffff';
        g.fillRect(x, y + lift, dot, dot);
      }
      if (count.current) count.current.textContent = String(landed);
    };

    const loop = (now: number) => {
      start ||= now;
      const t = ((now - start) / 1000) % (SPREAD + TRIP + REST);
      paint(t);
      raf = requestAnimationFrame(loop);
    };
    const still = () => paint(reduced ? SPREAD + TRIP : 0);
    const onSize = () => {
      size();
      if (!raf) still();
    };
    onSize();
    const ro = new ResizeObserver(onSize);
    ro.observe(canvas);
    if (active && !reduced) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [active, reduced]);

  return (
    <div className="migration">
      <p className="migration-big">
        <span>70+ TB</span> <span>650+ workbooks and data sources</span>
      </p>
      <canvas ref={ref} role="img" aria-label="650 squares crossing from Teradata on the left to Snowflake on the right" />
      <p className="migration-key" aria-hidden="true">
        <span className="from">Teradata</span>
        <span><span ref={count}>0</span> moved</span>
        <span className="to">Snowflake</span>
      </p>
    </div>
  );
}
