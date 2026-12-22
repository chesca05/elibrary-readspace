import { config } from './config.js';
import { initDb } from './db/init.js';
import { createApp } from './app.js';

const kind = await initDb();
if (kind === 'pglite') console.warn('Using embedded PGlite (development only, data is lost on restart). Set DATABASE_URL for PostgreSQL.');

const onReady = () => console.log(`E-Library AI API running on port ${config.port} (${config.env})`);
const app = createApp();
if (config.host) app.listen(config.port, config.host, onReady);
else app.listen(config.port, onReady);
