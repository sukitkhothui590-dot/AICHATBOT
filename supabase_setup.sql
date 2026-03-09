-- ============================================
-- Chatbot Database Schema for Supabase
-- ============================================

-- Bot configuration: name, gender, personality
CREATE TABLE bot_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_name TEXT NOT NULL DEFAULT 'น้องบอท',
  avatar TEXT DEFAULT '',
  gender TEXT NOT NULL DEFAULT 'female' CHECK (gender IN ('male', 'female', 'nonbinary')),
  personality TEXT NOT NULL DEFAULT 'เป็นมิตร ใจดี พูดจาสุภาพ ชอบช่วยเหลือผู้คน',
  system_prompt TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Long-term memories extracted from conversations
CREATE TABLE memories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id UUID REFERENCES bot_config(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  memory_type TEXT DEFAULT 'fact',
  importance INTEGER DEFAULT 5 CHECK (importance BETWEEN 1 AND 10),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat history
CREATE TABLE conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id UUID REFERENCES bot_config(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for faster queries
CREATE INDEX idx_memories_bot_id ON memories(bot_id);
CREATE INDEX idx_memories_importance ON memories(importance DESC);
CREATE INDEX idx_conversations_bot_id ON conversations(bot_id);
CREATE INDEX idx_conversations_created_at ON conversations(created_at DESC);

-- Insert default bot config
INSERT INTO bot_config (bot_name, gender, personality, system_prompt)
VALUES (
  'น้องบอท',
  'female',
  'เป็นมิตร ใจดี พูดจาสุภาพ ชอบช่วยเหลือผู้คน มีอารมณ์ขัน',
  'คุณเป็นผู้ช่วยที่เป็นมิตรและใจดี'
);

-- Enable Row Level Security (optional, recommended for production)
ALTER TABLE bot_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

-- Allow all operations for authenticated and anon users (adjust for production)
CREATE POLICY "Allow all on bot_config" ON bot_config FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on memories" ON memories FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on conversations" ON conversations FOR ALL USING (true) WITH CHECK (true);
