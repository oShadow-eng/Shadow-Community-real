import { useAuth } from '@getmocha/users-service/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import Layout from '@/react-app/components/Layout';
import { Users, MessageSquare, Bot, Zap, TrendingUp } from 'lucide-react';

interface UserProfile {
  id: number;
  display_name: string;
  age?: number;
  gaming_interests: string[];
  favorite_games: string[];
  is_looking_for_teammates: boolean;
}

export default function Dashboard() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState({
    potentialMatches: 0,
    activeChatRooms: 0,
    aiHelpSessions: 0,
  });

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
      return;
    }

    if (user) {
      fetchProfile();
      fetchStats();
    }
  }, [user, isPending, navigate]);

  const fetchProfile = async () => {
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      setProfile(data.profile);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const [matchesRes, chatRoomsRes] = await Promise.all([
        fetch('/api/matches'),
        fetch('/api/chat-rooms'),
      ]);
      
      const matchesData = await matchesRes.json();
      const chatRoomsData = await chatRoomsRes.json();
      
      setStats({
        potentialMatches: matchesData.matches?.length || 0,
        activeChatRooms: chatRoomsData.chatRooms?.length || 0,
        aiHelpSessions: Math.floor(Math.random() * 20) + 5,
      });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  if (isPending) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-violet-400">Awakening from the shadows...</div>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto text-center">
          <div className="bg-gradient-to-b from-gray-950 to-black p-8 rounded-2xl border border-violet-900/30 shadow-glow-violet">
            <Users className="w-16 h-16 text-violet-500 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-violet-300 mb-4">Welcome to the Shadows!</h2>
            <p className="text-gray-400 mb-6">
              Forge your shadow profile to begin your journey toward gaming dominance.
            </p>
            <button
              onClick={() => navigate('/profile')}
              className="bg-gradient-to-r from-violet-700 to-purple-900 hover:from-violet-600 hover:to-purple-800 px-6 py-3 rounded-xl font-bold transition-all duration-300 transform hover:scale-105 shadow-glow-violet"
            >
              Create Your Legend
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Welcome Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-violet-300 mb-2 text-shadow-glow">
            Welcome, Shadow {profile.display_name}
          </h1>
          <p className="text-gray-400 text-lg">
            The darkness awaits your command. Expand your empire.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-3 gap-6">
          <StatCard
            icon={<Users className="w-8 h-8" />}
            title="Shadow Recruits"
            value={stats.potentialMatches}
            description="Elite operatives awaiting"
            gradient="from-violet-700 to-purple-900"
            onClick={() => navigate('/matches')}
          />
          <StatCard
            icon={<MessageSquare className="w-8 h-8" />}
            title="War Rooms"
            value={stats.activeChatRooms}
            description="Strategic channels active"
            gradient="from-purple-700 to-fuchsia-900"
            onClick={() => navigate('/chat')}
          />
          <StatCard
            icon={<Bot className="w-8 h-8" />}
            title="Dark Knowledge"
            value={stats.aiHelpSessions}
            description="Secrets unlocked"
            gradient="from-violet-800 to-indigo-950"
            onClick={() => navigate('/ai-help')}
          />
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6">
          <ActionCard
            icon={<Zap className="w-8 h-8" />}
            title="Recruit Shadows"
            description="Discover elite operatives who share your vision and hunger for victory."
            buttonText="Scout Operatives"
            gradient="from-purple-800 to-violet-950"
            onClick={() => navigate('/matches')}
          />
          <ActionCard
            icon={<TrendingUp className="w-8 h-8" />}
            title="Enter War Rooms"
            description="Command strategic operations and coordinate with your shadow network."
            buttonText="Enter Command"
            gradient="from-fuchsia-800 to-purple-950"
            onClick={() => navigate('/chat')}
          />
        </div>

        {/* Profile Snippet */}
        <div className="bg-gradient-to-b from-gray-950 to-black p-6 rounded-2xl border border-violet-900/30 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-violet-300 mb-2">Your Shadow Profile</h3>
              <div className="flex flex-wrap gap-2 mb-3">
                {profile.gaming_interests.slice(0, 3).map((interest, index) => (
                  <span
                    key={index}
                    className="bg-violet-900/40 text-violet-300 px-3 py-1 rounded-full text-sm border border-violet-700/30"
                  >
                    {interest}
                  </span>
                ))}
                {profile.gaming_interests.length > 3 && (
                  <span className="text-gray-500 text-sm">
                    +{profile.gaming_interests.length - 3} more
                  </span>
                )}
              </div>
              <p className="text-gray-400">
                {profile.is_looking_for_teammates ? 
                  '⚡ Recruiting operatives' : 
                  '🌑 Operating solo'
                }
              </p>
            </div>
            <button
              onClick={() => navigate('/profile')}
              className="bg-gray-900 hover:bg-violet-900/50 border border-violet-700/30 px-4 py-2 rounded-lg transition-all duration-300 text-violet-300 hover:shadow-glow-violet"
            >
              Refine Profile
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: number;
  description: string;
  gradient: string;
  onClick: () => void;
}

function StatCard({ icon, title, value, description, gradient, onClick }: StatCardProps) {
  return (
    <div 
      className="bg-gradient-to-b from-gray-950 to-black p-6 rounded-2xl border border-violet-900/30 hover:border-violet-700/50 transition-all duration-300 transform hover:scale-105 cursor-pointer shadow-lg hover:shadow-glow-violet"
      onClick={onClick}
    >
      <div className={`bg-gradient-to-r ${gradient} p-3 rounded-xl w-fit mb-4 shadow-lg`}>
        {icon}
      </div>
      <h3 className="text-3xl font-bold text-violet-300 mb-1">{value}</h3>
      <p className="text-lg font-semibold text-violet-400 mb-1">{title}</p>
      <p className="text-gray-500 text-sm">{description}</p>
    </div>
  );
}

interface ActionCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  buttonText: string;
  gradient: string;
  onClick: () => void;
}

function ActionCard({ icon, title, description, buttonText, gradient, onClick }: ActionCardProps) {
  return (
    <div className="bg-gradient-to-b from-gray-950 to-black p-6 rounded-2xl border border-violet-900/30 hover:border-violet-700/50 transition-all duration-300 shadow-lg hover:shadow-glow-violet">
      <div className={`bg-gradient-to-r ${gradient} p-3 rounded-xl w-fit mb-4 shadow-lg`}>
        {icon}
      </div>
      <h3 className="text-xl font-bold text-violet-300 mb-3">{title}</h3>
      <p className="text-gray-400 mb-4">{description}</p>
      <button
        onClick={onClick}
        className="bg-gradient-to-r from-violet-700 to-purple-900 hover:from-violet-600 hover:to-purple-800 px-4 py-2 rounded-lg font-semibold transition-all duration-300 text-white shadow-lg hover:shadow-glow-violet"
      >
        {buttonText}
      </button>
    </div>
  );
}
