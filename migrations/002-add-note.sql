-- 002-add-note.sql
-- Add note column to friends table

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'friends' AND column_name = 'note'
    ) THEN
        ALTER TABLE friends ADD COLUMN note TEXT;
        RAISE NOTICE 'Added note column to friends table';
    ELSE
        RAISE NOTICE 'note column already exists in friends table';
    END IF;
END $$;
