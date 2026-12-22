import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Field from '../components/Field.jsx';
import { validateLogin } from '../validation.js';

export default function Login() {
  const { session, login, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: location.state?.email || '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  if (session) return <Navigate to="/app" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setFormError('');
    const v = validateLogin(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from?.startsWith('/app') ? location.state.from : '/app', { replace: true });
    } catch (err) {
      setFormError(err.message);
      setErrors(err.details || {});
      setBusy(false);
    }
  }

  async function onGuest() {
    setBusy(true); setFormError('');
    try { await continueAsGuest(); navigate('/app'); } catch (err) { setFormError(err.message); setBusy(false); }
  }

  return (
    <div className="container page auth-wrap">
      <div className="auth-panel">
        <p className="eyebrow">Welcome back</p>
        <h2>ReadSpace</h2>
        <p className="muted">Your Space for Endless Learning. Sign in to continue your reading journey.</p>
      </div>
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Sign in</h1>
        {location.state?.registered && <p className="alert alert-success" role="status">Account created successfully. Please sign in.</p>}
        {location.state?.notice && <p className="alert alert-info" role="status">{location.state.notice}</p>}
        {formError && <p className="alert alert-error" role="alert">{formError}</p>}
        <Field id="email" label="Email address" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field id="password" label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
        <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
        <p className="center muted">No account? <Link to="/register">Create one</Link></p>
        <p className="center"><button type="button" className="link-btn" onClick={onGuest} disabled={busy}>Continue as Guest</button></p>
      </form>
    </div>
  );
}
