import { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Eye, EyeOff, BrainCircuit, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task } from '../types';

interface FocusModeProps {
  tasks: Task[];
  theme: 'light' | 'dark' | 'read';
}

export default function FocusMode({ tasks, theme }: FocusModeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes
  const [isRunning, setIsRunning] = useState(false);
  const [isBreathingMode, setIsBreathingMode] = useState(false);
  const [breathingText, setBreathingText] = useState('Breathe in...');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const selectedTask = tasks.find(t => t.id === selectedTaskId) || tasks[0];

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          // Increment total focus time in localStorage
          try {
            const currentSeconds = parseInt(localStorage.getItem('momentum-focus-seconds') || '7500');
            localStorage.setItem('momentum-focus-seconds', (currentSeconds + 1).toString());
          } catch (e) {}

          if (prev <= 1) {
            setIsRunning(false);
            if (timerRef.current) clearInterval(timerRef.current);
            // Push browser notification or play soft bell sound if possible
            try {
              const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-600.wav');
              audio.volume = 0.3;
              audio.play();
            } catch (e) {}
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  // Breathing loop text changes
  useEffect(() => {
    if (!isBreathingMode) return;
    let step = 0;
    const interval = setInterval(() => {
      step = (step + 1) % 3;
      if (step === 0) setBreathingText('Breathe in...');
      else if (step === 1) setBreathingText('Hold...');
      else setBreathingText('Breathe out...');
    }, 4000);

    return () => clearInterval(interval);
  }, [isBreathingMode]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(25 * 60);
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  // Breathing circle animations
  const circleVariants = {
    inhale: {
      scale: 1.6,
      backgroundColor: 'rgba(99, 102, 241, 0.25)',
      transition: { duration: 4, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse' as const }
    },
    exhale: {
      scale: 1.0,
      backgroundColor: 'rgba(99, 102, 241, 0.08)',
      transition: { duration: 4, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse' as const }
    }
  };

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  const glassCardClasses = isDark 
    ? 'backdrop-blur-md bg-zinc-905/70 border border-zinc-800/85 shadow-2xl shadow-black/40 rounded-3xl transition-all duration-300' 
    : isRead
      ? 'backdrop-blur-md bg-[#FAF3E3]/90 border border-[#E2D6BB]/70 shadow-xl shadow-[#3E2A12]/5 rounded-3xl transition-all duration-300'
      : 'backdrop-blur-md bg-white/80 border border-white/50 shadow-xl shadow-indigo-150/10 rounded-3xl transition-all duration-300';

  return (
    <>
      {/* Floating launcher badge */}
      <div className="fixed bottom-24 right-6 z-40">
        <motion.button
          onClick={() => setIsOpen(true)}
          className={`flex items-center gap-2 px-4 py-3 rounded-full shadow-lg border backdrop-blur-md cursor-pointer hover:scale-105 transition-all
            ${isDark 
              ? 'bg-zinc-900/90 text-indigo-400 border-zinc-800 shadow-indigo-950/20' 
              : isRead
                ? 'bg-[#F2E7D1]/90 text-amber-900 border-[#E4D5B7] shadow-amber-950/10'
                : 'bg-white/90 text-brand-600 border-indigo-100 shadow-indigo-100/30'}`}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.95 }}
          id="focus-mode-launcher"
        >
          <BrainCircuit className="w-5 h-5 animate-pulse" />
          <span className="font-sans font-medium text-sm">Focus Session</span>
        </motion.button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className={`w-full max-w-xl p-8 relative overflow-hidden transition-all duration-300 ${glassCardClasses}`}
            >
              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/10 rounded-full blur-3xl -z-10" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -z-10" />

              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                  <BrainCircuit className="w-6 h-6 text-brand-500" />
                  <h3 className="font-sans text-xl font-semibold tracking-tight">Calm Study Space</h3>
                </div>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    setIsRunning(false);
                  }}
                  className={`p-2 rounded-full cursor-pointer hover:bg-black/5 transition-all
                    ${isDark ? 'hover:bg-zinc-800 text-zinc-400' : 'text-zinc-500'}`}
                >
                  <EyeOff className="w-5 h-5" />
                </button>
              </div>

              {/* Task Selector */}
              <div className="mb-6">
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500 mb-2">
                  Active Study Target
                </label>
                {tasks.length === 0 ? (
                  <p className="text-sm italic text-zinc-400">No tasks created. Add tasks in the Tasks view to focus!</p>
                ) : (
                  <select
                    value={selectedTaskId}
                    onChange={(e) => setSelectedTaskId(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border font-sans text-sm outline-none transition-all cursor-pointer
                      ${isDark 
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-brand-500' 
                        : isRead
                          ? 'bg-[#F4ECE1] border-[#E0D4BB] text-amber-950 focus:border-amber-700'
                          : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-indigo-500 focus:bg-white'}`}
                  >
                    <option value="">Select a task to anchor focus...</option>
                    {tasks.map(t => (
                      <option key={t.id} value={t.id}>{t.title} ({t.category})</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Toggle Breathing vs Timer Mode */}
              <div className="flex justify-center gap-2 mb-8 bg-zinc-500/5 p-1 rounded-xl">
                <button
                  onClick={() => setIsBreathingMode(false)}
                  className={`flex-1 py-2 text-xs font-medium rounded-lg cursor-pointer transition-all
                    ${!isBreathingMode 
                      ? 'bg-brand-500 text-white shadow-sm' 
                      : isDark ? 'text-zinc-400' : 'text-zinc-600'}`}
                >
                  Focus Timer (25m)
                </button>
                <button
                  onClick={() => setIsBreathingMode(true)}
                  className={`flex-1 py-2 text-xs font-medium rounded-lg cursor-pointer transition-all
                    ${isBreathingMode 
                      ? 'bg-brand-500 text-white shadow-sm' 
                      : isDark ? 'text-zinc-400' : 'text-zinc-600'}`}
                >
                  Mindful Breathing Guide
                </button>
              </div>

              {/* Display Focus Space Content */}
              {!isBreathingMode ? (
                /* Focus Timer Mode */
                <div className="flex flex-col items-center py-6">
                  {selectedTask && (
                    <div className="text-center mb-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium tracking-wide
                        ${isDark ? 'bg-zinc-900 text-indigo-400 border border-zinc-800' : 'bg-brand-50 text-brand-600'}`}>
                        {selectedTask.category}
                      </span>
                      <h4 className="font-sans font-medium text-lg text-center mt-2 max-w-sm mx-auto">
                        {selectedTask.title}
                      </h4>
                    </div>
                  )}

                  <div className="text-7xl font-mono font-light tracking-widest my-4 tabular-nums text-brand-500">
                    {formatTime(timeLeft)}
                  </div>

                  <div className="text-xs text-zinc-400 mb-8 max-w-xs text-center">
                    {isRunning ? "Focusing intensely. Silence all tabs. Just study." : "Ready to commit. Turn on do-not-disturb."}
                  </div>

                  {/* Timer Controls */}
                  <div className="flex items-center gap-4">
                    <button
                      onClick={handleReset}
                      className={`p-3 rounded-full border cursor-pointer hover:scale-105 transition-all
                        ${isDark 
                          ? 'border-zinc-800 hover:bg-zinc-900 text-zinc-400' 
                          : 'border-zinc-200 hover:bg-zinc-50 text-zinc-600'}`}
                      title="Reset Timer"
                    >
                      <RotateCcw className="w-5 h-5" />
                    </button>
                    <button
                      onClick={toggleTimer}
                      className="p-5 rounded-full bg-brand-500 text-white hover:bg-brand-600 hover:scale-105 cursor-pointer shadow-lg shadow-indigo-500/20 transition-all"
                    >
                      {isRunning ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white ml-0.5" />}
                    </button>
                  </div>
                </div>
              ) : (
                /* Mindful Breathing Mode */
                <div className="flex flex-col items-center py-8">
                  <div className="h-44 flex items-center justify-center relative mb-8">
                    {/* Breathing circle indicator */}
                    <motion.div
                      animate={breathingText === 'Breathe in...' ? 'inhale' : 'exhale'}
                      variants={circleVariants}
                      className="w-24 h-24 rounded-full flex items-center justify-center border-2 border-brand-500/30"
                    />
                    <div className="absolute font-sans text-sm font-medium tracking-wide text-brand-500">
                      {breathingText}
                    </div>
                  </div>

                  <div className="text-center max-w-sm">
                    <h5 className="font-medium text-base mb-1">Clear Your Mental Slate</h5>
                    <p className="text-xs text-zinc-400">
                      Synchronize your breathing to lower stress hormones and reset cognitive stamina. Perform 3 cycles.
                    </p>
                  </div>
                </div>
              )}

              {/* Study Tip / Quote footer */}
              <div className={`mt-6 p-4 rounded-2xl border flex gap-3 items-start text-xs leading-relaxed
                ${isDark 
                  ? 'bg-zinc-900/50 border-zinc-800 text-zinc-400' 
                  : isRead
                    ? 'bg-[#F2E7D1]/30 border-[#E6DCC3]/60 text-amber-900'
                    : 'bg-brand-50/30 border-brand-100/50 text-indigo-950'}`}>
                <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
                <div>
                  <span className="font-semibold text-brand-500">Focus Strategy: </span>
                  Work in block segments of 25 minutes. Deep study is not about marathon sessions; it's about pure, undivided attention.
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
