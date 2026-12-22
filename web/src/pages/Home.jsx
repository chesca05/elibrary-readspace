import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AIChat from '../components/AIChat.jsx';

export default function Home() {
  const { session, isGuest } = useAuth();
  return (
    <>
      <p className="eyebrow">Dashboard</p>
      <h1>{isGuest ? 'Welcome, Guest' : `Welcome back, ${session.user.fullName}`}</h1>
      {isGuest ? (
        <p className="alert alert-info">You are using <strong>Guest Mode</strong>. You can browse the library without an account. <Link to="/register">Create a free account</Link> to get a personal profile and library.</p>
      ) : (
        <p className="muted">You are signed in. Here is where you can start.</p>
      )}
      <div className="grid-cards">
        <Link to="/app/explore" className="card tile"><h2>Explore Library</h2><p className="muted">Browse the shared 200-book catalog by category.</p></Link>
        <Link to="/app/library" className="card tile"><h2>My Library</h2><p className="muted">Saved titles and favorites on this account.</p></Link>
        <Link to="/app/assistant" className="card tile"><h2>Assistant</h2><p className="muted">Ask for books from the real catalog.</p></Link>
        <Link to="/app/profile" className="card tile"><h2>Profile</h2><p className="muted">{isGuest ? 'Sign in to see your profile.' : 'View your account details.'}</p></Link>
      </div>
      <section className="recommend" aria-labelledby="reco-title">
        <h2 id="reco-title">Recommendations</h2>
        <p className="muted">Ask the assistant for recommendations from the real catalog, or browse by category.</p>
        <Link to="/app/explore" className="btn btn-secondary">Browse the catalog</Link>
      </section>
      <AIChat />
    </>
  );
}
