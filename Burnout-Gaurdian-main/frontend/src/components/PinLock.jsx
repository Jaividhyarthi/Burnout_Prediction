import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Lock, Unlock, AlertCircle } from "lucide-react";
import { playSound } from "@/utils/soundManager";

export default function PinLock({ onUnlock, hasPin, onSetup }) {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [error, setError] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isSetup, setIsSetup] = useState(!hasPin);
  const [confirmPin, setConfirmPin] = useState(null);
  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleInput = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);
    setError(false);

    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 4 filled
    if (value && index === 3 && newPin.every(d => d !== "")) {
      const fullPin = newPin.join("");
      handleSubmit(fullPin);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (fullPin) => {
    if (isSetup) {
      if (!confirmPin) {
        setConfirmPin(fullPin);
        setPin(["", "", "", ""]);
        setTimeout(() => inputRefs.current[0]?.focus(), 100);
        return;
      }
      if (fullPin !== confirmPin) {
        setError(true);
        setPin(["", "", "", ""]);
        setConfirmPin(null);
        setTimeout(() => inputRefs.current[0]?.focus(), 100);
        return;
      }
      await onSetup(fullPin);
      setSuccess(true);
      playSound("diaryUnlock");
      setTimeout(() => onUnlock(), 500);
      return;
    }

    // Verify existing pin
    try {
      const api = (await import("@/api")).default;
      await api.post("/diary/verify-pin", { pin: fullPin });
      setSuccess(true);
      playSound("diaryUnlock");
      setTimeout(() => onUnlock(), 500);
    } catch {
      setError(true);
      setPin(["", "", "", ""]);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-forest flex flex-col items-center justify-center"
      data-testid="pin-lock"
    >
      <motion.div
        animate={success ? { scale: [1, 1.2, 1] } : error ? { x: [-8, 8, -8, 8, -4, 4, 0] } : {}}
        transition={error ? { duration: 0.4 } : { duration: 0.3 }}
      >
        {success ? (
          <Unlock className="w-12 h-12 text-lime mb-4" />
        ) : (
          <Lock className="w-12 h-12 text-white/20 mb-4" />
        )}
      </motion.div>

      <h2 className="font-heading text-xl font-bold text-white mb-1">
        {isSetup ? (confirmPin ? "Confirm Your PIN" : "Create Your PIN") : "Your Private Space"}
      </h2>
      <p className="text-xs text-white/30 mb-8">
        {isSetup ? (confirmPin ? "Enter the same PIN again" : "Set a 4-digit PIN to protect your diary") : "What's written here stays here."}
      </p>

      {/* PIN circles */}
      <div className="flex gap-3 mb-6">
        {pin.map((digit, i) => (
          <motion.div key={i} whileFocus={{ scale: 1.08 }}>
            <input
              ref={el => inputRefs.current[i] = el}
              type="tel"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleInput(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`w-12 h-14 text-center font-mono text-2xl font-bold rounded-xl border-2 bg-forest-light focus:outline-none transition-all ${
                success ? "border-[#22C55E] text-lime" : error ? "border-red-500 text-red-500" : digit ? "border-lime text-white" : "border-white/10 text-white"
              }`}
              data-testid={`pin-input-${i}`}
            />
          </motion.div>
        ))}
      </div>

      {error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-red-400 text-xs mb-4">
          <AlertCircle className="w-3 h-3" />
          {isSetup ? "PINs don't match. Try again." : "Wrong PIN. Try again."}
        </motion.div>
      )}
    </motion.div>
  );
}
