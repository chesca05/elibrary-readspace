import pg from 'pg';
import { config } from '../config.js';

// One small wrapper so the rest of the code does not care which database is used:
//  - DATABASE_URL set  -> real PostgreSQL (production / shared database)
//  - DATABASE_URL empty -> embedded PGlite (development and automated tests only)
let dbPromise;

async function connect() {
  if (config.databaseUrl) {
    const pool = new pg.Pool({
      connectionString: config.databaseUrl,
      ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
      max: 5,
    });
    return {
      kind: 'postgres',
      query: async (text, params = []) => {
        const r = await pool.query(text, params);
        return { rows: r.rows, rowCount: r.rowCount };
      },
      exec: (sql) => pool.query(sql),
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite(config.pgliteDir);
  await db.waitReady;
  return {
    kind: 'pglite',
    query: async (text, params = []) => {
      const r = await db.query(text, params);
      return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
    },
    exec: (sql) => db.exec(sql),
    close: () => db.close(),
  };
}

export function getDb() {
  if (!dbPromise) dbPromise = connect();
  return dbPromise;
}
export async function query(text, params) {
  return (await getDb()).query(text, params);
}
export async function closeDb() {
  if (dbPromise) await (await dbPromise).close();
  dbPromise = undefined;
}
