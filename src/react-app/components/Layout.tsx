import { useAuth } from '@getmocha/users-service/react';
import { useNavigate, useLocation } from 'react-router';
import { Gamepad2, User, Users, MessageSquare, Bot, LogOut } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navItems = [
    { path: '/dashboard', label: 'Command', icon: Gamepad2 },
    { path: '/profile', label: 'Profile', icon: User },
    { path: '/matches', label: 'Recruits', icon: Users },
    { path: '/chat', label: 'War Room', icon: MessageSquare },
    { path: '/ai-help', label: 'Intel', icon: Bot },
  ];

  return (
    <div className="min-h-screen bg-black">
      {/* Navigation */}
      <nav className="bg-gradient-to-b from-gray-950 to-black backdrop-blur-lg border-b border-violet-900/30">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div 
              className="flex items-center space-x-3 cursor-pointer group"
              onClick={() => navigate('/dashboard')}
            >
              <div className="bg-gradient-to-br from-violet-600 to-purple-900 p-2 rounded-lg shadow-glow-violet group-hover:shadow-glow-purple transition-all duration-300">
                <Gamepad2 className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-violet-300 group-hover:text-violet-200 transition-colors duration-300">Shadow Community</span>
            </div>

            {/* Navigation Items */}
            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path || (item.path === '/chat' && location.pathname.startsWith('/chat/'));
                
                return (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-300 font-semibold ${
                      isActive 
                        ? 'bg-gradient-to-r from-violet-700 to-purple-900 text-white shadow-lg' 
                        : 'text-gray-400 hover:bg-violet-950/50 hover:text-violet-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-3">
                <img
                  src={user?.google_user_data?.picture || 'https://via.placeholder.com/32'}
                  alt="Profile"
                  className="w-8 h-8 rounded-full border-2 border-violet-600 shadow-glow-violet"
                />
                <span className="text-violet-300 font-semibold">
                  {user?.google_user_data?.given_name || 'Shadow'}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="text-gray-500 hover:text-red-500 transition-colors duration-300"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          <div className="md:hidden mt-4 flex space-x-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || (item.path === '/chat' && location.pathname.startsWith('/chat/'));
              
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-300 whitespace-nowrap font-semibold ${
                    isActive 
                      ? 'bg-gradient-to-r from-violet-700 to-purple-900 text-white shadow-lg' 
                      : 'text-gray-400 hover:bg-violet-950/50 hover:text-violet-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {children}
      </main>
    </div>
  );
}
