import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, Briefcase, Smile, Users, Coffee, Mic, ChevronRight, ChevronLeft, Flame } from "lucide-react";
import api from "@/api";
import VoiceCapture from "@/components/VoiceCapture";
import { playSound } from "@/utils/soundManager";

const steps = [
  { key: "sleep_hours", label: "Sleep", question: "How many hours did you sleep?", icon: Moon, min: 0, max: 12, step: 0.5, default: 7, unit: "hrs", color: "text-blue-400" },
  { key: "work_hours", label: "Work", question: "How many hours did you work?", icon: Briefcase, min: 0, max: 20, step: 0.5, default: 8, unit: "hrs", color: "text-amber-500" },
  { key: "mood", label: "Mood", question: "How's your mood today?", icon: Smile, min: 1, max: 5, step: 1, default: 3, unit: "/5", color: "text-yellow-400", isMood: true },
  { key: "meetings", label: "Meetings", question: "How many meetings today?", icon: Users, min: 0, max: 15, step: 1, default: 3, unit: "", color: "text-purple-400" },
  { key: "caffeine", label: "Caffeine", question: "Cups of caffeine today?", icon: Coffee, min: 0, max: 10, step: 1, default: 2, unit: "cups", color: "text-amber-500" },
  { key: "voice", label: "Voice", question: "Voice Stress Check", icon: Mic, color: "text-acid" },
];

const moodLabels = ["", "Terrible", "Bad", "Okay", "Good", "Great"];
const moodEmojis = ["", "😫", "😟", "😐", "😊", "😄"];

export default function Checkin() {
  const [currentStep, setCurrentStep] = useState(0);
  const [values, setValues] = useState({
    sleep_hours: 7, work_hours: 8, mood: 3, meetings: 3, caffeine: 2, voice_stress_score: 50,
  });
  const [loading, setLoading] = useState(false);
  const [direction, setDirection] = useState(1);
  const navigate = useNavigate();

  const step = steps[currentStep];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setDirection(1);
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const { data } = await api.post("/checkin", values);
      playSound("checkinComplete");
      navigate("/risk-score", { state: { checkinResult: data } });
    } catch (err) {
      const detail = err.response?.data?.detail;
      alert(typeof detail === "string" ? detail : "Check-in failed");
      if (detail === "Already checked in today") navigate("/dashboard");
    }
    setLoading(false);
  };

  const handleVoiceComplete = (score) => {
    setValues(prev => ({ ...prev, voice_stress_score: score }));
  };

  const handleValueChange = (val) => {
    setValues(prev => ({ ...prev, [step.key]: Number(val) }));
  };

  const slideVariants = {
    enter: (d) => ({ x: d > 0 ? 200 : -200, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d) => ({ x: d > 0 ? -200 : 200, opacity: 0 }),
  };

  return (
    <div className="min-h-screen bg-base flex flex-col" data-testid="checkin-page">
      <div className="max-w-md mx-auto w-full p-4 flex-1 flex flex-col">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={s.key} className={`flex-1 h-1 rounded-full transition-all duration-300 ${i <= currentStep ? "bg-acid" : "bg-elevated"}`} />
          ))}
        </div>

        {/* Step Content */}
        <div className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentStep}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center"
            >
              {step.key === "voice" ? (
                <VoiceCapture onComplete={handleVoiceComplete} score={values.voice_stress_score} />
              ) : (
                <>
                  <div className={`w-16 h-16 rounded-2xl bg-surface border border-white/10 flex items-center justify-center mb-6 ${step.color}`}>
                    <step.icon className="w-8 h-8" />
                  </div>
                  <h2 className="font-heading text-2xl font-bold text-white mb-2 text-center" data-testid={`checkin-question-${step.key}`}>{step.question}</h2>

                  {step.isMood ? (
                    <div className="flex gap-3 mt-8">
                      {[1, 2, 3, 4, 5].map((m) => (
                        <button
                          key={m}
                          data-testid={`mood-btn-${m}`}
                          onClick={() => handleValueChange(m)}
                          className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-all ${values.mood === m ? "bg-acid/20 border border-brand-red/50 scale-110" : "bg-surface border border-white/5 hover:border-white/20"}`}
                        >
                          <span className="text-2xl">{moodEmojis[m]}</span>
                          <span className="text-xs text-white/50">{moodLabels[m]}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="w-full mt-8">
                      <div className="text-center mb-4">
                        <span className="font-mono text-5xl font-black text-white" data-testid={`checkin-value-${step.key}`}>{values[step.key]}</span>
                        <span className="text-lg text-white/40 ml-2">{step.unit}</span>
                      </div>
                      <input
                        data-testid={`checkin-slider-${step.key}`}
                        type="range"
                        min={step.min}
                        max={step.max}
                        step={step.step}
                        value={values[step.key]}
                        onChange={(e) => handleValueChange(e.target.value)}
                        className="w-full h-2 bg-elevated rounded-full appearance-none cursor-pointer accent-[#B8FF00]"
                      />
                      <div className="flex justify-between mt-2 text-xs text-white/30">
                        <span>{step.min}</span>
                        <span>{step.max}</span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-3 mt-8 pb-4">
          {currentStep > 0 && (
            <button
              data-testid="checkin-prev-btn"
              onClick={handlePrev}
              className="w-12 h-12 rounded-xl bg-surface border border-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {currentStep < steps.length - 1 ? (
            <button
              data-testid="checkin-next-btn"
              onClick={handleNext}
              className="flex-1 h-12 rounded-xl bg-acid hover:bg-acid/90 text-white font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              data-testid="checkin-submit-btn"
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 h-12 rounded-xl bg-acid hover:bg-acid/90 text-white font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <Flame className="w-4 h-4" />
              {loading ? "Analyzing..." : "Submit Check-in"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
