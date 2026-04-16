import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, Trophy, Shield, Flame, Award, LogOut, Loader2, ChevronRight } from "lucide-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from "recharts";
import api from "@/api";
import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";

const rankColors = {
  BURNED_OUT: "#EF4444", RECOVERING: "#F97316",
  STABLE: "#EAB308", FOCUSED: "#22C55E", ELITE: "#A855F7"
};

const rankLabels = {
  BURNED_OUT: "Burned Out", RECOVERING: "Recovering",
  STABLE: "Stable", FOCUSED: "Focused", ELITE: "Elite"
};

export default function Profile() {
  const [gameState, setGameState] = useState(null);
  const [weekData, setWeekData] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get("/game/state"),
      api.get("/checkin/week"),
    ]).then(([gameRes, weekRes]) => {
      setGameState(gameRes.data);
      setWeekData(weekRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Compute DNA chart data from week checkins
  const dnaData = (() => {
    if (weekData.length < 1) return [];
    const avg = (key) => weekData.reduce((s, c) => s + (c[key] || 0), 0) / weekData.length;
    return [
      { subject: "Sleep Deficit", A: Math.min(100, Math.max(0, (8 - avg("sleep_hours")) / 8 * 100)) },
      { subject: "Overwork", A: Math.min(100, Math.max(0, (avg("work_hours") - 6) / 12 * 100)) },
      { subject: "Low Mood", A: Math.min(100, (5 - avg("mood")) / 4 * 100) },
      { subject: "Meetings", A: Math.min(100, avg("meetings") / 8 * 100) },
      { subject: "Caffeine", A: Math.min(100, avg("caffeine") / 5 * 100) },
      { subject: "Voice Stress", A: avg("voice_stress_score") || 50 },
    ];
  })();

  if (loading) return <div className="min-h-screen bg-base flex items-center justify-center"><Loader2 className="w-6 h-6 text-acid animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-base"><Sidebar /><div className="ml-0 lg:ml-[260px] pb-8" data-testid="profile-page">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 pt-14 lg:pt-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-6">
          <h1 className="font-heading text-xl font-bold text-white">Profile</h1>
          <button onClick={handleLogout} className="text-white/40 hover:text-white/60 transition-colors" data-testid="logout-btn">
            <LogOut className="w-5 h-5" />
          </button>
        </motion.div>

        {/* User Card */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-surface border border-white/5 rounded-xl p-5 mb-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-elevated border border-white/10 flex items-center justify-center">
              <User className="w-7 h-7 text-white/40" />
            </div>
            <div>
              <h2 className="font-heading font-bold text-white text-lg">{user?.display_name || "User"}</h2>
              <p className="text-xs text-white/40">{user?.email}</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex-1 text-center p-2 bg-elevated rounded-lg">
              <p className="font-mono text-lg font-bold" style={{ color: rankColors[gameState?.resilience_rank] || "#fff" }}>{gameState?.rank_xp || 0}</p>
              <p className="text-xs text-white/40">Total XP</p>
            </div>
            <div className="flex-1 text-center p-2 bg-elevated rounded-lg">
              <p className="font-mono text-lg font-bold text-amber-500">{gameState?.current_streak || 0}</p>
              <p className="text-xs text-white/40">Streak</p>
            </div>
            <div className="flex-1 text-center p-2 bg-elevated rounded-lg">
              <p className="font-mono text-lg font-bold text-acid">{gameState?.total_quests_completed || 0}</p>
              <p className="text-xs text-white/40">Quests</p>
            </div>
          </div>
        </motion.div>

        {/* Resilience Rank */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-surface border border-white/5 rounded-xl p-4 mb-4" data-testid="rank-card">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="w-4 h-4 text-acid" />
            <span className="text-xs text-white/40 uppercase tracking-wider font-medium">Resilience Rank</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${rankColors[gameState?.resilience_rank]}20` }}>
              <Shield className="w-5 h-5" style={{ color: rankColors[gameState?.resilience_rank] }} />
            </div>
            <div>
              <p className="font-heading font-bold text-white">{rankLabels[gameState?.resilience_rank] || "Unknown"}</p>
              <p className="text-xs text-white/40">{gameState?.rank_xp || 0} XP</p>
            </div>
          </div>
        </motion.div>

        {/* DNA Chart */}
        {dnaData.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-surface border border-white/5 rounded-xl p-4 mb-4" data-testid="dna-chart">
            <h3 className="text-xs text-white/40 uppercase tracking-wider mb-2 font-medium">Burnout DNA Fingerprint</h3>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={dnaData}>
                <PolarGrid stroke="rgba(184,255,0,0.08)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#8BA58F', fontSize: 10 }} />
                <Radar name="Burnout" dataKey="A" stroke="#B8FF00" fill="rgba(184,255,0,0.2)" fillOpacity={0.3} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        {/* Badge Wall */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-surface border border-white/5 rounded-xl p-4 mb-4" data-testid="badge-wall">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-acid" />
            <span className="text-xs text-white/40 uppercase tracking-wider font-medium">Badge Wall</span>
          </div>
          {(!gameState?.badges || gameState.badges.length === 0) ? (
            <p className="text-sm text-white/30 text-center py-4">No badges earned yet. Keep going!</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {gameState.badges.map((badge) => (
                <div key={badge.id} className="bg-elevated border border-orange-500/20 rounded-xl p-3 text-center" data-testid={`badge-${badge.id}`}>
                  <Award className="w-6 h-6 text-acid mx-auto mb-1" />
                  <p className="text-xs font-semibold text-white">{badge.name}</p>
                  <p className="text-xs text-white/30 mt-0.5">{badge.description}</p>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Quick Links */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="space-y-2" data-testid="profile-nav-links">
          {[
            { label: "Action Plan", path: "/action-plan", icon: "ClipboardCheck", color: "#EF4444" },
            { label: "Weekly Trend", path: "/weekly-trend", icon: "BarChart3", color: "#F97316" },
            { label: "Private Diary", path: "/diary", icon: "BookOpen", color: "#22C55E" },
            { label: "Integrations", path: "/integrations", icon: "Zap", color: "#F97316" },
            { label: "Leaderboard", path: "/leaderboard", icon: "Trophy", color: "#F59E0B" },
          ].map((item, i) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="w-full bg-surface border border-white/5 rounded-xl p-3 flex items-center gap-3 text-left hover:bg-white/5 transition-all"
              data-testid={`profile-link-${item.label.toLowerCase().replace(/\s/g, '-')}`}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${item.color}15` }}>
                <span style={{ color: item.color }} className="text-sm">
                  {item.label === "Action Plan" ? "📋" : item.label === "Weekly Trend" ? "📊" : item.label === "Private Diary" ? "📔" : item.label === "Integrations" ? "⚡" : "🏆"}
                </span>
              </div>
              <span className="text-sm text-white/70 font-medium">{item.label}</span>
              <ChevronRight className="w-4 h-4 text-white/20 ml-auto" />
            </button>
          ))}
        </motion.div>
      </div>
      </div>
    </div>
  );
}
