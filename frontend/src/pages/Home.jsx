import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, CATEGORIES, ICONS } from '../api.js';
import { useAuth } from '../auth.jsx';
import ItemCard from '../components/ItemCard.jsx';

export default function Home() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ lost: 0, found: 0, resolved: 0 });
  const [f, setF] = useState({ q: '', type: '', category: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/items?status=all').then((all) =>
      setStats({
        lost: all.filter((i) => i.type === 'lost').length,
        found: all.filter((i) => i.type === 'found').length,
        resolved: all.filter((i) => i.status === 'resolved').length,
      })
    ).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
      setLoading(true);
      api('/items?' + qs).then(setItems).catch(() => setItems([])).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [f]);

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <span className="eyebrow">Campus Lost &amp; Found</span>
          <h1>Lost it? <span className="grad">Find it back.</span></h1>
          <p>Search reported items, post what you lost or found, and let smart matching do the rest.</p>
          <div className="searchbar">
            <span>🔍</span>
            <input placeholder="Search wallet, keys, phone, library…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          </div>
          <div className="hero-cta">
            <Link to={user ? '/report/lost' : '/login'} className="btn btn-light">I lost something</Link>
            <Link to={user ? '/report/found' : '/login'} className="btn btn-outline">I found something</Link>
          </div>
        </div>
        <div className="stats-strip">
          <div><b>{stats.lost}</b><span>Items lost</span></div>
          <div><b>{stats.found}</b><span>Items found</span></div>
          <div><b>{stats.resolved}</b><span>Reunited</span></div>
        </div>
      </section>

      <section className="section">
        <div className="toolbar">
          <div className="segmented">
            {[['', 'All'], ['lost', 'Lost'], ['found', 'Found']].map(([v, l]) => (
              <button key={v} className={f.type === v ? 'on' : ''} onClick={() => setF({ ...f, type: v })}>{l}</button>
            ))}
          </div>
          <div className="chips">
            <button className={`chip-btn ${f.category === '' ? 'on' : ''}`} onClick={() => setF({ ...f, category: '' })}>All</button>
            {CATEGORIES.map((c) => (
              <button key={c} className={`chip-btn ${f.category === c ? 'on' : ''}`} onClick={() => setF({ ...f, category: f.category === c ? '' : c })}>
                {ICONS[c]} {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton" />)}</div>
        ) : items.length === 0 ? (
          <div className="empty"><div>🕵️</div><h3>Nothing here yet</h3><p>Try a different search or be the first to post.</p></div>
        ) : (
          <div className="grid">{items.map((i) => <ItemCard key={i.id} item={i} />)}</div>
        )}
      </section>
    </>
  );
}
