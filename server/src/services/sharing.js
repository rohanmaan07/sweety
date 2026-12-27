import { pool } from '../db/pool.js';
import { getDateRange, shiftDate, today } from '../lib/dates.js';
import { HttpError } from '../lib/errors.js';
import { SLOTS } from '../lib/validation.js';

export async function listDoctors(patientId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email
     FROM doctor_patients dp JOIN users u ON u.id = dp.doctor_id
     WHERE dp.patient_id = $1
     ORDER BY u.name, u.id`,
    [patientId],
  );
  return rows;
}

export async function addDoctor(patientId, email) {
  const { rows } = await pool.query(
    `SELECT id, name, email FROM users WHERE email = $1 AND role = 'DOCTOR'`,
    [email],
  );
  if (rows.length === 0) {
    const message = 'No doctor account uses this email.';
    throw new HttpError(404, message, { email: message });
  }
  await pool.query(
    `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [rows[0].id, patientId],
  );
  return rows[0];
}

export async function removeDoctor(patientId, doctorId) {
  const { rowCount } = await pool.query(
    'DELETE FROM doctor_patients WHERE patient_id = $1 AND doctor_id = $2',
    [patientId, doctorId],
  );
  if (rowCount === 0) throw new HttpError(404, 'Doctor not found.');
}

export async function listPatients(doctorId) {
  const now = today();
  const monthStart = getDateRange('month-to-date', now).from;
  const weekStart = shiftDate(now, -6);
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email,
            (SELECT json_build_object('date', r.reading_date, 'slot', r.slot, 'value', r.value)
             FROM readings r
             WHERE r.user_id = u.id
             ORDER BY r.reading_date DESC, array_position($2::text[], r.slot) DESC
             LIMIT 1) AS latest,
            (SELECT coalesce(json_agg(
                      json_build_object('date', r.reading_date, 'slot', r.slot, 'value', r.value)
                      ORDER BY r.reading_date, array_position($2::text[], r.slot)), '[]')
             FROM readings r
             WHERE r.user_id = u.id AND r.reading_date >= $3) AS readings
     FROM doctor_patients dp JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1
     ORDER BY u.name, u.id`,
    [doctorId, SLOTS, monthStart < weekStart ? monthStart : weekStart],
  );
  return rows;
}

export async function getPatient(doctorId, patientId) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email
     FROM doctor_patients dp JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1 AND dp.patient_id = $2`,
    [doctorId, patientId],
  );
  if (rows.length === 0) throw new HttpError(404, 'Patient not found.');
  return rows[0];
}
