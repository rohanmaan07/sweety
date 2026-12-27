import { getDateRange, today } from '../lib/dates.js';
import { SLOTS } from '../lib/validation.js';
import { hashPassword } from '../services/users.js';
import { pool } from './pool.js';

const PASSWORD = 'demo1234';
const PATIENT = { name: 'Demo Patient', email: 'demo@example.com', role: 'PATIENT' };
const DOCTOR = { name: 'Dr. Demo', email: 'doctor@example.com', role: 'DOCTOR' };
const BASE_VALUES = { MORNING: 95, AFTER_BREAKFAST: 140, AFTER_LUNCH: 150, AFTER_DINNER: 145 };

function sampleReadings() {
  const lastDay = today();
  const { from } = getDateRange('monthly', lastDay);
  const readings = [];

  const day = new Date(`${from}T00:00:00Z`);
  for (let index = 0; ; index += 1) {
    const date = day.toISOString().slice(0, 10);
    if (date > lastDay) return readings;

    const slots = date === lastDay ? SLOTS.slice(0, 1) : SLOTS;
    slots.forEach((slot, slotIndex) => {
      if ((index + slotIndex) % 7 === 6) return;
      const position = index * SLOTS.length + slotIndex;
      let value = BASE_VALUES[slot] + ((index * 17 + slotIndex * 11) % 41) - 15;
      if (position % 13 === 5) value += 60;
      if (position % 31 === 12) value += 120;
      if (position % 37 === 20) value = 64;
      readings.push({ date, slot, value });
    });
    day.setUTCDate(day.getUTCDate() + 1);
  }
}

async function saveUser({ name, email, role }) {
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role
     RETURNING id`,
    [name, email, await hashPassword(PASSWORD), role],
  );
  return rows[0].id;
}

try {
  const patientId = await saveUser(PATIENT);
  const doctorId = await saveUser(DOCTOR);
  await pool.query(
    `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [doctorId, patientId],
  );
  const readings = sampleReadings();
  const { rowCount } = await pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     SELECT $1, * FROM unnest($2::date[], $3::text[], $4::int[])
     ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
    [
      patientId,
      readings.map((reading) => reading.date),
      readings.map((reading) => reading.slot),
      readings.map((reading) => reading.value),
    ],
  );
  console.log(`Added ${rowCount} sample readings.`);
  console.log(`Patient: ${PATIENT.email} / ${PASSWORD}`);
  console.log(`Doctor:  ${DOCTOR.email} / ${PASSWORD}`);
} finally {
  await pool.end();
}
