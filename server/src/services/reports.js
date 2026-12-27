import { pool } from '../db/pool.js';
import { getDateRange } from '../lib/dates.js';
import { SLOTS } from '../lib/validation.js';
import { cachedReport } from './reportCache.js';

async function getStats(userId, from, to) {
  const { rows } = await pool.query(
    `SELECT max(value) AS highest,
            min(value) AS lowest,
            round(avg(value), 1)::float8 AS average,
            count(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to],
  );
  return rows[0];
}

async function getReadings(userId, from, to) {
  const { rows } = await pool.query(
    `SELECT id, reading_date AS date, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
     ORDER BY reading_date, array_position($4::text[], slot)`,
    [userId, from, to, SLOTS],
  );
  return rows;
}

export function getReport(userId, type, date) {
  return cachedReport(userId, `${type}:${date}`, async () => {
    const { from, to } = getDateRange(type, date);
    const report = { type, from, to, ...(await getStats(userId, from, to)) };
    if (type === 'daily') report.readings = await getReadings(userId, from, to);
    return report;
  });
}

export function getTrend(userId, date) {
  return cachedReport(userId, `trend:${date}`, async () => {
    const { from, to } = getDateRange('month-to-date', date);
    return { from, to, readings: await getReadings(userId, from, to) };
  });
}
