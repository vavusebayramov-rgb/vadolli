import { Trophy } from 'lucide-react';
import { formatPrice } from '../lib/format';
import type { Comparison, Offer } from '../lib/types';
import { Sheet } from './Sheet';

export function CompareSheet({ data, onClose, onOpen }: { data: Comparison | null; onClose: () => void; onOpen: (o: Offer) => void }) {
  const max = data ? Math.max(...data.items.map((o) => o.price), 1) : 1;
  return (
    <Sheet open={!!data} title="Qiymət müqayisəsi" onClose={onClose}>
      {data && (
        <>
          <div>
            <p style={{ fontWeight: 700, fontSize: 'var(--fs-lg)' }}>{data.service}</p>
            <p style={{ color: 'var(--muted)' }}>Eyni xidmət, eyni vahid: {data.currency} / {data.unit} · ucuzdan bahaya</p>
          </div>
          {data.items.length < 2 && <p className="notice">Bu vahid üzrə ikinci təklif hələ yoxdur.</p>}
          <ol className="compare-list" aria-label="Qiymətlər">
            {data.items.map((o, i) => (
              <li key={o.id}>
                <button type="button" className={'compare-row' + (i === 0 && data.items.length > 1 ? ' best' : '')}
                  style={{ width: '100%', background: 'var(--surface)', cursor: 'pointer', textAlign: 'left' }}
                  onClick={() => onOpen(o)}>
                  <span className="rank">{i + 1}</span>
                  <span>
                    <strong>{o.name}</strong>
                    <small>{o.area} · {o.hours || 'Saat göstərilməyib'}</small>
                    <span className="bar" aria-hidden><i style={{ width: `${Math.max(8, (o.price / max) * 100)}%` }} /></span>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <strong>{formatPrice(o)}</strong>
                    {i === 0 && data.items.length > 1 && <span className="badge best"><Trophy /> Ən ucuz</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>
            {data.isDemo ? 'Yalnız İstanbul nümunələri göstərilir.' : 'Yalnız moderatorun təsdiqlədiyi elanlar göstərilir.'}
          </p>
        </>
      )}
    </Sheet>
  );
}
