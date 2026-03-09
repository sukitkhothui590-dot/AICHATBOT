-- Run this in Supabase SQL Editor to add gender and avatar columns to existing bot_config table
ALTER TABLE bot_config
ADD COLUMN IF NOT EXISTS gender TEXT NOT NULL DEFAULT 'female'
CHECK (gender IN ('male', 'female', 'nonbinary'));

ALTER TABLE bot_config
ADD COLUMN IF NOT EXISTS avatar TEXT DEFAULT '';
