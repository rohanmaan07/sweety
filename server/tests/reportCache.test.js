import { once } from 'node:events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pool } from '../src/db/pool.js';
import { redis } from '../src/lib/redis.js';
import { addReading, loginAs, setupDatabase } from './helpers.js';

describe.skipIf(!redis)('report cache', () => {
  setupDatabase();

  let agent;

  beforeEach(async () => {
    if (redis.status !== 'ready') await once(redis, 'ready');
    await redis.flushdb();
    agent = await loginAs();
  });

  const daily = async () => (await agent.get('/api/reports/daily?date=2026-10-15')).body;
  const changeBehindTheCache = () => pool.query('UPDATE readings SET value = 300');

  it('serves a repeated report from Redis', async () => {
    await addReading(agent, { value: 100 });
    const first = await daily();
    await changeBehindTheCache();
    expect(await daily()).toEqual(first);
  });

  it('is cleared when a reading is added, edited or deleted', async () => {
    expect((await daily()).count).toBe(0);
    const { reading } = (await addReading(agent, { value: 100 })).body;
    expect((await daily()).highest).toBe(100);
    await agent.put(`/api/readings/${reading.id}`).send({ ...reading, value: 200 });
    expect((await daily()).highest).toBe(200);
    await agent.delete(`/api/readings/${reading.id}`);
    expect((await daily()).count).toBe(0);
  });

  it('is separate for each user', async () => {
    await addReading(agent, { value: 100 });
    await daily();
    const other = await loginAs('ravi@example.com');
    expect((await other.get('/api/reports/daily?date=2026-10-15')).body.count).toBe(0);
  });

  it('falls back to the database when Redis fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const command of ['get', 'set', 'incr']) {
      vi.spyOn(redis, command).mockRejectedValue(new Error('down'));
    }
    expect((await addReading(agent, { value: 100 })).status).toBe(201);
    expect((await daily()).highest).toBe(100);
  });
});
