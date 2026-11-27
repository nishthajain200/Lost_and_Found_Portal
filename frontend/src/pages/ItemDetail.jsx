import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api, ICONS, timeAgo } from '../api.js';
import { useAuth } from '../auth.jsx';
import ItemCard from '../components/ItemCard.jsx';

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState(null);
  const [msg, setMsg] = useState('');
  const [note, setNote] = useState({ text: '', error: false });

  useEffect(() => {
    setItem(null);
    api(`/items/${id}`).then(setItem).catch((e) => setNote({ text: e.message, error: true }));
    api(`/items/${id}/matches`).then(setMatches).catch(() => setMatches(null));
  }, [id]);

  if (!item) return <p className="muted">{note.text || 'Loading…'}</p>;
  const isOwner = user && user.id === item.user_id;
  const canManage = isOwner || user?.role === 'admin';

  const claim = async (e) => {
    e.preventDefault();
    try {
      await api(`/claims/item/${id}`, { method: 'POST', body: { message: msg } });
      setNote({ text: 'Claim sent! The poster will review it shortly.', error: false });
      setMsg('');
    } catch (e2) { setNote({ text: e2.message, error: true }); }
  };
  const resolve = async () => { await api(`/items/${id}/resolve`, { method: 'PATCH' }); setItem({ ...item, status: 'resolved' }); };
  const remove = async () => {
    if (!confirm('Delete this post permanently?')) return;
    await api(`/items/${id}`, { method: 'DELETE' });
    nav('/');
  };

  return (
    <>
      <Link to="/" className="back">← Back to browse</Link>
      <div className="detail">
        <div className="detail-media">
          {item.image
            ? <img src={`/uploads/${item.image}`} alt={item.title} />
            : <div className={`placeholder big ${item.type}`}><span>{ICONS[item.category] || '📦'}</span></div>}
        </div>

        <div className="detail-info">
          <div className="badges">
            <span className={`pill static ${item.type}`}>{item.type === 'lost' ? 'Lost' : 'Found'}</span>
            <span className={`pill static ${item.status}`}>{item.status === 'open' ? 'Open' : '✓ Resolved'}</span>
          </div>
          <h1>{item.title}</h1>
          <p className="desc">{item.description || 'No description provided.'}</p>

          <dl className="facts">
            <div><dt>Category</dt><dd>{ICONS[item.category]} {item.category}</dd></div>
            <div><dt>Location</dt><dd>📍 {item.location || '—'}</dd></div>
            <div><dt>Date</dt><dd>📅 {item.date} <span className="muted">({timeAgo(item.date)})</span></dd></div>
            <div><dt>Posted by</dt><dd>👤 {item.owner_name}</dd></div>
          </dl>

          {canManage && (
            <div className="actions">
              {item.status === 'open' && <button className="btn btn-primary" onClick={resolve}>Mark as resolved</button>}
              <button className="btn btn-danger" onClick={remove}>Delete</button>
            </div>
          )}
        </div>
      </div>

      {note.text && <div className={`alert ${note.error ? 'error' : 'success'}`}>{note.text}</div>}

      {item.status === 'open' && !isOwner && (
        user ? (
          <form className="panel form" onSubmit={claim}>
            <h3>{item.type === 'found' ? '🙋 This is mine — claim it' : '🙌 I found this item'}</h3>
            <textarea rows={3} required minLength={10} value={msg} onChange={(e) => setMsg(e.target.value)}
              placeholder={item.type === 'found'
                ? 'Prove ownership: unique marks, what\'s inside, purchase details…'
                : 'Tell the owner where and when you found it…'} />
            <button className="btn btn-primary">Send</button>
          </form>
        ) : <div className="panel"><Link to="/login">Log in</Link> to claim or respond to this post.</div>
      )}

      {matches && matches.matches.length > 0 && (
        <section className="section">
          <h2>✨ Possible matches <span className="muted small">powered by {matches.engine === 'python-tfidf' ? 'Python matcher' : 'fallback matcher'}</span></h2>
          <div className="grid">
            {matches.matches.map((m) => (
              <div key={m.id} className="matchwrap">
                <span className="score">{m.score}% match</span>
                <ItemCard item={m} />
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
