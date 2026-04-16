import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, Plus, Hash, Trophy, Loader2, Flame, Shield } from "lucide-react";
import api from "@/api";
import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/context/AuthContext";

const rankColors = {
  BURNED_OUT: "#EF4444", RECOVERING: "#F97316",
  STABLE: "#EAB308", FOCUSED: "#22C55E", ELITE: "#A855F7"
};

export default function Leaderboard() {
  const [mode, setMode] = useState("view"); // view | create | join
  const [teamName, setTeamName] = useState("");
  const [teamCode, setTeamCode] = useState("");
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const { user, checkAuth } = useAuth();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const me = await api.get("/auth/me");
      const teamId = me.data.team_id;
      if (teamId) {
        const { data } = await api.get(`/leaderboard/${teamId}`);
        setLeaderboard(data);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  const createTeam = async () => {
    if (!teamName.trim()) return;
    setCreating(true);
    try {
      await api.post("/leaderboard/create", { name: teamName });
      await checkAuth();
      await loadData();
      setMode("view");
    } catch (err) {
      alert(err.response?.data?.detail || "Failed");
    }
    setCreating(false);
  };

  const joinTeam = async () => {
    if (!teamCode.trim()) return;
    setCreating(true);
    try {
      await api.post("/leaderboard/join", { team_id: teamCode });
      await checkAuth();
      await loadData();
      setMode("view");
    } catch (err) {
      alert(err.response?.data?.detail || "Team not found");
    }
    setCreating(false);
  };

  if (loading) return <div className="min-h-screen bg-base flex items-center justify-center"><Loader2 className="w-6 h-6 text-acid animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-base"><Sidebar /><div className="ml-0 lg:ml-[260px] pb-8" data-testid="leaderboard-page">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 pt-14 lg:pt-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 mb-6">
          <Trophy className="w-5 h-5 text-acid" />
          <h1 className="font-heading text-xl font-bold text-white">Leaderboard</h1>
        </motion.div>

        {!leaderboard ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8">
            <Users className="w-12 h-12 text-white/10 mx-auto mb-4" />
            <h2 className="font-heading text-lg font-bold text-white mb-2">Join or Create a Team</h2>
            <p className="text-sm text-white/40 mb-6">Compete with your colleagues on recovery, not stress</p>

            <div className="space-y-3">
              <button
                data-testid="create-team-btn"
                onClick={() => setMode("create")}
                className="w-full bg-acid hover:bg-acid/90 text-white font-semibold py-3 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Create Team
              </button>
              <button
                data-testid="join-team-btn"
                onClick={() => setMode("join")}
                className="w-full bg-surface border border-white/10 text-white font-semibold py-3 rounded-xl transition-all hover:bg-white/5 flex items-center justify-center gap-2"
              >
                <Hash className="w-4 h-4" /> Join Team
              </button>
            </div>

            {mode === "create" && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-3">
                <input
                  data-testid="team-name-input"
                  type="text"
                  placeholder="Team Name"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full bg-elevated border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-acid/50"
                />
                <button onClick={createTeam} disabled={creating} className="w-full bg-acid text-black font-semibold py-3 rounded-xl disabled:opacity-50">
                  {creating ? "Creating..." : "Create"}
                </button>
              </motion.div>
            )}

            {mode === "join" && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-3">
                <input
                  data-testid="team-code-input"
                  type="text"
                  placeholder="Team Code"
                  value={teamCode}
                  onChange={(e) => setTeamCode(e.target.value)}
                  className="w-full bg-elevated border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-acid/50"
                />
                <button onClick={joinTeam} disabled={creating} className="w-full bg-acid text-black font-semibold py-3 rounded-xl disabled:opacity-50">
                  {creating ? "Joining..." : "Join"}
                </button>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <>
            <div className="bg-surface border border-white/5 rounded-xl p-4 mb-4">
              <h3 className="font-heading font-bold text-white mb-1">{leaderboard.team_name}</h3>
              <p className="text-xs text-white/40">{leaderboard.entries.length} members</p>
            </div>
            <div className="space-y-2">
              {leaderboard.entries.map((entry, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-surface border border-white/5 rounded-xl p-4 flex items-center gap-3"
                  data-testid={`leaderboard-entry-${i}`}
                >
                  <span className={`font-mono text-lg font-bold ${i === 0 ? "text-acid" : i === 1 ? "text-white/60" : i === 2 ? "text-orange-700" : "text-white/30"}`}>#{i + 1}</span>
                  <div className="flex-1">
                    <p className="font-semibold text-white text-sm">{entry.display_name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-mono" style={{ color: rankColors[entry.resilience_rank] }}>{entry.resilience_rank}</span>
                      <span className="text-xs text-white/30 flex items-center gap-1"><Flame className="w-3 h-3 text-amber-500" />{entry.current_streak}</span>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-amber-500">{entry.rank_xp} XP</span>
                </motion.div>
              ))}
            </div>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
