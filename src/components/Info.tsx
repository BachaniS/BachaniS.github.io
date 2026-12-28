import type { ReactNode } from 'react';
import type { Channel } from '../data/channels';

export function Info({ channel, title, children }: { channel: Channel; title?: ReactNode; children?: ReactNode }) {
  return (
    <div className="info">
      <p className="status">{channel.status}</p>
      <h2 className="title" aria-label={title ? channel.name : undefined}>{title ?? channel.name}</h2>
      <p className="line">{channel.line}</p>
      {children}
      {channel.links.length > 0 && (
        <p className="links">
          {channel.links.map((l, i) => (
            <a key={l.href} className={i === 0 ? 'button' : 'text-link'} href={l.href} target="_blank" rel="noreferrer">
              {l.label}
            </a>
          ))}
        </p>
      )}
      {channel.facts.length > 0 && (
        <ul className="facts">
          {channel.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
      <dl className="credits">
        <dt>Role</dt>
        <dd>{channel.role}</dd>
        <dt>Built with</dt>
        <dd>{channel.stack}</dd>
      </dl>
    </div>
  );
}
