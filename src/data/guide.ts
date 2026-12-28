export type Lane = 'Work' | 'School' | 'Apps' | 'AI and data' | 'Web';

export interface Program {
  id: string;
  lane: Lane;
  title: string;
  /** Years as decimals: 2022.33 is the start of May 2022. */
  from: number;
  to: number;
  when: string;
  blurb: string;
  credit?: string;
  channel?: string;
  link?: { label: string; href: string };
}

const m = (year: number, month: number) => year + (month - 1) / 12;
/** The guide was last updated in December 2026; anything still running ends here. */
export const NOW = m(2027, 1);

export const lanes: Lane[] = ['Work', 'School', 'Apps', 'AI and data', 'Web'];

export const programs: Program[] = [
  {
    id: 'cognizant', lane: 'Work', title: 'Apple data, via Cognizant', from: m(2022, 5), to: m(2024, 6),
    when: 'May 2022 to May 2024, Bangalore',
    blurb: 'Software engineer on the data platform. Owned the Finance domain of Apple’s move from Teradata to Snowflake: more than 70 TB and 650 Tableau workbooks and data sources, handed over two months early.',
    channel: 'apple-finance-data',
  },
  {
    id: 'nafa', lane: 'Work', title: 'Not Another Fitness App', from: m(2026, 1), to: NOW,
    when: '2026 to now, Boston',
    blurb: 'Founder and CEO of a two-person company making fitness software people come back to. Two apps on the App Store so far.',
    link: { label: 'notanotherfitnessapp.com', href: 'https://notanotherfitnessapp.com' },
  },
  {
    id: 'galgotias', lane: 'School', title: 'B.Tech, Galgotias', from: m(2018, 8), to: m(2022, 6),
    when: 'August 2018 to May 2022, Noida',
    blurb: 'Galgotias University. Computer science and engineering, specializing in AI and machine learning. GPA 3.65.',
  },
  {
    id: 'northeastern', lane: 'School', title: 'M.S. Computer Science, Northeastern', from: m(2024, 9), to: m(2026, 6),
    when: 'September 2024 to May 2026, Boston',
    blurb: 'Foundations of AI, information retrieval, large language models, MLOps and web development.',
  },
  {
    id: 'respawn', lane: 'Apps', title: 'Respawn', from: m(2026, 1), to: NOW,
    when: 'Started January 2026, on the App Store since October',
    blurb: 'The fitness app that plays like an RPG. Version 3 added a voiced story in twenty chapters.',
    channel: 'respawn',
  },
  {
    id: 'eye-assist', lane: 'Apps', title: 'Eye Assist', from: m(2026, 8), to: m(2026, 9),
    when: 'August 2026, prototype',
    blurb: 'An iPhone aid for blind and low-vision people. It measures distance from your hand or cane tip, not from the phone, and turns it into vibration that builds as you get close. Hand tracking works; the cane tracker still needs a trained model.',
  },
  {
    id: 'cato', lane: 'Apps', title: 'Cato', from: m(2026, 10), to: m(2026, 11),
    when: 'October 2026',
    blurb: 'The cat walking along the bottom of this page.',
    channel: 'cato',
  },
  {
    id: 'adventures', lane: 'Apps', title: 'Respawn Adventures', from: m(2026, 11), to: NOW,
    when: 'On the App Store since November 2026',
    blurb: 'The game that runs on your real training. Version 2, in December, added the maze.',
    channel: 'respawn-adventures',
  },
  {
    id: 'plint', lane: 'Apps', title: 'Plint Scan', from: m(2026, 12), to: NOW,
    when: 'December 2026, coming soon',
    blurb: 'Room scanning and floor plans on iPhone, built for Plint.',
    channel: 'plint-scan',
  },
  {
    id: 'ephemeral', lane: 'AI and data', title: 'Ephemeral', from: m(2025, 3), to: m(2025, 4),
    when: 'March 2025',
    blurb: 'Tic-tac-toe with pieces that vanish, and an agent that learns it from nothing.',
    channel: 'ephemeral',
  },
  {
    id: 'course-search', lane: 'AI and data', title: 'CourseCompass', from: m(2025, 3), to: m(2025, 5),
    when: 'Spring 2025',
    blurb: 'A search engine for Northeastern’s computer science courses. It blends BM25 with PageRank over the prerequisite graph, and scored about 0.70 precision at 10 on 15 hand-labeled queries.',
    credit: 'With Shahana Yasmeen Shaik and Yijun Yan',
    link: { label: 'Source', href: 'https://github.com/BachaniS/IR-project' },
  },
  {
    id: 'schedulease', lane: 'AI and data', title: 'SchedulEase', from: m(2025, 2), to: m(2025, 5),
    when: 'February to April 2025',
    blurb: 'Plans four semesters of courses around a burnout formula I came up with, using a genetic algorithm.',
    credit: 'With Aliya Jordan and Dhruv Gorasiya',
    channel: 'schedulease',
  },
  {
    id: 'jarvis', lane: 'AI and data', title: 'JARVIS', from: m(2025, 9), to: m(2026, 1),
    when: 'Late 2025',
    blurb: 'A voice agent that writes and runs its own automation, benchmarked over 1,200 runs.',
    channel: 'jarvis',
  },
  {
    id: 'shopsense', lane: 'AI and data', title: 'ShopSense', from: m(2025, 12), to: m(2026, 1),
    when: 'December 2025',
    blurb: 'Ask for gym clothes in plain English. It plans several searches, runs them against a vector index of products, and answers only from what it found.',
    link: { label: 'Source', href: 'https://github.com/BachaniS/LLM_shopping' },
  },
  {
    id: 'stimulus', lane: 'AI and data', title: 'Stimulus checks', from: m(2026, 2), to: m(2026, 4),
    when: 'February to March 2026',
    blurb: 'What Americans were buying when each stimulus check landed, from 34 years of Census retail data.',
    channel: 'stimulus-checks',
  },
  {
    id: 'pipeline', lane: 'AI and data', title: 'Respawn ML pipeline', from: m(2026, 2), to: m(2026, 5),
    when: 'Early 2026',
    blurb: 'Trains and checks Respawn’s models. A new one replaces the old only if it passes accuracy, fairness and drift checks.',
    channel: 'respawn',
  },
  {
    id: 'kanbas', lane: 'Web', title: 'Kanbas', from: m(2024, 10), to: m(2025, 1),
    when: 'Fall 2024',
    blurb: 'A working copy of the Canvas learning platform: courses, assignments and quizzes, with separate faculty and student access.',
    link: { label: 'Source', href: 'https://github.com/BachaniS/kanbas-react-web-app' },
  },
  {
    id: 'wordle', lane: 'Web', title: 'Wordle Together', from: m(2026, 10), to: m(2026, 12),
    when: 'October to November 2026',
    blurb: 'Wordle for up to four people, browser to browser.',
    channel: 'wordle-together',
  },
];

export const skills: { group: string; items: string }[] = [
  { group: 'Apps', items: 'Swift, SwiftUI, SpriteKit, ARKit, RoomPlan, React Native, Kotlin' },
  { group: 'Web and APIs', items: 'TypeScript, React, Next.js, Node, Express, FastAPI' },
  { group: 'AI and ML', items: 'Python, scikit-learn, XGBoost, MLflow, Gemini, RAG, LanceDB, on-device inference' },
  { group: 'Data and cloud', items: 'SQL, Snowflake, pandas, statsmodels, R, Airflow, DVC, Google Cloud, Firebase, Docker, Terraform, GitHub Actions' },
];
