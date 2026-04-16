import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Plus, Check, Trash2, Sparkles, ChevronLeft, ChevronRight, Loader2, Clock, X } from "lucide-react";
import api from "@/api";
import Sidebar from "@/components/Sidebar";

const priorityColors = { HIGH: "border-l-red-500", MEDIUM: "border-l-orange-500", LOW: "border-l-green-500" };
const tagColors = { Work: "bg-blue-500/10 text-blue-400", Health: "bg-green-500/10 text-green-400", Focus: "bg-purple-500/10 text-purple-400", Personal: "bg-orange-500/10 text-orange-400", Study: "bg-yellow-500/10 text-yellow-400" };

export default function Schedule() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [tasks, setTasks] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newTask, setNewTask] = useState({ title: "", time: "09:00", duration: "1hr", priority: "MEDIUM", tag: "Work" });
  const [peakFlow, setPeakFlow] = useState(null);

  const fetchSchedule = useCallback(async () => {
    try {
      const [schedRes, peakRes] = await Promise.all([
        api.get(`/schedule/${selectedDate}`),
        api.get("/game/peak-flow"),
      ]);
      setTasks(schedRes.data.tasks || []);
      setPeakFlow(peakRes.data);
    } catch {}
    setLoading(false);
  }, [selectedDate]);

  useEffect(() => { fetchSchedule(); }, [fetchSchedule]);

  const addTask = async () => {
    if (!newTask.title.trim()) return;
    try {
      const { data } = await api.post("/schedule/task", newTask);
      setTasks(prev => [...prev, data]);
      setNewTask({ title: "", time: "09:00", duration: "1hr", priority: "MEDIUM", tag: "Work" });
      setShowAdd(false);
    } catch {}
  };

  const toggleTask = async (taskId) => {
    try {
      await api.patch(`/schedule/task/${taskId}/toggle`);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, done: !t.done } : t));
    } catch {}
  };

  const deleteTask = async (taskId) => {
    try {
      await api.delete(`/schedule/task/${taskId}`);
      setTasks(prev => prev.filter(t => t.id !== taskId));
    } catch {}
  };

  const suggestSchedule = async () => {
    setSuggesting(true);
    try {
      const { data } = await api.post("/schedule/suggest");
      const suggestions = data.suggestions || [];
      for (const s of suggestions) {
        await api.post("/schedule/task", { title: s.activity, time: s.time, duration: s.duration, priority: "MEDIUM", tag: "Work" });
      }
      await fetchSchedule();
    } catch {}
    setSuggesting(false);
  };

  // Week navigation
  const getWeekDays = () => {
    const d = new Date(selectedDate);
    const day = d.getDay();
    const monday = new Date(d);
    monday.setDate(d.getDate() - ((day + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      return { date: date.toISOString().split("T")[0], day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i], num: date.getDate() };
    });
  };

  const shiftWeek = (dir) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + dir * 7);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  const weekDays = getWeekDays();
  const sortedTasks = [...tasks].sort((a, b) => a.time.localeCompare(b.time));
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen bg-base"><Sidebar /><div className="ml-0 lg:ml-[260px] pb-8" data-testid="schedule-page">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 pt-14 lg:pt-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-500" />
            <h1 className="font-heading text-xl font-bold text-white">Schedule</h1>
          </div>
          <button onClick={() => setSelectedDate(today)} className="text-xs text-acid bg-acid/10 px-3 py-1 rounded-full" data-testid="schedule-today-btn">Today</button>
        </motion.div>

        {/* Week navigation */}
        <div className="flex items-center gap-2 mb-4">
          <button onClick={() => shiftWeek(-1)} className="p-1.5 rounded-lg bg-surface border border-white/5 text-white/40" data-testid="schedule-prev-week"><ChevronLeft className="w-4 h-4" /></button>
          <div className="flex-1 flex gap-1">
            {weekDays.map(d => (
              <button
                key={d.date}
                onClick={() => setSelectedDate(d.date)}
                className={`flex-1 flex flex-col items-center py-2 rounded-lg transition-all text-center ${d.date === selectedDate ? "bg-acid text-forest" : d.date === today ? "bg-acid/10 text-acid" : "bg-surface text-white/40 hover:bg-white/5"}`}
                data-testid={`schedule-day-${d.date}`}
              >
                <span className="text-[10px] font-medium">{d.day}</span>
                <span className="text-sm font-bold">{d.num}</span>
              </button>
            ))}
          </div>
          <button onClick={() => shiftWeek(1)} className="p-1.5 rounded-lg bg-surface border border-white/5 text-white/40" data-testid="schedule-next-week"><ChevronRight className="w-4 h-4" /></button>
        </div>

        {/* Peak Flow */}
        {peakFlow && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-acid/5 border border-[#22C55E]/20 rounded-xl p-3 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-acid" />
            <span className="text-xs text-acid">Peak Flow: {peakFlow.start}-{peakFlow.end} — Schedule deep work here</span>
          </motion.div>
        )}

        {/* Tasks */}
        <div className="space-y-2 mb-4">
          {loading ? (
            <div className="text-center py-8"><Loader2 className="w-5 h-5 text-acid animate-spin mx-auto" /></div>
          ) : sortedTasks.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-10 h-10 text-white/10 mx-auto mb-2" />
              <p className="text-sm text-white/30">No tasks scheduled</p>
            </div>
          ) : (
            sortedTasks.map((task, i) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`bg-surface border border-white/5 rounded-xl p-3 flex items-center gap-3 border-l-2 ${priorityColors[task.priority] || "border-l-white/10"}`}
                data-testid={`schedule-task-${task.id}`}
              >
                <button onClick={() => toggleTask(task.id)} className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 transition-all ${task.done ? "bg-acid border-[#22C55E]" : "border-white/20"}`}>
                  {task.done && <Check className="w-3 h-3 text-black" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-white/40">{task.time}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${tagColors[task.tag] || "bg-white/5 text-white/30"}`}>{task.tag}</span>
                  </div>
                  <p className={`text-sm mt-0.5 ${task.done ? "line-through text-white/30" : "text-white/80"}`}>{task.title}</p>
                </div>
                <span className="text-[10px] text-white/20">{task.duration}</span>
                <button onClick={() => deleteTask(task.id)} className="text-white/10 hover:text-red-400 transition-colors" data-testid={`delete-task-${task.id}`}><Trash2 className="w-3.5 h-3.5" /></button>
              </motion.div>
            ))
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 mb-4">
          <button onClick={() => setShowAdd(true)} className="flex-1 bg-acid text-forest font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]" data-testid="add-task-btn">
            <Plus className="w-4 h-4" /> Add Task
          </button>
          <button onClick={suggestSchedule} disabled={suggesting} className="bg-surface border border-white/10 text-white/60 font-semibold py-3 px-4 rounded-xl flex items-center gap-2 transition-all hover:bg-white/5 disabled:opacity-50" data-testid="suggest-schedule-btn">
            {suggesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-500" />}
          </button>
        </div>
      </div>

      {/* Add Task Sheet */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 flex items-end"
            onClick={() => setShowAdd(false)}
          >
            <motion.div
              initial={{ y: 300 }}
              animate={{ y: 0 }}
              exit={{ y: 300 }}
              transition={{ type: "spring", damping: 25 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md mx-auto bg-surface border-t border-white/10 rounded-t-2xl p-5"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-bold text-white">Add Task</h3>
                <button onClick={() => setShowAdd(false)} className="text-white/30"><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-3">
                <input
                  type="text" placeholder="Task title" value={newTask.title}
                  onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
                  className="w-full bg-base border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:border-acid/40"
                  data-testid="new-task-title"
                />
                <div className="flex gap-2">
                  <input
                    type="time" value={newTask.time}
                    onChange={e => setNewTask(p => ({ ...p, time: e.target.value }))}
                    className="flex-1 bg-base border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none"
                    data-testid="new-task-time"
                  />
                  <select
                    value={newTask.duration}
                    onChange={e => setNewTask(p => ({ ...p, duration: e.target.value }))}
                    className="flex-1 bg-base border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none"
                    data-testid="new-task-duration"
                  >
                    <option value="30min">30 min</option>
                    <option value="1hr">1 hour</option>
                    <option value="2hr">2 hours</option>
                    <option value="3hr">3 hours</option>
                  </select>
                </div>
                <div className="flex gap-1.5">
                  {["HIGH", "MEDIUM", "LOW"].map(p => (
                    <button key={p} onClick={() => setNewTask(prev => ({ ...prev, priority: p }))}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${newTask.priority === p ? (p === "HIGH" ? "bg-acid/20 text-red-400 border border-acid/20" : p === "MEDIUM" ? "bg-orange-500/20 text-orange-400 border border-orange-500/30" : "bg-green-500/20 text-green-400 border border-green-500/30") : "bg-base text-white/30 border border-white/5"}`}
                      data-testid={`priority-${p}`}
                    >{p}</button>
                  ))}
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {["Work", "Health", "Focus", "Personal", "Study"].map(t => (
                    <button key={t} onClick={() => setNewTask(prev => ({ ...prev, tag: t }))}
                      className={`px-3 py-1.5 rounded-lg text-xs transition-all ${newTask.tag === t ? `${tagColors[t]} border border-current/20` : "bg-base text-white/30 border border-white/5"}`}
                      data-testid={`tag-${t}`}
                    >{t}</button>
                  ))}
                </div>
                <button onClick={addTask} className="w-full bg-acid text-forest font-bold py-3 rounded-xl transition-all active:scale-[0.98]" data-testid="submit-task-btn">Add to Schedule</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      </div>
    </div>
  );
}
