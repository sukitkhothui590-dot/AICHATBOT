-- Run this in Supabase SQL Editor to add reaction column to conversations table
ALTER TABLE conversations
ADD COLUMN IF NOT EXISTS reaction TEXT DEFAULT NULL;
