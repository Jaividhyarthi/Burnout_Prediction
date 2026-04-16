import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, BarChart3, Loader2 } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import api from "@/api";
import Sidebar from "@/components/Sidebar";

export default function WeeklyTrend() {
  const [weekData, setWeekData] = useState([]);
  const [insight, setInsight] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/risk/weekly-trend"),
      api.post("/risk/weekly-insight").catch(() => ({ data: null })),
    ]).then(([weekRes, insightRes]) => {
      setWeekData(weekRes.data);
      if (insightRes.data) setInsight(insightRes.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const trendIcon = { IMPROVING: TrendingDown, WORSENING: TrendingUp, STABLE: Minus, NEUTRAL: Minus };
  const trendColor = { IMPROVING: "text-acid", WORSENING: "text-acid", STABLE: "text-yellow-400", NEUTRAL: "text-white/40" };

  if (loading) return <div className="min-h-screen bg-base flex items-center justify-center"><Loader2 className="w-6 h-6 text-acid animate-spin" /></div>;

  const chartData = weekData.map(d => ({
    date: d.date?.slice(5) || "",
    risk: d.risk_score || 0,
    sleep: d.sleep_hours || 0,
  }));

  const TrendIcon = trendIcon[insight?.trend] || Minus;

  return (
    <div className="min-h-screen bg-base">
      <Sidebar />
      <div className="ml-0 lg:ml-[260px] pb-8" data-testid="weekly-trend-page">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 pt-14 lg:pt-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 mb-6">
          <BarChart3 className="w-5 h-5 text-amber-500" />
          <h1 className="font-heading text-xl font-bold text-white">Weekly Trend</h1>
        </motion.div>

        {weekData.length < 2 ? (
          <div className="text-center py-12">
            <BarChart3 className="w-12 h-12 text-white/10 mx-auto mb-4" />
            <p className="text-white/40">Need at least 2 days of data</p>
          </div>
        ) : (
          <>
            {/* Trend Summary */}
            {insight && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-surface border border-white/5 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-3 mb-2">
                  <TrendIcon className={`w-5 h-5 ${trendColor[insight.trend]}`} />
                  <span className={`font-heading font-bold ${trendColor[insight.trend]}`}>{insight.trend}</span>
                  <span className="ml-auto font-mono text-sm text-white/40">Avg: {insight.average_score}</span>
                </div>
                <p className="text-sm text-white/60">{insight.insight}</p>
                {insight.recommendation && <p className="text-sm text-amber-500 mt-2">{insight.recommendation}</p>}
              </motion.div>
            )}

            {/* Risk Chart */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-surface border border-white/5 rounded-xl p-4 mb-4" data-testid="risk-chart">
              <h3 className="text-xs text-white/40 uppercase tracking-wider mb-4 font-medium">Risk Score Trend</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B8FF00" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#B8FF00" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#4A6B50', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#4A6B50', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#12261A', border: '1px solid rgba(184,255,0,0.1)', borderRadius: 8, color: '#F0F5F1', fontSize: 12 }} />
                  <Area type="monotone" dataKey="risk" stroke="#B8FF00" strokeWidth={2} fill="url(#riskGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Sleep Chart */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-surface border border-white/5 rounded-xl p-4" data-testid="sleep-chart">
              <h3 className="text-xs text-white/40 uppercase tracking-wider mb-4 font-medium">Sleep Hours</h3>
              <ResponsiveContainer width="100%" height={150}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#4A6B50', fontSize: 11 }} />
                  <YAxis domain={[0, 12]} axisLine={false} tickLine={false} tick={{ fill: '#4A6B50', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#12261A', border: '1px solid rgba(184,255,0,0.1)', borderRadius: 8, color: '#F0F5F1', fontSize: 12 }} />
                  <Area type="monotone" dataKey="sleep" stroke="#3B82F6" strokeWidth={2} fill="url(#sleepGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
