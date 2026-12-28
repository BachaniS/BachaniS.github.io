import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CORE, GOALS, Planner, WEIGHTS, average, catalogPlan, course, forecast, type Goal, type Plan } from '../lib/burnout';
import { RAIN, paintSky, type Zone } from '../lib/sky';
import { useReducedMotion, useSeen } from '../lib/useTuner';

/** Burnout scores in this catalog run from about 50 to 90. Spread them over the weather. */
const gloomOf = (score: number) => Math.min(1, Math.max(0, (score - 52) / 34));
const weatherOf = (score: number, bolt: boolean) => {
  const g = gloomOf(score);
  return bolt ? 'Thunder' : g < 0.2 ? 'Clear' : g < 0.46 ? 'Bright spells' : g < RAIN ? 'Overcast' : g < 0.86 ? 'Rain' : 'Storm';
};
/** Show the catalog’s plan for a moment, then spend this long improving it. */
const HOLD = 1100;
const RUN = 3800;
const semesters = [0, 1, 2, 3];

/** Four semesters as a four-day forecast. The burnout formula makes the weather, and a genetic algorithm plans around it. */
export function Forecast({ active }: { active: boolean }) {
  const reduced = useReducedMotion();
  const [goal, setGoal] = useState<Goal>('AI');
  const [plan, setPlan] = useState<Plan>(() => catalogPlan('AI'));
  const [running, setRunning] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [record, setRecord] = useState<number | null>(null);
  const [byHand, setByHand] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const terms = useRef<HTMLOListElement>(null);
  const run = useRef(0);
  const started = useRef(false);
  const seen = useSeen(terms, active);

  const entries = useMemo(() => forecast(plan), [plan]);
  const mean = average(entries);

  const breed = useCallback((next: Goal) => {
    cancelAnimationFrame(run.current);
    started.current = true;
    const before = catalogPlan(next);
    const planner = new Planner(next, before);
    setGoal(next);
    setPicked(null);
    setByHand(false);
    const done = () => {
      setRunning(false);
      setPlan(planner.best);
      setGeneration(planner.generation);
      setRecord(average(forecast(planner.best)));
    };
    if (reduced) {
      while (planner.generation < Planner.GENERATIONS) planner.step();
      return done();
    }
    setRunning(true);
    setRecord(null);
    setPlan(before);
    setGeneration(0);
    const began = performance.now() + HOLD;
    const tick = (now: number) => {
      // Slowly at first: that's where most of the change is.
      const t = Math.min(1, Math.max(0, (now - began) / RUN));
      while (planner.generation < t * t * Planner.GENERATIONS) planner.step();
      if (t >= 1) return done();
      if (planner.generation) setPlan(planner.best);
      setGeneration(planner.generation);
      run.current = requestAnimationFrame(tick);
    };
    run.current = requestAnimationFrame(tick);
  }, [reduced]);
  useEffect(() => () => cancelAnimationFrame(run.current), []);

  // The first plan makes itself, once the channel has had a moment to arrive.
  useEffect(() => {
    if (!seen || reduced || started.current) return;
    const t = setTimeout(() => breed('AI'), 600);
    return () => clearTimeout(t);
  }, [seen, reduced, breed]);

  const press = (slot: number) => {
    if (picked === null) return setPicked(slot);
    if (picked !== slot) {
      const next = [...plan];
      [next[picked], next[slot]] = [next[slot], next[picked]];
      setPlan(next);
      setByHand(true);
    }
    setPicked(null);
  };

  // The sky eases toward the plan, so it changes like weather and not like a slideshow.
  const target = useRef<{ gloom: number; bolt: boolean }[]>([]);
  const eased = useRef<number[]>([]);
  const paintNow = useRef(() => {});
  useEffect(() => {
    target.current = semesters.map((s) => {
      const both = entries.filter((e) => e.semester === s);
      return { gloom: gloomOf(average(both)), bolt: both.some((e) => e.before) };
    });
    paintNow.current();
  }, [entries]);

  useEffect(() => {
    const el = canvas.current!;
    const g = el.getContext('2d')!;
    let raf = 0;
    let last = 0;
    const paint = (now: number, ease: number) => {
      const box = el.getBoundingClientRect();
      const zones: Zone[] = [...terms.current!.querySelectorAll('.weather')].map((z, i) => {
        const r = z.getBoundingClientRect();
        const to = target.current[i];
        eased.current[i] = (eased.current[i] ?? to.gloom) + (to.gloom - (eased.current[i] ?? to.gloom)) * ease;
        return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height, gloom: eased.current[i], bolt: to.bolt };
      });
      paintSky(g, box.width, box.height, zones, now / 1000);
    };
    const loop = (now: number) => {
      paint(now, 1 - Math.exp(-(now - last) / 260));
      last = now;
      raf = requestAnimationFrame(loop);
    };
    const still = () => paint(0, 1);
    paintNow.current = () => void (raf || still());
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!raf) still();
    });
    ro.observe(el);
    if (active && !reduced) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [active, reduced]);

  const shown = entries[picked ?? entries.reduce((worst, e, i) => (e.score > entries[worst].score ? i : worst), 0)];
  const early = entries.find((e) => e.before);
  const electives = plan.length - CORE.length;
  const fit = entries.filter((e) => e.course.fits.includes(goal) && !CORE.includes(e.course.id)).length;
  const outlook = generation && running
    ? `Generation ${generation} of ${Planner.GENERATIONS}: ${fit} of ${electives} electives fit, burnout ${Math.round(mean)}.`
    : early && !running
      ? `${early.course.name} needs ${course.get(early.before!)!.name} first.`
      : byHand
        ? `Your version: ${mean.toFixed(1)} on average. The algorithm got ${record?.toFixed(1)}.`
        : record !== null
          ? `10,000 plans later: burnout ${Math.round(mean)} on average, down from ${Math.round(average(forecast(catalogPlan(goal))))}.`
          : `Straight down the catalog: burnout ${Math.round(mean)} on average.`;

  return (
    <div className="forecast">
      <canvas ref={canvas} className="sky" aria-hidden="true" />
      <div className="goals" role="group" aria-label="Plan a master’s in">
        <span aria-hidden="true">Plan a master’s in</span>
        {GOALS.map((g) => (
          <button key={g} type="button" className="goal" aria-pressed={g === goal} onClick={() => breed(g)}>{g}</button>
        ))}
      </div>
      <ol className="terms" ref={terms}>
        {semesters.map((s) => {
          const both = entries.map((e, slot) => ({ ...e, slot })).filter((e) => e.semester === s);
          const score = average(both);
          return (
            <li key={s} className="term">
              <div className="weather" aria-hidden="true" />
              <h3><span>Semester {s + 1}</span> <strong>{Math.round(score)}</strong> <span>{weatherOf(score, both.some((e) => e.before))}</span></h3>
              {both.map((e) => (
                <button key={e.slot} type="button" className="pick" aria-pressed={picked === e.slot} disabled={running} onClick={() => press(e.slot)}>
                  <span>{e.course.name}</span> <b>{Math.round(e.score)}</b>
                </button>
              ))}
            </li>
          );
        })}
      </ol>
      <p className="outlook"><span aria-hidden={running}>{outlook}</span> {!running && <small>{picked === null ? 'Pick two courses to swap them.' : 'Now pick the one to swap it with.'}</small>}</p>
      <p className="sr-only" role="status">{running ? 'Planning.' : outlook}</p>
      <dl className="formula" aria-label={`The burnout formula, for ${shown.course.name}`}>
        <div className="formula-name"><dt>my burnout formula</dt><dd>{shown.course.name}</dd></div>
        <div><dt>workload</dt><dd><i>{WEIGHTS.workload} ×</i> {shown.workload.toFixed(2)}</dd></div>
        <div><dt>missing skills</dt><dd><i>+ {WEIGHTS.missing} ×</i> {shown.missing.toFixed(2)}</dd></div>
        <div><dt>stress</dt><dd><i>+ {WEIGHTS.stress} ×</i> {shown.stress.toFixed(2)}</dd></div>
        <div><dt>out of 100</dt><dd><i>→</i> {Math.round(shown.score)}</dd></div>
      </dl>
    </div>
  );
}
