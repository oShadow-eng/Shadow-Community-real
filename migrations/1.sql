
CREATE TABLE user_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  age INTEGER,
  bio TEXT,
  avatar_url TEXT,
  gaming_interests TEXT, -- JSON array of game interests
  favorite_games TEXT, -- JSON array of favorite games
  preferred_age_range_min INTEGER,
  preferred_age_range_max INTEGER,
  is_looking_for_teammates BOOLEAN DEFAULT 1,
  discord_username TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE chat_rooms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  game_focus TEXT,
  created_by_user_id TEXT NOT NULL,
  is_private BOOLEAN DEFAULT 0,
  max_members INTEGER DEFAULT 50,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_room_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  message_text TEXT NOT NULL,
  is_ai_response BOOLEAN DEFAULT 0,
  reply_to_message_id INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE chat_room_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_room_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_moderator BOOLEAN DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE player_matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requester_user_id TEXT NOT NULL,
  matched_user_id TEXT NOT NULL,
  match_score REAL, -- 0.0 to 1.0 based on interests/age compatibility
  status TEXT DEFAULT 'pending', -- pending, accepted, declined
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX idx_chat_messages_room_id ON chat_messages(chat_room_id);
CREATE INDEX idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX idx_chat_room_members_room_id ON chat_room_members(chat_room_id);
CREATE INDEX idx_chat_room_members_user_id ON chat_room_members(user_id);
CREATE INDEX idx_player_matches_requester ON player_matches(requester_user_id);
CREATE INDEX idx_player_matches_matched ON player_matches(matched_user_id);
