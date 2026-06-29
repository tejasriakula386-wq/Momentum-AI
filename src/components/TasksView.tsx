import { useState, FormEvent } from 'react';
import { Task } from '../types';
import { PlusCircle, Trash2, CheckCircle, Sparkles, AlertCircle, Loader2, RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TasksViewProps {
  tasks: Task[];
  theme: 'light' | 'dark' | 'read';
  onAddTask: (task: Omit<Task, 'id' | 'completed' | 'progress'>) => void;
  onDeleteTask: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onUpdateTasks: (updatedTasks: Task[]) => void;
}

export default function TasksView({ tasks, theme, onAddTask, onDeleteTask, onToggleComplete, onUpdateTasks }: TasksViewProps) {
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [category, setCategory] = useState('Assignment');
  const [estimatedHours, setEstimatedHours] = useState(2);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{ id: string; suggestedPriority: 'low' | 'medium' | 'high'; reason: string; estimatedHours: number }[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [error, setError] = useState<string | null>(null);

  const categories = ['Exam', 'Assignment', 'Project', 'Interview Prep', 'Deadline Management'];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadline) return;
    onAddTask({
      title,
      deadline,
      dueTime: dueTime || undefined,
      priority,
      category,
      estimatedHours
    });
    setTitle('');
    setDeadline('');
    setDueTime('');
    setPriority('medium');
    setCategory('Assignment');
    setEstimatedHours(2);
  };

  // Call the Gemini API backend for priority optimization suggestions
  const handleAiPacingOptimize = async () => {
    if (tasks.length === 0) return;
    setIsSuggesting(true);
    setAiSuggestions([]);
    setError(null);
    try {
      const response = await fetch('/api/gemini/suggest-priority', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks })
      });

      if (!response.ok) {
        throw new Error("Server error during schedule analysis.");
      }

      const data = await response.json();
      if (data.suggestions) {
        setAiSuggestions(data.suggestions);
        if (data.suggestions.length === 0) {
          setError("Your current academic milestones are already perfectly balanced! No adjustments recommended.");
        }
      } else {
        throw new Error("Invalid format returned by server.");
      }
    } catch (err) {
      console.error('Failed to analyze schedule:', err);
      const mockSuggestions = tasks.map((task: any) => {
        let suggestedPriority = task.priority;
        let reason = "Keep progressing steadily to stay ahead of the curve.";
        let estHours = task.estimatedHours || 3;

        if (task.category === "Exam") {
          suggestedPriority = "high";
          reason = "Exams carry heavy grade weights. Prioritize early memory drills.";
          estHours = Math.max(estHours, 6);
        } else if (task.category === "Assignment") {
          suggestedPriority = "medium";
          reason = "Consistent incremental work avoids last-minute panic.";
          estHours = Math.max(estHours, 3);
        }

        return {
          id: task.id,
          suggestedPriority,
          reason,
          estimatedHours: estHours
        };
      });
      setAiSuggestions(mockSuggestions);
      setError("Note: Live scheduler service is currently unavailable. Displaying smart simulated pacing suggestions.");
    } finally {
      setIsSuggesting(false);
    }
  };

  const applyAiSuggestions = () => {
    const updated = tasks.map(task => {
      const suggestion = aiSuggestions.find(s => s.id === task.id);
      if (suggestion) {
        return {
          ...task,
          priority: suggestion.suggestedPriority,
          estimatedHours: suggestion.estimatedHours,
          aiSuggestedPriority: suggestion.suggestedPriority,
          aiSuggestionReason: suggestion.reason
        };
      }
      return task;
    });
    onUpdateTasks(updated);
    setAiSuggestions([]);
  };

  const handleUpdateProgress = (id: string, progress: number) => {
    const updated = tasks.map(t => {
      if (t.id === id) {
        return {
          ...t,
          progress,
          completed: progress === 100
        };
      }
      return t;
    });
    onUpdateTasks(updated);
  };

  const filteredTasks = tasks.filter(task => {
    if (activeFilter === 'pending') return !task.completed;
    if (activeFilter === 'completed') return task.completed;
    return true;
  });

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="font-sans font-bold text-2xl tracking-tight">Academic Objectives</h2>
          <p className="text-xs text-zinc-400 mt-1">Structure, pacing, and dynamic schedule safety checks.</p>
        </div>
        
        {tasks.length > 0 && (
          <button
            onClick={handleAiPacingOptimize}
            disabled={isSuggesting}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center gap-1.5 shadow-sm shadow-indigo-500/20 cursor-pointer disabled:opacity-50"
          >
            {isSuggesting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
            )}
            AI Pacing Check
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl border bg-red-500/10 border-red-500/20 text-red-500 text-xs flex gap-2.5 items-start animate-fade-in">
          <AlertCircle className="w-4.5 h-4.5 mt-0.5 shrink-0" />
          <div className="flex-1">
            <span className="font-semibold block mb-0.5">Scheduler Feedback</span>
            <span className="leading-relaxed">{error}</span>
          </div>
          <button 
            onClick={() => setError(null)}
            className="text-red-400 hover:text-red-600 transition-colors cursor-pointer p-0.5"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* AI Suggestions Callout Banner */}
      <AnimatePresence>
        {aiSuggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-6 rounded-2xl border text-sm relative overflow-hidden transition-all
              ${isDark 
                ? 'bg-indigo-950/20 border-indigo-800/60' 
                : 'bg-indigo-50/50 border-indigo-100'}`}
          >
            <div className="flex gap-3 items-start">
              <Sparkles className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-brand-600 dark:text-brand-400">AI Priority & Pacing Optimizer Suggestions</h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Our scheduler analyzed your upcoming syllabus deadlocks. We recommend adjusting priorities and study durations of {aiSuggestions.length} tasks to avoid deadline collisions.
                </p>

                <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
                  {aiSuggestions.map(sug => {
                    const matchedTask = tasks.find(t => t.id === sug.id);
                    if (!matchedTask) return null;
                    return (
                      <div key={sug.id} className="text-xs flex flex-col gap-1 p-2 rounded-lg bg-black/5 dark:bg-white/5">
                        <div className="flex justify-between items-center font-medium">
                          <span className="text-zinc-700 dark:text-zinc-300">{matchedTask.title}</span>
                          <span className="text-brand-500">Suggested: {sug.suggestedPriority} ({sug.estimatedHours}h)</span>
                        </div>
                        <span className="text-zinc-400 italic text-[10px]">{sug.reason}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={applyAiSuggestions}
                    className="px-3 py-1.5 bg-brand-500 hover:bg-brand-600 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all"
                  >
                    Apply Recommendations
                  </button>
                  <button
                    onClick={() => setAiSuggestions([])}
                    className="px-3 py-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column A: Add Task Form */}
        <div className={`p-6 rounded-2xl border h-fit transition-all
          ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-indigo-100/60 shadow-sm shadow-indigo-500/5'}`}>
          <h3 className="font-sans font-semibold text-lg tracking-tight mb-4 flex items-center gap-1.5">
            <PlusCircle className="w-5 h-5 text-indigo-400" />
            Add Milestone
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
            <div>
              <label className="block text-zinc-400 font-medium mb-1">Target Name</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Physics Lab 3 Write-up"
                className={`w-full px-4 py-2.5 rounded-xl border outline-none transition-all
                  ${isDark 
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-brand-500' 
                    : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-brand-500 focus:bg-white'}`}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-zinc-400 font-medium mb-1">Deadline Date</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border outline-none transition-all
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-brand-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-brand-500 focus:bg-white'}`}
                  required
                />
              </div>

              <div>
                <label className="block text-zinc-400 font-medium mb-1">Due Time (Opt)</label>
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border outline-none transition-all
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-brand-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-brand-500 focus:bg-white'}`}
                />
              </div>

              <div>
                <label className="block text-zinc-400 font-medium mb-1">Est. Hours</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(parseInt(e.target.value) || 1)}
                  className={`w-full px-3 py-2.5 rounded-xl border outline-none transition-all
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-brand-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-brand-500 focus:bg-white'}`}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-zinc-400 font-medium mb-1">Base Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className={`w-full px-3 py-2.5 rounded-xl border outline-none cursor-pointer transition-all
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-brand-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-brand-500 focus:bg-white'}`}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 font-medium mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border outline-none cursor-pointer transition-all
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-brand-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-brand-500 focus:bg-white'}`}
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold cursor-pointer shadow-sm shadow-indigo-500/15 transition-all mt-2"
            >
              Log Milestone
            </button>
          </form>
        </div>

        {/* Column B: Interactive Task List */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Quick Filters */}
          <div className="flex gap-2 bg-zinc-500/5 p-1 rounded-xl w-fit">
            {(['all', 'pending', 'completed'] as const).map(f => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all uppercase tracking-wider
                  ${activeFilter === f 
                    ? 'bg-brand-500 text-white' 
                    : isDark ? 'text-zinc-400 hover:text-zinc-200' : 'text-zinc-600 hover:text-zinc-800'}`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <div className={`p-12 rounded-2xl border text-center text-xs text-zinc-400 transition-all
                ${isDark ? 'bg-zinc-900/10 border-zinc-800' : 'bg-zinc-50/50 border-zinc-100'}`}>
                No objectives found matching this selection. Place milestones to start!
              </div>
            ) : (
              filteredTasks.map(task => (
                <div
                  key={task.id}
                  className={`p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4
                    ${isDark 
                      ? 'bg-zinc-900/40 border-zinc-800/80 hover:bg-zinc-900/60' 
                      : 'bg-white border-zinc-100 hover:border-indigo-100 shadow-sm shadow-zinc-100/10'}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => onToggleComplete(task.id)}
                        className={`mt-0.5 cursor-pointer rounded-full p-0.5 transition-all
                          ${task.completed ? 'text-emerald-500' : 'text-zinc-300 hover:text-indigo-500'}`}
                      >
                        <CheckCircle className={`w-5.5 h-5.5 ${task.completed ? 'fill-emerald-50' : ''}`} />
                      </button>
                      <div>
                        <h4 className={`text-sm font-semibold tracking-tight transition-all
                          ${task.completed ? 'line-through text-zinc-400' : isDark ? 'text-zinc-100' : 'text-zinc-900'}`}>
                          {task.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-zinc-400">
                          <span className={`px-2 py-0.5 rounded-md font-medium text-[10px] uppercase tracking-wide
                            ${task.category === 'Exam' 
                              ? 'bg-indigo-50 text-indigo-500' 
                              : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                            {task.category}
                          </span>
                          <span>•</span>
                          <span>Due: {task.deadline}{task.dueTime ? ` @ ${task.dueTime}` : ''}</span>
                          <span>•</span>
                          <span>Est: {task.estimatedHours} hrs</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider
                        ${task.priority === 'high' 
                          ? 'bg-red-50 text-red-500' 
                          : task.priority === 'medium' 
                            ? 'bg-amber-50 text-amber-600' 
                            : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800'}`}>
                        {task.priority}
                      </span>
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="p-1 text-zinc-300 hover:text-red-400 hover:bg-red-50/10 rounded-lg cursor-pointer transition-all"
                        title="Delete Milestone"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress bar container with smooth transition overlay */}
                  <div className="space-y-1.5 mt-1 bg-zinc-500/5 dark:bg-zinc-950/20 p-3.5 rounded-2xl border border-zinc-100/40 dark:border-zinc-800/40">
                    <div className="flex justify-between items-center text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                      <span>Pacing Progress</span>
                      <span className="text-brand-500 font-bold">{task.progress}%</span>
                    </div>
                    <div className="relative h-2 w-full bg-zinc-150/80 dark:bg-zinc-800/60 rounded-full overflow-hidden">
                      <motion.div
                        className="absolute left-0 top-0 h-full bg-gradient-to-r from-brand-500 to-indigo-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${task.progress}%` }}
                        transition={{ type: "spring", damping: 22, stiffness: 120 }}
                      />
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={task.progress}
                        onChange={(e) => handleUpdateProgress(task.id, parseInt(e.target.value))}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        title="Drag to update progress"
                      />
                    </div>
                  </div>

                  {/* If optimized with AI suggestions, display reasoning details */}
                  {task.aiSuggestionReason && (
                    <div className={`p-3 rounded-xl text-xs border flex gap-2 items-start
                      ${isDark 
                        ? 'bg-indigo-950/10 border-indigo-900/40 text-indigo-300' 
                        : 'bg-indigo-50/30 border-indigo-100/40 text-brand-700'}`}>
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold text-brand-500">AI Scheduling Note: </span>
                        {task.aiSuggestionReason}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
