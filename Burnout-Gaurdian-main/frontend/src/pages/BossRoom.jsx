import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Swords, Zap, Shield, Loader2, Lock, CheckCircle, Award } from "lucide-react";
import api from "@/api";
import Sidebar from "@/components/Sidebar";
import confetti from "canvas-confetti";
import { playSound } from "@/utils/soundManager";

const FOREST_IMG = "https://images.unsplash.com/photo-1672761303639-3fd08db84dc0?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODB8MHwxfHNlYXJjaHwyfHxkYXJrJTIwZm9yZXN0JTIwZm9nZ3klMjBuaWdodCUyMHRyZWVzJTIwc2lsaG91ZXR0ZSUyMG1vb2R5JTIwYXRtb3NwaGVyaWN8ZW58MHx8fHwxNzc2MzM2NDk0fDA&ixlib=rb-4.1.0&q=85";

export default function BossRoom() {
  const [gameState, setGameState] = useState(null);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [attacking, setAttacking] = useState(false);
  const [defeated, setDefeated] = useState(false);
  const [battleLog, setBattleLog] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get("/game/state"),
      api.get("/actionplan/today").catch(() => ({ data: {} })),
    ]).then(([gRes, pRes]) => {
      setGameState(gRes.data);
      setDefeated(gRes.data?.boss_defeated || false);
      if (pRes.data?.has_plan) setPlan(pRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const generateBoss = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post("/game/boss/generate");
      setGameState(prev => ({ ...prev, current_boss: data, boss_hp: 100, boss_defeated: false }));
      setDefeated(false);
      setBattleLog([]);
    } catch {}
    setGenerating(false);
  };

  const attackBoss = async () => {
    if (attacking) return;
    setAttacking(true);
    playSound("bossHit");
    try {
      const { data } = await api.patch("/game/boss/attack");
      const dmg = (gameState?.boss_hp || 100) - data.boss_hp;
      setBattleLog(prev => [{ day: new Date().toLocaleDateString("en-US", { weekday: "long" }), action: "Direct Attack", hp: dmg }, ...prev.slice(0, 4)]);
      setGameState(prev => ({ ...prev, boss_hp: data.boss_hp, boss_defeated: data.defeated }));
      if (data.defeated) {
        setDefeated(true);
        playSound("bossDefeated");
        confetti({ particleCount: 200, spread: 100, origin: { y: 0.5 } });
      }
    } catch {}
    setAttacking(false);
  };

  const boss = gameState?.current_boss;
  const bossHp = gameState?.boss_hp ?? 100;
  const badges = gameState?.badges || [];

  // Quests from plan
  const quests = [];
  if (plan) {
    [...(plan.work_actions || []), ...(plan.health_actions || []), ...(plan.focus_actions || [])].forEach(a => quests.push(a));
  }

  if (loading) return <div className="min-h-screen bg-base flex items-center justify-center"><Loader2 className="w-6 h-6 text-acid animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-base" data-testid="boss-room-page">
      <Sidebar />
      <div className="ml-0 lg:ml-[260px]">
        {/* Topbar */}
        <div className="h-16 bg-base border-b border-bdr flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <Swords className="w-5 h-5 text-acid" />
            <h1 className="font-display text-white text-[18px] lg:text-[22px]">BOSS BATTLE</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-mute text-[11px] hidden sm:inline">WEEK 1 OF 4</span>
            <span className="font-mono text-acid text-[11px] px-3 py-1 border border-acid/30">{gameState?.rank_xp || 0} XP</span>
          </div>
        </div>

        {!boss ? (
          <div className="flex flex-col items-center justify-center py-24 px-4">
            <Swords className="w-20 h-20 text-bdr mb-6" />
            <h2 className="font-display text-white text-[28px] mb-2">NO ACTIVE BOSS</h2>
            <p className="font-mono text-mute text-[12px] mb-8">Your top burnout cause will spawn a boss to defeat</p>
            <button data-testid="generate-boss-btn" onClick={generateBoss} disabled={generating}
              className="h-[56px] px-10 bg-acid text-base font-display text-[14px] tracking-wider disabled:opacity-50 inline-flex items-center gap-3">
              {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
              {generating ? "SUMMONING..." : "SUMMON BOSS"}
            </button>
          </div>
        ) : (
          <div className="p-4 lg:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* LEFT — BOSS ARENA */}
              <div className="bg-surface border border-bdr relative overflow-hidden grain-overlay" data-testid="boss-display">
                <img src={FOREST_IMG} alt="" className="absolute inset-0 w-full h-full object-cover opacity-[0.15] grayscale contrast-125" />
                <div className="relative p-6 lg:p-8 flex flex-col items-center text-center min-h-[400px] lg:min-h-[500px] justify-center">
                  <span className="font-mono text-acid text-[10px] tracking-[4px] mb-4">WEEKLY BOSS</span>
                  <h2 className="font-display text-white text-[36px] lg:text-[56px] leading-[0.88] mb-2">{(boss.name || "THE BOSS").toUpperCase()}</h2>
                  <p className="font-mono text-mute text-[12px] italic mb-2">Born from: {boss.top_cause || "OVERWORK"}</p>
                  <span className="text-[80px] lg:text-[100px] my-4 opacity-40 block">{boss.emoji}</span>

                  {/* HP Bar */}
                  <div className="w-full max-w-sm mt-4">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-mono text-mute">HP</span>
                      <span className="font-mono text-signal font-bold">{bossHp} / 100</span>
                    </div>
                    <div className="w-full h-3 bg-base">
                      <motion.div className="h-full bg-signal" initial={false} animate={{ width: `${bossHp}%` }} transition={{ duration: 0.5 }} />
                    </div>
                  </div>

                  {/* Lore */}
                  <div className="mt-6 border-l-2 border-signal pl-4 text-left bg-base/50 p-3 w-full max-w-sm">
                    <p className="font-mono text-mute text-[11px] italic leading-relaxed">"{boss.tagline || "It feeds on your exhaustion."}"</p>
                    <p className="font-mono text-mute/60 text-[10px] mt-1">Weakness: {boss.weakness || "Self-care"}</p>
                  </div>

                  {/* Battle Log */}
                  {battleLog.length > 0 && (
                    <div className="mt-6 w-full max-w-sm">
                      <span className="font-mono text-mute text-[10px] tracking-[3px] block mb-2">BATTLE LOG</span>
                      {battleLog.map((entry, i) => (
                        <div key={i} className="font-mono text-[11px] text-mute/70 border-b border-bdr/50 py-1">
                          {entry.day} — {entry.action} — <span className="text-signal">{entry.hp} HP dealt</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT — QUEST PANEL */}
              <div className="space-y-5">
                {defeated ? (
                  <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-surface border border-acid p-8 text-center">
                    <h3 className="font-display text-acid text-[40px] leading-none mb-3">BOSS DEFEATED</h3>
                    <p className="font-mono text-mute text-[12px] mb-4">+150 XP earned</p>
                    <button data-testid="summon-new-boss-btn" onClick={generateBoss} disabled={generating}
                      className="h-[48px] px-8 border border-white/30 font-display text-white text-[12px] tracking-wider hover:border-white">
                      SUMMON NEW BOSS
                    </button>
                  </motion.div>
                ) : (
                  <>
                    <h3 className="font-display text-white text-[32px] lg:text-[40px]">ATTACK QUESTS</h3>
                    <p className="font-mono text-mute text-[12px]">Complete these to deal damage.</p>

                    <div className="space-y-2">
                      {(quests.length > 0 ? quests.slice(0, 4) : [
                        { id: "q1", text: "Sleep 7+ hours tonight", xp: 35, completed: false },
                        { id: "q2", text: "Take zero caffeine today", xp: 20, completed: false },
                        { id: "q3", text: "Complete 2hr deep work block", xp: 50, completed: false },
                        { id: "q4", text: "Log mood for 3 consecutive days", xp: 0, completed: false },
                      ]).map((q, i) => {
                        const isLocked = q.xp === 0 && !q.completed;
                        return (
                          <div key={q.id} className="bg-surface border border-bdr p-4 flex items-center gap-4" data-testid={`quest-${q.id}`}>
                            <div className={`w-2 self-stretch ${q.completed ? "bg-acid" : isLocked ? "bg-bdr" : "bg-signal"}`} />
                            <div className={`w-[18px] h-[18px] border flex items-center justify-center flex-shrink-0 ${q.completed ? "bg-acid border-acid" : "border-bdr"}`}>
                              {q.completed && <CheckCircle className="w-3 h-3 text-base" />}
                              {isLocked && <Lock className="w-2.5 h-2.5 text-mute" />}
                            </div>
                            <span className={`font-mono text-[12px] flex-1 ${q.completed ? "line-through text-mute" : isLocked ? "text-mute" : "text-white"}`}>{q.text}</span>
                            <div className="text-right flex-shrink-0">
                              {q.completed ? (
                                <span className="font-mono text-acid text-[11px]">{Math.round(q.xp * 0.6)} HP DEALT</span>
                              ) : isLocked ? (
                                <span className="font-mono text-mute text-[10px]">LOCKED</span>
                              ) : (
                                <div>
                                  <span className="font-mono text-signal text-[11px] block">{Math.round(q.xp * 0.6)} HP</span>
                                  <span className="font-mono text-mute text-[10px]">{q.xp} XP</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Attack Button */}
                    <button data-testid="attack-boss-btn" onClick={attackBoss} disabled={attacking}
                      className="w-full h-[56px] bg-acid text-base font-display text-[14px] tracking-wider disabled:opacity-50 flex items-center justify-center gap-3 active:scale-[0.98] transition-transform">
                      {attacking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Swords className="w-5 h-5" />}
                      ATTACK (-20 HP)
                    </button>
                  </>
                )}

                {/* Defeat Reward */}
                <div className="bg-elevated border border-acid/30 p-5">
                  <span className="font-mono text-acid text-[10px] tracking-[4px] block mb-2">BOSS DEFEAT REWARD</span>
                  <p className="font-display text-white text-[18px] lg:text-[22px] mb-2">150 XP + BOSS SLAYER BADGE + STREAK REPAIR</p>
                  <p className="font-mono text-mute text-[11px]">{bossHp} HP remaining. Complete all quests to defeat.</p>
                  <div className="mt-3 flex items-center gap-3">
                    <svg viewBox="0 0 36 36" className="w-16 h-16 flex-shrink-0">
                      <circle cx="18" cy="18" r="16" fill="none" stroke="#243027" strokeWidth="2" />
                      <circle cx="18" cy="18" r="16" fill="none" stroke="#CBFF4D" strokeWidth="2"
                        strokeDasharray={`${(100 - bossHp) * 1.005} 100.5`}
                        strokeLinecap="butt" transform="rotate(-90 18 18)" />
                      <text x="18" y="21" textAnchor="middle" className="font-display text-[10px] fill-white">{100 - bossHp}%</text>
                    </svg>
                    <span className="font-mono text-mute text-[11px]">Progress to defeat</span>
                  </div>
                </div>

                {/* Badges Strip */}
                <div>
                  <span className="font-mono text-acid text-[10px] tracking-[3px] block mb-3">YOUR BADGES</span>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {(badges.length > 0 ? badges : [
                      { id: "survived_grind", name: "SURVIVED THE GRIND", earned: true },
                      { id: "boss_slayer", name: "7-DAY WARRIOR", earned: true },
                    ]).map((b) => (
                      <div key={b.id || b.name} className={`flex-shrink-0 w-[110px] bg-surface border p-3 text-center ${b.earned !== false ? "border-acid/30" : "border-bdr"}`} data-testid={`badge-${b.id}`}>
                        <Award className={`w-5 h-5 mx-auto mb-1 ${b.earned !== false ? "text-acid" : "text-mute"}`} />
                        <p className={`font-mono text-[9px] tracking-wider leading-tight ${b.earned !== false ? "text-white" : "text-mute"}`}>{(b.name || b.id || "").toUpperCase()}</p>
                      </div>
                    ))}
                    {/* Locked placeholders */}
                    <div className="flex-shrink-0 w-[110px] bg-surface border border-bdr p-3 text-center opacity-40">
                      <Lock className="w-5 h-5 mx-auto mb-1 text-mute" />
                      <p className="font-mono text-[9px] text-mute tracking-wider">PERFECT WEEK</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
