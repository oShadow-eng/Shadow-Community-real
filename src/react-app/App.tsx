import { BrowserRouter as Router, Routes, Route } from "react-router";
import { AuthProvider } from "@getmocha/users-service/react";
import HomePage from "@/react-app/pages/Home";
import AuthCallbackPage from "@/react-app/pages/AuthCallback";
import DashboardPage from "@/react-app/pages/Dashboard";
import ProfilePage from "@/react-app/pages/Profile";
import MatchesPage from "@/react-app/pages/Matches.tsx";
import ChatPage from "@/react-app/pages/Chat.tsx";
import ChatRoomPage from "@/react-app/pages/ChatRoom.tsx";
import AIHelpPage from "@/react-app/pages/AIHelp.tsx";

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/matches" element={<MatchesPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/chat/:roomId" element={<ChatRoomPage />} />
          <Route path="/ai-help" element={<AIHelpPage />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
