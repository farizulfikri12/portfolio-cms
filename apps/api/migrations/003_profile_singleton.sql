DELETE FROM profile
WHERE id IN (
  SELECT id FROM profile
  ORDER BY updated_at DESC, id DESC
  OFFSET 1
);

ALTER TABLE profile ADD COLUMN IF NOT EXISTS singleton BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE profile SET singleton = TRUE WHERE singleton = FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS profile_one_row ON profile (singleton);

ALTER TABLE profile DROP CONSTRAINT IF EXISTS profile_singleton_true;
ALTER TABLE profile ADD CONSTRAINT profile_singleton_true CHECK (singleton);
