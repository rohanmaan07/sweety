import pg from 'pg';
import { config } from '../config.js';

// Keep DATE columns as "YYYY-MM-DD" strings. By default pg turns them into JS
// Date objects, which can shift by a day depending on the timezone.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  connectionTimeoutMillis: 5000,
});

// Without this handler, a dropped idle connection would crash the server.
pool.on('error', (error) => console.error('Idle database client error:', error.message));
