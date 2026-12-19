CREATE TABLE IF NOT EXISTS bookings (
  id BIGSERIAL PRIMARY KEY,
  booking_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  education TEXT NOT NULL DEFAULT '',
  current_status TEXT NOT NULL DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'Telugu',
  knowledge_level TEXT NOT NULL DEFAULT '',
  goals TEXT NOT NULL DEFAULT '',
  start_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment',
  payment_reference TEXT,
  meet_link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS bookings_unique_active_email
  ON bookings (lower(email))
  WHERE status IN ('pending_payment','payment_submitted','confirmed','completed');
CREATE UNIQUE INDEX IF NOT EXISTS bookings_unique_active_phone
  ON bookings (phone)
  WHERE status IN ('pending_payment','payment_submitted','confirmed','completed');
CREATE UNIQUE INDEX IF NOT EXISTS bookings_unique_active_slot
  ON bookings (start_at)
  WHERE status IN ('pending_payment','payment_submitted','confirmed');
CREATE INDEX IF NOT EXISTS bookings_start_at_idx ON bookings (start_at);
CREATE INDEX IF NOT EXISTS bookings_status_created_idx ON bookings (status, created_at DESC);
