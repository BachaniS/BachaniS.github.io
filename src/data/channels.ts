export type Tone = 'light' | 'dark';

export interface Clip {
  src: string;
  poster: string;
  label: string;
}

export interface Channel {
  id: string;
  name: string;
  tone: Tone;
  /** What the lower-third says about availability. */
  status: string;
  line: string;
  role: string;
  facts: string[];
  stack: string;
  links: { label: string; href: string }[];
}

const media = (n: string) => `/media/${n}`;
export const clip = (name: string, label: string): Clip => ({
  src: media(`${name}.mp4`),
  poster: media(`${name}.jpg`),
  label,
});

export const contact = {
  email: 'bachani.s@northeastern.edu',
  linkedin: 'https://www.linkedin.com/in/somesh-bachani-803233105',
  github: 'https://github.com/BachaniS',
  resume: '/Somesh_Bachani_Resume.pdf',
};

export const channels = {
  respawn: {
    id: 'respawn',
    name: 'Respawn',
    tone: 'dark',
    status: 'On the App Store',
    line: 'A fitness app that plays like an RPG. Real workouts, meals, sleep and study turn into XP on a character sheet.',
    role: 'Founder and engineer, in a company of two.',
    facts: [
      'Five machine-learning models run on the phone itself, including an hour-by-hour energy forecast.',
      'React Native on iPhone and Android, a second front end in SwiftUI, and an Apple Watch app.',
      'The API on Google Cloud Run handles AI quests, billing and sync, behind about 3,500 automated tests.',
      'Second place at Google Expo, Cambridge.',
    ],
    stack: 'React Native, SwiftUI, Kotlin, Node, Firebase, Gemini, scikit-learn, Terraform',
    links: [
      { label: 'Get it on the App Store', href: 'https://apps.apple.com/us/app/nafa-respawn/id6801480441' },
      { label: 'Website', href: 'https://notanotherfitnessapp.com/respawn/' },
    ],
  },
  adventures: {
    id: 'respawn-adventures',
    name: 'Respawn Adventures',
    tone: 'dark',
    status: 'On the App Store',
    line: 'The game your workouts were for. Train in Respawn and your hero hits harder here; sleep well and they cast more.',
    role: 'Design, engineering and pixel art.',
    facts: [
      '30 hand-made levels, plus a six-wing maze grown from each player’s own seed.',
      'Live co-op for four, over Game Center or phone to phone with no internet.',
      'Every boss is painted by code, not image files.',
      'Swift from top to bottom, with 395 tests on the rules.',
    ],
    stack: 'Swift, SwiftUI, SpriteKit, GameKit, CloudKit, Vision, StoreKit 2',
    links: [
      {
        label: 'Get it on the App Store',
        href: 'https://apps.apple.com/us/app/nafa-respawn-adventures/id6819382138',
      },
      { label: 'Website', href: 'https://notanotherfitnessapp.com/adventures/' },
    ],
  },
  plint: {
    id: 'plint-scan',
    name: 'Plint Scan',
    tone: 'light',
    status: 'Coming soon to the App Store',
    line: 'Walk around a room with an iPhone Pro. Get back a 3D model and a measured floor plan.',
    role: 'iPhone app, built for Plint.',
    facts: [
      'Scans room by room with LiDAR, then merges them into one home, over as many floors as it has.',
      'A plan editor where changing one wall stretches the walls it meets, so rooms stay closed.',
      'Exports the 3D model, the floor plan, and photos that know where the camera stood.',
      'Sends a plan to Plint’s website after one QR code. No sign-in.',
    ],
    stack: 'Swift, SwiftUI, RoomPlan, ARKit, SceneKit',
    links: [{ label: 'plint.space', href: 'https://plint.space' }],
  },
  migration: {
    id: 'apple-finance-data',
    name: 'The big move',
    tone: 'dark',
    status: 'May 2022 to May 2024',
    line: 'Two years moving Apple’s finance data from Teradata to Snowflake, as a software engineer at Cognizant.',
    role: 'Owned the Finance domain.',
    facts: [
      'Rewrote the SQL that automation couldn’t: joins, aggregations, null handling, edge cases.',
      'Reconciled counts, totals and samples, then traced every mismatch to its cause.',
      'Handed over two months early.',
    ],
    stack: 'Snowflake, Teradata, SQL, Python, Tableau',
    links: [],
  },
  stimulus: {
    id: 'stimulus-checks',
    name: 'Stimulus checks',
    tone: 'light',
    status: 'Data study, 2026',
    line: 'Three checks went out during the pandemic. What was America buying when each one landed?',
    role: 'All of it. It began as a class assignment.',
    facts: [
      'Census retail sales for every month since 1992, seasonally adjusted so a check doesn’t get the credit for Christmas.',
      'Clustering found four pandemic stories: crashed, carried on, bounced back, took off.',
      'Does a bigger check mean more spending? Six rounds since 2001 can’t settle it. Leave out the third COVID check and the answer reverses.',
    ],
    stack: 'Python, R, pandas, statsmodels, scikit-learn, Streamlit',
    links: [{ label: 'Source and data', href: 'https://github.com/BachaniS/data-story' }],
  },
  ephemeral: {
    id: 'ephemeral',
    name: 'Ephemeral',
    tone: 'light',
    status: 'Play it here',
    line: 'Tic-tac-toe where every piece vanishes six moves after it lands. The agent learns by playing itself.',
    role: 'Reinforcement learning project, first written in Python and rebuilt here to run in your browser.',
    facts: [],
    stack: 'Q-learning, Python, Gym, Pygame',
    links: [{ label: 'Python source', href: 'https://github.com/BachaniS/ephemeral_tictactoe_RL' }],
  },
  schedulease: {
    id: 'schedulease',
    name: 'SchedulEase',
    tone: 'dark',
    status: 'Foundations of AI, team of three',
    line: 'A course planner that forecasts burnout. I came up with the formula and built the first version.',
    role: 'Burnout formula, genetic algorithm and first version. Aliya Jordan and Dhruv Gorasiya turned it into a web app.',
    facts: [
      'The formula weighs a course’s workload, the skills you’re missing for it, and how tough the grading is.',
      'What you learn one semester makes the next one lighter, so the order matters.',
      'A genetic algorithm breeds 50 plans for 200 generations. Here it runs live, in your browser.',
    ],
    stack: 'Python, pandas, FastAPI, Next.js, MongoDB',
    links: [
      { label: 'Source', href: 'https://github.com/BachaniS/FAI-project' },
      { label: 'My first version', href: 'https://github.com/BachaniS/FAI-project/tree/Somesh' },
    ],
  },
  jarvis: {
    id: 'jarvis',
    name: 'JARVIS',
    tone: 'dark',
    status: 'Research project',
    line: 'Say what you want done. A language model on your own computer writes the code, then runs it.',
    role: 'Built the agent and the benchmark.',
    facts: [],
    stack: 'Python, LangChain, Selenium, LM Studio, speech recognition',
    links: [{ label: 'Source and data', href: 'https://github.com/BachaniS/llm_jarvis' }],
  },
  wordle: {
    id: 'wordle-together',
    name: 'Wordle Together',
    tone: 'dark',
    status: 'Web game',
    line: 'Wordle for two to four people at once. Share a board, race, or pick the word your friend has to guess.',
    role: 'Design and engineering.',
    facts: [
      'Browsers talk straight to each other over WebRTC. There is no game server and no database.',
      'Whoever opens the room is the referee: their browser checks guesses and keeps the secrets.',
      'Drop out and you get your seat back.',
    ],
    stack: 'React, Vite, WebRTC, PeerJS',
    links: [{ label: 'Source', href: 'https://github.com/BachaniS/Wordle' }],
  },
  cato: {
    id: 'cato',
    name: 'Cato',
    tone: 'light',
    status: 'Android, not released',
    line: 'A pixel cat that lives on your phone and won’t stay in her app. She walks over other apps and sits on the keyboard while you type.',
    role: 'Everything, including the meows.',
    facts: [
      'Give her a photo of your cat and she copies the coat: color, stripes, patches, eyes.',
      'Record your cat and Cato finds the meow, or loops the purr.',
      'Sprites and sounds are generated by scripts. The whole app is about half a megabyte.',
    ],
    stack: 'Kotlin, Android, Python',
    links: [],
  },
} satisfies Record<string, Channel>;

/** Tuning order. The guide and the sign-off sit after the last channel. */
export const lineup: { id: string; name: string; tone: Tone }[] = [
  { id: 'top', name: 'Somesh Bachani', tone: 'dark' },
  ...Object.values(channels).map(({ id, name, tone }) => ({ id, name, tone: tone as Tone })),
  { id: 'guide', name: 'Guide', tone: 'dark' },
  { id: 'contact', name: 'Sign-off', tone: 'dark' },
];
