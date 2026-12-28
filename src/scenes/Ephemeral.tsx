import { useCallback, useEffect, useRef, useState } from 'react';
import { LIFESPAN, Learner, play, winningLine } from '../lib/ephemeral';

type Result = 'you' | 'agent' | null;

const names = ['top left', 'top', 'top right', 'left', 'center', 'right', 'bottom left', 'bottom', 'bottom right'];
const drills = [1000, 20000, 100000];

const verdict = (games: number) => {
  if (games === 0) return 'It has never played. Go easy.';
  if (games < 5000) return 'It has seen a win or two. Still guessing.';
  if (games < 60000) return 'It blocks now. Watch what’s about to vanish.';
  return 'It doesn’t lose much anymore.';
};

/** You are X and move first. The agent starts out knowing nothing. */
export function Ephemeral() {
  const agent = useRef<Learner>(null);
  agent.current ??= new Learner();
  const [history, setHistory] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState({ you: 0, agent: 0 });
  const [games, setGames] = useState(0);
  const [training, setTraining] = useState(0);
  const stopped = useRef(false);

  useEffect(() => {
    stopped.current = false;
    return () => void (stopped.current = true);
  }, []);

  const line = winningLine(history);
  const result: Result = line ? ((moves - 1) % 2 === 0 ? 'you' : 'agent') : null;
  const yourTurn = moves % 2 === 0 && !result;

  const place = useCallback((square: number) => {
    setHistory((h) => play(h, square));
    setMoves((n) => n + 1);
  }, []);

  useEffect(() => {
    if (result) setScore((s) => ({ ...s, [result]: s[result] + 1 }));
  }, [result]);

  useEffect(() => {
    if (yourTurn || result || training) return;
    const t = setTimeout(() => place(agent.current!.choose(history)), 420);
    return () => clearTimeout(t);
  }, [yourTurn, result, history, place, training]);

  const reset = () => {
    setHistory([]);
    setMoves(0);
  };

  const train = (n: number) => {
    reset();
    setTraining(n);
    let left = n;
    // About 60 slices, whatever the size, so the counter is watchable and the page never stalls.
    const slice = Math.ceil(n / 60);
    const run = () => {
      if (stopped.current) return;
      agent.current!.train(Math.min(slice, left));
      left -= slice;
      setGames(agent.current!.games);
      if (left > 0) requestAnimationFrame(run);
      else setTraining(0);
    };
    requestAnimationFrame(run);
  };

  const say = training
    ? 'Playing itself…'
    : result === 'you'
      ? 'You win.'
      : result === 'agent'
        ? 'It wins.'
        : yourTurn
          ? 'Your move.'
          : 'Thinking.';

  return (
    <div className="arena">
      <div className="board" role="group" aria-label="Ephemeral tic-tac-toe board. You are X.">
        {names.map((name, sq) => {
          const age = history.indexOf(sq);
          const taken = age >= 0;
          const mark = taken ? ((moves - 1 - age) % 2 === 0 ? 'X' : 'O') : '';
          const left = LIFESPAN - age;
          return (
            <button
              key={sq}
              type="button"
              className="cell"
              data-mark={mark}
              data-win={line?.includes(sq) || undefined}
              data-dying={(taken && left === 1 && !result) || undefined}
              style={taken && !line?.includes(sq) ? { '--life': left / LIFESPAN } as React.CSSProperties : undefined}
              disabled={taken || !yourTurn || training > 0}
              onClick={() => place(sq)}
              aria-label={taken ? `${name}: ${mark}, vanishes in ${left} ${left === 1 ? 'move' : 'moves'}` : `${name}: empty`}
            >
              {mark === 'X' && <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" /></svg>}
              {mark === 'O' && <svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="3.2" /></svg>}
            </button>
          );
        })}
      </div>

      <div className="coach">
        <p className="say" role="status">{say}</p>
        <p className="tally">
          You {score.you}, agent {score.agent}
          <button type="button" className="text-link" onClick={reset} disabled={history.length === 0 || training > 0}>
            {result ? 'Play again' : 'Start over'}
          </button>
        </p>
        <p className="games">
          <strong>{games.toLocaleString('en-US')}</strong> practice games
        </p>
        <p className="verdict">{verdict(games)}</p>
        <div className="drills" role="group" aria-label="Train the agent">
          {drills.map((n) => (
            <button key={n} type="button" className="button" onClick={() => train(n)} disabled={training > 0}>
              Train {n.toLocaleString('en-US')}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
