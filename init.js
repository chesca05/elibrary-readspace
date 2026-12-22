import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { getDb, closeDb } from './index.js';
import { seedCatalog } from './seedCatalog.js';
import { config } from '../config.js';

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../database');

async function bootstrapAdmin(db) {
  if (!config.adminEmail || config.adminPassword.length < 8) return;
  const existing = await db.query('SELECT id FROM users WHERE lower(email) = $1', [config.adminEmail]);
  if (existing.rows.length) {
    await db.query('UPDATE users SET is_admin = true WHERE id = $1', [existing.rows[0].id]);
    return;
  }
  const hash = await bcrypt.hash(config.adminPassword, config.bcryptRounds);
  await db.query(
    'INSERT INTO users (full_name, email, password_hash, is_admin) VALUES ($1, $2, $3, true)',
    ['Administrator', config.adminEmail, hash],
  );
}

// Creates tables (if missing) and upserts the 200-book catalog without duplicating titles.
export async function initDb({ seed = true } = {}) {
  const db = await getDb();
  await db.exec(await readFile(path.join(dbDir, 'schema.sql'), 'utf8'));
  if (seed) {
    await seedCatalog(db);
    await bootstrapAdmin(db);
  }
  return db.kind;
}

// Allows: npm run db:init
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  initDb().then((kind) => { console.log(`Database ready (${kind}).`); return closeDb(); })
    .catch((e) => { console.error('DB init failed:', e.message); process.exit(1); });
}
