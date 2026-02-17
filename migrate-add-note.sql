-- 迁移脚本：为friends表添加note列
-- 如果note列不存在，则添加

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
