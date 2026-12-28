import { useRef, useState } from 'react';
import { allRetail, checks, stores } from '../data/checks';
import { useMedia, useSeen } from '../lib/useTuner';

const pct = (n: number) => `${n < 0 ? '−' : '+'}${Math.round(Math.abs(n))}%`;

/** One scale for all three receipts, so a bar on one can be compared with a bar on another. */
const LOW = -90;
const HIGH = 46;
const along = (n: number) => ((n - LOW) / (HIGH - LOW)) * 100;
const bar = (n: number) => ({ '--from': `${along(Math.min(0, n))}%`, '--long': `${Math.abs(along(n) - along(0))}%` }) as React.CSSProperties;

/** The three the story follows, each in its own highlighter. */
const marked: Record<string, string> = { Groceries: 'yellow', Clothing: 'pink', 'Hobbies, sport': 'blue' };

/** A receipt for each stimulus check: what was selling that month, best first. */
export function Receipts({ active }: { active: boolean }) {
  const printer = useRef<HTMLDivElement>(null);
  const printed = useSeen(printer, active);
  const [front, setFront] = useState(0);
  const [following, setFollowing] = useState<string | null>(null);
  const touch = useMedia('(hover: none)');

  const point = (e: React.PointerEvent) => {
    const row = (e.target as Element).closest<HTMLElement>('[data-store]');
    if (row) setFollowing(row.dataset.store!);
  };

  const store = stores.find((s) => s.name === following);
  return (
    <div className="receipts">
      <div className="receipt-tabs" role="group" aria-label="Choose a check">
        {checks.map((c, i) => (
          <button key={c.name} type="button" aria-pressed={i === front} onClick={() => setFront(i)}>
            {c.amount}
          </button>
        ))}
      </div>
      <div className="printer" ref={printer} data-on={printed || undefined} onPointerMove={point} onPointerDown={point} onPointerLeave={() => !touch && setFollowing(null)}>
        {checks.map((c, i) => (
          <section key={c.name} className="receipt" data-front={i === front || undefined} aria-label={`${c.name}: the ${c.amount} check, ${c.month}`} style={{ '--i': i } as React.CSSProperties}>
            <div className="paper">
              <h3>{c.name}</h3>
              <p className="receipt-sub"><span>{c.amount} check</span> <span>{c.month}</span></p>
              <ul>
                {[...stores].sort((a, b) => b.change[i] - a.change[i]).map((s) => (
                  <li key={s.name} data-store={s.name} data-mark={following ? (s.name === following ? marked[s.name] ?? 'orange' : undefined) : marked[s.name]}>
                    <span className="item">{s.name}</span> <span className="price" data-down={s.change[i] < 0 || undefined}>{pct(s.change[i])}</span>
                    <i style={bar(s.change[i])} data-down={s.change[i] < 0 || undefined} />
                  </li>
                ))}
              </ul>
              <p className="receipt-total"><span>All retail</span> <span className="price" data-down={allRetail[i] < 0 || undefined}>{pct(allRetail[i])}</span></p>
              <p className="receipt-foot">{stores.filter((s) => s.change[i] > 0).length} of {stores.length} kinds of store up</p>
            </div>
          </section>
        ))}
      </div>
      <p className="receipts-read">
        {store ? (
          <><b>{store.name}</b> went from {pct(store.change[0])} to {pct(store.change[1])} to {pct(store.change[2])}. </>
        ) : (
          <>{touch ? 'Tap' : 'Point at'} a line to follow it from check to check. </>
        )}
        <span>Sales are compared with February 2020. Lockdowns and reopening moved them too, not just the checks.</span>
      </p>
    </div>
  );
}
