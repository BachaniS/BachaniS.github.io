# bachanis.github.io

My portfolio, built as a TV you channel-surf. Scroll, use the arrow keys, or type a channel number.

```bash
npm install
npm run dev      # local preview
npm run build    # type-check and build into dist/
npm run deploy   # build, then publish dist/ to the gh-pages branch
```

## Where things live

| To change | Edit |
|---|---|
| Project copy, links, channel order | `src/data/channels.ts` |
| The guide: timeline, skills | `src/data/guide.ts` |
| Trailers and posters | `public/media/` |
| Résumé | `../resume/generate_resumes.py`, which also writes `public/Somesh_Bachani_Resume.pdf` |
| Name, description, link preview | `index.html`, `public/og.jpg` |

## Parts worth a look

- `src/scenes/television.ts`: the television you scroll into, modelled in code with three.js. There is no model file.
- `src/lib/ephemeral.ts`: tic-tac-toe with vanishing pieces, and the Q-learning agent that trains in the browser.
- `src/lib/burnout.ts`: the burnout formula I came up with for SchedulEase, and the genetic algorithm that plans a master’s around it. `src/lib/sky.ts` turns the scores into weather.
- `src/scenes/Receipts.tsx`: what America was buying when each stimulus check landed. The figures in `src/data/checks.ts` come from my [data-story](https://github.com/BachaniS/data-story) study.
- `src/scenes/Runs.tsx`: all 1,200 runs of the JARVIS benchmark, drawn from the real results.
- `src/components/Cat.tsx`: Cato, the cat. You can pet her, or send her home.
