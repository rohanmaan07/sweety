import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { redis } from '../src/lib/redis.js';

let userId;

function insertReading({ date = '2026-10-15', slot = 'MORNING', value = 100 } = {}) {
  return pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [userId, date, slot, value],
  );
}

beforeAll(async () => {
  await pool.query(await readFile(new URL('../src/db/schema.sql', import.meta.url), 'utf8'));
});

beforeEach(async () => {
  await pool.query('TRUNCATE users CASCADE');
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Test', 'test@example.com', 'x') RETURNING id`,
  );
  userId = rows[0].id;
});

afterAll(async () => {
  redis?.disconnect();
  await pool.end();
});

describe('app', () => {
  it('reports healthy when the database is reachable', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns JSON for unknown routes and malformed JSON', async () => {
    expect((await request(app).get('/api/nope')).status).toBe(404);
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid request.' });
  });
});

describe('readings table', () => {
  it('returns dates as plain YYYY-MM-DD strings', async () => {
    const { rows } = await insertReading({ date: '2026-10-15' });
    expect(rows[0].reading_date).toBe('2026-10-15');
  });

  it('rejects a second reading for the same slot and day', async () => {
    await insertReading();
    await expect(insertReading()).rejects.toMatchObject({ code: '23505' });
  });

  it.each([39, 601])('rejects the out-of-range value %i', async (value) => {
    await expect(insertReading({ value })).rejects.toMatchObject({ code: '23514' });
  });

  it.each([40, 600])('accepts the boundary value %i', async (value) => {
    const { rows } = await insertReading({ value });
    expect(rows[0].value).toBe(value);
  });
});
