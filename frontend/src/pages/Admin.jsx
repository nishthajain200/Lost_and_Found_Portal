import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Admin() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/claims/admin/stats').then(setS); }, []);
  if (!s) return <p className="muted">Loading…</p>;
  const tiles = [['👥', 'Users', s.users], ['😟', 'Lost reports', s.lost], ['😊', 'Found reports', s.found], ['✅', 'Resolved', s.resolved], ['⏳', 'Pending claims', s.pendingClaims]];
  return (
    <>
      <h1>Admin overview</h1>
      <div className="stat-tiles">
        {tiles.map(([i, k, v]) => <div key={k} className="tile"><em>{i}</em><b>{v}</b><span>{k}</span></div>)}
      </div>
      <p className="muted">Admins can resolve or delete any post from its detail page.</p>
    </>
  );
}
