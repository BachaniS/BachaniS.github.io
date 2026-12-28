/**
 * Ephemeral tic-tac-toe, ported from the Python project.
 *
 * Every piece vanishes six moves after it lands, so there are never more than six on the board
 * and no game is ever a draw by filling up. Because pieces die in the order they were placed, the
 * whole state is just the last six squares played, newest first. Seen that way both players share
 * one table: "the player to move" is always the same point of view.
 */
export const LIFESPAN = 6;

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

/** Squares played, newest first, at most six long. history[0] belongs to whoever just moved. */
export type History = readonly number[];

export function play(history: History, square: number): number[] {
  return [square, ...history].slice(0, LIFESPAN);
}

export function legal(history: History): number[] {
  const out: number[] = [];
  for (let i = 0; i < 9; i++) if (!history.includes(i)) out.push(i);
  return out;
}

/** The winning line of whoever just moved, if there is one. */
export function winningLine(history: History): number[] | null {
  const mine = history.filter((_, i) => i % 2 === 0);
  if (mine.length < 3) return null;
  return LINES.find((l) => l.every((s) => mine.includes(s))) ?? null;
}

const key = (h: History) => {
  let k = 1;
  for (let i = 0; i < h.length; i++) k = k * 10 + h[i];
  return k;
};

export class Learner {
  private q = new Map<number, Float32Array>();
  games = 0;

  private row(h: History) {
    const k = key(h);
    let r = this.q.get(k);
    if (!r) this.q.set(k, (r = new Float32Array(9)));
    return r;
  }

  get positions() {
    return this.q.size;
  }

  choose(h: History, explore = 0): number {
    const moves = legal(h);
    if (Math.random() < explore) return moves[(Math.random() * moves.length) | 0];
    const r = this.row(h);
    let best = -Infinity;
    let pick: number[] = [];
    for (const m of moves) {
      if (r[m] > best + 1e-6) {
        best = r[m];
        pick = [m];
      } else if (Math.abs(r[m] - best) <= 1e-6) pick.push(m);
    }
    return pick[(Math.random() * pick.length) | 0];
  }

  /** Self-play Q-learning. The next position belongs to the opponent, so its value counts against us. */
  train(games: number, alpha = 0.35, gamma = 0.92, explore = 0.35) {
    for (let g = 0; g < games; g++) {
      let h: number[] = [];
      for (let step = 0; step < 24; step++) {
        const a = this.choose(h, explore);
        const next = play(h, a);
        const won = winningLine(next) !== null;
        let target = 1;
        if (!won) {
          const r = this.row(next);
          let best = -Infinity;
          for (const m of legal(next)) if (r[m] > best) best = r[m];
          target = -gamma * best;
        }
        const row = this.row(h);
        row[a] += alpha * (target - row[a]);
        if (won) break;
        h = next;
      }
      this.games++;
    }
  }
}
