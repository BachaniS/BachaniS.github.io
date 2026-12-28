/** The weather over four semesters. Gloom runs from 0, clear, to 1, a storm. */
export interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
  gloom: number;
  /** Something is out of order here: a course before the one it needs. */
  bolt: boolean;
}

/** From here on it rains, in the sky and in the words under it. */
export const RAIN = 0.62;

type RGB = [number, number, number];
const CLEAR: RGB = [0, 98, 208];
const GREY: RGB = [58, 90, 126];
const STORM: RGB = [29, 36, 48];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, alpha = 1) => `rgb(${c.map(Math.round).join(' ')} / ${alpha})`;
const ramp = (a: number, b: number, t: number) => {
  const p = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
};
/** The same scatter every time, so nothing jumps when the plan changes. */
const scatter = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const skyAt = (gloom: number) => mix(mix(CLEAR, GREY, ramp(0.25, 0.68, gloom)), STORM, ramp(0.55, 1, gloom));

const PUFFS = [[-0.62, 0.12, 0.3], [-0.24, -0.14, 0.42], [0.24, -0.04, 0.36], [0.62, 0.14, 0.27]];
/** It fades in at half its size and grows from there. Grown from nothing, it would start as a speck. */
function cloud(g: CanvasRenderingContext2D, x: number, y: number, full: number, grown: number, color: string) {
  if (grown <= 0) return;
  const size = full * (0.48 + 0.52 * grown);
  g.globalAlpha = Math.min(1, grown * 9);
  g.fillStyle = color;
  g.beginPath();
  for (const [dx, dy, r] of PUFFS) {
    g.moveTo(x + (dx + r) * size, y + dy * size);
    g.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
  }
  g.rect(x - 0.62 * size, y - 0.1 * size, 1.24 * size, 0.51 * size);
  g.fill();
  g.globalAlpha = 1;
}

export function paintSky(g: CanvasRenderingContext2D, w: number, h: number, zones: Zone[], t: number) {
  if (!zones.length) return;
  // The forecast runs across a wide window and down a phone, so the sky does too.
  const across = zones[zones.length - 1].x > zones[0].x + zones[0].w / 2;
  const sky = across ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
  const middle = zones.map((z) => Math.min(1, Math.max(0, across ? (z.x + z.w / 2) / w : (z.y + z.h / 2) / h)));
  // Ease from one semester into the next, or the eye sees a stripe down each one.
  zones.forEach((z, i) => {
    const next = zones[i + 1] ?? z;
    for (let k = 0; k < 8; k++) sky.addColorStop(middle[i] + ((middle[i + 1] ?? middle[i]) - middle[i]) * (k / 8), css(skyAt(z.gloom + (next.gloom - z.gloom) * ramp(0, 1, k / 8))));
  });
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  zones.forEach((z, i) => {
    const u = Math.min(z.w * 0.6, z.h * 0.5);
    const cx = z.x + z.w / 2;
    const cy = z.y + z.h / 2;
    const { gloom } = z;

    // The sun climbs as the semester clears.
    const sun = 1 - ramp(0.5, 0.82, gloom);
    if (sun > 0) {
      const sx = cx + u * 0.2;
      const sy = cy - u * 0.16 + ramp(0.1, 0.8, gloom) * u * 0.5;
      const breathe = 1 + Math.sin(t * 0.9 + i) * 0.03;
      for (const [r, a] of [[0.78, 0.13], [0.62, 0.2]]) {
        g.fillStyle = `rgb(255 210 63 / ${a * sun})`;
        g.beginPath();
        g.arc(sx, sy, u * r * breathe, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = `rgb(255 210 63 / ${sun})`;
      g.beginPath();
      g.arc(sx, sy, u * 0.46, 0, Math.PI * 2);
      g.fill();
    }

    const rain = gloom < RAIN ? 0 : 0.3 + 0.7 * ramp(RAIN, 0.95, gloom);
    if (rain > 0.01) {
      const top = cy + u * 0.1;
      const depth = z.y + z.h - top;
      g.strokeStyle = 'rgb(190 222 255)';
      g.lineWidth = Math.max(1.5, u * 0.022);
      const drops = Math.round(46 * rain);
      for (let d = 0; d < drops; d++) {
        const fall = (scatter(d + i * 60) + t * (0.75 + scatter(d + 9) * 0.35)) % 1;
        const long = u * (0.13 + rain * 0.1);
        const x = cx + (scatter(d * 3 + i) - 0.5) * u * 1.9 - fall * u * 0.24;
        const y = top + fall * depth;
        g.globalAlpha = 0.75 * Math.min(1, fall * 6) * Math.min(1, (1 - fall) * 3);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - long * 0.26, y + long);
        g.stroke();
      }
      g.globalAlpha = 1;
    }

    // Clouds gather from the back.
    const drift = (k: number) => Math.sin(t * (0.22 + k * 0.05) + i * 1.7 + k * 2) * u * 0.07;
    const tint = (shade: number) => css(mix(mix([255, 255, 255], [196, 212, 232], shade), mix([116, 134, 160], [72, 88, 112], shade), ramp(0.35, 0.95, gloom)));
    cloud(g, cx + u * 0.42 + drift(1), cy - u * 0.2, u * 0.66, ramp(0.42, 0.72, gloom), tint(1));
    cloud(g, cx - u * 0.42 + drift(2), cy - u * 0.12, u * 0.62, ramp(0.3, 0.6, gloom), tint(0.6));
    cloud(g, cx - u * 0.06 + drift(0), cy + u * 0.16, u * 0.86, ramp(0.08, 0.38, gloom), tint(0));

    if (z.bolt) {
      const flash = Math.max(0, 1 - ((t + i * 0.7) % 3.2) / 0.5);
      if (flash > 0) {
        g.fillStyle = `rgb(255 255 255 / ${flash * 0.14})`;
        g.fillRect(z.x, 0, z.w, across ? h : z.h);
      }
      g.fillStyle = '#ffe04d';
      g.beginPath();
      const p = (x: number, y: number) => g.lineTo(cx + x * u, cy + y * u);
      p(0.08, 0.36); p(-0.2, 0.82); p(-0.02, 0.82); p(-0.14, 1.2); p(0.24, 0.68); p(0.05, 0.68); p(0.2, 0.36);
      g.fill();
    }
  });
}
