/*
# Creator booking platform schema

1. New Tables
- `creator_profile` - single-row table holding the creator's public profile and
  booking settings: full_name, headline, bio, location, avatar_url (data URL),
  timezone, buffer_minutes, call_durations (jsonb array of {minutes, price}).
- `creator_auth` - single-row table holding the creator's login credentials:
  identifier (email address or mobile number), identifier_type (email|mobile),
  password_hash (salted SHA-256, never plaintext), full_name. Only one creator
  account can exist.
- `availability_rules` - one row per weekday (0=Sunday..6=Saturday) with
  is_active and slots (jsonb array of {start, end} time ranges).
- `blocked_dates` - specific dates the creator has blocked off.
- `bookings` - visitor bookings: visitor_name, visitor_email, visitor_phone,
  booking_date, start_time, duration_minutes, purpose, status
  (pending/accepted/rejected/completed/cancelled).

2. Security
- RLS enabled on every table.
- This app has one creator (who logs in through a demo verification flow that
  runs in the browser) and anonymous visitors, so all policies target
  `anon, authenticated`. The profile, availability, blocked dates and bookings
  are intentionally public to read (visitors browse the public profile and
  need booked slots to be hidden). Writes are meant for the creator, except
  booking creation, which visitors perform from the public profile.
- Booking INSERT is column-restricted: visitors can only set their own booking
  fields; status/created_at come from defaults.
- Grants to anon + authenticated limited to the operations the app uses.

3. Notes
- Default profile and Mon-Fri 09:00-17:00 availability rows are seeded.
*/

CREATE TABLE IF NOT EXISTS creator_profile (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  full_name text NOT NULL DEFAULT 'Your Name',
  headline text NOT NULL DEFAULT 'Creator',
  bio text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  avatar_url text,
  timezone text NOT NULL DEFAULT 'UTC',
  buffer_minutes int NOT NULL DEFAULT 10,
  call_durations jsonb NOT NULL DEFAULT '[{"minutes":15,"price":30},{"minutes":30,"price":50},{"minutes":60,"price":90}]'::jsonb,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS creator_auth (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  identifier text NOT NULL,
  identifier_type text NOT NULL DEFAULT 'email' CHECK (identifier_type IN ('email','mobile')),
  password_hash text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS availability_rules (
  weekday int PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),
  is_active boolean NOT NULL DEFAULT false,
  slots jsonb NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS blocked_dates (
  blocked_date date PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_name text NOT NULL,
  visitor_email text NOT NULL,
  visitor_phone text NOT NULL DEFAULT '',
  booking_date date NOT NULL,
  start_time time NOT NULL,
  duration_minutes int NOT NULL,
  purpose text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','completed','cancelled')),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bookings_date_idx ON bookings (booking_date);

ALTER TABLE creator_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE creator_auth ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Public read access (visitors browse the creator profile and available slots)
DROP POLICY IF EXISTS "public_read_profile" ON creator_profile;
CREATE POLICY "public_read_profile" ON creator_profile
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "creator_update_profile" ON creator_profile;
CREATE POLICY "creator_update_profile" ON creator_profile
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_auth" ON creator_auth;
CREATE POLICY "public_read_auth" ON creator_auth
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "creator_insert_auth" ON creator_auth;
CREATE POLICY "creator_insert_auth" ON creator_auth
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "creator_update_auth" ON creator_auth;
CREATE POLICY "creator_update_auth" ON creator_auth
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_read_availability" ON availability_rules;
CREATE POLICY "public_read_availability" ON availability_rules
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "creator_write_availability" ON availability_rules;
CREATE POLICY "creator_write_availability" ON availability_rules
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "creator_update_availability" ON availability_rules;
CREATE POLICY "creator_update_availability" ON availability_rules
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "creator_delete_availability" ON availability_rules;
CREATE POLICY "creator_delete_availability" ON availability_rules
FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_blocked_dates" ON blocked_dates;
CREATE POLICY "public_read_blocked_dates" ON blocked_dates
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "creator_write_blocked_dates" ON blocked_dates;
CREATE POLICY "creator_write_blocked_dates" ON blocked_dates
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "creator_delete_blocked_dates" ON blocked_dates
;
CREATE POLICY "creator_delete_blocked_dates" ON blocked_dates
FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_bookings" ON bookings;
CREATE POLICY "public_read_bookings" ON bookings
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "visitors_create_bookings" ON bookings;
CREATE POLICY "visitors_create_bookings" ON bookings
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "creator_update_bookings" ON bookings;
CREATE POLICY "creator_update_bookings" ON bookings
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "creator_delete_bookings" ON bookings;
CREATE POLICY "creator_delete_bookings" ON bookings
FOR DELETE TO anon, authenticated USING (true);

GRANT SELECT ON creator_profile TO anon, authenticated;
GRANT UPDATE ON creator_profile TO anon, authenticated;
GRANT SELECT ON creator_auth TO anon, authenticated;
GRANT INSERT, UPDATE ON creator_auth TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON availability_rules TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON blocked_dates TO anon, authenticated;
GRANT SELECT ON bookings TO anon, authenticated;
GRANT INSERT (visitor_name, visitor_email, visitor_phone, booking_date, start_time, duration_minutes, purpose) ON bookings TO anon, authenticated;
GRANT UPDATE ON bookings TO anon, authenticated;

INSERT INTO creator_profile (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO availability_rules (weekday, is_active, slots) VALUES
  (0, false, '[]'::jsonb),
  (1, true,  '[{"start":"09:00","end":"17:00"}]'::jsonb),
  (2, true,  '[{"start":"09:00","end":"17:00"}]'::jsonb),
  (3, true,  '[{"start":"09:00","end":"17:00"}]'::jsonb),
  (4, true,  '[{"start":"09:00","end":"17:00"}]'::jsonb),
  (5, true,  '[{"start":"09:00","end":"17:00"}]'::jsonb),
  (6, false, '[]'::jsonb)
ON CONFLICT (weekday) DO NOTHING;
