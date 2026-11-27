import { Link } from 'react-router-dom';
import { ICONS, timeAgo } from '../api.js';

export default function ItemCard({ item }) {
  return (
    <Link to={`/item/${item.id}`} className={`card ${item.status === 'resolved' ? 'is-resolved' : ''}`}>
      <div className="card-media">
        {item.image
          ? <img src={`/uploads/${item.image}`} alt={item.title} loading="lazy" />
          : <div className={`placeholder ${item.type}`}><span>{ICONS[item.category] || '📦'}</span></div>}
        <span className={`pill ${item.type}`}>{item.type === 'lost' ? 'Lost' : 'Found'}</span>
        {item.status === 'resolved' && <span className="pill resolved-pill">✓ Resolved</span>}
      </div>
      <div className="card-body">
        <h3>{item.title}</h3>
        <p className="meta">📍 {item.location || 'Location not given'}</p>
        <div className="card-foot">
          <span className="chip">{ICONS[item.category]} {item.category}</span>
          <span className="muted small">{timeAgo(item.date)}</span>
        </div>
      </div>
    </Link>
  );
}
