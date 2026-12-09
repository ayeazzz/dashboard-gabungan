ALTER TABLE dashboard_access.accounts
  ADD COLUMN IF NOT EXISTS dashboard_mask smallint NOT NULL DEFAULT 7
  CHECK (dashboard_mask BETWEEN 0 AND 7);
