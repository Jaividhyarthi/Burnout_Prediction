import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, ArrowLeft } from "lucide-react";
import api from "@/api";
import { playSound } from "@/utils/soundManager";

const LOGIN_IMG = "https://images.unsplash.com/photo-1758520144705-b39e11ff32e3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHw0fHxwZXJzb24lMjB3b3JraW5nJTIwYWxvbmUlMjBkYXJrJTIwcm9vbSUyMGNvbXB1dGVyJTIwbmlnaHQlMjBleGhhdXN0ZWQlMjBwcm9mZXNzaW9uYWx8ZW58MHx8fHwxNzc2MzM2NDgxfDA&ixlib=rb-4.1.0&q=85";

export default function Login() {
  const [mode, setMode] = useState("password");
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState(["","","","","",""]);
  const [otpDemo, setOtpDemo] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const otpRefs = useRef([]);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { if (resendTimer > 0) { const t = setTimeout(() => setResendTimer(resendTimer-1), 1000); return () => clearTimeout(t); } }, [resendTimer]);

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      if (isRegister) await register(email, password, displayName || "User");
      else await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      const d = err.response?.data?.detail;
      setError(typeof d === "string" ? d : Array.isArray(d) ? d.map(e=>e.msg).join(" ") : "Something went wrong");
    }
    setLoading(false);
  };

  const sendOtp = async () => {
    if (!email) { setError("Enter your email"); return; }
    setError(""); setLoading(true);
    try {
      const { data } = await api.post("/auth/send-otp", { email });
      setOtpDemo(data.demo_otp || "483721"); setMode("otp-verify"); setResendTimer(30);
      setTimeout(() => otpRefs.current[0]?.focus(), 200);
    } catch (err) { setError(err.response?.data?.detail || "Failed"); }
    setLoading(false);
  };

  const handleOtpInput = (i, v) => {
    if (!/^\d?$/.test(v)) return;
    const n = [...otp]; n[i] = v; setOtp(n); setError("");
    if (v && i < 5) otpRefs.current[i+1]?.focus();
    if (v && i === 5 && n.every(d => d !== "")) verifyOtp(n.join(""));
  };
  const handleOtpKey = (i, e) => { if (e.key === "Backspace" && !otp[i] && i > 0) otpRefs.current[i-1]?.focus(); };

  const verifyOtp = async (code) => {
    setLoading(true);
    try {
      const { data } = await api.post("/auth/verify-otp", { email, otp: code || otp.join("") });
      localStorage.setItem("token", data.token); localStorage.setItem("user", JSON.stringify(data));
      playSound("otpSuccess");
      window.location.href = "/dashboard";
    } catch (err) { setError(err.response?.data?.detail || "Invalid OTP"); setOtp(["","","","","",""]); setTimeout(() => otpRefs.current[0]?.focus(), 100); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-base flex" data-testid="login-page">
      {/* Left - Photo */}
      <div className="hidden lg:block w-[55%] relative overflow-hidden grain-overlay">
        <img src={LOGIN_IMG} alt="" className="absolute inset-0 w-full h-full object-cover grayscale-[20%] contrast-125" />
        <div className="absolute inset-0 bg-gradient-to-l from-base/60 to-transparent" />
        <div className="absolute bottom-12 left-12 max-w-[500px]">
          <h2 className="font-display text-white text-[44px] leading-[0.9] mb-4">YOUR BURNOUT WON'T WAIT FOR YOU.</h2>
          <p className="font-mono text-mute text-[12px]">4.2 days of stress debt accumulated. Boss at 45 HP.</p>
        </div>
      </div>

      {/* Right - Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-[400px]">
          <div className="w-10 h-10 border border-acid flex items-center justify-center mb-8">
            <Shield className="w-5 h-5 text-acid" />
          </div>

          <AnimatePresence mode="wait">
            {mode === "otp-verify" ? (
              <motion.div key="otp" initial={{ x: 200, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -200, opacity: 0 }}>
                <button onClick={() => { setMode("otp-email"); setOtp(["","","","","",""]); }} className="flex items-center gap-1 font-mono text-mute text-[11px] mb-6 hover:text-white"><ArrowLeft className="w-3 h-3" />Back</button>
                <h1 className="font-display text-white text-[40px] leading-none mb-3">CHECK YOUR<br/>INBOX.</h1>
                <p className="font-mono text-mute text-[12px] mb-2">6-digit code sent to {email}</p>
                {otpDemo && <div className="bg-surface border border-acid/20 p-2 mb-4"><span className="font-mono text-acid text-[11px]">Demo: {otpDemo}</span></div>}
                {error && <div className="border border-signal/30 p-2 mb-4 font-mono text-signal text-[11px]" data-testid="auth-error">{error}</div>}
                <div className="flex gap-2 mb-6">
                  {otp.map((d, i) => (
                    <input key={i} ref={el => otpRefs.current[i]=el} type="tel" inputMode="numeric" maxLength={1} value={d}
                      onChange={e => handleOtpInput(i, e.target.value)} onKeyDown={e => handleOtpKey(i, e)}
                      className={`w-[52px] h-[64px] text-center font-display text-[24px] bg-surface border ${d ? "border-acid text-white" : "border-bdr text-white"} focus:border-acid focus:outline-none`}
                      data-testid={`otp-input-${i}`} />
                  ))}
                </div>
                <button onClick={() => verifyOtp()} disabled={loading || otp.some(d=>!d)} className="w-full h-[56px] bg-acid text-base font-display text-[14px] tracking-wider disabled:opacity-50" data-testid="otp-verify-btn">VERIFY CODE</button>
                <div className="mt-4 text-center">{resendTimer > 0 ? <span className="font-mono text-mute text-[11px]">Resend in 0:{String(resendTimer).padStart(2,"0")}</span> : <button onClick={sendOtp} className="font-mono text-acid text-[11px]">Resend code</button>}</div>
              </motion.div>
            ) : mode === "otp-email" ? (
              <motion.div key="otp-email" initial={{ x: 200, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -200, opacity: 0 }}>
                <button onClick={() => setMode("password")} className="flex items-center gap-1 font-mono text-mute text-[11px] mb-6 hover:text-white"><ArrowLeft className="w-3 h-3" />Back</button>
                <h1 className="font-display text-white text-[48px] leading-none mb-3">SIGN IN</h1>
                <p className="font-mono text-mute text-[12px] mb-8">Enter your email. We send a one-time code — no passwords.</p>
                {error && <div className="border border-signal/30 p-2 mb-4 font-mono text-signal text-[11px]" data-testid="auth-error">{error}</div>}
                <input type="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full h-[52px] bg-surface border border-bdr px-4 font-mono text-white text-[13px] placeholder-mute focus:border-acid focus:outline-none mb-4"
                  data-testid="otp-email-input" />
                <button onClick={sendOtp} disabled={loading} className="w-full h-[56px] bg-acid text-base font-display text-[14px] tracking-wider disabled:opacity-50" data-testid="send-otp-btn">SEND CODE</button>
                <p className="font-mono text-mute text-[11px] mt-4 text-center">New here? <button onClick={() => { setMode("password"); setIsRegister(true); }} className="text-acid underline">Create account</button></p>
              </motion.div>
            ) : (
              <motion.div key="password" initial={{ x: 200, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -200, opacity: 0 }}>
                <h1 className="font-display text-white text-[48px] leading-none mb-6">{isRegister ? "CREATE\nACCOUNT" : "SIGN IN"}</h1>
                {error && <div className="border border-signal/30 p-2 mb-4 font-mono text-signal text-[11px]" data-testid="auth-error">{error}</div>}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {isRegister && <input data-testid="display-name-input" type="text" placeholder="Display name" value={displayName} onChange={e => setDisplayName(e.target.value)} className="w-full h-[52px] bg-surface border border-bdr px-4 font-mono text-white text-[13px] placeholder-mute focus:border-acid focus:outline-none" />}
                  <input data-testid="email-input" type="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} required className="w-full h-[52px] bg-surface border border-bdr px-4 font-mono text-white text-[13px] placeholder-mute focus:border-acid focus:outline-none" />
                  <input data-testid="password-input" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full h-[52px] bg-surface border border-bdr px-4 font-mono text-white text-[13px] placeholder-mute focus:border-acid focus:outline-none" />
                  <button data-testid="auth-submit-btn" type="submit" disabled={loading} className="w-full h-[56px] bg-acid text-base font-display text-[14px] tracking-wider disabled:opacity-50">{loading ? "LOADING..." : isRegister ? "CREATE ACCOUNT" : "SIGN IN"}</button>
                </form>
                <div className="mt-4 space-y-2 text-center">
                  <button onClick={() => setMode("otp-email")} className="font-mono text-mute text-[11px] hover:text-white" data-testid="switch-to-otp">Sign in with code instead</button>
                  <div><button onClick={() => setIsRegister(!isRegister)} className="font-mono text-acid text-[11px]">{isRegister ? "Already have an account? Sign in" : "New here? Create account"}</button></div>
                  <button
  onClick={async () => {
    setEmail("demo@burnoutguardian.app");
    setPassword("HacktriX2025!");
    setError("");
    setLoading(true);
    try {
      const { login } = require("@/context/AuthContext");
    } catch {}
    try {
      await login("demo@burnoutguardian.app", "HacktriX2025!");
      navigate("/dashboard");
    } catch (err) {
      setError("Backend offline - check uvicorn is running");
    }
    setLoading(false);
  }}
  className="font-mono text-acid text-[11px] underline"
  data-testid="demo-login-btn"
>
  ⚡ Login as Demo User
</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
