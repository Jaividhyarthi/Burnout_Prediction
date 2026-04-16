import React, { useState, useCallback } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import SplashScreen from "@/components/SplashScreen";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Checkin from "@/pages/Checkin";
import RiskScore from "@/pages/RiskScore";
import ActionPlan from "@/pages/ActionPlan";
import BossRoom from "@/pages/BossRoom";
import WeeklyTrend from "@/pages/WeeklyTrend";
import Profile from "@/pages/Profile";
import GoldenHour from "@/pages/GoldenHour";
import Leaderboard from "@/pages/Leaderboard";
import Diary from "@/pages/Diary";
import Schedule from "@/pages/Schedule";
import Integrations from "@/pages/Integrations";
import Onboarding from "@/pages/Onboarding";
import { Flame } from "lucide-react";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-forest flex items-center justify-center"><Flame className="w-8 h-8 text-lime animate-pulse" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  const [splashDone, setSplashDone] = useState(() => sessionStorage.getItem('splashShown') === 'true');

  const handleSplashComplete = useCallback(() => {
    setSplashDone(true);
    sessionStorage.setItem('splashShown', 'true');
  }, []);

  if (!splashDone) {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  if (loading) {
    return <div className="min-h-screen bg-forest flex items-center justify-center"><Flame className="w-8 h-8 text-lime animate-pulse" /></div>;
  }

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Landing />} />
      <Route path="/landing" element={<Landing />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/checkin" element={<ProtectedRoute><Checkin /></ProtectedRoute>} />
      <Route path="/risk-score" element={<ProtectedRoute><RiskScore /></ProtectedRoute>} />
      <Route path="/action-plan" element={<ProtectedRoute><ActionPlan /></ProtectedRoute>} />
      <Route path="/boss-room" element={<ProtectedRoute><BossRoom /></ProtectedRoute>} />
      <Route path="/weekly-trend" element={<ProtectedRoute><WeeklyTrend /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/golden-hour" element={<ProtectedRoute><GoldenHour /></ProtectedRoute>} />
      <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
      <Route path="/diary" element={<ProtectedRoute><Diary /></ProtectedRoute>} />
      <Route path="/schedule" element={<ProtectedRoute><Schedule /></ProtectedRoute>} />
      <Route path="/integrations" element={<ProtectedRoute><Integrations /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/"} replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
