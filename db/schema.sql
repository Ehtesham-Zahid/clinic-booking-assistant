-- ShifaCare schema. Idempotent: safe to run on every deploy.

CREATE TABLE IF NOT EXISTS doctors (
  id          INTEGER PRIMARY KEY,
  key         TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  speciality  TEXT NOT NULL,
  work_days   INTEGER[] NOT NULL,
  start_time  TEXT NOT NULL,
  end_time    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  email          TEXT UNIQUE NOT NULL,
  password_hash  TEXT NOT NULL,
  name           TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('PATIENT', 'RECEPTION', 'DOCTOR')),
  doctor_id      INTEGER REFERENCES doctors(id)
);

-- slot = clinic-local "YYYY-MM-DDTHH:MM" (Asia/Karachi). Kept as text so there is no timezone drift.
CREATE TABLE IF NOT EXISTS appointments (
  id          SERIAL PRIMARY KEY,
  doctor_id   INTEGER NOT NULL REFERENCES doctors(id),
  patient_id  INTEGER NOT NULL REFERENCES users(id),
  slot        TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('BOOKED', 'CANCELLED')),
  reason      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The double-booking guard: a doctor can hold only one BOOKED appointment per slot,
-- even if two patients press Confirm at the same moment.
CREATE UNIQUE INDEX IF NOT EXISTS appointments_doctor_slot_booked
  ON appointments (doctor_id, slot) WHERE status = 'BOOKED';

CREATE TABLE IF NOT EXISTS change_log (
  id              SERIAL PRIMARY KEY,
  appointment_id  INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  action          TEXT NOT NULL CHECK (action IN ('CREATED', 'RESCHEDULED', 'CANCELLED')),
  old_slot        TEXT,
  new_slot        TEXT,
  by_user_id      INTEGER REFERENCES users(id),
  by_role         TEXT NOT NULL,
  at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content     TEXT NOT NULL,
  meta        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_messages_user ON chat_messages (user_id, id);

-- A change the assistant proposed. Nothing in appointments changes until the patient confirms it.
CREATE TABLE IF NOT EXISTS pending_actions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('BOOK', 'RESCHEDULE', 'CANCEL')),
  payload     JSONB NOT NULL,
  status      TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'DISCARDED', 'FAILED')),
  result      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
