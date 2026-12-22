import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Field from '../components/Field.jsx';
import { validateRegister } from '../validation.js';

export default function Register() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  if (session) return <Navigate to="/app" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setFormError('');
    const v = validateRegister(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      await api.register({ ...form, fullName: form.fullName.trim(), email: form.email.trim() });
      navigate('/login', { replace: true, state: { registered: true, email: form.email.trim() } });
    } catch (err) {
      setFormError(err.message);
      setErrors(err.details || {});
      setBusy(false);
    }
  }

  return (
    <div className="container page auth-wrap">
      <div className="auth-panel">
        <p className="eyebrow">Join the library</p>
        <h2>ReadSpace</h2>
        <p className="muted">Your Space for Endless Learning. Create a free account to keep a personal collection.</p>
      </div>
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Create your account</h1>
        {formError && <p className="alert alert-error" role="alert">{formError}</p>}
        <Field id="fullName" label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
        <Field id="email" label="Email address" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field id="password" label="Password" type={show ? 'text' : 'password'} autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
        <p className="hint">At least 8 characters.</p>
        <Field id="confirmPassword" label="Confirm password" type={show ? 'text' : 'password'} autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
        <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
        <button className="btn btn-accent btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create Account'}</button>
        <p className="center muted">Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </div>
  );
}
