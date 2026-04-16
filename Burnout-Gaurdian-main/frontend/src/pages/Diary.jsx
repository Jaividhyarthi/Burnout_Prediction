import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Lock, Save, Check, ChevronDown, ChevronUp } from "lucide-react";
import api from "@/api";
import Sidebar from "@/components/Sidebar";
import PinLock from "@/components/PinLock";

const moodEmojis = ["", "😫", "😟", "😐", "😊", "😄"];
const tagOptions = ["grateful", "anxious", "productive", "tired", "excited", "focused", "overwhelmed", "happy", "stressed", "hopeful"];

export default function Diary() {
  const [unlocked, setUnlocked] = useState(false);
  const [hasPin, setHasPin] = useState(null);
  const [content, setContent] = useState("");
  const [mood, setMood] = useState(3);
  const [tags, setTags] = useState([]);
  const [saved, setSaved] = useState(false);
  const [entries, setEntries] = useState([]);
  const [expandedEntry, setExpandedEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const saveTimer = useRef(null);

  useEffect(() => {
    api.get("/diary/has-pin").then(res => {
      setHasPin(res.data.has_pin);
      if (!res.data.has_pin) setUnlocked(false); // Will show setup
    }).catch(() => setHasPin(false));
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [todayRes, entriesRes] = await Promise.all([
        api.get("/diary/today"),
        api.get("/diary/entries"),
      ]);
      if (todayRes.data.has_entry) {
        setContent(todayRes.data.content || "");
        setMood(todayRes.data.mood || 3);
        setTags(todayRes.data.tags || []);
      }
      setEntries(entriesRes.data);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    if (unlocked) loadData();
  }, [unlocked, loadData]);

  const handleSetup = async (pin) => {
    await api.post("/diary/setup-pin", { pin, hint_question: "What's your favorite color?" });
    setHasPin(true);
  };

  const autoSave = useCallback((newContent, newMood, newTags) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await api.post("/diary/entry", { content: newContent, mood: newMood, tags: newTags });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } catch {}
    }, 3000);
  }, []);

  const handleContentChange = (val) => {
    setContent(val);
    autoSave(val, mood, tags);
  };

  const handleMoodChange = (m) => {
    setMood(m);
    autoSave(content, m, tags);
  };

  const toggleTag = (tag) => {
    const newTags = tags.includes(tag) ? tags.filter(t => t !== tag) : [...tags, tag];
    setTags(newTags);
    autoSave(content, mood, newTags);
  };

  if (hasPin === null) return null;
  if (!unlocked) {
    return <PinLock hasPin={hasPin} onUnlock={() => setUnlocked(true)} onSetup={handleSetup} />;
  }

  return (
    <div className="min-h-screen bg-base"><Sidebar /><div className="ml-0 lg:ml-[260px] pb-8" data-testid="diary-page">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 pt-14 lg:pt-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-500" />
            <h1 className="font-heading text-xl font-bold text-white">My Diary</h1>
          </div>
          <div className="flex items-center gap-2">
            {saved && <span className="text-xs text-acid flex items-center gap-1"><Check className="w-3 h-3" />Saved</span>}
            <button onClick={() => setUnlocked(false)} className="text-white/20 hover:text-white/40" data-testid="diary-lock-btn">
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </motion.div>

        {/* Mood Selector */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-center gap-3 mb-4">
          {[1, 2, 3, 4, 5].map(m => (
            <button
              key={m}
              onClick={() => handleMoodChange(m)}
              className={`text-2xl p-2 rounded-xl transition-all ${mood === m ? "bg-acid/20 scale-110 border border-acid/40" : "hover:bg-white/5"}`}
              data-testid={`diary-mood-${m}`}
            >
              {moodEmojis[m]}
            </button>
          ))}
        </motion.div>

        {/* Editor */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-surface border border-white/5 rounded-xl p-4 mb-4">
          <textarea
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            placeholder="This is your space. Write anything. Nobody can read this but you."
            className="w-full bg-transparent text-white/80 text-[15px] leading-[1.8] placeholder-white/20 resize-none focus:outline-none min-h-[200px]"
            data-testid="diary-textarea"
          />
          <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5">
            <span className="text-xs text-white/20">{content.split(/\s+/).filter(Boolean).length} words</span>
            <button
              onClick={() => autoSave(content, mood, tags)}
              className="text-xs text-white/30 hover:text-white/50 flex items-center gap-1"
              data-testid="diary-save-btn"
            >
              <Save className="w-3 h-3" /> Save now
            </button>
          </div>
        </motion.div>

        {/* Tags */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex flex-wrap gap-2 mb-6">
          {tagOptions.map(tag => (
            <button
              key={tag}
              onClick={() => toggleTag(tag)}
              className={`text-xs px-3 py-1.5 rounded-full transition-all ${
                tags.includes(tag) ? "bg-acid/20 text-acid border border-acid/30" : "bg-surface text-white/30 border border-white/5 hover:border-white/10"
              }`}
              data-testid={`diary-tag-${tag}`}
            >
              #{tag}
            </button>
          ))}
        </motion.div>

        {/* Past Entries */}
        {entries.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <h3 className="text-xs text-white/30 uppercase tracking-wider mb-3 font-medium">Past Entries</h3>
            <div className="space-y-2">
              {entries.map((entry, i) => (
                <div key={entry.date} className="bg-surface border border-white/5 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setExpandedEntry(expandedEntry === i ? null : i)}
                    className="w-full p-3 flex items-center gap-3 text-left"
                    data-testid={`diary-entry-${entry.date}`}
                  >
                    <span className="text-lg">{moodEmojis[entry.mood || 3]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-white/40">{entry.date}</p>
                      <p className="text-sm text-white/60 truncate">{(entry.content || "").slice(0, 60)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-white/20">{entry.word_count || 0}w</span>
                      {expandedEntry === i ? <ChevronUp className="w-3 h-3 text-white/20" /> : <ChevronDown className="w-3 h-3 text-white/20" />}
                    </div>
                  </button>
                  <AnimatePresence>
                    {expandedEntry === i && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3 pb-3 pt-0">
                          <p className="text-sm text-white/50 whitespace-pre-wrap leading-relaxed">{entry.content}</p>
                          {entry.tags?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {entry.tags.map(t => <span key={t} className="text-[10px] text-amber-500/60 bg-[#F97316]/10 px-2 py-0.5 rounded-full">#{t}</span>)}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
      </div>
    </div>
  );
}
