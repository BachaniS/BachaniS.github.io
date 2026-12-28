import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Cat } from './components/Cat';
import { Guide } from './components/Guide';
import { Info } from './components/Info';
import { Screen } from './components/Screen';
import { Static } from './components/Static';
import { channels, clip, contact, lineup } from './data/channels';
import { tuneTo, useChannelUrl, useCurrentChannel, useMedia } from './lib/useTuner';
import { Ephemeral } from './scenes/Ephemeral';
import { Migration } from './scenes/Migration';
import { Runs } from './scenes/Runs';
import { TestCard } from './scenes/TestCard';

const trailers = {
  respawn: clip('respawn', 'the Respawn trailer'),
  respawnTall: clip('respawn-vertical', 'the Respawn trailer'),
  plint: clip('plint', 'the Plint Scan trailer'),
  plintTall: clip('plint-vertical', 'the Plint Scan trailer'),
  wordle: clip('wordle', 'the Wordle Together trailer'),
  cato: clip('cato', 'the Cato trailer'),
};
const triptych = [
  clip('adventures-leg-day', 'the Leg Day trailer'),
  clip('adventures-get-up', 'the Get Up trailer'),
  clip('adventures-thousand-walls', 'the Thousand Walls trailer'),
];

function Section({ id, name, className = '', children }: { id: string; name: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} tabIndex={-1} aria-label={name} className={`channel ch-${id} ${className}`}>
      {children}
    </section>
  );
}

export default function App() {
  const current = useCurrentChannel();
  useChannelUrl(current);
  const [sound, setSound] = useState(false);
  const [catHome, setCatHome] = useState(() => localStorage.getItem('cato') === 'home');
  const [reel, setReel] = useState(0);
  const phone = useMedia('(max-width: 720px)');
  const typed = useRef('');

  const here = lineup[current];
  const on = (id: string) => here.id === id;
  const near = (id: string) => Math.abs(lineup.findIndex((c) => c.id === id) - current) <= 1;
  const screen = (id: string) => ({ active: on(id), near: near(id), sound });

  // Links from the old site, and links straight to a channel.
  useEffect(() => {
    const hash = window.location.hash;
    const old: Record<string, string> = {
      '#/projects': 'guide', '#/skills': 'guide', '#/education': 'guide',
      '#/work-experience': 'apple-finance-data', '#/contact-me': 'contact',
    };
    const id = old[hash] ?? hash.slice(1);
    if (id && lineup.some((c) => c.id === id)) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    document.documentElement.dataset.tone = here.tone;
  }, [here.tone]);

  // It's a TV, so it has a remote: arrows change channel, numbers tune, G opens the guide, M mutes.
  useEffect(() => {
    let timer = 0;
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select')) return;
      const go = (i: number) => {
        e.preventDefault();
        tuneTo(lineup[Math.min(lineup.length - 1, Math.max(0, i))].id);
      };
      // On a short window a channel can run past the fold. Let the keys scroll it before changing.
      const r = document.getElementById(lineup[current].id)!.getBoundingClientRect();
      const more = { down: r.bottom > window.innerHeight + 40, up: r.top < -40 };
      if ((e.key === 'ArrowDown' || e.key === 'PageDown') && !more.down) go(current + 1);
      else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && !more.up) go(current - 1);
      else if (e.key.toLowerCase() === 'g') go(lineup.findIndex((c) => c.id === 'guide'));
      else if (e.key.toLowerCase() === 'm') setSound((s) => !s);
      else if (/^\d$/.test(e.key)) {
        typed.current += e.key;
        clearTimeout(timer);
        const tune = () => {
          const n = Number(typed.current);
          typed.current = '';
          if (n >= 1 && n <= lineup.length) tuneTo(lineup[n - 1].id);
        };
        // "1" might be the start of "10", so wait a moment for a second digit.
        if (typed.current.length > 1 || Number(typed.current) * 10 > lineup.length) tune();
        else timer = window.setTimeout(tune, 600);
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      clearTimeout(timer);
    };
  }, [current]);

  const sendCat = (home: boolean) => {
    setCatHome(home);
    localStorage.setItem('cato', home ? 'home' : 'out');
  };

  return (
    <>
      <a className="skip" href="#guide">Skip to the guide</a>
      <header className="bar">
        <button type="button" className="mark" onClick={() => tuneTo('top')}>Somesh Bachani</button>
        <nav aria-label="Main">
          <button type="button" onClick={() => tuneTo('guide')}>Guide</button>
          <a href={contact.resume} target="_blank" rel="noreferrer">Résumé</a>
          <button type="button" onClick={() => tuneTo('contact')}>Contact</button>
          <button type="button" className="sound" aria-pressed={sound} onClick={() => setSound((s) => !s)}>
            Sound {sound ? 'on' : 'off'}
          </button>
        </nav>
      </header>

      <nav className="tuner" aria-label="Channels" style={{ '--at': current } as React.CSSProperties}>
        <ol>
          {lineup.map((c, i) => (
            <li key={c.id}>
              <button type="button" aria-current={i === current || undefined} onClick={() => tuneTo(c.id)}>
                <span className="n">{i + 1}</span>
                <span className="name">{c.name}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <p className="osd" key={here.id} aria-hidden="true">CH {String(current + 1).padStart(2, '0')}</p>

      <main>
        <Section id="top" name="Somesh Bachani">
          <div className="ident">
            <h1>Somesh Bachani</h1>
            <p className="line">I design, build and ship apps. Two are on the App Store and a third is on its way.</p>
            <p className="links">
              <button type="button" className="button" onClick={() => tuneTo('respawn')}>Start watching</button>
              <a className="text-link" href={contact.resume} target="_blank" rel="noreferrer">Résumé (PDF)</a>
            </p>
            <p className="hint">{phone ? 'Scroll to change the channel.' : 'Scroll or press the down arrow to change the channel. G opens the guide.'}</p>
          </div>
          <div className="card">
            <div className="bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="disc"><TestCard active={on('top')} /></div>
            <div className="steps" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
          </div>
        </Section>

        <Section id="respawn" name="Respawn">
          <Info channel={channels.respawn} />
          <Screen clip={phone ? trailers.respawnTall : trailers.respawn} shape={phone ? 'tall' : 'wide'} {...screen('respawn')} />
        </Section>

        <Section id="respawn-adventures" name="Respawn Adventures">
          <Info channel={channels.adventures} />
          <div className="triptych" data-reel={reel}>
            {triptych.map((c, i) => (
              <div key={c.src} className="reel" data-on={i === reel || undefined}>
                <Screen clip={c} shape="tall" near={near('respawn-adventures') && i === reel} active={on('respawn-adventures') && i === reel} sound={sound} />
                {i !== reel && (
                  <button type="button" className="swap" onClick={() => setReel(i)} aria-label={`Switch to ${c.label}`} />
                )}
              </div>
            ))}
          </div>
        </Section>

        <Section id="plint-scan" name="Plint Scan">
          <Info channel={{ ...channels.plint }} />
          <Screen clip={phone ? trailers.plintTall : trailers.plint} shape={phone ? 'tall' : 'wide'} {...screen('plint-scan')} />
        </Section>

        <Section id="apple-finance-data" name="The big move">
          <Info channel={channels.migration} />
          <Migration active={on('apple-finance-data')} />
        </Section>

        <Section id="ephemeral" name="Ephemeral">
          <Info channel={channels.ephemeral} />
          <Ephemeral />
        </Section>

        <Section id="jarvis" name="JARVIS">
          <Info channel={channels.jarvis} />
          <Runs />
        </Section>

        <Section id="wordle-together" name="Wordle Together">
          <Info channel={channels.wordle} />
          <Screen clip={trailers.wordle} shape="wide" {...screen('wordle-together')} />
        </Section>

        <Section id="cato" name="Cato">
          <Info channel={channels.cato}>
            <p className="cat-note">
              {catHome ? 'She’s asleep at home.' : 'That’s her at the bottom of the page. Pet her.'}{' '}
              <button type="button" className="text-link" onClick={() => sendCat(!catHome)}>
                {catHome ? 'Let her out' : 'Send her home'}
              </button>
            </p>
          </Info>
          <Screen clip={trailers.cato} shape="wide" {...screen('cato')} />
        </Section>

        <Section id="guide" name="Guide">
          <Guide />
        </Section>

        <Section id="contact" name="Contact">
          <div className="signoff">
            <h2 className="title">That’s all for tonight.</h2>
            <p className="line">If you’re hiring, or you have an app that needs building, write to me.</p>
            <a className="mail" href={`mailto:${contact.email}`}>{contact.email}</a>
            <p className="links">
              <a className="text-link" href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a className="text-link" href={contact.github} target="_blank" rel="noreferrer">GitHub</a>
              <a className="text-link" href={contact.resume} target="_blank" rel="noreferrer">Résumé (PDF)</a>
            </p>
          </div>
          <div className="bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
        </Section>
      </main>

      <Static />
      {/* On channel 1 she's busy playing. There is only ever one Cato. */}
      <Cat out={current > 0 && !catHome} sound={sound} />
    </>
  );
}
