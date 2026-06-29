import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Check, ShieldAlert, Sparkles, X, ArrowRight, Play, CheckCircle } from 'lucide-react';
import { Task, AppScreen, AppTheme } from '../types';
import MomentumGuide from './MomentumGuide';

interface NotificationSystemProps {
  tasks: Task[];
  theme: AppTheme;
  onCompleteTask: (id: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

const getTaskDeadlineDate = (task: Task): Date | null => {
  if (!task.deadline) return null;
  const timeStr = task.dueTime || '23:59';
  const [year, month, day] = task.deadline.split('-').map(Number);
  const [hours, minutes] = timeStr.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
};

export default function NotificationSystem({
  tasks,
  theme,
  onCompleteTask,
  onNavigate
}: NotificationSystemProps) {
  const [activeAlerts, setActiveAlerts] = useState<Task[]>([]);
  
  // Track tasks we already alerted this session/lifecycle
  const [alertedIds, setAlertedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('momentum-alerted-tasks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Track task IDs that have been snoozed and when they can be alerted again
  const [snoozedUntil, setSnoozedUntil] = useState<Record<string, number>>({});

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  // Persist alerted IDs
  useEffect(() => {
    localStorage.setItem('momentum-alerted-tasks', JSON.stringify(alertedIds));
  }, [alertedIds]);

  // Play a soft, calming Web Audio API chime when a new alert occurs
  const playCalmChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (audioCtx.state === 'suspended') {
        // Can be suspended due to browser autoplay policies, but will try to resume
        audioCtx.resume();
      }
      
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      // Calming C-major chord tones (C5 + E5)
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, audioCtx.currentTime); // E5
      
      // Ambient bell style curve: soft rapid attack, long slow exponential decay
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.12, audioCtx.currentTime + 0.12);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.8);
      
      osc1.start(audioCtx.currentTime);
      osc2.start(audioCtx.currentTime);
      
      osc1.stop(audioCtx.currentTime + 2.9);
      osc2.stop(audioCtx.currentTime + 2.9);
    } catch (err) {
      console.warn('Calming sound could not be initialized (interaction required or unsupported):', err);
    }
  };

  // Perform periodic checks for deadlines
  useEffect(() => {
    const checkDeadlines = () => {
      const now = new Date();
      const nowMs = now.getTime();
      let playSound = false;
      const newAlerts: Task[] = [];

      tasks.forEach(task => {
        if (task.completed) return;

        const deadlineDate = getTaskDeadlineDate(task);
        if (!deadlineDate) return;

        const diffMs = deadlineDate.getTime() - nowMs;
        const diffMins = diffMs / (1000 * 60);

        // Check if the deadline is between 0 and 30 minutes in the future
        const isUpcoming = diffMins > 0 && diffMins <= 30;

        if (isUpcoming) {
          // Check if snoozed
          const snoozeTime = snoozedUntil[task.id];
          const isCurrentlySnoozed = snoozeTime && nowMs < snoozeTime;

          if (!isCurrentlySnoozed) {
            // Check if not alerted yet
            const hasAlerted = alertedIds.includes(task.id);

            // Add to active alerts if not already present
            if (!activeAlerts.some(a => a.id === task.id)) {
              newAlerts.push(task);
              
              if (!hasAlerted) {
                playSound = true;
                setAlertedIds(prev => [...prev, task.id]);
              }
            }
          }
        }
      });

      if (newAlerts.length > 0) {
        setActiveAlerts(prev => {
          // Merge preserving existing ones
          const merged = [...prev];
          newAlerts.forEach(na => {
            if (!merged.some(m => m.id === na.id)) {
              merged.push(na);
            }
          });
          return merged;
        });

        if (playSound) {
          playCalmChime();
        }
      }
    };

    // Run initial check and then set up interval
    checkDeadlines();
    const interval = setInterval(checkDeadlines, 12000); // Check every 12 seconds
    return () => clearInterval(interval);
  }, [tasks, alertedIds, snoozedUntil, activeAlerts]);

  // Clean up completed tasks from active alerts
  useEffect(() => {
    setActiveAlerts(prev => prev.filter(alert => {
      const freshTask = tasks.find(t => t.id === alert.id);
      return freshTask ? !freshTask.completed : false;
    }));
  }, [tasks]);

  const handleDismiss = (taskId: string) => {
    setActiveAlerts(prev => prev.filter(a => a.id !== taskId));
  };

  const handleSnooze = (taskId: string) => {
    // Snooze for 5 minutes
    const snoozeEnd = Date.now() + 5 * 60 * 1000;
    setSnoozedUntil(prev => ({ ...prev, [taskId]: snoozeEnd }));
    setActiveAlerts(prev => prev.filter(a => a.id !== taskId));
    
    // Also temporarily remove from alertedIds so it can re-trigger after snooze
    setAlertedIds(prev => prev.filter(id => id !== taskId));
  };

  const handleComplete = (taskId: string) => {
    onCompleteTask(taskId);
    handleDismiss(taskId);
  };

  const handleRescue = (taskId: string) => {
    handleDismiss(taskId);
    onNavigate('rescue');
  };

  const getMinutesRemaining = (task: Task): number => {
    const deadlineDate = getTaskDeadlineDate(task);
    if (!deadlineDate) return 0;
    const diffMs = deadlineDate.getTime() - Date.now();
    return Math.max(1, Math.ceil(diffMs / (1000 * 60)));
  };

  const cardClasses = isDark
    ? 'backdrop-blur-xl bg-zinc-900/90 border border-zinc-800/90 shadow-2xl shadow-black/40 text-zinc-100 rounded-3xl'
    : isRead
      ? 'backdrop-blur-xl bg-[#FAF3E3]/95 border border-[#E2D6BB]/90 shadow-xl shadow-[#3E2A12]/8 text-[#3E2A12] rounded-3xl'
      : 'backdrop-blur-xl bg-white/90 border border-indigo-100 shadow-xl shadow-indigo-150/15 text-zinc-800 rounded-3xl';

  return (
    <div className="fixed bottom-24 sm:bottom-6 right-6 z-50 max-w-sm w-[calc(100vw-3rem)] space-y-3 pointer-events-none">
      <AnimatePresence>
        {activeAlerts.map(task => {
          const minsLeft = getMinutesRemaining(task);
          
          return (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className={`p-5 pointer-events-auto border relative overflow-hidden transition-all duration-300 ${cardClasses}`}
            >
              {/* Background ambient subtle color pulse */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-brand-500/5 rounded-full blur-2xl -z-10" />

              {/* Close Button */}
              <button
                onClick={() => handleDismiss(task.id)}
                className="absolute top-3.5 right-3.5 p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg cursor-pointer transition-colors"
                title="Dismiss alert"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Core Alert Header with Companion Mini-Orb */}
              <div className="flex gap-3.5 items-start">
                <div className="shrink-0 mt-1">
                  <MomentumGuide status="speaking" size="sm" />
                </div>
                
                <div className="space-y-1 pr-6 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 animate-pulse text-indigo-500" />
                    Milestone approaching
                  </span>
                  
                  <h4 className="font-sans font-bold text-sm tracking-tight leading-snug">
                    {task.title}
                  </h4>
                  
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 font-medium">
                    Due in <span className="text-brand-500 font-semibold">{minsLeft} {minsLeft === 1 ? 'minute' : 'minutes'}</span> {task.dueTime ? `at ${task.dueTime}` : ''}. Let's focus to complete this objective beautifully.
                  </p>
                </div>
              </div>

              {/* Actions Divider */}
              <div className="h-px bg-zinc-100 dark:bg-zinc-800/60 my-4" />

              {/* Premium, Minimal Action buttons */}
              <div className="flex items-center justify-between gap-2.5">
                <button
                  onClick={() => handleComplete(task.id)}
                  className="flex-1 py-2 px-3 text-[11px] font-bold bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-md shadow-emerald-500/10 cursor-pointer transition-all flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <Check className="w-3.5 h-3.5" />
                  Mark Complete
                </button>

                <button
                  onClick={() => handleRescue(task.id)}
                  className={`py-2 px-3 text-[11px] font-bold border rounded-xl cursor-pointer transition-all flex items-center gap-1 active:scale-95
                    ${isDark 
                      ? 'border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800 text-zinc-300 hover:text-white' 
                      : isRead
                        ? 'border-[#E2D6BB] bg-[#FAF3E3]/40 hover:bg-[#FAF3E3]/80 text-[#3E2A12]'
                        : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-600'}`}
                >
                  Rescue Mode
                </button>

                <button
                  onClick={() => handleSnooze(task.id)}
                  className="text-[10px] font-semibold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer transition-colors px-1 py-1"
                >
                  Snooze 5m
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
