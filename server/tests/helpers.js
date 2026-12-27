import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { app } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { redis } from '../src/lib/redis.js';

export function setupDatabase({ now = '2026-10-15T06:00:00Z' } = {}) {
  beforeAll(async () => {
    await pool.query(await readFile(new URL('../src/db/schema.sql', import.meta.url), 'utf8'));
  });
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(now) });
    await pool.query('TRUNCATE users CASCADE');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  afterAll(async () => {
    redis?.disconnect();
    await pool.end();
  });
}

export const account = { name: 'Asha', email: 'asha@example.com', password: 'password123' };

export async function loginAs(email = account.email, role = 'PATIENT') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ ...account, email, role });
  if (res.status !== 201) throw new Error(`Could not register ${email}: ${res.text}`);
  return agent;
}

export function addReading(agent, { date = '2026-10-15', slot = 'MORNING', value = 100 } = {}) {
  return agent.post('/api/readings').send({ date, slot, value });
}
