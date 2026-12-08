CREATE TABLE IF NOT EXISTS dashboard_access.login_attempts (
  username text PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 8)
);

CREATE INDEX IF NOT EXISTS dashboard_access_login_attempts_expiry_idx
  ON dashboard_access.login_attempts (expires_at);

ALTER TABLE dashboard_access.login_attempts ENABLE ROW LEVEL SECURITY;
