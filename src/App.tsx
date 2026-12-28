import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Cat } from './components/Cat';
import { Guide } from './components/Guide';
import { Info } from './components/Info';
import { Screen } from './components/Screen';
import { Static } from './components/Static';
import { channels, clip, contact, lineup } from './data/channels';
import { has3d } from './lib/has3d';
import { isGliding, tuneTo, useChannelUrl, useCurrentChannel, useMedia } from './lib/useTuner';
import { Ephemeral } from './scenes/Ephemeral';
import { Forecast } from './scenes/Forecast';
import { Migration } from './scenes/Migration';
import { Receipts } from './scenes/Receipts';
import { Runs } from './scenes/Runs';
import { TestCard } from './scenes/TestCard';
import { TvSet } from './scenes/TvSet';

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

/** The weight comes off as you read it. */
const easing = Array.from('SchedulEase', (letter, i) => <span key={i} aria-hidden="true" style={{ fontWeight: 900 - i * 72 }}>{letter}</span>);

/** What Cato has to say about each channel. */
const says: Record<string, string> = {
  respawn: 'I don’t do push-ups.',
  'respawn-adventures': 'I could take that dragon.',
  'plint-scan': 'It measured every wall and missed my bed.',
  'apple-finance-data': 'Seventy terabytes. I supervised.',
  'stimulus-checks': 'I spent mine on tuna.',
  ephemeral: 'Train it first. Then lose to it.',
  schedulease: 'I sleep sixteen hours. No burnout.',
  jarvis: 'I ignore 38% of commands too.',
  'wordle-together': 'Five letters? MEOWS.',
  cato: 'This one’s about me.',
  guide: 'I’m the one under Apps.',
};

function Section({ id, name, className = '', children }: { id: string; name: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} tabIndex={-1} aria-label={name} className={`channel ch-${id} ${className}`}>
      {children}
    </section>
  );
}

export default function App() {
  const { current, overhead, under } = useCurrentChannel();
  useChannelUrl(current);
  const [sound, setSound] = useState(false);
  const [catHome, setCatHome] = useState(() => localStorage.getItem('cato') === 'home');
  const [reel, setReel] = useState(0);
  const [tv, setTv] = useState(has3d);
  const [arrived, setArrived] = useState(false);
  const [inside, setInside] = useState(false);
  const [power, setPower] = useState(true);
  const [pets, setPets] = useState(0);
  const phone = useMedia('(max-width: 720px)');
  const touch = useMedia('(hover: none)');
  const typed = useRef('');

  const here = lineup[current];
  const on = (id: string) => here.id === id;
  const near = (id: string) => Math.abs(lineup.findIndex((c) => c.id === id) - current) <= 1;
  // On a slow connection the set comes first. The trailers wait for it, unless the visitor has already moved on.
  const wait = tv && !arrived && current === 0;
  const screen = (id: string) => ({ active: on(id), near: near(id), wait, sound });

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

  // Out in the room, as opposed to inside the picture. It's bright there, so the lettering has to change sides.
  const inRoom = (id: string) => tv && ((id === 'top' && !inside) || id === 'contact');
  const toneOf = ({ id, tone }: (typeof lineup)[number]) => (inRoom(id) && power ? 'light' : tone);
  const tone = toneOf(here);
  useEffect(() => {
    document.documentElement.dataset.tone = tone;
  }, [tone]);

  // A phone's address bar, and whatever shows when you pull past either end of the page, match the channel.
  useEffect(() => {
    const color = here.id === 'top' && inside ? '#1a1fd0' : getComputedStyle(document.getElementById(here.id)!).getPropertyValue('--bg').trim();
    document.documentElement.style.backgroundColor = color;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [here.id, inside, power, tv]);

  // Cato walks along the top of the caption bar where there is one, and along the floor where there isn't.
  useEffect(() => {
    const perch = () => {
      const s = document.getElementById(here.id)!;
      const bar = s.classList.contains('full') && window.innerWidth > 1000 ? s.querySelector<HTMLElement>('.info') : null;
      document.documentElement.style.setProperty('--perch', `${bar ? bar.offsetHeight + 36 : 0}px`);
    };
    perch();
    window.addEventListener('resize', perch);
    return () => window.removeEventListener('resize', perch);
  }, [here.id]);

  const meow = () => {
    setPets((n) => n + 1);
    if (!sound) return;
    const a = new Audio('/media/cato-trill.m4a');
    a.volume = 0.5;
    a.play().catch(() => {});
  };

  // It's a TV, so it has a remote: arrows change channel, numbers tune, G opens the guide, M mutes.
  useEffect(() => {
    let timer = 0;
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select')) return;
      const go = (i: number) => {
        e.preventDefault();
        // Holding the key down shouldn't restart the move into the picture.
        if (e.repeat && isGliding()) return;
        tuneTo(lineup[Math.min(lineup.length - 1, Math.max(0, i))].id);
      };
      // On a short window a channel can run past the fold. Let the keys scroll it before changing.
      const r = document.getElementById(lineup[current].id)!.getBoundingClientRect();
      // Channel 1 is tall on purpose: changing channel from there is the move into the picture.
      const more = { down: current > 0 && r.bottom > window.innerHeight + 40, up: r.top < -40 };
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
      <header className="bar" style={{ backgroundColor: under }} data-over={toneOf(lineup[overhead])} data-titled={(overhead === 0 && inRoom('top')) || undefined}>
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

      {/* The set draws this on its picture, so it isn't there when you're out in the room. On a phone's flat card it would land on my name. */}
      {!inRoom(here.id) && (tv || !phone || current > 0) && <p className="osd" key={here.id} aria-hidden="true">CH {String(current + 1).padStart(2, '0')}</p>}

      <main>
        <Section id="top" name="Somesh Bachani" className={tv ? 'room' : ''}>
          <div className="stage">
            <h1><span>Somesh</span> <span>Bachani</span></h1>
            {tv && <TvSet scene="opening" on onPress={() => tuneTo('respawn')} onInside={setInside} onReady={() => setArrived(true)} onFail={() => setTv(false)} />}
            <div className="ident">
              <p className="line">I design, build and ship apps. Two are on the App Store and a third is on its way.</p>
              <p className="links">
                <button type="button" className="button" onClick={() => tuneTo('respawn')}>Start watching</button>
                <a className="text-link" href={contact.resume} target="_blank" rel="noreferrer">Résumé (PDF)</a>
              </p>
            </div>
            <p className="hint">{touch ? 'Scroll to change the channel.' : 'Scroll or press the down arrow to change the channel. G opens the guide.'}</p>
            {!tv && (
              <div className="card">
                <div className="bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
                <div className="disc"><TestCard active={on('top')} /></div>
                <div className="steps" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
              </div>
            )}
          </div>
        </Section>

        <Section id="respawn" name="Respawn" className="full">
          <Info channel={channels.respawn} />
          <Screen clip={phone ? trailers.respawnTall : trailers.respawn} shape={phone ? 'tall' : 'wide'} {...screen('respawn')} />
        </Section>

        <Section id="respawn-adventures" name="Respawn Adventures" className="full">
          <Info channel={channels.adventures} />
          <div className="triptych" data-reel={reel}>
            {triptych.map((c, i) => (
              <div key={c.src} className="reel" data-on={i === reel || undefined}>
                <Screen clip={c} shape="tall" near={near('respawn-adventures') && i === reel} active={on('respawn-adventures') && i === reel} wait={wait} sound={sound} />
                {i !== reel && (
                  <button type="button" className="swap" onClick={() => setReel(i)} aria-label={`Switch to ${c.label}`} />
                )}
              </div>
            ))}
          </div>
        </Section>

        <Section id="plint-scan" name="Plint Scan" className="full">
          <Info channel={{ ...channels.plint }} />
          <Screen clip={phone ? trailers.plintTall : trailers.plint} shape={phone ? 'tall' : 'wide'} {...screen('plint-scan')} />
        </Section>

        <Section id="apple-finance-data" name="The big move">
          <Info channel={channels.migration} />
          <Migration active={on('apple-finance-data')} />
        </Section>

        <Section id="stimulus-checks" name="Stimulus checks">
          <Info channel={channels.stimulus} />
          <Receipts active={on('stimulus-checks')} />
        </Section>

        <Section id="ephemeral" name="Ephemeral">
          <Info channel={channels.ephemeral} />
          <Ephemeral />
        </Section>

        <Section id="schedulease" name="SchedulEase">
          <Info channel={channels.schedulease} title={easing} />
          <Forecast active={on('schedulease')} />
        </Section>

        <Section id="jarvis" name="JARVIS">
          <Info channel={channels.jarvis} />
          <Runs />
        </Section>

        <Section id="wordle-together" name="Wordle Together" className="full">
          <Info channel={channels.wordle} />
          <Screen clip={trailers.wordle} shape="wide" {...screen('wordle-together')} />
        </Section>

        <Section id="cato" name="Cato" className="full">
          <Info channel={channels.cato}>
            <p className="cat-note">
              {catHome ? 'She’s asleep at home.' : 'That’s her, walking about. Pet her.'}{' '}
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

        <Section id="contact" name="Contact" className={tv ? `room ${power ? '' : 'off'}` : ''}>
          {tv && <TvSet scene="closing" on={power} catHome={catHome} onPress={() => setPower((p) => !p)} onPet={meow} onFail={() => setTv(false)} />}
          <div className="signoff">
            <h2 className="title">That’s all for tonight.</h2>
            <p className="line">If you’re hiring, or you have an app that needs building, write to me.</p>
            <a className="mail" href={`mailto:${contact.email}`}>{contact.email}</a>
            <p className="links">
              <a className="text-link" href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a className="text-link" href={contact.github} target="_blank" rel="noreferrer">GitHub</a>
              <a className="text-link" href={contact.resume} target="_blank" rel="noreferrer">Résumé (PDF)</a>
            </p>
            {tv && (
              <p className="links">
                <button type="button" className="button" onClick={() => setPower((p) => !p)}>{power ? 'Turn it off' : 'Turn it back on'}</button>
                <button type="button" className="text-link" onClick={() => { setPower(true); tuneTo('top'); }}>Watch again</button>
              </p>
            )}
            {pets > 0 && <p className="sr-only" role="status">Cato purrs.</p>}
          </div>
          {!tv && <div className="bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>}
        </Section>
      </main>

      <Static sound={sound} />
      {/* On channel 1 she's on the picture, and by the last one she's asleep on the set. There is only ever one Cato. */}
      <Cat out={current > 0 && !catHome && !(tv && here.id === 'contact')} sound={sound} says={says[here.id]} />
    </>
  );
}
