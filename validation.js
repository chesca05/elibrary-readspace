// Client-side checks (for quick feedback). The backend repeats these checks, so they cannot be bypassed.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister({ fullName, email, password, confirmPassword }) {
  const e = {};
  if (!fullName.trim()) e.fullName = 'Full name is required.';
  else if (fullName.trim().length < 2) e.fullName = 'Full name must be at least 2 characters.';
  if (!email.trim()) e.email = 'Email address is required.';
  else if (!EMAIL_RE.test(email.trim())) e.email = 'Please enter a valid email address.';
  if (!password) e.password = 'Password is required.';
  else if (password.length < 8) e.password = 'Password must be at least 8 characters.';
  if (!confirmPassword) e.confirmPassword = 'Please confirm your password.';
  else if (password !== confirmPassword) e.confirmPassword = 'Passwords do not match.';
  return e;
}

export function validateLogin({ email, password }) {
  const e = {};
  if (!email.trim()) e.email = 'Email address is required.';
  else if (!EMAIL_RE.test(email.trim())) e.email = 'Please enter a valid email address.';
  if (!password) e.password = 'Password is required.';
  return e;
}
