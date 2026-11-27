import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import ItemCard from '../components/ItemCard.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [mine, setMine] = useState([]);
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [tab, setTab] = useState('received');

  const load = () => {
    api('/items/mine').then(setMine);
    api('/claims/received').then(setReceived);
    api('/claims/mine').then(setSent);
  };
  useEffect(load, []);
  const decide = async (id, status) => { await api(`/claims/${id}`, { method: 'PATCH', body: { status } }); load(); };
  const pending = received.filter((c) => c.status === 'pending').length;

  return (
    <>
      <h1>Hi, {user.name.split(' ')[0]} 👋</h1>
      <div className="stat-tiles">
        <div className="tile"><b>{mine.length}</b><span>My posts</span></div>
        <div className="tile"><b>{pending}</b><span>Claims to review</span></div>
        <div className="tile"><b>{sent.length}</b><span>Claims I sent</span></div>
        <div className="tile"><b>{mine.filter((i) => i.status === 'resolved').length}</b><span>Resolved</span></div>
      </div>

      <div className="segmented">
        {[['received', `Claims on my posts${pending ? ` (${pending})` : ''}`], ['sent', 'My claims'], ['posts', 'My posts']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      <div className="section">
        {tab === 'received' && (received.length === 0 ? <div className="empty small"><div>📭</div><p>No claims yet.</p></div> : (
          <div className="list">
            {received.map((c) => (
              <div key={c.id} className="list-row">
                <div>
                  <b>{c.title}</b> <span className={`pill static ${c.status}`}>{c.status}</span>
                  <p className="muted">From <b>{c.claimant_name}</b> · {c.claimant_email}</p>
                  <p>“{c.message}”</p>
                </div>
                {c.status === 'pending' && (
                  <div className="actions">
                    <button className="btn btn-primary btn-sm" onClick={() => decide(c.id, 'approved')}>Approve</button>
                    <button className="btn btn-danger btn-sm" onClick={() => decide(c.id, 'rejected')}>Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}

        {tab === 'sent' && (sent.length === 0 ? <div className="empty small"><div>🙋</div><p>You haven't claimed anything yet.</p></div> : (
          <div className="list">
            {sent.map((c) => (
              <div key={c.id} className="list-row">
                <div><b>{c.title}</b> <span className="muted">({c.type})</span><p className="muted">“{c.message}”</p></div>
                <span className={`pill static ${c.status}`}>{c.status}</span>
              </div>
            ))}
          </div>
        ))}

        {tab === 'posts' && (mine.length === 0 ? <div className="empty small"><div>📝</div><p>Nothing posted yet.</p></div>
          : <div className="grid">{mine.map((i) => <ItemCard key={i.id} item={i} />)}</div>)}
      </div>
    </>
  );
}
