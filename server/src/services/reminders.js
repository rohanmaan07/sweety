import { pool } from '../db/pool.js';
import { SLOTS } from '../lib/validation.js';

export async function findPatientsToRemind(date) {
  const { rows } = await pool.query(
    `SELECT u.id, count(r.id)::int AS count
     FROM users u
     LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1
     WHERE u.role = 'PATIENT'
     GROUP BY u.id
     HAVING count(r.id) < $2
     ORDER BY u.id`,
    [date, SLOTS.length],
  );
  return rows;
}

export async function logReminders(date) {
  const patients = await findPatientsToRemind(date);
  for (const { id, count } of patients) {
    console.log(`Reminder: user ${id} has ${count} of ${SLOTS.length} readings for ${date}.`);
  }
  console.log(`${patients.length} reminders logged for ${date}.`);
  return patients.length;
}
