import { LIFESPAN, Learner, play, winningLine } from './ephemeral';
import { cat, draw, me } from './sprites';
import { reducedMotion } from './useTuner';

/**
 * The BBC's Test Card F showed a girl and a toy clown at a game of noughts and crosses. This one
 * has me and Cato, and we play Ephemeral: every mark on the board fades and vanishes after six moves.
 */
const W = 112;
const H = 112;

/** Plays the game onto a canvas until told to stop. `painted` runs after every new frame. */
export function runTestCard(canvas: HTMLCanvasElement, playing: boolean, painted?: () => void) {
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const brain = new Learner();
  // Enough practice for a decent game, not enough to end every one in three moves.
  brain.train(9000);

  let history: number[] = [4, 0, 2];
  let line: number[] | null = null;
  let turn = history.length;
  let hold = 0;
  let beat = 0;
  let mood = 'sit';

  const paint = () => {
    g.imageSmoothingEnabled = false;
    // Wallpaper.
    g.fillStyle = '#e9b44c';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#df9f35';
    for (let x = 0; x < W; x += 14) g.fillRect(x, 0, 7, H);

    // Chalkboard.
    const bx = 36;
    const by = 16;
    g.fillStyle = '#5b2a20';
    g.fillRect(bx - 3, by - 3, 46, 46);
    g.fillStyle = '#17362f';
    g.fillRect(bx, by, 40, 40);
    g.fillStyle = '#d7e8df';
    for (const p of [13, 26]) {
      g.fillRect(bx + p, by + 2, 1, 36);
      g.fillRect(bx + 2, by + p, 36, 1);
    }
    history.forEach((sq, i) => {
      // history[0] was played by whoever moved last; my marks are the crosses.
      const mine = (turn - 1 - i) % 2 === 0;
      const x = bx + 3 + (sq % 3) * 13;
      const y = by + 3 + Math.floor(sq / 3) * 13;
      const lit = line?.includes(sq);
      g.globalAlpha = lit ? 1 : 1 - (i / LIFESPAN) * 0.82;
      g.fillStyle = lit ? '#ffe14d' : mine ? '#ffffff' : '#ffb27a';
      if (mine) {
        for (let k = 0; k < 7; k++) {
          g.fillRect(x + k, y + k, 1, 1);
          g.fillRect(x + 6 - k, y + k, 1, 1);
        }
      } else {
        g.fillRect(x + 2, y, 3, 1);
        g.fillRect(x + 2, y + 6, 3, 1);
        g.fillRect(x, y + 2, 1, 3);
        g.fillRect(x + 6, y + 2, 1, 3);
        for (const [dx, dy] of [[1, 1], [5, 1], [1, 5], [5, 5]]) g.fillRect(x + dx, y + dy, 1, 1);
      }
      g.globalAlpha = 1;
    });

    // Me on the left, Cato on the table on the right.
    const mover = turn % 2 === 0 ? 'me' : 'cat';
    const bob = mover === 'me' && !line ? beat % 2 : 0;
    const sprite = me();
    g.drawImage(sprite, 0, 0, sprite.width, sprite.height, 3, 48 - bob, 44, 48);
    // The table hides my lap and holds up the cat.
    g.fillStyle = '#7a3b2e';
    g.fillRect(0, 92, W, 20);
    g.fillStyle = '#93493a';
    g.fillRect(0, 92, W, 2);
    const c = cat(mood);
    g.save();
    g.translate(W - 5, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0, c.width, c.height, 0, 54, 48, 40);
    g.restore();
    if (mood === 'sit_happy') draw(g, cat('heart'), W - 34, 44 - (beat % 2));
  };

  const step = () => {
    beat++;
    if (hold > 0) {
      if (--hold === 0) {
        history = [];
        turn = 0;
        line = null;
        mood = 'sit';
      }
    } else if (beat % 2 === 0) {
      const catMoves = turn % 2 === 1;
      history = play(history, brain.choose(history, 0.08));
      turn++;
      line = winningLine(history);
      mood = catMoves ? 'swat' : 'sit';
      if (line) {
        hold = 5;
        mood = catMoves ? 'sit_happy' : 'sit_blink';
      }
    } else if (!line) mood = 'sit';
    paint();
    painted?.();
  };

  paint();
  painted?.();

  if (!playing || reducedMotion()) return () => {};
  const t = setInterval(step, 520);
  return () => clearInterval(t);
}

const BARS = ['#e9e9ee', '#ffe14d', '#58e6ff', '#45ef83', '#ff5fd2', '#ff4b45', '#2b35ff'];
const STEPS = ['#0a0a0c', '#2c2c33', '#53535d', '#7d7d88', '#a6a6b1', '#d0d0d9', '#ffffff'];

/** The whole card, as broadcast: grid, bars, gray steps, and the game in the middle. */
export function composeTestCard(out: HTMLCanvasElement, game: HTMLCanvasElement) {
  const g = out.getContext('2d')!;
  const { width: w, height: h } = out;
  g.fillStyle = '#1a1fd0';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#f3f4ff';
  const cell = w / 14;
  for (let x = cell / 2; x < w; x += cell) g.fillRect(Math.round(x), 0, 3, h);
  for (let y = ((h / 2) % cell) + 0; y < h; y += cell) g.fillRect(0, Math.round(y), w, 3);
  const bw = (cell * 10) / 7;
  const bx = cell * 2;
  BARS.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(Math.round(bx + i * bw), h * 0.09, Math.ceil(bw), h * 0.26);
  });
  STEPS.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(Math.round(bx + i * bw), h * 0.65, Math.ceil(bw), h * 0.26);
  });
  const r = h * 0.36;
  g.save();
  g.beginPath();
  g.arc(w / 2, h / 2, r + 9, 0, Math.PI * 2);
  g.fillStyle = '#f3f4ff';
  g.fill();
  g.beginPath();
  g.arc(w / 2, h / 2, r, 0, Math.PI * 2);
  g.clip();
  g.imageSmoothingEnabled = false;
  g.drawImage(game, w / 2 - r, h / 2 - r, r * 2, r * 2);
  g.restore();
}

/** What a station shows when it has nothing left to show. */
export function composeBars(out: HTMLCanvasElement) {
  const g = out.getContext('2d')!;
  const { width: w, height: h } = out;
  BARS.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(Math.floor((i * w) / 7), 0, Math.ceil(w / 7) + 1, h);
  });
  STEPS.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(Math.floor((i * w) / 7), h * 0.8, Math.ceil(w / 7) + 1, h * 0.2);
  });
}
