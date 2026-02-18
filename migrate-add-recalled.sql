-- migrate-add-recalled.sql
-- Add is_recalled column to messages table

ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_recalled BOOLEAN DEFAULT FALSE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS recalled_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_messages_is_recalled ON messages(is_recalled);
