
CREATE TABLE voice_channels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_room_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  max_participants INTEGER DEFAULT 10,
  is_active BOOLEAN DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE voice_channel_participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  voice_channel_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  is_speaking BOOLEAN DEFAULT 0,
  is_muted BOOLEAN DEFAULT 0,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE chat_messages ADD COLUMN message_type TEXT DEFAULT 'text';
ALTER TABLE chat_messages ADD COLUMN voice_recording_url TEXT;
ALTER TABLE chat_messages ADD COLUMN voice_duration_seconds INTEGER;
