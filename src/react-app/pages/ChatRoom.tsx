import { useAuth } from '@getmocha/users-service/react';
import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import Layout from '@/react-app/components/Layout';
import { 
  MessageSquare, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  PhoneOff,
  Users,
  Play,
  Pause,
  Headphones
} from 'lucide-react';
import { io, Socket } from 'socket.io-client';

interface ChatMessage {
  id: number;
  user_id: string;
  user_name: string;
  message_text: string;
  message_type: 'text' | 'voice';
  voice_recording_url?: string;
  voice_duration_seconds?: number;
  created_at: string;
}

interface VoiceChannel {
  id: number;
  name: string;
  description?: string;
  max_participants: number;
  participants: VoiceParticipant[];
}

interface VoiceParticipant {
  user_id: string;
  user_name: string;
  is_speaking: boolean;
  is_muted: boolean;
}

interface ChatRoom {
  id: number;
  name: string;
  description?: string;
  game_focus?: string;
}

export default function ChatRoom() {
  const { roomId } = useParams<{ roomId: string }>();
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [voiceChannels, setVoiceChannels] = useState<VoiceChannel[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [currentVoiceChannel, setCurrentVoiceChannel] = useState<number | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  
  const socketRef = useRef<Socket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
      return;
    }

    if (user && roomId) {
      initializeRoom();
      setupSocket();
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      cleanupVoiceChat();
    };
  }, [user, isPending, roomId, navigate]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const initializeRoom = async () => {
    try {
      const [roomResponse, messagesResponse, voiceChannelsResponse] = await Promise.all([
        fetch(`/api/chat-rooms/${roomId}`),
        fetch(`/api/chat-rooms/${roomId}/messages`),
        fetch(`/api/chat-rooms/${roomId}/voice-channels`)
      ]);

      const roomData = await roomResponse.json();
      const messagesData = await messagesResponse.json();
      const voiceChannelsData = await voiceChannelsResponse.json();

      setRoom(roomData.room);
      setMessages(messagesData.messages || []);
      setVoiceChannels(voiceChannelsData.voiceChannels || []);
    } catch (error) {
      console.error('Failed to initialize room:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupSocket = () => {
    socketRef.current = io('/', { 
      auth: { roomId },
      transports: ['websocket', 'polling']
    });

    socketRef.current.on('new_message', (message: ChatMessage) => {
      setMessages(prev => [...prev, message]);
    });

    socketRef.current.on('voice_channel_update', (channels: VoiceChannel[]) => {
      setVoiceChannels(channels);
    });

    socketRef.current.on('webrtc_offer', handleWebRTCOffer);
    socketRef.current.on('webrtc_answer', handleWebRTCAnswer);
    socketRef.current.on('webrtc_ice_candidate', handleWebRTCIceCandidate);
    socketRef.current.on('user_left_voice', handleUserLeftVoice);
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !socketRef.current) return;

    const messageData = {
      roomId: parseInt(roomId!),
      message: newMessage,
      messageType: 'text'
    };

    socketRef.current.emit('send_message', messageData);
    setNewMessage('');
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        await sendVoiceMessage(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const sendVoiceMessage = async (audioBlob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'voice-message.wav');
      formData.append('roomId', roomId!);

      const response = await fetch('/api/voice-messages', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to send voice message');
      }
    } catch (error) {
      console.error('Failed to send voice message:', error);
    }
  };

  const joinVoiceChannel = async (channelId: number) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: false 
      });
      
      localStreamRef.current = stream;
      setCurrentVoiceChannel(channelId);

      if (socketRef.current) {
        socketRef.current.emit('join_voice_channel', { channelId });
      }
    } catch (error) {
      console.error('Failed to join voice channel:', error);
    }
  };

  const leaveVoiceChannel = () => {
    if (currentVoiceChannel && socketRef.current) {
      socketRef.current.emit('leave_voice_channel', { channelId: currentVoiceChannel });
    }
    cleanupVoiceChat();
    setCurrentVoiceChannel(null);
  };

  const cleanupVoiceChat = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    
    peerConnectionsRef.current.forEach(pc => pc.close());
    peerConnectionsRef.current.clear();
  };

  const handleWebRTCOffer = async (data: any) => {
    // WebRTC offer handling logic here
    console.log('Received WebRTC offer:', data);
  };

  const handleWebRTCAnswer = async (data: any) => {
    // WebRTC answer handling logic here
    console.log('Received WebRTC answer:', data);
  };

  const handleWebRTCIceCandidate = async (data: any) => {
    // WebRTC ICE candidate handling logic here
    console.log('Received ICE candidate:', data);
  };

  const handleUserLeftVoice = (data: any) => {
    // Handle user leaving voice chat
    console.log('User left voice:', data);
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = isMuted;
      });
      setIsMuted(!isMuted);
    }
  };

  const toggleDeafen = () => {
    setIsDeafened(!isDeafened);
  };

  if (isPending || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-purple-400">Loading chat room...</div>
        </div>
      </Layout>
    );
  }

  if (!room) {
    return (
      <Layout>
        <div className="text-center py-12">
          <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Room not found</h3>
          <button
            onClick={() => navigate('/chat')}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 px-6 py-3 rounded-xl font-semibold transition-all duration-300"
          >
            Back to Chat Rooms
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex h-[calc(100vh-120px)] bg-gray-900/50 rounded-2xl overflow-hidden border border-gray-700/50">
        {/* Voice Channels Sidebar */}
        <div className="w-80 bg-gray-800/50 border-r border-gray-700/50 flex flex-col">
          <div className="p-4 border-b border-gray-700/50">
            <h2 className="text-xl font-bold text-white mb-2">{room.name}</h2>
            {room.description && (
              <p className="text-gray-400 text-sm">{room.description}</p>
            )}
            {room.game_focus && (
              <div className="flex items-center mt-2 text-purple-400 text-sm">
                <MessageSquare className="w-4 h-4 mr-2" />
                {room.game_focus}
              </div>
            )}
          </div>

          {/* Voice Channels */}
          <div className="flex-1 overflow-y-auto p-4">
            <h3 className="text-white font-semibold mb-3 flex items-center">
              <Headphones className="w-4 h-4 mr-2" />
              Voice Channels
            </h3>
            
            {voiceChannels.map((channel) => (
              <div
                key={channel.id}
                className={`mb-2 p-3 rounded-lg cursor-pointer transition-all duration-300 ${
                  currentVoiceChannel === channel.id
                    ? 'bg-purple-600/30 border border-purple-500/50'
                    : 'bg-gray-700/30 hover:bg-gray-700/50'
                }`}
                onClick={() => {
                  if (currentVoiceChannel === channel.id) {
                    leaveVoiceChannel();
                  } else {
                    joinVoiceChannel(channel.id);
                  }
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-white font-medium">{channel.name}</span>
                  <Users className="w-4 h-4 text-gray-400" />
                </div>
                
                {channel.participants.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {channel.participants.map((participant) => (
                      <div key={participant.user_id} className="flex items-center text-sm">
                        <div className={`w-2 h-2 rounded-full mr-2 ${
                          participant.is_speaking ? 'bg-green-400' : 'bg-gray-400'
                        }`} />
                        <span className={`${
                          participant.is_muted ? 'text-gray-500 line-through' : 'text-gray-300'
                        }`}>
                          {participant.user_name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Voice Controls */}
          {currentVoiceChannel && (
            <div className="p-4 border-t border-gray-700/50 bg-gray-800/30">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-400">Voice Controls</span>
                <button
                  onClick={leaveVoiceChannel}
                  className="text-red-400 hover:text-red-300 transition-colors"
                >
                  <PhoneOff className="w-4 h-4" />
                </button>
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={toggleMute}
                  className={`flex-1 p-2 rounded-lg transition-all duration-300 ${
                    isMuted 
                      ? 'bg-red-600/30 text-red-400 border border-red-500/50'
                      : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {isMuted ? <MicOff className="w-4 h-4 mx-auto" /> : <Mic className="w-4 h-4 mx-auto" />}
                </button>
                
                <button
                  onClick={toggleDeafen}
                  className={`flex-1 p-2 rounded-lg transition-all duration-300 ${
                    isDeafened 
                      ? 'bg-red-600/30 text-red-400 border border-red-500/50'
                      : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {isDeafened ? <VolumeX className="w-4 h-4 mx-auto" /> : <Volume2 className="w-4 h-4 mx-auto" />}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <ChatMessageItem key={message.id} message={message} />
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <div className="p-4 border-t border-gray-700/50 bg-gray-800/30">
            <div className="flex items-center space-x-3">
              <button
                onMouseDown={startVoiceRecording}
                onMouseUp={stopVoiceRecording}
                onMouseLeave={stopVoiceRecording}
                className={`p-3 rounded-lg transition-all duration-300 ${
                  isRecording
                    ? 'bg-red-600 text-white scale-110'
                    : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                }`}
              >
                <Mic className="w-5 h-5" />
              </button>
              
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="w-full bg-gray-700/50 border border-gray-600/50 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
                />
              </div>
              
              <button
                onClick={sendMessage}
                disabled={!newMessage.trim()}
                className="p-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:from-gray-600 disabled:to-gray-600 rounded-lg transition-all duration-300"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

interface ChatMessageItemProps {
  message: ChatMessage;
}

function ChatMessageItem({ message }: ChatMessageItemProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const togglePlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className="flex space-x-3">
      <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-semibold text-sm">
        {message.user_name.charAt(0).toUpperCase()}
      </div>
      
      <div className="flex-1">
        <div className="flex items-center space-x-2 mb-1">
          <span className="font-semibold text-white">{message.user_name}</span>
          <span className="text-xs text-gray-400">{formatTime(message.created_at)}</span>
        </div>
        
        {message.message_type === 'text' ? (
          <p className="text-gray-300">{message.message_text}</p>
        ) : (
          <div className="bg-gray-700/50 rounded-lg p-3 max-w-xs">
            <div className="flex items-center space-x-3">
              <button
                onClick={togglePlayback}
                className="w-8 h-8 bg-purple-600 hover:bg-purple-500 rounded-full flex items-center justify-center transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              
              <div className="flex-1">
                <div className="text-sm text-gray-300">Voice Message</div>
                {message.voice_duration_seconds && (
                  <div className="text-xs text-gray-400">
                    {Math.floor(message.voice_duration_seconds / 60)}:
                    {(message.voice_duration_seconds % 60).toString().padStart(2, '0')}
                  </div>
                )}
              </div>
            </div>
            
            {message.voice_recording_url && (
              <audio
                ref={audioRef}
                src={message.voice_recording_url}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
