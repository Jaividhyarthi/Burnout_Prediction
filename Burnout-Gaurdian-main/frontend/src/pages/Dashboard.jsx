import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Flame, Shield, Clock, Zap, Swords, Coffee, Moon, Users, Volume2, VolumeX } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import api from "@/api";
import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/context/AuthContext";
import { isSoundEnabled, setSoundEnabled } from "@/utils/soundManager";

const FOREST_IMG = "https://images.unsplash.com/photo-1672761303639-3fd08db84dc0?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODB8MHwxfHNlYXJjaHwyfHxkYXJrJTIwZm9yZXN0JTIwZm9nZ3klMjBuaWdodCUyMHRyZWVzJTIwc2lsaG91ZXR0ZSUyMG1vb2R5JTIwYXRtb3NwaGVyaWN8ZW58MHx8fHwxNzc2MzM2NDk0fDA&ixlib=rb-4.1.0&q=85";

export default function Dashboard() {
  const [checkin, setCheckin] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [debt, setDebt] = useState(null);
  const [peakFlow, setPeakFlow] = useState(null);
  const [weekData, setWeekData] = useState([]);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();

  const fetchData = useCallback(async () => {
    try {
      const [c, g, d, p, w, pl] = await Promise.all([
        api.get("/checkin/today"), api.get("/game/state"), api.get("/game/burnout-debt"),
        api.get("/game/peak-flow"), api.get("/risk/weekly-trend"), api.get("/actionplan/today"),
      ]);
      setCheckin(c.data); setGameState(g.data); setDebt(d.data);
      setPeakFlow(p.data); setWeekData(w.data); if (pl.data.has_plan) setPlan(pl.data);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const riskScore = checkin?.checked_in ? checkin.risk_score : 0;
  const riskLevel = checkin?.checked_in ? checkin.risk_level : "N/A";
  const riskColor = riskLevel === "HIGH" ? "#FF2D20" : riskLevel === "MODERATE" ? "#F97316" : "#CBFF4D";
  const rankList = ["BURNED_OUT", "RECOVERING", "STABLE", "FOCUSED", "ELITE"];
  const boss = gameState?.current_boss;

  const chartData = weekData.map(d => ({ day: d.date?.slice(8) || "", score: d.risk_score || 0 }));

  // Quests
  const quests = [];
  if (plan) {
    [...(plan.work_actions||[]), ...(plan.health_actions||[]), ...(plan.focus_actions||[])].forEach(a => quests.push(a));
  }

  if (loading) return <div className="min-h-screen bg-base flex items-center justify-center"><Flame className="w-6 h-6 text-acid animate-pulse" /></div>;

  return (
    <div className="min-h-screen bg-base" data-testid="dashboard-page">
      <Sidebar />
      <div className="ml-0 lg:ml-[260px]">
        {/* Topbar */}
        <div className="h-16 bg-base border-b border-bdr flex items-center justify-between px-4 lg:px-6 pl-14 lg:pl-6">
          <div>
            <h1 className="font-display text-white text-[16px] lg:text-[22px]">GOOD MORNING, {(user?.display_name || "USER").toUpperCase()}.</h1>
            <p className="font-mono text-mute text-[10px] lg:text-[11px] hidden sm:block">{new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <button onClick={() => navigate(checkin?.checked_in ? "/action-plan" : "/checkin")}
            className="h-11 px-6 bg-acid text-base font-display text-[12px] tracking-wider animate-pulse-border border border-acid hover:bg-acid/90 transition-colors"
            data-testid="main-cta-btn"
          >
            {checkin?.checked_in ? "VIEW PLAN" : "DO CHECK-IN"}
          </button>
        </div>

        <div className="p-4 lg:p-5 space-y-5">
          {/* Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
            {/* Risk Score Card */}
            <div className="bg-surface border border-bdr p-6 relative overflow-hidden grain-overlay" data-testid="risk-gauge-card">
              <div className="absolute inset-0 opacity-[0.06]">
                <img src="https://images.unsplash.com/photo-1710743688495-9a87a64c37b0?w=400&q=30" alt="" className="w-full h-full object-cover grayscale" />
              </div>
              <div className="relative">
                <div className="flex justify-between items-start mb-4">
                  <span className="font-mono text-acid text-[10px] tracking-[3px]">BURNOUT RISK SCORE</span>
                  <span className="font-display text-[14px]" style={{ color: riskColor }}>{riskLevel}</span>
                </div>
                <p className="font-display text-[100px] leading-none" style={{ color: riskColor }} data-testid="risk-score-value">{riskScore}</p>
                <div className="h-px w-full mt-4 mb-3" style={{ backgroundColor: riskColor }} />
                <div className="flex gap-2" data-testid="key-causes">
                  {(checkin?.key_causes || ["SLEEP DEBT", "OVERWORK", "LOW MOOD"]).slice(0, 3).map((c, i) => (
                    <span key={i} className="px-2 py-1 bg-base border border-bdr font-mono text-[10px] text-white tracking-wider">{c.toUpperCase()}</span>
                  ))}
                </div>
              </div>
            </div>

            {/* Resilience Rank */}
            <div className="bg-surface border border-bdr p-6" data-testid="rank-card">
              <span className="font-mono text-acid text-[10px] tracking-[3px]">RESILIENCE RANK</span>
              <p className="font-display text-white text-[44px] leading-none mt-3">{gameState?.resilience_rank?.replace("_", " ") || "BURNED OUT"}</p>
              <div className="mt-4 space-y-1.5">
                {rankList.map(r => {
                  const isCurrent = gameState?.resilience_rank === r;
                  return (
                    <div key={r} className={`flex items-center gap-2 py-1 ${isCurrent ? "border-l-[3px] border-acid pl-3" : "border-l-[3px] border-transparent pl-3"}`}>
                      <span className={`font-mono text-[11px] ${isCurrent ? "text-white" : "text-mute"}`}>{r.replace("_", " ")}</span>
                      {isCurrent && <span className="ml-auto font-mono text-acid text-[10px]">{gameState?.rank_xp} XP</span>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Streak + Debt */}
            <div className="bg-surface border border-bdr flex flex-col" data-testid="streak-card">
              <div className="flex-1 p-6 border-b border-bdr">
                <span className="font-mono text-acid text-[10px] tracking-[3px]">{gameState?.current_streak || 0}-DAY STREAK</span>
                <p className="font-display text-white text-[60px] leading-none mt-2">{gameState?.current_streak || 0}</p>
                <p className="font-mono text-mute text-[11px] mt-2">SHIELD {gameState?.streak_shield_hp || 0}%</p>
              </div>
              <div className="flex-1 p-6" data-testid="burnout-debt-card">
                <span className="font-mono text-acid text-[10px] tracking-[3px]">BURNOUT DEBT</span>
                <p className="font-display text-signal text-[44px] leading-none mt-2">{debt?.debt_days || 0} DAYS</p>
              </div>
            </div>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-5">
            {/* Boss + Quests (3 cols) */}
            <div className="lg:col-span-3 space-y-5">
              {/* Boss Banner */}
              {boss && !gameState?.boss_defeated && (
                <div className="bg-surface border border-bdr relative overflow-hidden grain-overlay" data-testid="boss-card" onClick={() => navigate("/boss-room")} style={{ cursor: "pointer" }}>
                  <img src={FOREST_IMG} alt="" className="absolute inset-0 w-full h-full object-cover opacity-[0.15] grayscale" />
                  <div className="relative p-6 flex items-center justify-between">
                    <div>
                      <span className="font-mono text-acid text-[10px] tracking-[3px]">WEEKLY BOSS</span>
                      <p className="font-display text-white text-[40px] leading-none mt-2">{boss.name?.toUpperCase()}</p>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex-1 h-2 bg-base max-w-[200px]"><div className="h-full bg-signal" style={{ width: `${gameState.boss_hp}%` }} /></div>
                        <span className="font-mono text-signal text-[11px]">{gameState.boss_hp}/100 HP</span>
                      </div>
                      <button className="mt-4 px-5 py-2 border border-white/40 font-display text-white text-[11px] tracking-wider hover:border-white transition-colors" data-testid="boss-attack-btn">ATTACK</button>
                    </div>
                    <span className="text-[80px] opacity-30">{boss.emoji}</span>
                  </div>
                </div>
              )}

              {/* Quests */}
              <div>
                <h3 className="font-display text-white text-[24px] mb-3">ACTIVE QUESTS</h3>
                <div className="space-y-2">
                  {(quests.length > 0 ? quests.slice(0, 3) : [
                    { id: "q1", text: "Sleep before 11PM tonight.", xp: 50, completed: false },
                    { id: "q2", text: "Take a 20-minute walk after lunch.", xp: 40, completed: false },
                    { id: "q3", text: "No caffeine after 3PM today.", xp: 30, completed: false },
                  ]).map((q, i) => (
                    <div key={q.id} className="bg-surface border border-bdr p-4 flex items-center gap-4">
                      <div className={`w-2 h-10 ${q.completed ? "bg-acid" : "bg-signal"}`} />
                      <span className={`font-mono text-[13px] flex-1 ${q.completed ? "line-through text-mute" : "text-white"}`}>{q.text}</span>
                      <span className="font-mono text-mute text-[11px]">+{q.xp} XP</span>
                      <div className={`w-[18px] h-[18px] border ${q.completed ? "bg-acid border-acid" : "border-bdr"}`} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column (2 cols) */}
            <div className="lg:col-span-2 space-y-5">
              {/* Golden Hour Alert */}
              {checkin?.golden_hour_triggered && (
                <button onClick={() => navigate("/golden-hour")} className="w-full bg-signal p-5 text-left" data-testid="golden-hour-banner">
                  <p className="font-display text-black text-[22px]">GOLDEN HOUR ACTIVE</p>
                  <p className="font-mono text-black/70 text-[12px] mt-1">58 MINUTES BEFORE FOCUS COLLAPSE</p>
                  <div className="mt-3 px-4 py-2 bg-base text-white font-display text-[11px] tracking-wider inline-block">TAKE ACTION</div>
                </button>
              )}

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "PEAK FLOW WINDOW", value: `${peakFlow?.start || "10:00"}-${peakFlow?.end || "12:00"}`, color: "text-acid" },
                  { label: "MEETINGS TODAY", value: checkin?.meetings || "3", color: "text-white", border: "border-l-2 border-signal" },
                  { label: "SLEEP LAST NIGHT", value: `${checkin?.sleep_hours || "—"} HRS`, color: checkin?.sleep_hours < 6 ? "text-signal" : "text-white" },
                  { label: "CAFFEINE TODAY", value: `${checkin?.caffeine || "—"} CUPS`, color: "text-white" },
                ].map((s, i) => (
                  <div key={i} className={`bg-surface border border-bdr p-4 ${s.border || ""}`}>
                    <span className="font-mono text-acid text-[9px] tracking-[3px]">{s.label}</span>
                    <p className={`font-display text-[20px] leading-none mt-2 ${s.color}`}>{s.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3 - Week Comparison */}
          {chartData.length > 1 && (
            <div className="bg-surface border border-bdr p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-display text-white text-[24px]">WEEK COMPARISON</h3>
                <span className="font-mono text-mute text-[11px]">THIS WEEK VS LAST WEEK</span>
              </div>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#5E7062', fontSize: 11, fontFamily: 'DM Mono' }} />
                    <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#5E7062', fontSize: 11, fontFamily: 'DM Mono' }} />
                    <Tooltip contentStyle={{ background: '#131A15', border: '1px solid #243027', borderRadius: 0, color: '#F0F0EC', fontSize: 12, fontFamily: 'DM Mono' }} />
                    <Bar dataKey="score" fill="#CBFF4D" radius={0} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {/* Insight */}
              <div className="mt-4 border-l-2 border-acid pl-4 bg-surface">
                <p className="font-mono text-white/80 text-[12px] italic leading-relaxed">
                  Risk peaked mid-week. Sleep debt compounded across 3 days. Protect your evenings. Your debt clock is at {debt?.debt_days || 0} days.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
