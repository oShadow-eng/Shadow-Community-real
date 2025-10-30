import { useAuth } from '@getmocha/users-service/react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import Layout from '@/react-app/components/Layout';
import { User, Save } from 'lucide-react';
import { GAMING_INTERESTS, POPULAR_GAMES } from '@/shared/types';

interface ProfileForm {
  display_name: string;
  age: string;
  bio: string;
  gaming_interests: string[];
  favorite_games: string[];
  preferred_age_range_min: string;
  preferred_age_range_max: string;
  discord_username: string;
}

export default function Profile() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ProfileForm>({
    display_name: '',
    age: '',
    bio: '',
    gaming_interests: [],
    favorite_games: [],
    preferred_age_range_min: '',
    preferred_age_range_max: '',
    discord_username: '',
  });

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
      return;
    }

    if (user) {
      fetchProfile();
    }
  }, [user, isPending, navigate]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      
      if (data.profile) {
        setForm({
          display_name: data.profile.display_name || '',
          age: data.profile.age?.toString() || '',
          bio: data.profile.bio || '',
          gaming_interests: data.profile.gaming_interests || [],
          favorite_games: data.profile.favorite_games || [],
          preferred_age_range_min: data.profile.preferred_age_range_min?.toString() || '',
          preferred_age_range_max: data.profile.preferred_age_range_max?.toString() || '',
          discord_username: data.profile.discord_username || '',
        });
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        display_name: form.display_name,
        age: form.age ? parseInt(form.age) : undefined,
        bio: form.bio || undefined,
        gaming_interests: form.gaming_interests,
        favorite_games: form.favorite_games,
        preferred_age_range_min: form.preferred_age_range_min ? parseInt(form.preferred_age_range_min) : undefined,
        preferred_age_range_max: form.preferred_age_range_max ? parseInt(form.preferred_age_range_max) : undefined,
        discord_username: form.discord_username || undefined,
      };

      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        navigate('/dashboard');
      } else {
        throw new Error('Failed to save profile');
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleInterest = (interest: string) => {
    setForm(prev => ({
      ...prev,
      gaming_interests: prev.gaming_interests.includes(interest)
        ? prev.gaming_interests.filter(i => i !== interest)
        : [...prev.gaming_interests, interest]
    }));
  };

  const toggleGame = (game: string) => {
    setForm(prev => ({
      ...prev,
      favorite_games: prev.favorite_games.includes(game)
        ? prev.favorite_games.filter(g => g !== game)
        : [...prev.favorite_games, game]
    }));
  };

  if (isPending || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-violet-400">Materializing from the void...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="bg-gradient-to-br from-violet-600 to-purple-900 p-4 rounded-xl w-fit mx-auto mb-4 shadow-glow-violet">
            <User className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-violet-300 mb-2 text-shadow-glow">Shadow Profile</h1>
          <p className="text-gray-400">Craft your legend to attract worthy allies from the darkness</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-gradient-to-b from-gray-950 to-black p-6 rounded-2xl border border-violet-900/30 shadow-lg">
            <h2 className="text-xl font-bold text-violet-300 mb-6">Shadow Identity</h2>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-400 mb-2">Shadow Name *</label>
                <input
                  type="text"
                  value={form.display_name}
                  onChange={(e) => setForm(prev => ({ ...prev, display_name: e.target.value }))}
                  className="w-full bg-black border border-violet-900/50 rounded-lg px-4 py-3 text-violet-100 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/50"
                  placeholder="Your legendary alias"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-400 mb-2">Age</label>
                <input
                  type="number"
                  value={form.age}
                  onChange={(e) => setForm(prev => ({ ...prev, age: e.target.value }))}
                  className="w-full bg-black border border-violet-900/50 rounded-lg px-4 py-3 text-violet-100 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/50"
                  placeholder="18"
                  min="13"
                  max="100"
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-gray-400 mb-2">Shadow Biography</label>
              <textarea
                value={form.bio}
                onChange={(e) => setForm(prev => ({ ...prev, bio: e.target.value }))}
                className="w-full bg-black border border-violet-900/50 rounded-lg px-4 py-3 text-violet-100 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/50"
                placeholder="Your legend, your gaming philosophy, what makes you a force to be reckoned with..."
                rows={4}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <div>
                <label className="block text-gray-400 mb-2">Discord Identity</label>
                <input
                  type="text"
                  value={form.discord_username}
                  onChange={(e) => setForm(prev => ({ ...prev, discord_username: e.target.value }))}
                  className="w-full bg-black border border-violet-900/50 rounded-lg px-4 py-3 text-violet-100 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/50"
                  placeholder="username#1234"
                />
              </div>
            </div>
          </div>

          {/* Gaming Interests */}
          <div className="bg-gradient-to-b from-gray-950 to-black p-6 rounded-2xl border border-violet-900/30 shadow-lg">
            <h2 className="text-xl font-bold text-violet-300 mb-6">Combat Specializations</h2>
            <p className="text-gray-500 mb-4">Select your domains of mastery</p>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {GAMING_INTERESTS.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 ${
                    form.gaming_interests.includes(interest)
                      ? 'bg-gradient-to-r from-violet-700 to-purple-900 text-white shadow-glow-violet'
                      : 'bg-gray-900 text-gray-400 border border-violet-900/30 hover:bg-violet-950/50 hover:text-violet-300'
                  }`}
                >
                  {interest}
                </button>
              ))}
            </div>
          </div>

          {/* Favorite Games */}
          <div className="bg-gradient-to-b from-gray-950 to-black p-6 rounded-2xl border border-violet-900/30 shadow-lg">
            <h2 className="text-xl font-bold text-violet-300 mb-6">Legendary Battlegrounds</h2>
            <p className="text-gray-500 mb-4">Choose your arenas of dominance</p>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {POPULAR_GAMES.map((game) => (
                <button
                  key={game}
                  type="button"
                  onClick={() => toggleGame(game)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 ${
                    form.favorite_games.includes(game)
                      ? 'bg-gradient-to-r from-purple-700 to-fuchsia-900 text-white shadow-glow-violet'
                      : 'bg-gray-900 text-gray-400 border border-violet-900/30 hover:bg-purple-950/50 hover:text-violet-300'
                  }`}
                >
                  {game}
                </button>
              ))}
            </div>
          </div>

          {/* Matching Preferences */}
          <div className="bg-gradient-to-b from-gray-950 to-black p-6 rounded-2xl border border-violet-900/30 shadow-lg">
            <h2 className="text-xl font-bold text-violet-300 mb-6">Recruitment Criteria</h2>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-400 mb-2">Minimum Age Requirement</label>
                <input
                  type="number"
                  value={form.preferred_age_range_min}
                  onChange={(e) => setForm(prev => ({ ...prev, preferred_age_range_min: e.target.value }))}
                  className="w-full bg-black border border-violet-900/50 rounded-lg px-4 py-3 text-violet-100 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/50"
                  placeholder="18"
                  min="13"
                  max="100"
                />
              </div>
              
              <div>
                <label className="block text-gray-400 mb-2">Maximum Age Requirement</label>
                <input
                  type="number"
                  value={form.preferred_age_range_max}
                  onChange={(e) => setForm(prev => ({ ...prev, preferred_age_range_max: e.target.value }))}
                  className="w-full bg-black border border-violet-900/50 rounded-lg px-4 py-3 text-violet-100 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/50"
                  placeholder="30"
                  min="13"
                  max="100"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="text-center">
            <button
              type="submit"
              disabled={saving || !form.display_name}
              className="bg-gradient-to-r from-violet-700 to-purple-900 hover:from-violet-600 hover:to-purple-800 disabled:from-gray-800 disabled:to-gray-900 px-10 py-4 rounded-xl font-bold transition-all duration-300 transform hover:scale-105 disabled:scale-100 text-white flex items-center space-x-2 mx-auto shadow-glow-violet disabled:shadow-none"
            >
              <Save className="w-5 h-5" />
              <span>{saving ? 'Forging Legend...' : 'Seal Your Legacy'}</span>
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
