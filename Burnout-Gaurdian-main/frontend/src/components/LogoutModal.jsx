import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Flame, Swords, Clock } from "lucide-react";

const SHIELD_IMG = "https://images.unsplash.com/photo-1610276962096-aca7ead2672d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxOTF8MHwxfHNlYXJjaHwyfHxjcmFja2VkJTIwd2VhdGhlcmVkJTIwc2hpZWxkJTIwYXJtb3IlMjBkYXJrJTIwc3R1ZGlvJTIwbGlnaHQlMjBjbG9zZXVwJTIwdGV4dHVyZXxlbnwwfHx8fDE3NzYzMzc2NzB8MA&ixlib=rb-4.1.0&q=85";

export default function LogoutModal({ isOpen, onClose, onLogout }) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          data-testid="logout-modal"
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-base/75 backdrop-blur-sm" onClick={onClose} />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="relative w-full max-w-[520px] bg-surface border border-bdr border-t-[3px] border-t-signal overflow-hidden"
          >
            {/* Photo Header */}
            <div className="relative h-[200px] overflow-hidden grain-overlay">
              <img src={SHIELD_IMG} alt="" className="absolute inset-0 w-full h-full object-cover grayscale contrast-125" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-surface/40 to-surface" />
            </div>

            {/* Content */}
            <div className="p-8 lg:p-12 -mt-8 relative">
              <h2 className="font-display text-white text-[48px] lg:text-[64px] leading-[0.88] text-center mb-4">RETREAT?</h2>
              <p className="font-mono text-mute text-[13px] text-center leading-relaxed mb-6">
                Your streak and progress save automatically.<br />
                But your burnout debt does not pause.
              </p>

              {/* Reassurance Chips */}
              <div className="flex justify-center gap-2 mb-8 flex-wrap">
                {[
                  { label: "STREAK SAFE", color: "text-acid border-acid/30" },
                  { label: "BOSS SAVED", color: "text-white border-bdr" },
                  { label: "DEBT PAUSED", color: "text-mute border-bdr" },
                ].map(chip => (
                  <span key={chip.label} className={`px-3 py-1.5 bg-base border font-mono text-[11px] tracking-wider ${chip.color}`}>
                    {chip.label}
                  </span>
                ))}
              </div>

              {/* Buttons */}
              <div className="space-y-2">
                <button
                  onClick={onClose}
                  className="w-full h-[56px] border border-white/40 font-display text-white text-[16px] tracking-wider hover:border-white transition-colors"
                  data-testid="stay-and-fight-btn"
                >
                  STAY AND FIGHT
                </button>
                <button
                  onClick={onLogout}
                  className="w-full h-[56px] bg-signal font-display text-black text-[16px] tracking-wider hover:bg-signal/90 transition-colors"
                  data-testid="confirm-logout-btn"
                >
                  LOG OUT
                </button>
              </div>

              <p className="font-mono text-mute/50 text-[10px] text-center mt-4">
                You will need your email OTP to return.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
