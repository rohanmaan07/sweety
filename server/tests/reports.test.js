import { beforeEach, describe, expect, it } from 'vitest';
import { getDateRange } from '../src/lib/dates.js';
import { addReading, loginAs, setupDatabase } from './helpers.js';

setupDatabase();

let agent;

beforeEach(async () => {
  agent = await loginAs();
});

const report = async (type, date = '2026-10-15') =>
  (await agent.get(`/api/reports/${type}?date=${date}`)).body;

describe('getDateRange', () => {
  it.each([
    ['daily', '2026-10-15', '2026-10-15', '2026-10-15'],
    ['month-to-date', '2026-10-15', '2026-10-01', '2026-10-15'],
    ['month-to-date', '2026-10-01', '2026-10-01', '2026-10-01'],
    ['monthly', '2026-10-15', '2026-09-01', '2026-09-30'],
    ['monthly', '2026-10-31', '2026-09-01', '2026-09-30'],
    ['monthly', '2026-01-10', '2025-12-01', '2025-12-31'],
    ['monthly', '2026-03-31', '2026-02-01', '2026-02-28'],
    ['monthly', '2028-03-01', '2028-02-01', '2028-02-29'],
  ])('%s for %s is %s to %s', (type, date, from, to) => {
    expect(getDateRange(type, date)).toEqual({ from, to });
  });
});

describe('reports', () => {
  it('daily shows the stats and each reading in slot order', async () => {
    await addReading(agent, { slot: 'AFTER_LUNCH', value: 151 });
    await addReading(agent, { slot: 'MORNING', value: 90 });
    await addReading(agent, { slot: 'AFTER_BREAKFAST', value: 140 });
    await addReading(agent, { date: '2026-10-14', value: 500 });

    const body = await report('daily');
    expect(body).toMatchObject({ highest: 151, lowest: 90, average: 127, count: 3 });
    expect(body.readings.map(({ slot, value }) => [slot, value])).toEqual([
      ['MORNING', 90],
      ['AFTER_BREAKFAST', 140],
      ['AFTER_LUNCH', 151],
    ]);
  });

  it('month-to-date covers the 1st up to the selected date', async () => {
    await addReading(agent, { date: '2026-09-30', value: 400 });
    await addReading(agent, { date: '2026-10-01', value: 100 });
    await addReading(agent, { date: '2026-10-10', value: 101 });
    await addReading(agent, { date: '2026-10-11', value: 500 });

    expect(await report('month-to-date', '2026-10-10')).toEqual({
      type: 'month-to-date',
      from: '2026-10-01',
      to: '2026-10-10',
      highest: 101,
      lowest: 100,
      average: 100.5,
      count: 2,
    });
  });

  it('monthly covers the whole previous month', async () => {
    await addReading(agent, { date: '2026-08-31', value: 500 });
    await addReading(agent, { date: '2026-09-01', value: 100 });
    await addReading(agent, { date: '2026-09-30', value: 120 });
    await addReading(agent, { date: '2026-10-01', value: 500 });
    expect(await report('monthly')).toMatchObject({ highest: 120, lowest: 100, count: 2 });
  });

  it('trend lists every reading from the 1st up to the selected date', async () => {
    await addReading(agent, { date: '2026-09-30' });
    await addReading(agent, { date: '2026-10-02', slot: 'AFTER_DINNER', value: 150 });
    await addReading(agent, { date: '2026-10-02', slot: 'MORNING', value: 90 });
    await addReading(agent, { date: '2026-10-01', value: 100 });
    await addReading(agent, { date: '2026-10-15' });

    const body = await report('trend', '2026-10-14');
    expect(body).toMatchObject({ from: '2026-10-01', to: '2026-10-14' });
    expect(body.readings.map(({ date, value }) => [date, value])).toEqual([
      ['2026-10-01', 100],
      ['2026-10-02', 90],
      ['2026-10-02', 150],
    ]);
  });

  it('rounds the average to 1 decimal', async () => {
    await addReading(agent, { slot: 'MORNING', value: 100 });
    await addReading(agent, { slot: 'AFTER_BREAKFAST', value: 100 });
    await addReading(agent, { slot: 'AFTER_LUNCH', value: 101 });
    expect((await report('daily')).average).toBe(100.3);
  });

  it('returns empty stats when there are no readings', async () => {
    const empty = { highest: null, lowest: null, average: null, count: 0 };
    expect(await report('daily')).toMatchObject({ ...empty, readings: [] });
    expect(await report('monthly')).toMatchObject(empty);
  });

  it("never includes another user's readings", async () => {
    await addReading(await loginAs('ravi@example.com'), { value: 300 });
    expect((await report('daily')).count).toBe(0);
  });

  it.each(['daily', 'daily?date=2026-13-01'])('needs a valid date: %s', async (path) => {
    const res = await agent.get(`/api/reports/${path}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please choose a valid date.');
  });
});
