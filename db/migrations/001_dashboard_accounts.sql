CREATE SCHEMA IF NOT EXISTS dashboard_access;
REVOKE ALL ON SCHEMA dashboard_access FROM PUBLIC;

CREATE TABLE IF NOT EXISTS dashboard_access.faculties (
  code text PRIMARY KEY CHECK (code ~ '^[0-9]{2}$'),
  label text NOT NULL CHECK (btrim(label) <> '')
);

CREATE TABLE IF NOT EXISTS dashboard_access.accounts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9][a-z0-9._-]{2,63}$'),
  display_name text NOT NULL CHECK (btrim(display_name) <> ''),
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('super_admin', 'admin', 'faculty')),
  faculty_code text REFERENCES dashboard_access.faculties (code),
  is_active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((role = 'faculty') = (faculty_code IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS dashboard_access.sessions (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  account_id bigint NOT NULL REFERENCES dashboard_access.accounts (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS dashboard_access_sessions_account_idx
  ON dashboard_access.sessions (account_id);

ALTER TABLE dashboard_access.faculties ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboard_access.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboard_access.sessions ENABLE ROW LEVEL SECURITY;
