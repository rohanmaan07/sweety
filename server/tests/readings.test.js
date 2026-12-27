import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SLOTS } from '../src/lib/validation.js';
import { addReading, loginAs, setupDatabase } from './helpers.js';

setupDatabase();

const MAX_MESSAGE = 'You can add only 4 readings per day.';
const LUNCH_MESSAGE = 'You already have an After lunch reading for this date.';

let agent;

beforeEach(async () => {
  agent = await loginAs();
});

const fillDay = (date) => Promise.all(SLOTS.map((slot) => addReading(agent, { date, slot })));

describe('adding a reading', () => {
  it('saves and returns it', async () => {
    const res = await addReading(agent, { slot: 'AFTER_LUNCH', value: 142 });
    expect(res.status).toBe(201);
    expect(res.body.reading).toEqual({
      id: expect.any(Number),
      date: '2026-10-15',
      slot: 'AFTER_LUNCH',
      value: 142,
    });
  });

  it.each([undefined, null, ''])('asks for a value when it is %j', async (value) => {
    const res = await agent
      .post('/api/readings')
      .send({ date: '2026-10-15', slot: 'MORNING', value });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please enter a glucose value.');
    expect(res.body.fields).toEqual({ value: 'Please enter a glucose value.' });
  });

  it.each([39, 601, 100.5, -100, 0, 'abc', true])('rejects the value %j', async (value) => {
    const res = await addReading(agent, { value });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it.each([40, 600])('accepts the boundary value %i', async (value) => {
    expect((await addReading(agent, { value })).status).toBe(201);
  });

  it('rejects a second reading for the same slot and date', async () => {
    await addReading(agent, { slot: 'AFTER_LUNCH' });
    const res = await addReading(agent, { slot: 'AFTER_LUNCH', value: 180 });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: LUNCH_MESSAGE, fields: { slot: LUNCH_MESSAGE } });
  });

  it('rejects a fifth reading for the day', async () => {
    await fillDay('2026-10-15');
    const res = await addReading(agent, { slot: 'AFTER_LUNCH' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe(MAX_MESSAGE);
  });

  it('keeps only one of two identical simultaneous requests', async () => {
    const results = await Promise.all([addReading(agent), addReading(agent)]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
  });

  it('rejects a future date', async () => {
    const res = await addReading(agent, { date: '2026-10-16' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  it('decides what today is in the app timezone, not in UTC', async () => {
    vi.setSystemTime(new Date('2026-10-15T19:00:00Z'));
    expect((await addReading(agent, { date: '2026-10-16' })).status).toBe(201);
  });

  it.each(['2026-02-30', '15-10-2026', '0000-01-01', '', null])(
    'rejects the invalid date %j',
    async (date) => {
      const res = await addReading(agent, { date });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Please choose a valid date.');
    },
  );

  it('rejects an unknown slot', async () => {
    const res = await addReading(agent, { slot: 'MIDNIGHT' });
    expect(res.status).toBe(400);
    expect(res.body.fields).toEqual({ slot: 'Please choose a valid slot.' });
  });
});

describe('editing a reading', () => {
  const edit = (id, body) =>
    agent
      .put(`/api/readings/${id}`)
      .send({ date: '2026-10-15', slot: 'AFTER_LUNCH', value: 120, ...body });

  it('can change only the value, even when the day is full', async () => {
    const results = await fillDay('2026-10-15');
    const lunch = results.map((res) => res.body.reading).find((r) => r.slot === 'AFTER_LUNCH');
    const res = await edit(lunch.id, { value: 175 });
    expect(res.status).toBe(200);
    expect(res.body.reading).toEqual({ ...lunch, value: 175 });
  });

  it('cannot move into a slot that is taken', async () => {
    await addReading(agent, { slot: 'AFTER_LUNCH' });
    const { reading } = (await addReading(agent, { slot: 'MORNING' })).body;
    const res = await edit(reading.id);
    expect(res.status).toBe(409);
    expect(res.body.error).toBe(LUNCH_MESSAGE);
  });

  it('reports a taken slot, not the daily limit, within a full day', async () => {
    const results = await fillDay('2026-10-15');
    const morning = results.map((res) => res.body.reading).find((r) => r.slot === 'MORNING');
    expect((await edit(morning.id)).body.error).toBe(LUNCH_MESSAGE);
  });

  it('cannot move to a day that already has 4 readings', async () => {
    await fillDay('2026-10-14');
    const { reading } = (await addReading(agent)).body;
    const res = await edit(reading.id, { date: '2026-10-14' });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe(MAX_MESSAGE);
  });

  it('applies the same validation as adding', async () => {
    const { reading } = (await addReading(agent)).body;
    expect((await edit(reading.id, { value: 601 })).status).toBe(400);
    expect((await edit(reading.id, { date: '2026-10-16' })).status).toBe(400);
  });
});

describe('viewing and deleting', () => {
  it('lists one day in slot order', async () => {
    await addReading(agent, { slot: 'AFTER_DINNER' });
    await addReading(agent, { slot: 'MORNING' });
    await addReading(agent, { slot: 'AFTER_LUNCH' });
    await addReading(agent, { date: '2026-10-14' });
    const { body } = await agent.get('/api/readings?date=2026-10-15');
    expect(body.readings.map((r) => r.slot)).toEqual(['MORNING', 'AFTER_LUNCH', 'AFTER_DINNER']);
    expect(body.total).toBe(3);
  });

  it('pages through all readings, newest first', async () => {
    for (const date of ['2026-10-12', '2026-10-14', '2026-10-13']) await addReading(agent, { date });
    const { body } = await agent.get('/api/readings?page=2&limit=2');
    expect(body).toMatchObject({ page: 2, limit: 2, total: 3 });
    expect(body.readings.map((r) => r.date)).toEqual(['2026-10-12']);
  });

  it.each(['page=0', 'page=abc', 'limit=101', 'limit=1.5', 'date=nope'])(
    'rejects the query %s',
    async (query) => {
      expect((await agent.get(`/api/readings?${query}`)).status).toBe(400);
    },
  );

  it('deletes a reading, which frees its slot', async () => {
    const { reading } = (await addReading(agent)).body;
    expect((await agent.delete(`/api/readings/${reading.id}`)).status).toBe(204);
    expect((await agent.get(`/api/readings/${reading.id}`)).status).toBe(404);
    expect((await agent.delete(`/api/readings/${reading.id}`)).status).toBe(404);
    expect((await addReading(agent)).status).toBe(201);
  });

  it.each(['abc', '0', '99999999999'])('returns 404 for the id %s', async (id) => {
    expect((await agent.get(`/api/readings/${id}`)).status).toBe(404);
  });
});

describe("another user's readings", () => {
  it('cannot be seen, edited or deleted', async () => {
    const { reading } = (await addReading(agent)).body;
    const path = `/api/readings/${reading.id}`;
    const other = await loginAs('ravi@example.com');

    expect((await other.get('/api/readings')).body.readings).toEqual([]);
    expect((await other.get(path)).status).toBe(404);
    expect((await other.put(path).send({ ...reading, value: 300 })).status).toBe(404);
    expect((await other.delete(path)).status).toBe(404);
    expect((await agent.get(path)).body.reading).toEqual(reading);
  });

  it('do not use up slots', async () => {
    await addReading(agent);
    const other = await loginAs('ravi@example.com');
    expect((await addReading(other)).status).toBe(201);
  });
});
