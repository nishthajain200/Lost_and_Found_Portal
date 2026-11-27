import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function Login() {
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const { login } = useAuth();
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    try { login(await api('/auth/login', { method: 'POST', body: f })); nav('/'); }
    catch (e2) { setErr(e2.message); }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to report items and manage claims.">
      <form className="form" onSubmit={submit}>
        {err && <div className="alert error">{err}</div>}
        <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@college.edu" /></label>
        <label>Password<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="••••••••" /></label>
        <button className="btn btn-primary btn-block">Log in</button>
        <p className="muted center">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthLayout>
  );
}
