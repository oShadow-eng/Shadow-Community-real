import { useAuth } from '@getmocha/users-service/react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Gamepad2, Users, MessageSquare, Bot, Zap, Globe } from 'lucide-react';

export default function Home() {
  const { user, isPending, redirectToLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isPending && user) {
      navigate('/dashboard');
    }
  }, [user, isPending, navigate]);

  if (isPending) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-black">
        <div className="animate-pulse">
          <Gamepad2 className="w-12 h-12 text-violet-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-950/40 via-black to-black"></div>
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(124, 58, 237, 0.15) 0%, transparent 50%)'
        }}></div>
        
        <div className="relative container mx-auto px-6 py-32">
          <div className="text-center max-w-4xl mx-auto">
            <div className="flex items-center justify-center mb-8">
              <div className="bg-gradient-to-br from-violet-600 to-purple-900 p-5 rounded-2xl shadow-glow-violet">
                <Gamepad2 className="w-16 h-16 text-white" />
              </div>
            </div>
            
            <h1 className="text-6xl md:text-8xl font-bold mb-6 text-shadow-glow" style={{
              background: 'linear-gradient(to right, #a78bfa, #c084fc, #e879f9)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              Shadow Community
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-400 mb-8 leading-relaxed">
              Emerge from the shadows and connect with elite gamers. Experience AI-powered dominance 
              with strategic communication, tactical coordination, and instant translation for legendary gameplay.
            </p>
            
            <button
              onClick={redirectToLogin}
              className="bg-gradient-to-r from-violet-700 to-purple-900 hover:from-violet-600 hover:to-purple-800 px-10 py-5 rounded-xl font-bold text-lg transition-all duration-300 transform hover:scale-105 shadow-glow-violet relative overflow-hidden group"
            >
              <span className="relative z-10">Enter the Shadows</span>
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-violet-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </button>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 px-6 bg-gradient-to-b from-black via-violet-950/10 to-black">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-5xl font-bold mb-4 text-violet-400 text-shadow-glow">
              Master Your Gaming Empire
            </h2>
            <p className="text-gray-500 text-lg">
              Wield features forged in darkness to dominate the gaming realm
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Users className="w-8 h-8" />}
              title="Shadow Network"
              description="Connect with elite players through an advanced matching system that analyzes your gaming DNA for perfect synergy."
              gradient="from-violet-700 to-purple-900"
            />
            
            <FeatureCard
              icon={<MessageSquare className="w-8 h-8" />}
              title="Dark Communications"
              description="Encrypted chat rooms with AI moderation, real-time translation, and voice channels for coordinated tactical dominance."
              gradient="from-purple-700 to-fuchsia-900"
            />
            
            <FeatureCard
              icon={<Bot className="w-8 h-8" />}
              title="Shadow Intelligence"
              description="Harness the power of AI to unlock strategies, master techniques, and crush opponents with unparalleled insight."
              gradient="from-violet-800 to-indigo-950"
            />
            
            <FeatureCard
              icon={<Zap className="w-8 h-8" />}
              title="Lightning Strike"
              description="Experience zero-lag voice coordination and instantaneous messaging for split-second tactical superiority."
              gradient="from-purple-800 to-violet-950"
            />
            
            <FeatureCard
              icon={<Globe className="w-8 h-8" />}
              title="Global Dominion"
              description="Command a worldwide network with seamless translation, breaking barriers to build your gaming empire."
              gradient="from-fuchsia-800 to-purple-950"
            />
            
            <FeatureCard
              icon={<Gamepad2 className="w-8 h-8" />}
              title="War Rooms"
              description="Join game-specific command centers to strategize, recruit, and launch coordinated assaults on your gaming objectives."
              gradient="from-violet-700 to-purple-800"
            />
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-24 px-6 bg-gradient-to-b from-black via-violet-950/20 to-black relative">
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(124, 58, 237, 0.1) 0%, transparent 70%)'
        }}></div>
        <div className="container mx-auto text-center relative z-10">
          <h2 className="text-5xl font-bold mb-4 text-violet-300 text-shadow-glow">Step Into the Shadows</h2>
          <p className="text-gray-400 text-lg mb-8 max-w-2xl mx-auto">
            Join the elite ranks of shadow gamers who have mastered the art of strategic gaming. 
            Your legend begins in darkness.
          </p>
          <button
            onClick={redirectToLogin}
            className="bg-gradient-to-r from-violet-700 to-purple-900 hover:from-violet-600 hover:to-purple-800 px-10 py-5 rounded-xl font-bold text-lg transition-all duration-300 transform hover:scale-105 shadow-glow-violet relative overflow-hidden group"
          >
            <span className="relative z-10">Claim Your Power</span>
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-violet-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>
        </div>
      </div>
    </div>
  );
}

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: string;
}

function FeatureCard({ icon, title, description, gradient }: FeatureCardProps) {
  return (
    <div className="bg-gradient-to-b from-gray-950 to-black p-8 rounded-2xl border border-violet-900/30 hover:border-violet-700/50 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-glow-violet">
      <div className={`bg-gradient-to-r ${gradient} p-3 rounded-xl w-fit mb-6 shadow-lg`}>
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-4 text-violet-300">{title}</h3>
      <p className="text-gray-500 leading-relaxed">{description}</p>
    </div>
  );
}
