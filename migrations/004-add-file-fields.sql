-- 004-add-file-fields.sql
-- Add file fields to messages table

ALTER TABLE messages ADD COLUMN IF NOT EXISTS message_type VARCHAR(20) DEFAULT 'text';
ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_url TEXT;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS file_name VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_messages_message_type ON messages(message_type);
