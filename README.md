# Chatbot with Memory & Personality

ระบบ Chatbot ที่ใช้ OpenAI API พร้อมระบบความจำและตั้งค่านิสัยได้ เก็บข้อมูลทั้งหมดใน Supabase

## Features

- **ตั้งชื่อและนิสัย** - สร้างบอทหลายตัว แต่ละตัวมีชื่อและบุคลิกเฉพาะ
- **ระบบความจำ** - บอทจดจำข้อมูลสำคัญจากบทสนทนาอัตโนมัติ (เก็บใน Supabase)
- **ประวัติแชท** - เก็บประวัติบทสนทนาทั้งหมด
- **จัดการความจำ** - ดู/ลบความจำของบอทได้
- **Web UI** - หน้าแชทสวยงาม ใช้งานง่าย

## Tech Stack

- **Backend**: Python + FastAPI
- **AI**: OpenAI API (GPT-4o-mini)
- **Database**: Supabase (PostgreSQL)
- **Frontend**: HTML / CSS / Vanilla JS

## Setup

### 1. ตั้งค่า Supabase

1. สร้างโปรเจกต์ใหม่ที่ [supabase.com](https://supabase.com)
2. ไปที่ SQL Editor แล้วรัน `supabase_setup.sql` เพื่อสร้างตาราง
3. คัดลอก **Project URL** และ **anon key** จากหน้า Settings > API

### 2. ตั้งค่า Environment Variables

```bash
cp .env.example .env
```

แก้ไขไฟล์ `.env`:

```
OPENAI_API_KEY=sk-xxxxxxxx
SUPABASE_URL=https://xxxxxxxx.supabase.co
SUPABASE_KEY=eyJxxxxxxxx
OPENAI_MODEL=gpt-4o-mini
```

### 3. ติดตั้ง Dependencies

```bash
pip install -r requirements.txt
```

### 4. รันเซิร์ฟเวอร์

```bash
uvicorn main:app --reload
```

เปิดเบราว์เซอร์ไปที่ http://localhost:8000

## Usage

1. กดปุ่ม **+** ที่ Sidebar เพื่อสร้างบอทใหม่
2. ตั้งชื่อ (เช่น "น้องมิ้นท์") และนิสัย (เช่น "ร่าเริง สดใส ชอบใช้อีโมจิ")
3. เริ่มแชท! บอทจะจดจำข้อมูลสำคัญอัตโนมัติ
4. กดปุ่ม 🧠 เพื่อดูความจำที่บอทจดจำไว้
5. กดปุ่ม ⚙️ เพื่อแก้ไขชื่อ/นิสัยของบอท

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/bots` | รายการบอททั้งหมด |
| POST | `/api/bots` | สร้างบอทใหม่ |
| PATCH | `/api/bots/{id}` | แก้ไขบอท |
| DELETE | `/api/bots/{id}` | ลบบอท |
| POST | `/api/chat` | ส่งข้อความแชท |
| GET | `/api/bots/{id}/memories` | ดูความจำ |
| DELETE | `/api/bots/{id}/memories` | ลบความจำทั้งหมด |
| GET | `/api/bots/{id}/conversations` | ดูประวัติแชท |
| DELETE | `/api/bots/{id}/conversations` | ลบประวัติแชท |
