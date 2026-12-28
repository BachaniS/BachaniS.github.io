import { useMemo, useState } from 'react';
import { lineup } from '../data/channels';
import { NOW, lanes, programs, skills, type Program } from '../data/guide';
import { tuneTo, useMedia } from '../lib/useTuner';

/** The early years were one long show; the last two were not. Each stretch gets the width it needs. */
const axis: [year: number, at: number][] = [
  [2018.5, 0], [2022, 11], [2024, 23], [2025, 38], [2026, 58], [NOW, 100],
];
const at = (year: number) => {
  for (let i = 1; i < axis.length; i++) {
    const [y1, p1] = axis[i];
    const [y0, p0] = axis[i - 1];
    if (year <= y1) return p0 + ((year - y0) / (y1 - y0)) * (p1 - p0);
  }
  return 100;
};
const ticks = [2018, 2022, 2024, 2025, 2026];
/** Narrower than this and a title can't be read, so short projects round up to a slot. */
const SLOT = 13.5;

function schedule() {
  return lanes.map((lane) => {
    const rows: number[] = [];
    const shows = programs
      .filter((p) => p.lane === lane)
      .sort((a, b) => a.from - b.from)
      .map((p) => {
        const width = Math.max(SLOT, at(p.to) - at(p.from));
        const left = Math.min(at(p.from), 100 - width);
        let row = rows.findIndex((end) => end <= left + 0.01);
        if (row < 0) row = rows.push(0) - 1;
        rows[row] = left + width;
        return { p, left, width, row };
      });
    return { lane, shows, rows: rows.length };
  });
}

function Details({ p }: { p: Program }) {
  const number = lineup.findIndex((c) => c.id === p.channel) + 1;
  return (
    <>
      <p className="when">{p.when}</p>
      <p className="blurb">{p.blurb}</p>
      {p.credit && <p className="credit">{p.credit}</p>}
      <p className="links">
        {p.channel && (
          <button type="button" className="button" onClick={() => tuneTo(p.channel!)}>
            Watch on channel {number}
          </button>
        )}
        {p.link && (
          <a className={p.channel ? 'text-link' : 'button'} href={p.link.href} target="_blank" rel="noreferrer">
            {p.link.label}
          </a>
        )}
      </p>
    </>
  );
}

export function Guide() {
  const wide = useMedia('(min-width: 1000px)');
  const [picked, setPicked] = useState('nafa');
  const grid = useMemo(() => schedule(), []);
  const current = programs.find((p) => p.id === picked)!;

  return (
    <>
      <div className="guide-top">
        <div className="guide-now">
          <h2 className="title">Guide</h2>
          {wide ? (
            <div className="guide-detail" aria-live="polite">
              <h3>{current.title}</h3>
              <Details p={current} />
            </div>
          ) : (
            <p className="blurb">Eight years, everything I’ve made that’s worth showing.</p>
          )}
        </div>
        <dl className="skills">
          {skills.map((s) => (
            <div key={s.group}>
              <dt>{s.group}</dt>
              <dd>{s.items}</dd>
            </div>
          ))}
        </dl>
      </div>

      {wide ? (
        <div className="epg">
          <div className="epg-head" aria-hidden="true">
            <span />
            <div className="epg-years">
              {ticks.map((y) => (
                <span key={y} style={{ left: `${at(Math.max(2018.5, y))}%` }}>{y}</span>
              ))}
              <span className="now">Now</span>
            </div>
          </div>
          {grid.map(({ lane, shows, rows }) => (
            <div className="epg-lane" key={lane} role="group" aria-label={lane}>
              <span className="lane-name">{lane}</span>
              <div className="epg-row" style={{ '--rows': rows } as React.CSSProperties}>
                {shows.map(({ p, left, width, row }) => (
                  <button
                    key={p.id}
                    type="button"
                    className="show"
                    aria-pressed={picked === p.id}
                    onClick={() => setPicked(p.id)}
                    style={{ left: `${left}%`, width: `${width}%`, '--row': row } as React.CSSProperties}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="listing">
          {lanes.map((lane) => (
            <section key={lane}>
              <h3>{lane}</h3>
              {programs
                .filter((p) => p.lane === lane)
                .sort((a, b) => b.from - a.from)
                .map((p) => (
                  <details key={p.id} name="guide">
                    <summary>{p.title}</summary>
                    <Details p={p} />
                  </details>
                ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
