import { useEffect, useRef } from 'react';
import { LIFESPAN, Learner, play, winningLine } from '../lib/ephemeral';
import { cat, draw, me } from '../lib/sprites';
import { reducedMotion } from '../lib/useTuner';

/**
 * The BBC's Test Card F showed a girl and a toy clown at a game of noughts and crosses. This one
 * has me and Cato, and we play Ephemeral: every mark on the board fades and vanishes after six moves.
 */
const W = 112;
const H = 112;

export function TestCard({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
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
    };

    paint();
    if (!active || reducedMotion()) return;
    const t = setInterval(step, 520);
    return () => clearInterval(t);
  }, [active]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Pixel art in the middle of a TV test card: Somesh and an orange cat playing tic-tac-toe on a chalkboard, after the BBC's Test Card F."
    />
  );
}
