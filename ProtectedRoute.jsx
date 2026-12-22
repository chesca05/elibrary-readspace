import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { session, checking, signedOut } = useAuth();
  const location = useLocation();
  if (checking) return <p className="center-msg" role="status">Loading your session…</p>;
  // After an intentional logout / exit guest, go home. Otherwise (never signed in, or session expired) go to login.
  if (!session && signedOut) return <Navigate to="/" replace />;
  if (!session) {
    return <Navigate to="/login" replace state={{ notice: 'Please sign in or continue as guest to access the library.', from: location.pathname }} />;
  }
  return children;
}
