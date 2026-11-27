-- We use IF NOT EXISTS because we already ran this manually in psql
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'PENDING';

-- Add constraint safely
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_withdrawal_status'
    ) THEN
ALTER TABLE withdrawals ADD CONSTRAINT chk_withdrawal_status
    CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'));
END IF;
END $$;