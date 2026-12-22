// Automated backend tests. Runs against a real HTTP server and an embedded PostgreSQL (PGlite).
// Run with: npm test
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.DATABASE_URL = '';
process.env.CORS_ORIGINS = 'http://localhost:5173';
process.env.AUTH_RATE_LIMIT_MAX = '1000';
process.env.AI_RATE_LIMIT_MAX = '1000';
process.env.DOWNLOAD_RATE_LIMIT_MAX = '1000';
process.env.BCRYPT_ROUNDS = '4'; // fast hashing for tests only

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

const { createApp } = await import('../src/app.js');
const { initDb } = await import('../src/db/init.js');
const { query, closeDb } = await import('../src/db/index.js');

let server, base;
const user = { fullName: 'Juan Dela Cruz', email: 'Juan@Example.com', password: 'secret123', confirmPassword: 'secret123' };

async function call(method, path, { body, token, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  let json = null;
  try { json = await res.json(); } catch { /* no body */ }
  return { status: res.status, json, headers: res.headers };
}

before(async () => {
  await initDb();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); await closeDb(); });

test('health check works and DB is reachable', async () => {
  const r = await call('GET', '/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.json.status, 'ok');
});

test('registration: validation errors', async () => {
  let r = await call('POST', '/api/auth/register', { body: {} });
  assert.equal(r.status, 400);
  assert.ok(r.json.error.details.fullName && r.json.error.details.email && r.json.error.details.password);

  r = await call('POST', '/api/auth/register', { body: { ...user, email: 'not-an-email' } });
  assert.equal(r.status, 400);
  assert.ok(r.json.error.details.email);

  r = await call('POST', '/api/auth/register', { body: { ...user, password: 'short', confirmPassword: 'short' } });
  assert.equal(r.status, 400);
  assert.ok(r.json.error.details.password);

  r = await call('POST', '/api/auth/register', { body: { ...user, confirmPassword: 'different1' } });
  assert.equal(r.status, 400);
  assert.ok(r.json.error.details.confirmPassword);
});

test('registration: success, no secrets returned, password stored hashed', async () => {
  const r = await call('POST', '/api/auth/register', { body: user });
  assert.equal(r.status, 201);
  assert.equal(r.json.user.email, 'juan@example.com'); // normalised
  assert.equal(r.json.user.password, undefined);
  assert.equal(r.json.user.passwordHash, undefined);
  const { rows } = await query('SELECT password_hash FROM users WHERE email = $1', ['juan@example.com']);
  assert.notEqual(rows[0].password_hash, user.password);
  assert.ok(rows[0].password_hash.startsWith('$2'), 'should be a bcrypt hash');
});

test('registration: duplicate email rejected (case-insensitive)', async () => {
  const r = await call('POST', '/api/auth/register', { body: { ...user, email: 'JUAN@example.com' } });
  assert.equal(r.status, 409);
  assert.equal(r.json.error.code, 'EMAIL_TAKEN');
});

test('login: wrong password and unknown email give the same generic error', async () => {
  const a = await call('POST', '/api/auth/login', { body: { email: 'juan@example.com', password: 'wrongpass1' } });
  const b = await call('POST', '/api/auth/login', { body: { email: 'nobody@example.com', password: 'wrongpass1' } });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.json.error.message, b.json.error.message);
});

test('login: validation of empty fields', async () => {
  const r = await call('POST', '/api/auth/login', { body: { email: '', password: '' } });
  assert.equal(r.status, 400);
});

test('full flow: login -> profile -> logout -> token no longer works', async () => {
  const login = await call('POST', '/api/auth/login', { body: { email: 'JUAN@example.com', password: 'secret123' } });
  assert.equal(login.status, 200);
  assert.equal(login.json.mode, 'user');
  const token = login.json.token;

  const me = await call('GET', '/api/users/me', { token });
  assert.equal(me.status, 200);
  assert.equal(me.json.user.fullName, 'Juan Dela Cruz');

  const out = await call('POST', '/api/auth/logout', { token });
  assert.equal(out.status, 200);

  const again = await call('GET', '/api/users/me', { token });
  assert.equal(again.status, 401);
});

test('protected routes reject missing, garbage and tampered tokens', async () => {
  assert.equal((await call('GET', '/api/users/me')).status, 401);
  assert.equal((await call('GET', '/api/users/me', { token: 'garbage' })).status, 401);
  assert.equal((await call('GET', '/api/books')).status, 401);
  const login = await call('POST', '/api/auth/login', { body: { email: 'juan@example.com', password: 'secret123' } });
  const tampered = login.json.token.slice(0, -3) + 'abc';
  assert.equal((await call('GET', '/api/users/me', { token: tampered })).status, 401);
});

test('guest mode: no account created, can browse books, cannot see profile or log out as user', async () => {
  const before = (await query('SELECT COUNT(*)::int AS n FROM users')).rows[0].n;
  const g = await call('POST', '/api/auth/guest');
  assert.equal(g.status, 200);
  assert.equal(g.json.mode, 'guest');
  const after = (await query('SELECT COUNT(*)::int AS n FROM users')).rows[0].n;
  assert.equal(before, after);

  const books = await call('GET', '/api/books', { token: g.json.token });
  assert.equal(books.status, 200);
  assert.equal(books.json.books.length, 200);
  assert.equal(new Set(books.json.books.map((b) => `${b.title}::${b.author}`)).size, 200);
  assert.ok(books.json.categories.length >= 1);
  assert.ok(books.json.books.some((b) => b.downloadAvailable));
  assert.ok(books.json.books.some((b) => !b.downloadAvailable));

  assert.equal((await call('GET', '/api/users/me', { token: g.json.token })).status, 403);
  assert.equal((await call('POST', '/api/auth/logout', { token: g.json.token })).status, 403);
});

test('user can fetch books after login', async () => {
  const login = await call('POST', '/api/auth/login', { body: { email: 'juan@example.com', password: 'secret123' } });
  const r = await call('GET', '/api/books', { token: login.json.token });
  assert.equal(r.status, 200);
});

test('CORS: allowed web origin accepted, other origin gets no CORS header', async () => {
  const ok = await call('GET', '/api/health', { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const bad = await call('GET', '/api/health', { headers: { Origin: 'http://evil.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
});

test('error handling: malformed JSON, unknown route, SQL-looking input', async () => {
  const bad = await call('POST', '/api/auth/login', { body: '{not json', headers: { 'Content-Type': 'application/json' } });
  assert.equal(bad.status, 400);
  assert.equal(bad.json.error.code, 'INVALID_JSON');
  assert.equal((await call('GET', '/api/nope')).status, 404);
  const inj = await call('POST', '/api/auth/login', { body: { email: "x' OR '1'='1", password: 'a' } });
  assert.equal(inj.status, 400); // rejected as invalid email, never reaches SQL
});

test('GET /api/books can search by title, author, and category', async () => {
  const g = await call('POST', '/api/auth/guest');
  const token = g.json.token;
  const title = await call('GET', '/api/books?q=dracula', { token });
  assert.equal(title.status, 200);
  assert.equal(title.json.books.length, 1);
  assert.equal(title.json.books[0].title, 'Dracula');

  const author = await call('GET', '/api/books?author=Austen', { token });
  assert.ok(author.json.books.some((b) => b.author.includes('Austen')));

  const cat = await call('GET', '/api/books?category=Mystery%20and%20Thriller', { token });
  assert.ok(cat.json.books.length >= 1);
  assert.ok(cat.json.books.every((b) => b.category === 'Mystery and Thriller'));
});

test('My Library: guests forbidden; user can save, favorite, and remove', async () => {
  const g = await call('POST', '/api/auth/guest');
  assert.equal((await call('GET', '/api/library', { token: g.json.token })).status, 403);

  const login = await call('POST', '/api/auth/login', { body: { email: 'juan@example.com', password: 'secret123' } });
  const token = login.json.token;
  const books = await call('GET', '/api/books?q=Dracula', { token });
  const bookId = books.json.books[0].id;

  const save = await call('POST', '/api/library', { token, body: { bookId, favorite: true } });
  assert.equal(save.status, 201);
  const list = await call('GET', '/api/library', { token });
  assert.equal(list.json.books.length, 1);
  assert.equal(list.json.books[0].favorite, true);

  const unfav = await call('PATCH', `/api/library/${bookId}`, { token, body: { favorite: false } });
  assert.equal(unfav.status, 200);
  const after = await call('GET', '/api/library', { token });
  assert.equal(after.json.books[0].favorite, false);

  const del = await call('DELETE', `/api/library/${bookId}`, { token });
  assert.equal(del.status, 200);
  const empty = await call('GET', '/api/library', { token });
  assert.equal(empty.json.books.length, 0);
});

test('download limits: guest 5 per session, registered user 10 per account', async () => {
  const g = await call('POST', '/api/auth/guest');
  const gToken = g.json.token;
  const catalog = await call('GET', '/api/books', { token: gToken });
  const legal = catalog.json.books.filter((b) => b.downloadAvailable);
  assert.ok(legal.length >= 6);

  for (let i = 0; i < 5; i += 1) {
    const r = await call('POST', `/api/downloads/${legal[i].id}`, { token: gToken });
    assert.equal(r.status, 200, r.json?.error?.message);
    assert.equal(r.json.remaining, 4 - i);
    assert.match(r.json.downloadUrl, /gutenberg\.org/);
  }
  const blocked = await call('POST', `/api/downloads/${legal[5].id}`, { token: gToken });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.json.error.code, 'DOWNLOAD_LIMIT');

  const g2 = await call('POST', '/api/auth/guest');
  const again = await call('POST', `/api/downloads/${legal[0].id}`, { token: g2.json.token });
  assert.equal(again.status, 200);

  const login = await call('POST', '/api/auth/login', { body: { email: 'juan@example.com', password: 'secret123' } });
  const token = login.json.token;
  for (let i = 0; i < 10; i += 1) {
    const r = await call('POST', `/api/downloads/${legal[i % legal.length].id}`, { token });
    assert.equal(r.status, 200, r.json?.error?.message);
  }
  const userBlocked = await call('POST', `/api/downloads/${legal[0].id}`, { token });
  assert.equal(userBlocked.status, 403);
  assert.equal(userBlocked.json.error.code, 'DOWNLOAD_LIMIT');

  const none = catalog.json.books.find((b) => !b.downloadAvailable);
  const noDl = await call('POST', `/api/downloads/${none.id}`, { token: g2.json.token });
  assert.equal(noDl.status, 403);
  assert.equal(noDl.json.error.code, 'NO_DOWNLOAD');
});

test('admin routes: non-admin forbidden; admin can add, edit, and delete', async () => {
  const login = await call('POST', '/api/auth/login', { body: { email: 'juan@example.com', password: 'secret123' } });
  assert.equal((await call('GET', '/api/admin/stats', { token: login.json.token })).status, 403);

  await query('UPDATE users SET is_admin = true WHERE lower(email) = $1', ['juan@example.com']);
  const adminLogin = await call('POST', '/api/auth/login', { body: { email: 'juan@example.com', password: 'secret123' } });
  const token = adminLogin.json.token;
  assert.equal(adminLogin.json.user.isAdmin, true);

  const stats = await call('GET', '/api/admin/stats', { token });
  assert.equal(stats.status, 200);
  assert.equal(stats.json.books, 200);

  const created = await call('POST', '/api/admin/books', {
    token,
    body: {
      title: 'Test Catalog Extra',
      author: 'ReadSpace Tests',
      category: 'Education',
      description: 'Temporary row for automated tests.',
      licenseNote: 'Metadata only.',
    },
  });
  assert.equal(created.status, 201);
  const id = created.json.book.id;
  const patched = await call('PATCH', `/api/admin/books/${id}`, { token, body: { description: 'Updated description.' } });
  assert.equal(patched.status, 200);
  assert.equal(patched.json.book.description, 'Updated description.');
  const deleted = await call('DELETE', `/api/admin/books/${id}`, { token });
  assert.equal(deleted.status, 200);
});

test('AI assistant searches the catalog, compares titles, and requires confirmation before save', async () => {
  const login = await call('POST', '/api/auth/login', { body: { email: 'juan@example.com', password: 'secret123' } });
  const token = login.json.token;

  const rec = await call('POST', '/api/ai/chat', {
    token,
    body: { messages: [{ role: 'user', content: 'Recommend a mystery book for the weekend' }] },
  });
  assert.equal(rec.status, 200);
  assert.ok(rec.json.toolsUsed.includes('recommend_books') || rec.json.toolsUsed.includes('search_books'));
  assert.ok(rec.json.books.length >= 1);
  assert.ok(rec.json.books.length >= 1);
  assert.ok(rec.json.books.every((b) => b.title && b.author));

  const cmp = await call('POST', '/api/ai/chat', {
    token,
    body: { messages: [{ role: 'user', content: 'compare Dracula and Frankenstein' }] },
  });
  assert.equal(cmp.status, 200);
  assert.ok(cmp.json.toolsUsed.includes('compare_books'));
  assert.ok(cmp.json.books.length >= 2);

  const details = await call('POST', '/api/ai/chat', {
    token,
    body: { messages: [{ role: 'user', content: 'tell me about Pride and Prejudice' }] },
  });
  assert.equal(details.status, 200);
  assert.ok(details.json.toolsUsed.includes('get_book_details'));
  assert.equal(details.json.books[0].title, 'Pride and Prejudice');

  const propose = await call('POST', '/api/ai/chat', {
    token,
    body: { messages: [{ role: 'user', content: 'save Dracula to my library' }] },
  });
  assert.equal(propose.status, 200);
  assert.ok(propose.json.pendingAction?.id);
  const before = await call('GET', '/api/library', { token });
  assert.equal(before.json.books.length, 0);

  const guest = await call('POST', '/api/auth/guest');
  const guestSave = await call('POST', '/api/ai/chat', {
    token: guest.json.token,
    body: { messages: [{ role: 'user', content: 'save Dracula to my library' }] },
  });
  assert.equal(guestSave.status, 200);
  assert.ok(!guestSave.json.pendingAction);

  const confirm = await call('POST', `/api/ai/actions/${propose.json.pendingAction.id}/confirm`, { token });
  assert.equal(confirm.status, 200);
  const after = await call('GET', '/api/library', { token });
  assert.equal(after.json.books.length, 1);
  assert.equal(after.json.books[0].title, 'Dracula');

  const again = await call('POST', `/api/ai/actions/${propose.json.pendingAction.id}/confirm`, { token });
  assert.equal(again.status, 400);
});
