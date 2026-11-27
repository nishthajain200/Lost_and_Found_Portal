import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function Register() {
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const { login } = useAuth();
  const nav = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try { login(await api('/auth/register', { method: 'POST', body: f })); nav('/'); }
    catch (e2) { setErr(e2.message); }
  };

  return (
    <AuthLayout title="Create your account" subtitle="It takes less than a minute.">
      <form className="form" onSubmit={submit}>
        {err && <div className="alert error">{err}</div>}
        <label>Full name<input required value={f.name} onChange={set('name')} placeholder="Your name" /></label>
        <label>Email<input type="email" required value={f.email} onChange={set('email')} placeholder="you@college.edu" /></label>
        <label>Password<input type="password" required minLength={6} value={f.password} onChange={set('password')} placeholder="At least 6 characters" /></label>
        <button className="btn btn-primary btn-block">Sign up</button>
        <p className="muted center">Already registered? <Link to="/login">Log in</Link></p>
      </form>
    </AuthLayout>
  );
}
