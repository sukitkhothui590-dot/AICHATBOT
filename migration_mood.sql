-- Run this in Supabase SQL Editor to add mood column to bot_config table
ALTER TABLE bot_config
ADD COLUMN IF NOT EXISTS mood TEXT DEFAULT 'ปกติ';
