import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Brain, Gamepad2, Mic, Calendar, FileText, Lock, BarChart3, Zap, Trophy, ChevronRight } from "lucide-react";
import api from "@/api";

const slides = [
  {
    bg: "from-red-900/10 to-transparent",
    content: (
      <>
        <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 3, repeat: Infinity }}>
          <Flame className="w-20 h-20 text-lime drop-shadow-[0_0_40px_rgba(239,68,68,0.5)]" />
        </motion.div>
        <h2 className="font-heading text-2xl sm:text-3xl font-black text-white mt-6 mb-3">You're burning out.</h2>
        <p className="text-sm text-white/40 max-w-[300px] mx-auto leading-relaxed">
          Most people don't realise it until it's too late. Existing apps only track what already happened. We predict what's about to.
        </p>
      </>
    ),
  },
  {
    bg: "from-green-900/10 to-transparent",
    content: (
      <div className="w-full space-y-4">
        {[
          { icon: Brain, color: "#EF4444", title: "AI Risk Prediction", desc: "60-second daily check-in. Real burnout score. Real causes identified." },
          { icon: Gamepad2, color: "#F97316", title: "Gamified Recovery", desc: "Boss battles. XP. Resilience Ranks. Your recovery is now a game." },
          { icon: Mic, color: "#22C55E", title: "Voice Stress Analysis", desc: "Speak 5 seconds. We detect stress in your voice in real time." },
        ].map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + i * 0.15 }}
            className="flex items-start gap-4 bg-forest-light border border-white/5 rounded-xl p-4"
          >
            <item.icon className="w-6 h-6 flex-shrink-0 mt-0.5" style={{ color: item.color }} />
            <div>
              <p className="text-sm font-bold text-white">{item.title}</p>
              <p className="text-xs text-white/40 mt-0.5">{item.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    ),
  },
  {
    bg: "from-amber-900/10 to-transparent",
    content: (
      <>
        <h2 className="font-heading text-2xl sm:text-3xl font-black text-white mb-6">One app. Everything.</h2>
        <div className="grid grid-cols-2 gap-2 w-full max-w-[300px] mx-auto">
          {[
            { icon: Calendar, label: "Calendar Sync" },
            { icon: FileText, label: "Notion Planner" },
            { icon: Lock, label: "Private Diary" },
            { icon: BarChart3, label: "Mood Analysis" },
            { icon: Zap, label: "Smart Schedule" },
            { icon: Trophy, label: "Team Leaderboard" },
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + i * 0.08 }}
              className="flex items-center gap-2 bg-forest-light border border-white/5 rounded-lg px-3 py-2.5"
            >
              <item.icon className="w-4 h-4 text-white/40" />
              <span className="text-xs text-white/60">{item.label}</span>
            </motion.div>
          ))}
        </div>
        <p className="text-sm text-white/30 mt-6 max-w-[280px] mx-auto text-center">Connect your tools. Protect your mind. Win your week.</p>
      </>
    ),
  },
];

export default function Onboarding() {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const navigate = useNavigate();

  const next = () => {
    if (current < slides.length - 1) {
      setDirection(1);
      setCurrent(current + 1);
    }
  };

  const finish = async () => {
    try { await api.post("/onboarding/complete"); } catch {}
    navigate("/dashboard");
  };

  const variants = {
    enter: (d) => ({ x: d > 0 ? 400 : -400, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d) => ({ x: d > 0 ? -400 : 400, opacity: 0 }),
  };

  return (
    <div className="min-h-screen bg-forest flex flex-col" data-testid="onboarding-page">
      <div className="max-w-md mx-auto w-full p-6 flex-1 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={current}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className={`w-full flex flex-col items-center text-center bg-gradient-to-b ${slides[current].bg} rounded-2xl p-6`}
            >
              {slides[current].content}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dots */}
        <div className="flex justify-center gap-2 my-6">
          {slides.map((_, i) => (
            <motion.div
              key={i}
              animate={{ width: i === current ? 24 : 8, backgroundColor: i === current ? "#EF4444" : "rgba(255,255,255,0.1)" }}
              className="h-2 rounded-full"
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>

        {/* Button */}
        {current < slides.length - 1 ? (
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={next}
            className="w-full bg-lime hover:bg-lime/90 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
            data-testid="onboarding-next-btn"
          >
            Next <ChevronRight className="w-4 h-4" />
          </motion.button>
        ) : (
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={finish}
            className="w-full bg-lime hover:bg-lime/90 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-[0_0_30px_rgba(239,68,68,0.3)]"
            data-testid="onboarding-finish-btn"
          >
            Let's Get Started <ChevronRight className="w-4 h-4" />
          </motion.button>
        )}

        <button
          onClick={finish}
          className="mt-3 text-xs text-white/20 hover:text-white/40 transition-colors text-center"
          data-testid="onboarding-skip"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
