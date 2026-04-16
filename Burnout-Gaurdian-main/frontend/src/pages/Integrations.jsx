import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Zap, Calendar, FileText, Bell, Mail, Music, Activity, Check, Loader2, ExternalLink } from "lucide-react";
import api from "@/api";
import Sidebar from "@/components/Sidebar";

const integrations = [
  { id: "google", name: "Google Calendar", desc: "Sync meetings & events", icon: Calendar, color: "#4285F4", available: true },
  { id: "notion", name: "Notion", desc: "Import tasks & plans", icon: FileText, color: "#000000", available: true },
  { id: "fcm", name: "Push Notifications", desc: "Smart push alerts", icon: Bell, color: "#F97316", available: false, coming: false, enabled: true },
  { id: "email", name: "Email Reports", desc: "Weekly PDF summary", icon: Mail, color: "#22C55E", available: false, coming: true },
  { id: "spotify", name: "Spotify", desc: "Focus playlist sync", icon: Music, color: "#1DB954", available: false, coming: true },
  { id: "fit", name: "Google Fit", desc: "Activity & steps data", icon: Activity, color: "#4285F4", available: false, coming: true },
];

export default function Integrations() {
  const [statuses, setStatuses] = useState({});
  const [connecting, setConnecting] = useState(null);

  useEffect(() => {
    api.get("/integrations/status").then(res => setStatuses(res.data)).catch(() => {});
  }, []);

  const connect = async (id) => {
    setConnecting(id);
    // Mock OAuth flow - show connecting for 2 seconds
    await new Promise(r => setTimeout(r, 2000));
    try {
      await api.post(`/integrations/${id}/connect`);
      setStatuses(prev => ({ ...prev, [id]: { connected: true, connected_at: new Date().toISOString() } }));
    } catch {}
    setConnecting(null);
  };

  const disconnect = async (id) => {
    try {
      await api.post(`/integrations/${id}/disconnect`);
      setStatuses(prev => { const n = { ...prev }; delete n[id]; return n; });
    } catch {}
  };

  const connected = integrations.filter(i => statuses[i.id]?.connected);

  return (
    <div className="min-h-screen bg-base"><Sidebar /><div className="ml-0 lg:ml-[260px] pb-8" data-testid="integrations-page">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 pt-14 lg:pt-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-5 h-5 text-amber-500" />
            <h1 className="font-heading text-xl font-bold text-white">Connected Apps</h1>
          </div>
          <p className="text-xs text-white/30">Manage your integrations</p>
        </motion.div>

        {/* Connected Section */}
        {connected.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6">
            <h3 className="text-xs text-white/30 uppercase tracking-wider mb-3 font-medium">Active</h3>
            <div className="flex flex-wrap gap-2">
              {connected.map(i => (
                <div key={i.id} className="flex items-center gap-2 bg-acid/10 border border-[#22C55E]/20 px-3 py-1.5 rounded-full">
                  <Check className="w-3 h-3 text-acid" />
                  <span className="text-xs text-acid font-medium">{i.name}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Integration Cards */}
        <div className="grid grid-cols-2 gap-3">
          {integrations.map((intg, i) => {
            const isConnected = statuses[intg.id]?.connected;
            const isConnecting = connecting === intg.id;
            return (
              <motion.div
                key={intg.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className={`bg-surface border border-white/5 rounded-xl p-4 ${intg.coming ? "opacity-50" : ""}`}
                data-testid={`integration-${intg.id}`}
              >
                <intg.icon className="w-6 h-6 mb-2" style={{ color: intg.color }} />
                <p className="text-sm font-bold text-white mb-0.5">{intg.name}</p>
                <p className="text-[10px] text-white/30 mb-3 leading-relaxed">{intg.desc}</p>
                {intg.coming ? (
                  <span className="text-[10px] text-white/20 bg-white/5 px-2 py-1 rounded-full">Coming Soon</span>
                ) : isConnected ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-acid flex items-center gap-1"><Check className="w-3 h-3" />Connected</span>
                    <button onClick={() => disconnect(intg.id)} className="text-[10px] text-white/20 hover:text-red-400 ml-auto">Disconnect</button>
                  </div>
                ) : intg.available ? (
                  <button
                    onClick={() => connect(intg.id)}
                    disabled={isConnecting}
                    className="w-full bg-acid text-forest text-xs font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1 transition-all active:scale-[0.98] disabled:opacity-50"
                    data-testid={`connect-${intg.id}`}
                  >
                    {isConnecting ? <Loader2 className="w-3 h-3 animate-spin" /> : <ExternalLink className="w-3 h-3" />}
                    {isConnecting ? "Connecting..." : "Connect"}
                  </button>
                ) : intg.enabled ? (
                  <span className="text-[10px] text-acid">Built-in</span>
                ) : null}
              </motion.div>
            );
          })}
        </div>

        {/* Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-6 bg-surface border border-white/5 rounded-xl p-4"
        >
          <h3 className="text-xs text-white/40 uppercase tracking-wider mb-2 font-medium">How Integrations Help</h3>
          <p className="text-xs text-white/30 leading-relaxed">
            When you connect Calendar, we auto-detect meeting-heavy days and factor that into your risk score before you even check in.
            Notion sync imports your tasks into the Smart Schedule planner automatically.
          </p>
        </motion.div>
      </div>
      </div>
    </div>
  );
}
