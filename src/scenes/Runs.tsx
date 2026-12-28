import { useMemo, useRef, useState } from 'react';
import runs from '../data/jarvis-runs.json';
import { useMedia } from '../lib/useTuner';

const label: Record<string, string> = {
  'gemma-3-12b': 'Gemma 3 12B',
  'gemma-3-4b': 'Gemma 3 4B',
  'mistral-nemo-instruct-2407': 'Mistral Nemo',
  'mistral-7b-instruct-v0.3': 'Mistral 7B',
  'qwen3-8b': 'Qwen 3 8B',
  'qwen3-4b': 'Qwen 3 4B',
};
const style: Record<string, string> = {
  cot: 'step by step',
  few_shot: 'with examples',
  react_style: 'think, then act',
  zero_shot: 'just the task',
};

const TASKS = runs.tasks.length;

/** Every run of the benchmark: 6 models × 4 ways of prompting × 50 tasks. A lit cell worked. */
export function Runs() {
  const plot = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ row: number; col: number } | null>(null);
  const touch = useMedia('(hover: none)');
  const models = useMemo(() => {
    const seen: { model: string; passed: number; rows: number[] }[] = [];
    runs.rows.forEach((r, i) => {
      let m = seen.find((s) => s.model === r.model);
      if (!m) seen.push((m = { model: r.model, passed: 0, rows: [] }));
      m.passed += r.passed;
      m.rows.push(i);
    });
    return seen;
  }, []);

  const path = (bits: string, want: string) => {
    let d = '';
    for (let i = 0; i < bits.length; i++) if (bits[i] === want) d += `M${i + 0.1} .12h.8v.76h-.8z`;
    return d;
  };

  const move = (e: React.PointerEvent) => {
    const el = (e.target as Element).closest<SVGElement>('[data-row]');
    if (!el) return setAt(null);
    const r = el.getBoundingClientRect();
    setAt({
      row: Number(el.dataset.row),
      col: Math.min(TASKS - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * TASKS))),
    });
  };

  const hit = at && runs.rows[at.row];
  return (
    <div className="runs">
      <p className="runs-head">
        <strong>1,200 runs.</strong> Six local models, four ways of prompting, 50 real tasks. Each lit cell is a task that worked.
      </p>
      <div className="runs-plot" ref={plot} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
        {models.map((m) => (
          <div className="runs-model" key={m.model}>
            <span className="runs-name">{label[m.model]}</span>
            <div className="runs-rows">
              {m.rows.map((i) => (
                <svg key={i} data-row={i} viewBox={`0 0 ${TASKS} 1`} preserveAspectRatio="none" aria-hidden="true">
                  <rect width={TASKS} height="1" fill="transparent" />
                  <path d={path(runs.rows[i].bits, '0')} className="miss" />
                  <path d={path(runs.rows[i].bits, '1')} className="pass" />
                  {at?.row === i && <rect x={at.col} width="1" height="1" className="probe" />}
                </svg>
              ))}
            </div>
            <span className="runs-rate">{Math.round(m.passed / 2)}%</span>
          </div>
        ))}
      </div>
      <p className="runs-read" aria-hidden="true">
        {hit && at ? (
          <>
            <b>{hit.bits[at.col] === '1' ? 'Worked' : 'Failed'}</b> {runs.tasks[at.col]}. {label[hit.model]}, {style[hit.style]}.
          </>
        ) : (
          <>Best pairing: Gemma 3 12B asked to reason step by step, 84%. {touch ? 'Tap' : 'Point at'} any run to see its task.</>
        )}
      </p>
      <table className="sr-only">
        <caption>Tasks completed out of 50, by model and prompting style</caption>
        <thead>
          <tr><th>Model</th><th>Prompting</th><th>Completed</th></tr>
        </thead>
        <tbody>
          {runs.rows.map((r) => (
            <tr key={r.model + r.style}><td>{label[r.model]}</td><td>{style[r.style]}</td><td>{r.passed}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
