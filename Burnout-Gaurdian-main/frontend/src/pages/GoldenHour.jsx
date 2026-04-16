import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Zap, X, Check, Clock } from "lucide-react";
import api from "@/api";
import { playSound } from "@/utils/soundManager";

export default function GoldenHour() {
  const [timeLeft, setTimeLeft] = useState(3600);
  const [plan, setPlan] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const [canDismiss, setCanDismiss] = useState(false);
  const navigate = useNavigate();
  const timerRef = useRef(null);

  useEffect(() => {
    api.get("/actionplan/today").then(res => {
      if (res.data.has_plan) setPlan(res.data);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    playSound("goldenHour");
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0) { clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
    // Allow dismiss after 10 seconds
    const dismissTimer = setTimeout(() => setCanDismiss(true), 10000);
    return () => { clearInterval(timerRef.current); clearTimeout(dismissTimer); };
  }, []);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const handleAction = () => {
    navigate("/action-plan");
  };

  // Get top 3 highest XP quests
  const topQuests = [];
  if (plan) {
    const all = [...(plan.work_actions || []), ...(plan.health_actions || []), ...(plan.focus_actions || [])];
    all.sort((a, b) => b.xp - a.xp);
    topQuests.push(...all.filter(q => !q.completed).slice(0, 3));
  }

  if (dismissed) {
    navigate("/dashboard");
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center golden-hour-bg"
      style={{
        backgroundImage: `url(https://static.prod-images.emergentagent.com/jobs/5f769cc4-ec94-4153-ade7-33acb9d50540/images/1e542e3c43109e961bb8c8a293f9962be29ce5a9784520ef035dc5d01929641c.png)`,
        backgroundSize: "cover", backgroundPosition: "center"
      }}
      data-testid="golden-hour-page"
    >
      <div className="absolute inset-0 bg-black/60" />

      <div className="relative z-10 max-w-md w-full p-6 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.5 }}>
          <Zap className="w-16 h-16 text-acid mx-auto mb-4 drop-shadow-[0_0_20px_rgba(239,68,68,0.6)]" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="font-heading text-2xl sm:text-3xl font-black text-acid mb-2 tracking-tight"
          data-testid="golden-hour-title"
        >
          GOLDEN HOUR ACTIVATED
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-sm text-white/50 mb-8"
        >
          Act before focus collapse
        </motion.p>

        {/* Countdown */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="mb-8"
        >
          <div className="flex items-center justify-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-white/30" />
            <span className="text-xs text-white/30 uppercase tracking-wider">Time Remaining</span>
          </div>
          <span className="font-mono text-6xl sm:text-7xl font-black text-acid drop-shadow-[0_0_30px_rgba(239,68,68,0.4)]" data-testid="golden-hour-timer">
            {formatTime(timeLeft)}
          </span>
        </motion.div>

        {/* Top Quests */}
        {topQuests.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="space-y-2 mb-8"
          >
            {topQuests.map((quest) => (
              <div key={quest.id} className="bg-black/40 backdrop-blur-sm border border-acid/20 rounded-xl p-3 flex items-center gap-3 text-left" data-testid={`golden-quest-${quest.id}`}>
                <span className="text-sm text-white/80 flex-1">{quest.text}</span>
                <span className="text-xs font-mono font-bold text-acid bg-acid/10 px-2 py-1 rounded-md">{quest.xp} XP</span>
              </div>
            ))}
          </motion.div>
        )}

        {/* Action Button */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          onClick={handleAction}
          className="w-full bg-acid hover:bg-acid/90 text-white font-bold py-4 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(239,68,68,0.3)]"
          data-testid="golden-hour-action-btn"
        >
          <Zap className="w-5 h-5" />
          I'm Taking Action Now (+75 XP)
        </motion.button>

        {canDismiss && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setDismissed(true)}
            className="mt-4 text-sm text-white/30 hover:text-white/50 transition-colors"
            data-testid="golden-hour-dismiss"
          >
            Dismiss
          </motion.button>
        )}
      </div>
    </div>
  );
}
