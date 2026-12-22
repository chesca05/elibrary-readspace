-- E-Library AI : Phase 1 schema (PostgreSQL)
-- Safe to run more than once (IF NOT EXISTS).

-- USERS: registered accounts only. Guests are NOT stored here.
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(254) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,          -- bcrypt hash, never the real password
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
-- Emails are unique regardless of upper/lower case.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email));

-- BOOKS: catalog structure. Phase 1 holds only a few sample rows.
CREATE TABLE IF NOT EXISTS books (
  id             SERIAL PRIMARY KEY,
  title          VARCHAR(255) NOT NULL,
  author         VARCHAR(255) NOT NULL,
  category       VARCHAR(100) NOT NULL,
  description    TEXT,
  cover_url      TEXT,                           -- NULL = app draws a placeholder cover
  resource_url   TEXT,                           -- reserved for Phase 2 downloads
  published_year INTEGER,
  publisher      VARCHAR(255),
  isbn           VARCHAR(32),
  license_note   VARCHAR(255),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS books_category_idx ON books (category);
ALTER TABLE books ADD COLUMN IF NOT EXISTS isbn VARCHAR(32);
CREATE UNIQUE INDEX IF NOT EXISTS books_title_author_lower_idx ON books (lower(title), lower(author));

-- USER_LIBRARY: which user saved which book (full feature is Phase 2).
CREATE TABLE IF NOT EXISTS user_library (
  id       SERIAL PRIMARY KEY,
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id  INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, book_id)
);

-- SESSIONS (extra table): lets logout work on the server side.
-- A login token is only accepted while its session row exists.
CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE user_library ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT false;

-- One row per completed download. Guests are tracked by JWT subject (session), users by account.
CREATE TABLE IF NOT EXISTS downloads (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
  guest_id   TEXT,
  book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (user_id IS NOT NULL OR guest_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS downloads_user_idx ON downloads (user_id);
CREATE INDEX IF NOT EXISTS downloads_guest_idx ON downloads (guest_id);
CREATE INDEX IF NOT EXISTS downloads_book_idx ON downloads (book_id);

-- AI may only *propose* a save. The user confirms from the app.
CREATE TABLE IF NOT EXISTS ai_pending_actions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id    INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed   BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS ai_pending_user_idx ON ai_pending_actions (user_id);
