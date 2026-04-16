import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield } from "lucide-react";

const msgs = ["Initializing risk engine...", "Loading your game state...", "Summoning this week's boss...", "Syncing your data...", "Preparing your dashboard..."];

export default function SplashScreen({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [msgIdx, setMsgIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const p = setInterval(() => setProgress(v => Math.min(100, v + 2)), 50);
    const m = setInterval(() => setMsgIdx(i => (i + 1) % msgs.length), 600);
    const d = setTimeout(() => { setVisible(false); setTimeout(() => onComplete(), 400); }, 2500);
    return () => { clearInterval(p); clearInterval(m); clearTimeout(d); };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div className="fixed inset-0 z-[100] bg-base flex flex-col items-center justify-center grain-overlay" exit={{ opacity: 0 }} transition={{ duration: 0.4 }} data-testid="splash-screen">
          {/* Background photo */}
          <div className="absolute inset-0">
            <img src="https://images.unsplash.com/photo-1618326436671-5b34383ddb75?w=1200&q=30" alt="" className="w-full h-full object-cover opacity-[0.08] grayscale contrast-150" />
            <div className="absolute inset-0 bg-gradient-radial from-transparent to-base" style={{ background: 'radial-gradient(circle, transparent 20%, #0A0F0D 80%)' }} />
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: [0.5, 1.1, 1], opacity: 1 }} transition={{ duration: 0.8 }}>
              <div className="w-16 h-16 border-2 border-acid flex items-center justify-center">
                <Shield className="w-7 h-7 text-acid" />
              </div>
            </motion.div>

            <div className="mt-6">
              {"BURNOUT GUARDIAN".split("").map((c, i) => (
                <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.04 }} className="font-display text-white text-[14px] tracking-[2px]">{c}</motion.span>
              ))}
            </div>

            <div className="mt-8 w-[360px] h-px bg-bdr relative">
              <motion.div className="h-full bg-acid absolute left-0 top-0" style={{ width: `${progress}%` }} />
              <span className="absolute right-0 -top-5 font-mono text-acid text-[11px]">{progress}%</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.p key={msgIdx} initial={{ opacity: 0 }} animate={{ opacity: 0.4 }} exit={{ opacity: 0 }} className="mt-4 font-mono text-mute text-[12px]">{msgs[msgIdx]}</motion.p>
            </AnimatePresence>

            <p className="absolute bottom-[-120px] font-mono text-mute/30 text-[10px] text-center">A clinical-grade wellness OS. Built on Anthropic Claude.</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
