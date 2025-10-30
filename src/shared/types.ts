import z from "zod";

// User Profile Schema
export const UserProfileSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  display_name: z.string(),
  age: z.number().nullable(),
  bio: z.string().nullable(),
  avatar_url: z.string().nullable(),
  gaming_interests: z.array(z.string()),
  favorite_games: z.array(z.string()),
  preferred_age_range_min: z.number().nullable(),
  preferred_age_range_max: z.number().nullable(),
  is_looking_for_teammates: z.boolean(),
  discord_username: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

// Chat Room Schema
export const ChatRoomSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  game_focus: z.string().nullable(),
  created_by_user_id: z.string(),
  is_private: z.boolean(),
  max_members: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type ChatRoom = z.infer<typeof ChatRoomSchema>;

// Chat Message Schema
export const ChatMessageSchema = z.object({
  id: z.number(),
  chat_room_id: z.number(),
  user_id: z.string(),
  message_text: z.string(),
  is_ai_response: z.boolean(),
  reply_to_message_id: z.number().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type ChatMessage = z.infer<typeof ChatMessageSchema>;

// Player Match Schema
export const PlayerMatchSchema = z.object({
  id: z.number(),
  requester_user_id: z.string(),
  matched_user_id: z.string(),
  match_score: z.number().nullable(),
  status: z.enum(['pending', 'accepted', 'declined']),
  created_at: z.string(),
  updated_at: z.string(),
});

export type PlayerMatch = z.infer<typeof PlayerMatchSchema>;

// API Request/Response Schemas
export const CreateProfileRequestSchema = z.object({
  display_name: z.string().min(1).max(50),
  age: z.number().min(13).max(100).optional(),
  bio: z.string().max(500).optional(),
  gaming_interests: z.array(z.string()).max(10),
  favorite_games: z.array(z.string()).max(10),
  preferred_age_range_min: z.number().min(13).max(100).optional(),
  preferred_age_range_max: z.number().min(13).max(100).optional(),
  discord_username: z.string().optional(),
});

export type CreateProfileRequest = z.infer<typeof CreateProfileRequestSchema>;

export const CreateChatRoomRequestSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  game_focus: z.string().optional(),
  is_private: z.boolean().optional(),
  max_members: z.number().min(2).max(100).optional(),
});

export type CreateChatRoomRequest = z.infer<typeof CreateChatRoomRequestSchema>;

export const SendMessageRequestSchema = z.object({
  message_text: z.string().min(1).max(2000),
  reply_to_message_id: z.number().optional(),
});

export type SendMessageRequest = z.infer<typeof SendMessageRequestSchema>;

export const AIHelpRequestSchema = z.object({
  game: z.string(),
  question: z.string().min(1).max(1000),
});

export type AIHelpRequest = z.infer<typeof AIHelpRequestSchema>;

// Common gaming interests and games for the app
export const GAMING_INTERESTS = [
  'FPS', 'MMORPG', 'Battle Royale', 'Strategy', 'Racing', 'Sports', 
  'Fighting', 'Platformer', 'Puzzle', 'Horror', 'Simulation', 'RPG',
  'Indie', 'Casual', 'Competitive', 'Co-op', 'PvP', 'Story-driven'
] as const;

export const POPULAR_GAMES = [
  'Fortnite', 'League of Legends', 'Valorant', 'Call of Duty', 'Apex Legends',
  'Minecraft', 'Roblox', 'Counter-Strike 2', 'Overwatch 2', 'Rocket League',
  'Genshin Impact', 'Among Us', 'Fall Guys', 'FIFA', 'NBA 2K', 'Destiny 2',
  'World of Warcraft', 'Final Fantasy XIV', 'Dota 2', 'Rainbow Six Siege'
] as const;
