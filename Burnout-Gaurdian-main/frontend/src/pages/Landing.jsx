import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, ChevronRight, Brain, Swords, Calendar } from "lucide-react";

const HERO_IMG = "https://images.unsplash.com/photo-1637867164941-9a09ad07bc9f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwxfHx0aXJlZCUyMHdvbWFuJTIwZXllcyUyMGNsb3NlZCUyMG9mZmljZSUyMG5pZ2h0JTIwY2l0eSUyMGxpZ2h0cyUyMHByb2Zlc3Npb25hbCUyMHBvcnRyYWl0fGVufDB8fHx8MTc3NjMzNjQ4N3ww&ixlib=rb-4.1.0&q=85";
const ROOFTOP_IMG = "https://images.unsplash.com/photo-1706213449187-c4534c3e9604?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwyfHxwZXJzb24lMjBtZWRpdGF0aW5nJTIwcm9vZnRvcCUyMHN1bnJpc2UlMjBkYXduJTIwZ29sZGVuJTIwaG91ciUyMGNpdHklMjBza3lsaW5lfGVufDB8fHx8MTc3NjMzNjUwM3ww&ixlib=rb-4.1.0&q=85";

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-base" data-testid="landing-page">
      {/* Navbar */}
      <nav className="h-[72px] bg-base border-b border-bdr flex items-center px-8 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 border border-acid flex items-center justify-center"><Shield className="w-3 h-3 text-acid" /></div>
          <span className="font-display text-[13px] text-white tracking-[2px]">BURNOUT GUARDIAN</span>
        </div>
        <div className="flex-1 flex justify-center gap-10">
          {["HOW IT WORKS", "FEATURES", "PRICING"].map(l => (
            <span key={l} className="font-mono text-[11px] text-mute tracking-wider cursor-pointer hover:text-white transition-colors">{l}</span>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/login")} className="px-5 py-2 border border-white/30 text-white font-display text-[11px] tracking-wider hover:border-white transition-colors" data-testid="nav-login">LOGIN</button>
          <button onClick={() => navigate("/login")} className="px-5 py-2 bg-acid text-base font-display text-[11px] tracking-wider hover:bg-acid/90 transition-colors" data-testid="landing-get-started-btn">GET STARTED</button>
        </div>
      </nav>

      {/* Hero */}
      <section className="min-h-[calc(100vh-72px)] flex flex-col lg:flex-row">
        <div className="w-full lg:w-[58%] flex flex-col justify-center px-6 sm:px-12 lg:px-20 py-12 lg:py-0">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="font-mono text-[10px] lg:text-[11px] text-acid tracking-[4px] mb-4 lg:mb-6">WHO-CLASSIFIED. AI-PREDICTED. CLINICALLY WEIGHTED.</p>
            <h1 className="font-display text-white leading-[0.88]" style={{ fontSize: 'clamp(40px, 7vw, 110px)' }}>
              FIGHT<br/>BURNOUT<br/>BEFORE<br/><span className="text-acid">IT WINS.</span>
            </h1>
            <p className="font-mono text-mute text-[12px] lg:text-[14px] max-w-[480px] mt-6 lg:mt-8 leading-relaxed">
              AI risk prediction before collapse. Gamified recovery that works. Built for people who push too hard.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 lg:gap-4 mt-6 lg:mt-8">
              <button onClick={() => navigate("/login")} className="h-[56px] px-10 bg-acid text-base font-display text-[14px] tracking-wider hover:bg-acid/90 transition-colors" data-testid="hero-start-btn">START FIGHTING</button>
              <button className="h-[56px] px-10 border border-white/40 text-white font-display text-[14px] tracking-wider hover:border-white transition-colors">WATCH DEMO</button>
            </div>
            <p className="font-mono text-[11px] text-mute mt-4">Free to start. No credit card. OTP login.</p>
          </motion.div>
        </div>
        <div className="hidden lg:block w-[42%] relative overflow-hidden grain-overlay">
          <img src={HERO_IMG} alt="" className="absolute inset-0 w-full h-full object-cover grayscale-[30%] contrast-125" />
          <div className="absolute inset-0 bg-gradient-to-r from-base via-base/40 to-transparent" />
          {/* Floating card */}
          <div className="absolute bottom-12 left-8 bg-surface border border-bdr p-4 w-[200px]">
            <p className="font-mono text-[10px] text-mute tracking-wider">RISK SCORE</p>
            <p className="font-display text-signal text-[40px] leading-none mt-1">89<span className="text-[18px] text-mute"> / 100</span></p>
            <span className="inline-block mt-2 px-2 py-0.5 border border-signal text-signal font-mono text-[10px] tracking-wider">HIGH</span>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <div className="bg-elevated border-y border-bdr">
        <div className="max-w-6xl mx-auto flex">
          {[
            { val: "$322B", desc: "lost to burnout annually" },
            { val: "7", desc: "clinical factors tracked" },
            { val: "<60s", desc: "daily check-in time" },
          ].map((s, i) => (
            <div key={i} className={`flex-1 py-8 text-center ${i < 2 ? "border-r border-bdr" : ""}`}>
              <p className="font-display text-white text-[48px] leading-none">{s.val}</p>
              <p className="font-mono text-mute text-[11px] mt-2 tracking-wider">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Features - Bone Cream Section */}
      <section className="bg-bone py-20 px-12">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-display text-base text-[60px] leading-none mb-12">HOW IT<br/>PROTECTS YOU.</h2>
          <div className="grid grid-cols-3 gap-6">
            {[
              { icon: Brain, tag: "RISK ENGINE", title: "PREDICT\nBEFORE\nCRASH", body: "6-input clinical scoring engine. Sleep, work, mood, meetings, caffeine, voice stress. Real risk, not a mood ring." },
              { icon: Swords, tag: "BOSS BATTLES", title: "FIGHT\nYOUR\nDEMONS", body: "Your top burnout cause spawns a weekly boss. Complete recovery quests to deal damage. Defeat it to earn XP." },
              { icon: Calendar, tag: "FLOW PLANNER", title: "OWN\nYOUR\nTIME", body: "AI predicts your peak flow window. Schedule deep work there. Protect your energy. Win your week." },
            ].map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="bg-white">
                <div className="h-[200px] bg-surface flex items-center justify-center">
                  <f.icon className="w-16 h-16 text-acid" />
                </div>
                <div className="p-6">
                  <p className="font-mono text-acid text-[10px] tracking-[4px] mb-3">{f.tag}</p>
                  <h3 className="font-display text-base text-[28px] leading-[0.9] whitespace-pre-line mb-4">{f.title}</h3>
                  <p className="font-mono text-mute text-[12px] leading-relaxed">{f.body}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-base py-20 px-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-3 gap-6 relative">
            <div className="absolute top-[60px] left-[16.5%] right-[16.5%] h-px bg-acid/30" />
            {[
              { step: "01", title: "CHECK IN", body: "60-second daily check-in. Six clinical inputs. Voice stress analysis optional." },
              { step: "02", title: "GET SCORED", body: "AI-weighted risk score. Key causes identified. Peak flow window predicted." },
              { step: "03", title: "FIGHT BACK", body: "Personalized recovery quests. Boss battles. XP. Resilience rank. Win." },
            ].map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }} className="relative">
                <p className="font-display text-acid/10 text-[140px] leading-none absolute top-0 left-0">{s.step}</p>
                <div className="relative pt-16 pl-4">
                  <p className="font-mono text-acid text-[11px] tracking-[4px] mb-3">STEP {s.step}</p>
                  <h3 className="font-display text-white text-[32px] leading-none mb-4">{s.title}</h3>
                  <p className="font-mono text-mute text-[12px] leading-relaxed max-w-[300px]">{s.body}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative py-24 px-12 grain-overlay">
        <img src={ROOFTOP_IMG} alt="" className="absolute inset-0 w-full h-full object-cover grayscale-[30%] contrast-110" />
        <div className="absolute inset-0 bg-base/75" />
        <div className="relative z-10 text-center max-w-2xl mx-auto">
          <h2 className="font-display text-white text-[64px] leading-[0.88] mb-6">READY TO<br/>FIGHT BACK?</h2>
          <p className="font-mono text-mute text-[13px] mb-8">Join thousands protecting their mental performance.</p>
          <button onClick={() => navigate("/login")} className="h-[56px] px-12 bg-acid text-base font-display text-[16px] tracking-wider hover:bg-acid/90 transition-colors" data-testid="landing-cta-bottom">GET STARTED FREE</button>
          <p className="font-mono text-[11px] text-mute mt-4">No credit card. Free forever tier.</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-base border-t border-bdr py-6 px-12 flex items-center justify-between">
        <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-acid" /><span className="font-display text-[10px] text-white tracking-[2px]">BURNOUT GUARDIAN</span></div>
        <div className="flex gap-8">{["PRIVACY", "TERMS", "CONTACT"].map(l => <span key={l} className="font-mono text-[10px] text-mute tracking-wider cursor-pointer hover:text-white">{l}</span>)}</div>
        <span className="font-mono text-[10px] text-mute">Powered by Anthropic Claude</span>
      </footer>
    </div>
  );
}
