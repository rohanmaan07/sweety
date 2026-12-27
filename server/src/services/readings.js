import { pool } from '../db/pool.js';
import { HttpError, isUniqueViolation } from '../lib/errors.js';
import { SLOTS } from '../lib/validation.js';
import { clearReports } from './reportCache.js';

const MAX_READINGS_PER_DAY = SLOTS.length;
const COLUMNS = 'id, reading_date AS date, slot, value';

const SLOT_LABELS = {
  MORNING: 'a Morning (fasting)',
  AFTER_BREAKFAST: 'an After breakfast',
  AFTER_LUNCH: 'an After lunch',
  AFTER_DINNER: 'an After dinner',
};

const notFound = () => new HttpError(404, 'Reading not found.');

async function conflictError(userId, { date, slot }, excludedId = null) {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND id IS DISTINCT FROM $3::int`,
    [userId, date, excludedId],
  );
  if (rows[0].count >= MAX_READINGS_PER_DAY) {
    const message = `You can add only ${MAX_READINGS_PER_DAY} readings per day.`;
    return new HttpError(409, message, { date: message });
  }
  const message = `You already have ${SLOT_LABELS[slot]} reading for this date.`;
  return new HttpError(409, message, { slot: message });
}

export async function listReadings(userId, { date = null, page, limit }) {
  const [list, total] = await Promise.all([
    pool.query(
      `SELECT ${COLUMNS}
       FROM readings
       WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)
       ORDER BY reading_date DESC, array_position($3::text[], slot)
       LIMIT $4 OFFSET $5`,
      [userId, date, SLOTS, limit, (page - 1) * limit],
    ),
    pool.query(
      `SELECT count(*)::int AS count
       FROM readings
       WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)`,
      [userId, date],
    ),
  ]);
  return { readings: list.rows, page, limit, total: total.rows[0].count };
}

export async function getReading(userId, id) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );
  if (rows.length === 0) throw notFound();
  return rows[0];
}

export async function createReading(userId, reading) {
  try {
    const { rows } = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUMNS}`,
      [userId, reading.date, reading.slot, reading.value],
    );
    await clearReports(userId);
    return rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) throw await conflictError(userId, reading);
    throw error;
  }
}

export async function updateReading(userId, id, reading) {
  try {
    const { rows } = await pool.query(
      `UPDATE readings
       SET reading_date = $3, slot = $4, value = $5
       WHERE id = $1 AND user_id = $2
       RETURNING ${COLUMNS}`,
      [id, userId, reading.date, reading.slot, reading.value],
    );
    if (rows.length === 0) throw notFound();
    await clearReports(userId);
    return rows[0];
  } catch (error) {
    if (isUniqueViolation(error)) throw await conflictError(userId, reading, id);
    throw error;
  }
}

export async function deleteReading(userId, id) {
  const { rowCount } = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
    id,
    userId,
  ]);
  if (rowCount === 0) throw notFound();
  await clearReports(userId);
}
