import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Briefcase, Heart, Target, Sparkles, Check, Loader2 } from "lucide-react";
import api from "@/api";
import Sidebar from "@/components/Sidebar";
import { playSound } from "@/utils/soundManager";

export default function ActionPlan() {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [completingId, setCompletingId] = useState(null);
  const [xpFloat, setXpFloat] = useState(null);

  const fetchPlan = useCallback(async () => {
    try {
      const { data } = await api.get("/actionplan/today");
      if (data.has_plan) setPlan(data);
      else setPlan(null);
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { fetchPlan(); }, [fetchPlan]);

  const generatePlan = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post("/actionplan/generate");
      setPlan({ ...data, has_plan: true });
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to generate plan");
    }
    setGenerating(false);
  };

  const completeQuest = async (questId, xp) => {
    if (completingId) return;
    setCompletingId(questId);
    try {
      const { data } = await api.patch(`/actionplan/${plan.plan_id}/complete`, { quest_id: questId });

      // Update local state
      const updatedPlan = { ...plan, earned_xp: data.total_earned };
      for (const key of ["work_actions", "health_actions", "focus_actions"]) {
        updatedPlan[key] = plan[key].map(a => a.id === questId ? { ...a, completed: true } : a);
      }
      setPlan(updatedPlan);

      // Show XP float + sound
      playSound("xpEarn");
      setXpFloat({ xp, id: Date.now() });
      setTimeout(() => setXpFloat(null), 1000);
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to complete quest");
    }
    setCompletingId(null);
  };

  const sectionConfig = [
    { key: "work_actions", label: "Work", icon: Briefcase, color: "text-amber-500", borderColor: "border-orange-500/20" },
    { key: "health_actions", label: "Health", icon: Heart, color: "text-acid", borderColor: "border-acid/20" },
    { key: "focus_actions", label: "Focus", icon: Target, color: "text-acid", borderColor: "border-green-500/20" },
  ];

  if (loading) {
    return <div className="min-h-screen bg-base flex items-center justify-center"><Loader2 className="w-6 h-6 text-acid animate-spin" /></div>;
  }

  return (
    <div className="min-h-screen bg-base"><Sidebar /><div className="ml-0 lg:ml-[260px] pb-8" data-testid="action-plan-page">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 pt-14 lg:pt-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-6">
          <h1 className="font-heading text-xl font-bold text-white">Recovery Plan</h1>
          {plan && (
            <div className="relative">
              <span className="font-mono text-sm text-amber-500 font-bold" data-testid="earned-xp">{plan.earned_xp || 0}/{plan.total_xp} XP</span>
              {xpFloat && (
                <span key={xpFloat.id} className="absolute -top-6 right-0 font-mono text-sm text-acid font-bold animate-float-up">+{xpFloat.xp} XP</span>
              )}
            </div>
          )}
        </motion.div>

        {!plan ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
            <Sparkles className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h2 className="font-heading text-lg font-bold text-white mb-2">Generate Your Plan</h2>
            <p className="text-sm text-white/40 mb-6">AI will create a personalized recovery plan based on your check-in</p>
            <button
              data-testid="generate-plan-btn"
              onClick={generatePlan}
              disabled={generating}
              className="bg-acid hover:bg-acid/90 text-white font-semibold px-6 py-3 rounded-xl transition-all active:scale-[0.98] disabled:opacity-50 inline-flex items-center gap-2"
            >
              {generating ? <><Loader2 className="w-4 h-4 animate-spin" />Generating...</> : <><Sparkles className="w-4 h-4" />Generate with AI</>}
            </button>
          </motion.div>
        ) : (
          <>
            {plan.summary && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-white/50 mb-4">{plan.summary}</motion.p>
            )}
            {sectionConfig.map((sec, si) => {
              const actions = plan[sec.key] || [];
              if (actions.length === 0) return null;
              return (
                <motion.div key={sec.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: si * 0.1 }} className="mb-4">
                  <div className="flex items-center gap-2 mb-3">
                    <sec.icon className={`w-4 h-4 ${sec.color}`} />
                    <h3 className="text-xs uppercase tracking-wider text-white/40 font-medium">{sec.label}</h3>
                  </div>
                  <div className="space-y-2">
                    {actions.map((action) => (
                      <button
                        key={action.id}
                        data-testid={`quest-${action.id}`}
                        onClick={() => !action.completed && completeQuest(action.id, action.xp)}
                        disabled={action.completed || completingId === action.id}
                        className={`w-full text-left bg-surface border rounded-xl p-3 flex items-center gap-3 transition-all ${action.completed ? "border-green-500/20 opacity-60" : `${sec.borderColor} hover:bg-white/5`}`}
                      >
                        <div className={`w-6 h-6 rounded-full border flex items-center justify-center flex-shrink-0 transition-all ${action.completed ? "bg-acid border-acid" : "border-white/20"}`}>
                          {action.completed && <Check className="w-3 h-3 text-black" />}
                          {completingId === action.id && <Loader2 className="w-3 h-3 animate-spin text-white/40" />}
                        </div>
                        <span className={`text-sm flex-1 ${action.completed ? "line-through text-white/30" : "text-white/80"}`}>{action.text}</span>
                        <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${action.completed ? "bg-green-500/10 text-acid" : "bg-elevated text-amber-500"}`}>{action.xp} XP</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </>
        )}
      </div>
      </div>
    </div>
  );
}
