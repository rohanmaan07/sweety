CREATE TABLE IF NOT EXISTS users (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS readings (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  slot         TEXT NOT NULL CHECK (
    slot IN ('MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER')
  ),
  value        INTEGER NOT NULL CHECK (value BETWEEN 40 AND 600),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- One reading per slot per day. With 4 slots this also caps a day at 4
  -- readings, and its index covers our lookups by user and date.
  UNIQUE (user_id, reading_date, slot)
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'PATIENT'
  CHECK (role IN ('PATIENT', 'DOCTOR'));

CREATE TABLE IF NOT EXISTS doctor_patients (
  doctor_id  INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (patient_id, doctor_id)
);

CREATE INDEX IF NOT EXISTS doctor_patients_doctor_id_idx ON doctor_patients (doctor_id);
