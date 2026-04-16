import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertTriangle, TrendingDown, ChevronRight, Zap } from "lucide-react";
import api from "@/api";
import RiskGauge from "@/components/RiskGauge";
import Sidebar from "@/components/Sidebar";

export default function RiskScore() {
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(location.state?.checkinResult || null);
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(!data);

  useEffect(() => {
    if (!data) {
      api.get("/risk/today").then(res => {
        if (res.data.has_data) setData(res.data);
        setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [data]);

  useEffect(() => {
    if (data) {
      api.post("/risk/explain").then(res => setExplanation(res.data.explanation)).catch(() => {});
    }
  }, [data]);

  const causeIcons = {
    "Sleep Deficit": "🌙", "Overwork": "💼", "Low Mood": "😔",
    "Meeting Overload": "📅", "Caffeine Dependency": "☕", "Sleep Debt Accumulation": "⏰",
    "Stress Detected in Voice": "🎤"
  };

  const causeColors = {
    "Sleep Deficit": "bg-blue-500/10 border-blue-500/30 text-blue-400",
    "Overwork": "bg-orange-500/10 border-orange-500/30 text-orange-400",
    "Low Mood": "bg-yellow-500/10 border-yellow-500/30 text-yellow-400",
    "Meeting Overload": "bg-purple-500/10 border-purple-500/30 text-purple-400",
    "Caffeine Dependency": "bg-orange-500/10 border-orange-500/30 text-orange-400",
    "Sleep Debt Accumulation": "bg-acid/10 border-acid/20 text-red-400",
    "Stress Detected in Voice": "bg-acid/10 border-acid/20 text-red-400",
  };

  if (loading) {
    return <div className="min-h-screen bg-base flex items-center justify-center"><div className="animate-pulse text-white/40">Loading...</div></div>;
  }

  if (!data || data.has_data === false) {
    return (
      <div className="min-h-screen bg-base flex flex-col items-center justify-center p-4">
        <p className="text-white/50 mb-4">No check-in data for today</p>
        <button onClick={() => navigate("/checkin")} className="bg-acid text-base px-6 py-3 font-display text-[12px] tracking-wider" data-testid="go-checkin-btn">START CHECK-IN</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base"><Sidebar /><div className="ml-0 lg:ml-[260px] pb-8" data-testid="risk-score-page">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 pt-14 lg:pt-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-between mb-6">
          <h1 className="font-heading text-xl font-bold text-white">Risk Score</h1>
          {data.risk_level === "HIGH" && (
            <span className="flex items-center gap-1 text-xs font-bold text-acid bg-acid/10 px-2 py-1 rounded-md border border-acid/20">
              <AlertTriangle className="w-3 h-3" /> HIGH RISK
            </span>
          )}
        </motion.div>

        {/* Gauge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-surface border border-white/5 rounded-xl p-8 mb-4"
          data-testid="risk-score-gauge"
        >
          <RiskGauge score={data.risk_score} level={data.risk_level} size="large" />
        </motion.div>

        {/* Key Causes */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-4"
        >
          <h3 className="text-xs text-white/40 uppercase tracking-wider mb-3 font-medium">Key Causes</h3>
          <div className="flex flex-wrap gap-2" data-testid="key-causes">
            {(data.key_causes || []).map((cause, i) => (
              <span key={i} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm ${causeColors[cause] || "bg-white/5 border-white/10 text-white/60"}`}>
                <span>{causeIcons[cause] || "⚠"}</span>
                {cause}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Explanation */}
        {explanation && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-surface border border-white/5 rounded-xl p-4 mb-4"
            data-testid="risk-explanation"
          >
            <h3 className="text-xs text-white/40 uppercase tracking-wider mb-2 font-medium">Why This Score?</h3>
            <p className="text-sm text-white/70 leading-relaxed">{explanation}</p>
          </motion.div>
        )}

        {/* Golden Hour */}
        {data.golden_hour_triggered && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            onClick={() => navigate("/golden-hour")}
            className="w-full p-4 rounded-xl bg-acid/10 border border-acid/20 flex items-center gap-3 mb-4 animate-pulse-danger"
            data-testid="golden-hour-alert"
          >
            <Zap className="w-6 h-6 text-acid" />
            <div className="text-left">
              <p className="font-heading font-bold text-acid">GOLDEN HOUR ACTIVATED</p>
              <p className="text-xs text-white/40">Act before focus collapse</p>
            </div>
            <ChevronRight className="w-5 h-5 text-acid ml-auto" />
          </motion.button>
        )}

        {/* Action Button */}
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          onClick={() => navigate("/action-plan")}
          className="w-full bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-4 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          data-testid="see-recovery-plan-btn"
        >
          <TrendingDown className="w-5 h-5 text-acid" />
          <span className="font-semibold text-white">See My Recovery Plan</span>
          <ChevronRight className="w-4 h-4 text-white/40" />
        </motion.button>
      </div>
      </div>
    </div>
  );
}
