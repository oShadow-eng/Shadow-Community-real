import { useAuth } from '@getmocha/users-service/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import Layout from '@/react-app/components/Layout';
import { Users, Heart, MessageSquare, Gamepad2 } from 'lucide-react';

interface Match {
  id: number;
  user_id: string;
  display_name: string;
  age?: number;
  bio?: string;
  gaming_interests: string[];
  favorite_games: string[];
  match_score: number;
}

export default function Matches() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
      return;
    }

    if (user) {
      fetchMatches();
    }
  }, [user, isPending, navigate]);

  const fetchMatches = async () => {
    try {
      const response = await fetch('/api/matches');
      const data = await response.json();
      setMatches(data.matches || []);
    } catch (error) {
      console.error('Failed to fetch matches:', error);
    } finally {
      setLoading(false);
    }
  };

  if (isPending || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-purple-400">Finding your perfect gaming matches...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="text-center">
          <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-3 rounded-xl w-fit mx-auto mb-4">
            <Users className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Discover Gaming Partners</h1>
          <p className="text-gray-300">Connect with gamers who share your interests and passion</p>
        </div>

        {matches.length === 0 ? (
          <div className="text-center py-12">
            <Gamepad2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No matches found yet</h3>
            <p className="text-gray-400 mb-6">
              Make sure your profile is complete to find the best gaming partners
            </p>
            <button
              onClick={() => navigate('/profile')}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 px-6 py-3 rounded-xl font-semibold transition-all duration-300"
            >
              Complete Profile
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matches.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

interface MatchCardProps {
  match: Match;
}

function MatchCard({ match }: MatchCardProps) {
  return (
    <div className="bg-gray-800/50 backdrop-blur-lg p-6 rounded-2xl border border-gray-700/50 hover:border-purple-500/50 transition-all duration-300">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-xl font-semibold text-white">{match.display_name}</h3>
          {match.age && (
            <p className="text-gray-400">Age: {match.age}</p>
          )}
        </div>
        <div className="flex items-center space-x-1">
          <Heart className="w-4 h-4 text-pink-400" />
          <span className="text-pink-400 font-semibold">
            {Math.round(match.match_score * 100)}%
          </span>
        </div>
      </div>

      {match.bio && (
        <p className="text-gray-300 text-sm mb-4 line-clamp-3">{match.bio}</p>
      )}

      <div className="space-y-3">
        <div>
          <p className="text-gray-400 text-sm mb-2">Gaming Interests</p>
          <div className="flex flex-wrap gap-1">
            {match.gaming_interests.slice(0, 3).map((interest, index) => (
              <span
                key={index}
                className="bg-purple-600/30 text-purple-300 px-2 py-1 rounded text-xs"
              >
                {interest}
              </span>
            ))}
            {match.gaming_interests.length > 3 && (
              <span className="text-gray-400 text-xs">
                +{match.gaming_interests.length - 3}
              </span>
            )}
          </div>
        </div>

        <div>
          <p className="text-gray-400 text-sm mb-2">Favorite Games</p>
          <div className="flex flex-wrap gap-1">
            {match.favorite_games.slice(0, 2).map((game, index) => (
              <span
                key={index}
                className="bg-blue-600/30 text-blue-300 px-2 py-1 rounded text-xs"
              >
                {game}
              </span>
            ))}
            {match.favorite_games.length > 2 && (
              <span className="text-gray-400 text-xs">
                +{match.favorite_games.length - 2}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-gray-700">
        <button className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 px-4 py-2 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center space-x-2">
          <MessageSquare className="w-4 h-4" />
          <span>Connect</span>
        </button>
      </div>
    </div>
  );
}
