import list from '../data/courses.json' with { type: 'json' };

/** SchedulEase’s burnout formula and planner. The course figures are the project’s own (FAI-project/subject_analysis.csv). */
export interface Course {
  id: string;
  name: string;
  hours: number;
  /** How many, hours for each, share of the grade, average mark. */
  assignments: number[];
  /** Share of the grade, average mark. */
  project: number[];
  /** How many, share of the grade, average mark. */
  exams: number[];
  needs: string[];
  teaches: string[];
  fits: string[];
  after?: string;
}

export const courses: Course[] = list;
export const course = new Map(courses.map((c) => [c.id, c]));

export const SEMESTERS = 4;
export const PER_SEMESTER = 2;
const SLOTS = SEMESTERS * PER_SEMESTER;
export const CORE = ['CS5010', 'CS5800'];
export const GOALS = ['AI', 'Data', 'Apps', 'Systems', 'Games'] as const;
export type Goal = (typeof GOALS)[number];

/** How well a skill is known, from 0 to 1. This student arrives with some Python and calculus. */
export type Skills = Record<string, number>;
export const START: Skills = { Python: 2 / 3, Programming: 2 / 3, Calculus: 2 / 3, 'Linear algebra': 1 / 3 };
/** Finishing a course moves you one level up, of three, in everything it teaches. */
const LEVEL = 1 / 3;

const effort = (c: Course) => ({
  assignments: c.assignments[0] * c.assignments[1] * c.assignments[2],
  project: (100 - c.project[1]) * c.project[0],
  exams: c.exams[0] * (100 - c.exams[2]) * c.exams[1],
});
const most = (of: (c: Course) => number) => Math.max(1, ...courses.map(of));
const MAX = {
  hours: most((c) => c.hours),
  assignments: most((c) => effort(c).assignments),
  project: most((c) => effort(c).project),
  exams: most((c) => effort(c).exams),
};

/** W′ = ln(1 + H/Hmax) + A/Amax + P/Pmax + E/Emax */
export function workload(c: Course) {
  const e = effort(c);
  return Math.log(1 + c.hours / MAX.hours) + e.assignments / MAX.assignments + e.project / MAX.project + e.exams / MAX.exams;
}

/** M′: the average gap between what the course expects and what you know. */
export function missingSkills(c: Course, skills: Skills) {
  if (!c.needs.length) return 0;
  return c.needs.reduce((sum, s) => sum + 1 - (skills[s] ?? 0), 0) / c.needs.length;
}

/** S′: how far marks fall short of full, squared, weighted by what each part is worth. */
export function stress(c: Course) {
  const parts = [[c.assignments[3], c.assignments[2]], [c.exams[2], c.exams[1]], [c.project[1], c.project[0]]];
  const total = parts.reduce((sum, [, weight]) => sum + weight, 0);
  return total ? parts.reduce((sum, [mark, weight]) => sum + ((100 - mark) / 100) ** 2 * weight, 0) / total : 0;
}

export const WEIGHTS = { workload: 0.4, missing: 0.3, stress: 0.3 };
const fixed = new Map(courses.map((c) => [c.id, { workload: workload(c), stress: stress(c) }]));

/** The formula, on a scale of 0 to 100. */
export function burnout(c: Course, skills: Skills) {
  const { workload: w, stress: s } = fixed.get(c.id)!;
  const m = missingSkills(c, skills);
  const sum = WEIGHTS.workload * w + WEIGHTS.missing * m + WEIGHTS.stress * s;
  return { workload: w, missing: m, stress: s, score: 100 / (1 + Math.exp(-4 * (sum - 0.5))) };
}

export type Plan = string[];
export interface Entry extends ReturnType<typeof burnout> {
  course: Course;
  semester: number;
  /** The course that should have come first, if it hasn’t been taken by then. */
  before?: string;
}

/** Work through a plan in order. What you learn one semester counts from the next. */
export function forecast(plan: Plan): Entry[] {
  const skills = { ...START };
  const taken = new Set<string>();
  const out: Entry[] = [];
  for (let semester = 0; semester < SEMESTERS; semester++) {
    const now = plan.slice(semester * PER_SEMESTER, (semester + 1) * PER_SEMESTER).map((id) => course.get(id)!);
    for (const c of now) out.push({ course: c, semester, ...burnout(c, skills), before: c.after && !taken.has(c.after) ? c.after : undefined });
    for (const c of now) {
      taken.add(c.id);
      for (const s of c.teaches) skills[s] = Math.min(1, (skills[s] ?? 0) + LEVEL);
    }
  }
  return out;
}

export const average = (entries: Entry[]) => entries.reduce((sum, e) => sum + e.score, 0) / entries.length;

/** Higher is better: courses that suit the goal, less burnout, nothing out of order, both core courses in. */
function fitness(plan: Plan, goal: Goal) {
  let total = 0;
  for (const e of forecast(plan)) total += (e.course.fits.includes(goal) ? 1 : 0) - e.score / 100 - (e.before ? 10 : 0);
  return total - CORE.filter((c) => !plan.includes(c)).length * 50;
}

const any = <T>(from: readonly T[]) => from[Math.floor(Math.random() * from.length)];

/** Fill a plan up to eight different courses. */
function fill(plan: Plan): Plan {
  const next = [...new Set(plan)].slice(0, SLOTS);
  while (next.length < SLOTS) {
    const c = any(courses).id;
    if (!next.includes(c)) next.push(c);
  }
  return next;
}

const randomPlan = () => fill([]);

/** The obvious plan: both core courses and the first six that suit the goal, straight down the catalog. */
export function catalogPlan(goal: Goal): Plan {
  const suits = courses.filter((c) => c.fits.includes(goal) && !CORE.includes(c.id)).slice(0, SLOTS - CORE.length);
  return [...CORE, ...suits.map((c) => c.id)].sort((a, b) => Number(a.slice(2)) - Number(b.slice(2)));
}

/** The genetic algorithm: 50 plans, 200 generations. The best one always survives; the rest are bred from winners of three-way contests. */
export class Planner {
  static readonly SIZE = 50;
  static readonly GENERATIONS = 200;
  private static readonly MUTATION = 0.2;
  generation = 0;
  best: Plan;
  private goal: Goal;
  private pool: { plan: Plan; fit: number }[];

  constructor(goal: Goal, seed: Plan) {
    this.goal = goal;
    this.pool = [seed, ...Array.from({ length: Planner.SIZE - 1 }, randomPlan)].map((plan) => this.rate(plan));
    this.best = this.top().plan;
  }

  private rate = (plan: Plan) => ({ plan, fit: fitness(plan, this.goal) });
  private top = () => this.pool.reduce((a, b) => (b.fit > a.fit ? b : a));
  private parent = () => [any(this.pool), any(this.pool), any(this.pool)].reduce((a, b) => (b.fit > a.fit ? b : a)).plan;

  step() {
    const next = [this.top()];
    while (next.length < Planner.SIZE) {
      const cut = 1 + Math.floor(Math.random() * (SLOTS - 1));
      const child = fill([...this.parent().slice(0, cut), ...this.parent()]);
      if (Math.random() < Planner.MUTATION) {
        const i = Math.floor(Math.random() * SLOTS);
        const swap = any(courses).id;
        const j = child.indexOf(swap);
        // A course already in the plan trades places; a new one takes the slot.
        if (j >= 0) child[j] = child[i];
        child[i] = swap;
      }
      next.push(this.rate(child));
    }
    this.pool = next;
    this.generation++;
    this.best = this.top().plan;
  }
}
