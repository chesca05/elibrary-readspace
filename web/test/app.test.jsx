// Web integration tests: real React app + real backend (no mocked API, except the network-failure test).
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../src/App.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { api } from '../src/api.js';

let n = 0;
const newUser = () => ({ fullName: 'Test User', email: `test${Date.now()}${n++}@example.com`, password: 'password123', confirmPassword: 'password123' });

function renderApp(path = '/') {
  return render(<MemoryRouter initialEntries={[path]}><AuthProvider><App /></AuthProvider></MemoryRouter>);
}
async function uiLogin(user, email, password) {
  await user.type(screen.getByLabelText('Email address'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign In' }));
}

test('landing page: brand, navigation links and entry buttons', () => {
  renderApp('/');
  expect(screen.getByRole('heading', { level: 1, name: 'ReadSpace' })).toBeInTheDocument();
  const nav = within(screen.getByRole('navigation', { name: 'Main' }));
  for (const name of ['Home', 'Explore', 'About', 'Login']) expect(nav.getByRole('link', { name })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Sign In' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Create Account' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Continue as Guest' })).toBeInTheDocument();
});

test('register form: required, email-format and password-mismatch errors', async () => {
  const user = userEvent.setup();
  renderApp('/register');
  await user.click(screen.getByRole('button', { name: 'Create Account' }));
  expect(screen.getByText('Full name is required.')).toBeInTheDocument();
  expect(screen.getByText('Email address is required.')).toBeInTheDocument();
  expect(screen.getByText('Password is required.')).toBeInTheDocument();

  await user.type(screen.getByLabelText('Full name'), 'Ana Reyes');
  await user.type(screen.getByLabelText('Email address'), 'not-an-email');
  await user.type(screen.getByLabelText('Password'), 'password123');
  await user.type(screen.getByLabelText('Confirm password'), 'different123');
  await user.click(screen.getByRole('button', { name: 'Create Account' }));
  expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
  expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
});

test('register -> success message -> login -> dashboard shows name -> logout', async () => {
  const user = userEvent.setup();
  const u = newUser();
  renderApp('/register');
  await user.type(screen.getByLabelText('Full name'), u.fullName);
  await user.type(screen.getByLabelText('Email address'), u.email);
  await user.type(screen.getByLabelText('Password'), u.password);
  await user.type(screen.getByLabelText('Confirm password'), u.confirmPassword);
  await user.click(screen.getByRole('button', { name: 'Create Account' }));

  expect(await screen.findByText('Account created successfully. Please sign in.')).toBeInTheDocument();
  expect(screen.getByLabelText('Email address')).toHaveValue(u.email);

  await user.type(screen.getByLabelText('Password'), u.password);
  await user.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(await screen.findByRole('heading', { name: 'Welcome back, Test User' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Exit Guest Mode' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Logout' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'ReadSpace' })).toBeInTheDocument();
  expect(localStorage.getItem('elibrary.session')).toBeNull();
});

test('register: duplicate email shows the server error', async () => {
  const user = userEvent.setup();
  const u = newUser();
  await api.register(u);
  renderApp('/register');
  await user.type(screen.getByLabelText('Full name'), u.fullName);
  await user.type(screen.getByLabelText('Email address'), u.email);
  await user.type(screen.getByLabelText('Password'), u.password);
  await user.type(screen.getByLabelText('Confirm password'), u.password);
  await user.click(screen.getByRole('button', { name: 'Create Account' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists.');
  expect(screen.getByText('This email is already registered.')).toBeInTheDocument();
});

test('login: wrong password shows a generic error and stays on the login page', async () => {
  const user = userEvent.setup();
  const u = newUser();
  await api.register(u);
  renderApp('/login');
  await uiLogin(user, u.email, 'wrong-password');
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
});

test('login: empty fields are validated before any request', async () => {
  const user = userEvent.setup();
  renderApp('/login');
  await user.click(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByText('Email address is required.')).toBeInTheDocument();
  expect(screen.getByText('Password is required.')).toBeInTheDocument();
});

test('protected pages redirect to login when not signed in', () => {
  renderApp('/app/profile');
  expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  expect(screen.getByText(/Please sign in or continue as guest/)).toBeInTheDocument();
});

test('guest mode: dashboard label, no logout, profile prompt, books load, exit works', async () => {
  const user = userEvent.setup();
  renderApp('/');
  await user.click(screen.getByRole('button', { name: 'Continue as Guest' }));
  expect(await screen.findByRole('heading', { name: 'Welcome, Guest' })).toBeInTheDocument();
  const nav = within(screen.getByRole('navigation', { name: 'Dashboard' }));
  expect(nav.getByText('Guest Mode')).toBeInTheDocument();
  expect(nav.queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument();

  await user.click(nav.getByRole('link', { name: 'Profile' }));
  expect(screen.getByRole('heading', { name: 'You are in Guest Mode' })).toBeInTheDocument();

  await user.click(nav.getByRole('link', { name: 'Explore Library' }));
  expect(await screen.findByRole('heading', { name: 'Pride and Prejudice' })).toBeInTheDocument();

  await user.click(nav.getByRole('button', { name: 'Exit Guest Mode' }));
  expect(await screen.findByRole('heading', { level: 1, name: 'ReadSpace' })).toBeInTheDocument();
});

test('explore: category chips and search filter the books', async () => {
  const user = userEvent.setup();
  const { token } = await api.guest();
  localStorage.setItem('elibrary.session', JSON.stringify({ token, mode: 'guest', user: { fullName: 'Guest' } }));
  renderApp('/app/explore');
  await screen.findByRole('heading', { name: 'Pride and Prejudice' });
  expect(screen.getByText('200 books shown')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Mystery and Thriller' }));
  expect(screen.getByRole('heading', { name: 'The Adventures of Sherlock Holmes' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Pride and Prejudice' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'All' }));
  await user.type(screen.getByRole('searchbox'), 'dracula');
  expect(screen.getByText('1 book shown')).toBeInTheDocument();
  await user.clear(screen.getByRole('searchbox'));
  await user.type(screen.getByRole('searchbox'), 'zzzz');
  expect(screen.getByText('No books match your search.')).toBeInTheDocument();
});

test('signed-in user can navigate Home, Explore Library, My Library and Profile', async () => {
  const user = userEvent.setup();
  const u = newUser();
  await api.register(u);
  renderApp('/login');
  await uiLogin(user, u.email, u.password);
  await screen.findByRole('heading', { name: 'Welcome back, Test User' });
  expect(screen.getByRole('heading', { name: 'AI Library Assistant' })).toBeInTheDocument();

  const nav = within(screen.getByRole('navigation', { name: 'Dashboard' }));
  await user.click(nav.getByRole('link', { name: 'My Library' }));
  expect(screen.getByRole('heading', { name: 'My Library' })).toBeInTheDocument();
  await user.click(nav.getByRole('link', { name: 'Profile' }));
  expect(await screen.findByText(u.email)).toBeInTheDocument();
  await user.click(nav.getByRole('link', { name: 'Explore Library' }));
  expect(await screen.findByRole('heading', { name: 'Dracula' })).toBeInTheDocument();
  await user.click(nav.getByRole('link', { name: 'Home' }));
  expect(screen.getByRole('heading', { name: 'Welcome back, Test User' })).toBeInTheDocument();
});

test('saved login is restored on reload; an invalid saved token is cleared', async () => {
  const u = newUser();
  await api.register(u);
  const login = await api.login({ email: u.email, password: u.password });
  localStorage.setItem('elibrary.session', JSON.stringify({ token: login.token, mode: 'user', user: login.user }));
  const first = renderApp('/app');
  expect(await screen.findByRole('heading', { name: 'Welcome back, Test User' })).toBeInTheDocument();
  first.unmount();

  localStorage.setItem('elibrary.session', JSON.stringify({ token: 'garbage', mode: 'user', user: login.user }));
  renderApp('/app');
  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  expect(localStorage.getItem('elibrary.session')).toBeNull();
});

test('logout also ends the session on the server (old token is rejected)', async () => {
  const user = userEvent.setup();
  const u = newUser();
  await api.register(u);
  renderApp('/login');
  await uiLogin(user, u.email, u.password);
  await screen.findByRole('heading', { name: 'Welcome back, Test User' });
  const { token } = JSON.parse(localStorage.getItem('elibrary.session'));
  await user.click(screen.getByRole('button', { name: 'Logout' }));
  await screen.findByRole('heading', { level: 1, name: 'ReadSpace' });
  await waitFor(async () => {
    await expect(api.me(token)).rejects.toMatchObject({ status: 401 });
  });
});

test('network failure shows a friendly message', async () => {
  const user = userEvent.setup();
  vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
  renderApp('/');
  await user.click(screen.getByRole('button', { name: 'Continue as Guest' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  vi.restoreAllMocks();
});
