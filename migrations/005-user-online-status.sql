-- 005-user-online-status.sql
-- Add online status fields to users table

ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_users_is_online ON users(is_online);
