import { Hono } from "hono";
import { cors } from "hono/cors";
import { authMiddleware, exchangeCodeForSessionToken, getOAuthRedirectUrl, deleteSession, MOCHA_SESSION_TOKEN_COOKIE_NAME } from "@getmocha/users-service/backend";
import { getCookie, setCookie } from "hono/cookie";
import OpenAI from "openai";
import { 
  CreateProfileRequestSchema, 
  CreateChatRoomRequestSchema, 
  AIHelpRequestSchema 
} from "@/shared/types";

interface WorkerEnv {
  DB: D1Database;
  MOCHA_USERS_SERVICE_API_URL: string;
  MOCHA_USERS_SERVICE_API_KEY: string;
  OPENAI_API_KEY: string;
  R2_BUCKET: R2Bucket;
}

const app = new Hono<{ Bindings: WorkerEnv }>();

// CORS middleware
app.use("*", cors({
  origin: "*",
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));

// Auth endpoints
app.get('/api/oauth/google/redirect_url', async (c) => {
  const redirectUrl = await getOAuthRedirectUrl('google', {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  return c.json({ redirectUrl }, 200);
});

app.post("/api/sessions", async (c) => {
  const body = await c.req.json();

  if (!body.code) {
    return c.json({ error: "No authorization code provided" }, 400);
  }

  const sessionToken = await exchangeCodeForSessionToken(body.code, {
    apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
    apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
  });

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    path: "/",
    sameSite: "none",
    secure: true,
    maxAge: 60 * 24 * 60 * 60, // 60 days
  });

  return c.json({ success: true }, 200);
});

app.get("/api/users/me", authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "User not found" }, 401);
  }
  return c.json(user);
});

app.get('/api/logout', async (c) => {
  const sessionToken = getCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME);

  if (typeof sessionToken === 'string') {
    await deleteSession(sessionToken, {
      apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
      apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
    });
  }

  setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    sameSite: 'none',
    secure: true,
    maxAge: 0,
  });

  return c.json({ success: true }, 200);
});

// Profile endpoints
app.get("/api/profile", authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "User not found" }, 401);
  }
  
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM user_profiles WHERE user_id = ?"
  ).bind(user.id).all();

  if (results.length === 0) {
    return c.json({ profile: null }, 200);
  }

  const profile = results[0] as any;
  // Parse JSON fields
  profile.gaming_interests = JSON.parse(profile.gaming_interests || '[]');
  profile.favorite_games = JSON.parse(profile.favorite_games || '[]');

  return c.json({ profile }, 200);
});

app.post("/api/profile", authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "User not found" }, 401);
  }
  const body = await c.req.json();
  
  const validatedData = CreateProfileRequestSchema.parse(body);

  const existingProfile = await c.env.DB.prepare(
    "SELECT id FROM user_profiles WHERE user_id = ?"
  ).bind(user.id).first() as any;

  const timestamp = new Date().toISOString();

  if (existingProfile) {
    // Update existing profile
    await c.env.DB.prepare(`
      UPDATE user_profiles SET 
        display_name = ?, age = ?, bio = ?, gaming_interests = ?, 
        favorite_games = ?, preferred_age_range_min = ?, preferred_age_range_max = ?,
        discord_username = ?, updated_at = ?
      WHERE user_id = ?
    `).bind(
      validatedData.display_name,
      validatedData.age || null,
      validatedData.bio || null,
      JSON.stringify(validatedData.gaming_interests),
      JSON.stringify(validatedData.favorite_games),
      validatedData.preferred_age_range_min || null,
      validatedData.preferred_age_range_max || null,
      validatedData.discord_username || null,
      timestamp,
      user.id
    ).run();
  } else {
    // Create new profile
    await c.env.DB.prepare(`
      INSERT INTO user_profiles (
        user_id, display_name, age, bio, gaming_interests, favorite_games,
        preferred_age_range_min, preferred_age_range_max, discord_username,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      user.id,
      validatedData.display_name,
      validatedData.age || null,
      validatedData.bio || null,
      JSON.stringify(validatedData.gaming_interests),
      JSON.stringify(validatedData.favorite_games),
      validatedData.preferred_age_range_min || null,
      validatedData.preferred_age_range_max || null,
      validatedData.discord_username || null,
      timestamp,
      timestamp
    ).run();
  }

  return c.json({ success: true }, 200);
});

// Player matching endpoint
app.get("/api/matches", authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "User not found" }, 401);
  }
  
  // Get user's profile for matching
  const userProfile = await c.env.DB.prepare(
    "SELECT * FROM user_profiles WHERE user_id = ?"
  ).bind(user.id).first() as any;

  if (!userProfile) {
    return c.json({ matches: [] }, 200);
  }

  const userInterests = JSON.parse(userProfile.gaming_interests || '[]');
  const userGames = JSON.parse(userProfile.favorite_games || '[]');

  // Find potential matches based on interests and age
  const { results } = await c.env.DB.prepare(`
    SELECT up.*, u.email FROM user_profiles up
    LEFT JOIN users u ON up.user_id = u.id
    WHERE up.user_id != ? 
    AND up.is_looking_for_teammates = 1
    AND (up.age IS NULL OR ? IS NULL OR ABS(up.age - ?) <= 5)
    ORDER BY up.created_at DESC
    LIMIT 20
  `).bind(user.id, userProfile.age, userProfile.age).all();

  const matches = results.map((profile: any) => {
    const profileInterests = JSON.parse(profile.gaming_interests || '[]');
    const profileGames = JSON.parse(profile.favorite_games || '[]');
    
    // Simple matching score based on common interests and games
    const commonInterests = userInterests.filter((interest: string) => 
      profileInterests.includes(interest)
    ).length;
    const commonGames = userGames.filter((game: string) => 
      profileGames.includes(game)
    ).length;
    
    const maxPossibleMatches = Math.max(userInterests.length + userGames.length, 1);
    const matchScore = (commonInterests + commonGames) / maxPossibleMatches;

    return {
      ...profile,
      gaming_interests: profileInterests,
      favorite_games: profileGames,
      match_score: Math.round(matchScore * 100) / 100
    };
  }).sort((a, b) => b.match_score - a.match_score);

  return c.json({ matches }, 200);
});

// Chat rooms endpoints
app.get("/api/chat-rooms", authMiddleware, async (c) => {
  const { results } = await c.env.DB.prepare(`
    SELECT cr.*, up.display_name as creator_name
    FROM chat_rooms cr
    LEFT JOIN user_profiles up ON cr.created_by_user_id = up.user_id
    WHERE cr.is_private = 0
    ORDER BY cr.created_at DESC
    LIMIT 50
  `).all();

  return c.json({ chatRooms: results }, 200);
});

app.post("/api/chat-rooms", authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "User not found" }, 401);
  }
  const body = await c.req.json();
  
  const validatedData = CreateChatRoomRequestSchema.parse(body);

  const timestamp = new Date().toISOString();
  
  const result = await c.env.DB.prepare(`
    INSERT INTO chat_rooms (
      name, description, game_focus, created_by_user_id, 
      is_private, max_members, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    validatedData.name,
    validatedData.description || null,
    validatedData.game_focus || null,
    user.id,
    validatedData.is_private || false,
    validatedData.max_members || 50,
    timestamp,
    timestamp
  ).run();

  const roomId = result.meta?.last_row_id;

  // Auto-join creator to the room
  await c.env.DB.prepare(`
    INSERT INTO chat_room_members (chat_room_id, user_id, is_moderator, created_at, updated_at)
    VALUES (?, ?, 1, ?, ?)
  `).bind(roomId, user.id, timestamp, timestamp).run();

  // Create default voice channels
  await c.env.DB.prepare(`
    INSERT INTO voice_channels (chat_room_id, name, description, max_participants, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(roomId, 'General Voice', 'Main voice channel for casual conversation', 25, timestamp, timestamp).run();

  await c.env.DB.prepare(`
    INSERT INTO voice_channels (chat_room_id, name, description, max_participants, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).bind(roomId, 'Strategy Hub', 'Voice channel for tactical discussions and planning', 10, timestamp, timestamp).run();

  return c.json({ success: true, roomId: result.meta?.last_row_id }, 200);
});

// Individual chat room endpoints
app.get("/api/chat-rooms/:roomId", authMiddleware, async (c) => {
  const roomId = c.req.param('roomId');
  
  const room = await c.env.DB.prepare(`
    SELECT cr.*, up.display_name as creator_name
    FROM chat_rooms cr
    LEFT JOIN user_profiles up ON cr.created_by_user_id = up.user_id
    WHERE cr.id = ?
  `).bind(roomId).first();

  if (!room) {
    return c.json({ error: "Room not found" }, 404);
  }

  return c.json({ room }, 200);
});

app.get("/api/chat-rooms/:roomId/messages", authMiddleware, async (c) => {
  const roomId = c.req.param('roomId');
  
  const { results } = await c.env.DB.prepare(`
    SELECT cm.*, up.display_name as user_name
    FROM chat_messages cm
    LEFT JOIN user_profiles up ON cm.user_id = up.user_id
    WHERE cm.chat_room_id = ?
    ORDER BY cm.created_at ASC
    LIMIT 100
  `).bind(roomId).all();

  return c.json({ messages: results }, 200);
});

app.get("/api/chat-rooms/:roomId/voice-channels", authMiddleware, async (c) => {
  const roomId = c.req.param('roomId');
  
  const { results } = await c.env.DB.prepare(`
    SELECT * FROM voice_channels 
    WHERE chat_room_id = ? AND is_active = 1
    ORDER BY created_at ASC
  `).bind(roomId).all();

  // Get participants for each channel
  const channelsWithParticipants = await Promise.all(
    results.map(async (channel: any) => {
      const participants = await c.env.DB.prepare(`
        SELECT vcp.*, up.display_name as user_name
        FROM voice_channel_participants vcp
        LEFT JOIN user_profiles up ON vcp.user_id = up.user_id
        WHERE vcp.voice_channel_id = ?
      `).bind(channel.id).all();
      
      return {
        ...channel,
        participants: participants.results || []
      };
    })
  );

  return c.json({ voiceChannels: channelsWithParticipants }, 200);
});

app.post("/api/chat-rooms/:roomId/join", authMiddleware, async (c) => {
  const user = c.get("user");
  const roomId = c.req.param('roomId');
  
  if (!user) {
    return c.json({ error: "User not found" }, 401);
  }

  const timestamp = new Date().toISOString();

  // Check if already a member
  const existingMember = await c.env.DB.prepare(
    "SELECT id FROM chat_room_members WHERE chat_room_id = ? AND user_id = ?"
  ).bind(roomId, user.id).first();

  if (!existingMember) {
    await c.env.DB.prepare(`
      INSERT INTO chat_room_members (chat_room_id, user_id, created_at, updated_at)
      VALUES (?, ?, ?, ?)
    `).bind(roomId, user.id, timestamp, timestamp).run();
  }

  return c.json({ success: true }, 200);
});

app.post("/api/voice-messages", authMiddleware, async (c) => {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "User not found" }, 401);
  }

  const formData = await c.req.formData();
  const audioFile = formData.get('audio') as File;
  const roomId = formData.get('roomId') as string;

  if (!audioFile || !roomId) {
    return c.json({ error: "Missing audio file or room ID" }, 400);
  }

  try {
    // Upload to R2
    const audioKey = `voice-messages/${Date.now()}-${user.id}.wav`;
    await c.env.R2_BUCKET.put(audioKey, audioFile.stream());

    // Get audio duration (simplified - in real app you'd use a proper library)
    const durationSeconds = Math.floor(audioFile.size / 16000); // Rough estimate

    const timestamp = new Date().toISOString();

    // Save message to database
    await c.env.DB.prepare(`
      INSERT INTO chat_messages (
        chat_room_id, user_id, message_text, message_type, 
        voice_recording_url, voice_duration_seconds, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      roomId,
      user.id,
      '[Voice Message]',
      'voice',
      `/api/audio/${audioKey}`,
      durationSeconds,
      timestamp,
      timestamp
    ).run();

    return c.json({ success: true }, 200);
  } catch (error) {
    console.error('Failed to save voice message:', error);
    return c.json({ error: "Failed to save voice message" }, 500);
  }
});

app.get("/api/audio/:key", async (c) => {
  const key = c.req.param('key');
  
  try {
    const object = await c.env.R2_BUCKET.get(`voice-messages/${key}`);
    
    if (!object) {
      return c.json({ error: "Audio not found" }, 404);
    }

    return new Response(object.body, {
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': object.size?.toString() || '',
      },
    });
  } catch (error) {
    console.error('Failed to get audio:', error);
    return c.json({ error: "Failed to get audio" }, 500);
  }
});

// AI Help endpoint
app.post("/api/ai-help", authMiddleware, async (c) => {
  const body = await c.req.json();
  const validatedData = AIHelpRequestSchema.parse(body);

  if (!c.env.OPENAI_API_KEY) {
    return c.json({ error: "AI service not configured" }, 500);
  }

  const openai = new OpenAI({
    apiKey: c.env.OPENAI_API_KEY,
  });

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a helpful gaming assistant for GameBridge, a community platform for gamers. 
          Provide helpful, accurate advice about games, strategies, tips, and solutions to common gaming problems.
          Keep responses concise but informative. Be friendly and encouraging.`
        },
        {
          role: "user",
          content: `Game: ${validatedData.game}\nQuestion: ${validatedData.question}`
        }
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    const aiResponse = response.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response right now.";

    return c.json({ response: aiResponse }, 200);
  } catch (error) {
    console.error("OpenAI API error:", error);
    return c.json({ error: "Failed to get AI response" }, 500);
  }
});

export default app;
