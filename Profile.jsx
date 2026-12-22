import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';

export default function Profile() {
  const { session, isGuest } = useAuth();
  const [usage, setUsage] = useState(null);
  useEffect(() => {
    if (!session?.token) return;
    api.downloadStatus(session.token).then(setUsage).catch(() => {});
  }, [session?.token]);
  if (isGuest) {
    return (
      <>
        <p className="eyebrow">Account</p>
        <h1>Profile</h1>
        <div className="card empty">
          <h2>You are in Guest Mode</h2>
          <p className="muted">Guests do not have a profile. Sign in or create an account to see yours.</p>
          {usage && <p>Downloads remaining this session: <strong>{usage.remaining} of {usage.limit}</strong></p>}
          <p><Link className="btn btn-primary" to="/login">Sign In</Link> <Link className="btn btn-accent" to="/register">Create Account</Link></p>
        </div>
      </>
    );
  }
  const u = session.user;
  return (
    <>
      <p className="eyebrow">Account</p>
      <h1>Profile</h1>
      <dl className="card profile">
        <dt>Full name</dt><dd>{u.fullName}</dd>
        <dt>Email</dt><dd>{u.email}</dd>
        <dt>Member since</dt><dd>{new Date(u.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</dd>
        {u.isAdmin && <><dt>Role</dt><dd>Administrator</dd></>}
        {usage && <><dt>Downloads remaining</dt><dd>{usage.remaining} of {usage.limit}</dd></>}
      </dl>
    </>
  );
}
