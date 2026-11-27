import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="navbar">
      <div className="nav-inner">
        <Link to="/" className="brand">
          <span className="logo">🔎</span>
          <span>Find<b>It</b>Back</span>
        </Link>
        <nav className="nav-links">
          <NavLink to="/" end>Browse</NavLink>
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="nav-actions">
          {user ? (
            <>
              <Link to="/report/lost" className="btn btn-ghost btn-sm">I lost something</Link>
              <Link to="/report/found" className="btn btn-primary btn-sm">I found something</Link>
              <div className="avatar" title={user.name}>{user.name[0].toUpperCase()}</div>
              <button className="btn-link" onClick={() => { logout(); nav('/'); }}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
