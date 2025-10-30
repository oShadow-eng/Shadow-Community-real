
ALTER TABLE chat_messages DROP COLUMN voice_duration_seconds;
ALTER TABLE chat_messages DROP COLUMN voice_recording_url;
ALTER TABLE chat_messages DROP COLUMN message_type;
DROP TABLE voice_channel_participants;
DROP TABLE voice_channels;
