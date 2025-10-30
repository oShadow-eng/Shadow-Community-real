import { useAuth } from '@getmocha/users-service/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import Layout from '@/react-app/components/Layout';
import { Plus, Users, Gamepad2, Swords } from 'lucide-react';

interface ChatRoom {
  id: number;
  name: string;
  description?: string;
  game_focus?: string;
  created_by_user_id: string;
  creator_name: string;
  is_private: boolean;
  max_members: number;
  created_at: string;
}

export default function Chat() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
      return;
    }

    if (user) {
      fetchChatRooms();
    }
  }, [user, isPending, navigate]);

  const fetchChatRooms = async () => {
    try {
      const response = await fetch('/api/chat-rooms');
      const data = await response.json();
      setChatRooms(data.chatRooms || []);
    } catch (error) {
      console.error('Failed to fetch chat rooms:', error);
    } finally {
      setLoading(false);
    }
  };

  if (isPending || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-purple-400">Loading chat rooms...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <div className="bg-gradient-to-r from-purple-600 to-violet-600 p-3 rounded-xl shadow-lg shadow-purple-500/25">
                <Swords className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white">War Rooms</h1>
            </div>
            <p className="text-gray-300">Enter the shadows and connect with your allies</p>
          </div>
          
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-4 py-2 rounded-lg font-semibold transition-all duration-300 flex items-center space-x-2 shadow-lg hover:shadow-purple-500/25"
          >
            <Plus className="w-4 h-4" />
            <span>Create War Room</span>
          </button>
        </div>

        {showCreateForm && (
          <CreateRoomForm
            onClose={() => setShowCreateForm(false)}
            onCreated={() => {
              setShowCreateForm(false);
              fetchChatRooms();
            }}
          />
        )}

        {chatRooms.length === 0 ? (
          <div className="text-center py-12">
            <Swords className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No war rooms established</h3>
            <p className="text-gray-400 mb-6">
              Step from the shadows and establish the first war room!
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-6 py-3 rounded-xl font-semibold transition-all duration-300 shadow-lg hover:shadow-purple-500/25"
            >
              Establish First War Room
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {chatRooms.map((room) => (
              <ChatRoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

interface ChatRoomCardProps {
  room: ChatRoom;
}

function ChatRoomCard({ room }: ChatRoomCardProps) {
  const navigate = useNavigate();

  const joinRoom = async () => {
    try {
      const response = await fetch(`/api/chat-rooms/${room.id}/join`, {
        method: 'POST'
      });

      if (response.ok) {
        navigate(`/chat/${room.id}`);
      } else {
        console.error('Failed to join room');
      }
    } catch (error) {
      console.error('Failed to join room:', error);
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-lg p-6 rounded-2xl border border-gray-700/50 hover:border-purple-500/50 transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-semibold text-white">{room.name}</h3>
        <Users className="w-5 h-5 text-gray-400" />
      </div>

      {room.description && (
        <p className="text-gray-300 text-sm mb-4">{room.description}</p>
      )}

      {room.game_focus && (
        <div className="flex items-center space-x-2 mb-4">
          <Gamepad2 className="w-4 h-4 text-purple-400" />
          <span className="text-purple-300 text-sm">{room.game_focus}</span>
        </div>
      )}

      <div className="text-gray-400 text-sm mb-4">
        Created by {room.creator_name}
      </div>

      <button 
        onClick={joinRoom}
        className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 px-4 py-2 rounded-lg font-semibold transition-all duration-300 shadow-lg hover:shadow-purple-500/25"
      >
        Enter War Room
      </button>
    </div>
  );
}

interface CreateRoomFormProps {
  onClose: () => void;
  onCreated: () => void;
}

function CreateRoomForm({ onClose, onCreated }: CreateRoomFormProps) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    game_focus: '',
    is_private: false,
    max_members: '50',
  });
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    try {
      const payload = {
        name: form.name,
        description: form.description || undefined,
        game_focus: form.game_focus || undefined,
        is_private: form.is_private,
        max_members: parseInt(form.max_members),
      };

      const response = await fetch('/api/chat-rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        onCreated();
      } else {
        throw new Error('Failed to create room');
      }
    } catch (error) {
      console.error('Failed to create room:', error);
      alert('Failed to create room. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-lg p-6 rounded-2xl border border-gray-700/50">
      <h3 className="text-xl font-semibold text-white mb-4">Establish New War Room</h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-gray-300 mb-2">Room Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
            placeholder="Awesome Gaming Squad"
            required
          />
        </div>

        <div>
          <label className="block text-gray-300 mb-2">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
            placeholder="What's this room about?"
            rows={3}
          />
        </div>

        <div>
          <label className="block text-gray-300 mb-2">Game Focus</label>
          <input
            type="text"
            value={form.game_focus}
            onChange={(e) => setForm(prev => ({ ...prev, game_focus: e.target.value }))}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
            placeholder="Fortnite, League of Legends, etc."
          />
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="is_private"
            checked={form.is_private}
            onChange={(e) => setForm(prev => ({ ...prev, is_private: e.target.checked }))}
            className="rounded"
          />
          <label htmlFor="is_private" className="text-gray-300">Private room</label>
        </div>

        <div className="flex space-x-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-gray-600 hover:bg-gray-500 px-4 py-2 rounded-lg font-semibold transition-all duration-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={creating || !form.name}
            className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:from-gray-600 disabled:to-gray-600 px-4 py-2 rounded-lg font-semibold transition-all duration-300"
          >
            {creating ? 'Creating...' : 'Create Room'}
          </button>
        </div>
      </form>
    </div>
  );
}
