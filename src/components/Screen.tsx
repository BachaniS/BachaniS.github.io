import { useEffect, useRef, useState } from 'react';
import type { Clip } from '../data/channels';
import { useReducedMotion } from '../lib/useTuner';

interface Props {
  clip: Clip;
  /** On screen now. */
  active: boolean;
  /** One channel away: worth fetching. */
  near: boolean;
  /** The opening is still arriving. Don't take bandwidth from it. */
  wait: boolean;
  sound: boolean;
  shape: 'wide' | 'tall';
}

const clock = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`;

export function Screen({ clip, active, near, wait, sound, shape }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [asked, setAsked] = useState(false);
  const [time, setTime] = useState(0);
  // With reduced motion nothing plays until it is asked to.
  const wants = active && !paused && (!reduced || asked);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = !sound;
    if (wants) v.play().catch((e: DOMException) => {
      // Pausing a trailer that is still loading also lands here. That one should stay stopped.
      if (e.name !== 'NotAllowedError') return;
      // Browsers refuse sound before a click. Play silently instead of not at all.
      v.muted = true;
      v.play().catch(() => {});
    });
    else v.pause();
  }, [wants, sound, clip.src]);

  useEffect(() => {
    if (!active && video.current) video.current.currentTime = 0;
  }, [active]);

  const toggle = () => {
    if (reduced && !asked) return setAsked(true);
    setPaused((p) => !p);
  };

  return (
    <figure className={`screen screen-${shape}`}>
      <video
        ref={video}
        src={!wait && (near || active) ? clip.src : undefined}
        poster={wait ? undefined : clip.poster}
        muted
        loop
        playsInline
        preload={active ? 'auto' : 'metadata'}
        aria-label={clip.label}
        onClick={toggle}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          setTime(v.currentTime);
          bar.current?.style.setProperty('transform', `scaleX(${v.duration ? v.currentTime / v.duration : 0})`);
        }}
      />
      <figcaption className="transport">
        <button type="button" onClick={toggle} aria-label={wants ? `Pause ${clip.label}` : `Play ${clip.label}`}>
          {wants ? 'Pause' : 'Play'}
        </button>
        <span className="track" aria-hidden="true">
          <span ref={bar} />
        </span>
        <span className="time" aria-hidden="true">{clock(time)}</span>
      </figcaption>
    </figure>
  );
}
