import { useState, FormEvent } from 'react';
import { RescuePlanResult } from '../types';
import { ShieldAlert, Sparkles, CheckCircle, AlertTriangle, Play, HelpCircle, Loader2, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import MomentumGuide from './MomentumGuide';

interface RescueViewProps {
  theme: 'light' | 'dark' | 'read';
}

export default function RescueView({ theme }: RescueViewProps) {
  const [taskName, setTaskName] = useState('');
  const [deadline, setDeadline] = useState('Tomorrow');
  const [remainingTime, setRemainingTime] = useState('12 Hours');
  const [isRescuing, setIsRescuing] = useState(false);
  const [rescuePlan, setRescuePlan] = useState<RescuePlanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTriggerRescue = async (e: FormEvent) => {
    e.preventDefault();
    if (!taskName.trim()) return;
    setIsRescuing(true);
    setRescuePlan(null);
    setError(null);

    try {
      const response = await fetch('/api/gemini/rescue-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskName,
          deadline,
          remainingTime
        })
      });

      if (!response.ok) {
        throw new Error("Server responded with an error status.");
      }

      const data = await response.json();
      if (data.stepByStepPlan) {
        setRescuePlan(data);
      } else {
        throw new Error("Malformed plan returned.");
      }
    } catch (err) {
      console.error("Rescue plan error:", err);
      const fallbackRescuePlan: RescuePlanResult = {
        taskName: taskName,
        deadline: deadline || "Upcoming Milestone",
        remainingTime: remainingTime || "12 Hours",
        whatToStudy: [
          `Focus exclusively on the 3 core high-yield principles of "${taskName}".`,
          "Review summary slides, formulas, and cheat sheets. Avoid reading full chapters."
        ],
        whatToSkip: [
          "Do not start deep supplementary reading, long tutorials, or multi-hour videos.",
          "Ignore low-weighted assignments or advanced edge cases."
        ],
        stepByStepPlan: [
          {
            step: 1,
            title: "Quick-Review High-Yield Materials",
            duration: "45 Mins",
            details: "Compile all formula sheets, key concepts, or summaries. Do a rapid scan of core concepts."
          },
          {
            step: 2,
            title: "Active Practice & Self-Testing",
            duration: "1.5 Hours",
            details: "Solve practice questions or past quizzes. If you get stuck, look up the answer immediately to save time."
          },
          {
            step: 3,
            title: "Triage Mock Run",
            duration: "1 Hour",
            details: "Simulate test conditions on a small sample. Practice working fast under pressure."
          }
        ],
        fastestStrategy: `Emphasize the Pareto 80/20 rule: focus 100% of your current effort on the core concepts that carry the most points. Skip optional side material entirely. Prioritize sleeping at least 4 hours to consolidate recall memory.`,
        confidenceScore: 85
      };
      setRescuePlan(fallbackRescuePlan);
      setError("The live AI service is currently unavailable. Displaying a smart simulated rescue plan.");
    } finally {
      setIsRescuing(false);
    }
  };

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  // SVG parameters for radial confidence gauge
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const score = rescuePlan?.confidenceScore || 70;
  const strokeOffset = circumference - (score / 100) * circumference;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      
      {/* Upper Title Description */}
      <div className="flex gap-3 items-center">
        <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-500 shrink-0">
          <ShieldAlert className="w-7 h-7 animate-pulse" />
        </div>
        <div>
          <h2 className="font-sans font-bold text-2xl tracking-tight">Deadline Rescue Desk</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Emergency mode triage. Input your deadlock task to extract a strict 80/20 strategic survival plan.
          </p>
        </div>
      </div>

      {!rescuePlan && !isRescuing ? (
        /* Configuration Form */
        <div className={`p-8 rounded-3xl border transition-all max-w-2xl mx-auto
          ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-amber-100 shadow-sm shadow-amber-500/5'}`}>
          
          <div className="flex gap-2 items-center mb-4 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span className="text-xs font-semibold uppercase tracking-wider">Initialize Emergency Triage</span>
          </div>

          {error && (
            <div className="mb-4 p-4 rounded-xl border bg-red-500/10 border-red-500/20 text-red-500 text-xs flex gap-2 items-start animate-fade-in">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1">
                <span className="font-semibold block">Triage Processing Error</span>
                <span className="leading-relaxed">{error}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleTriggerRescue} className="space-y-4 text-xs font-sans">
            <div>
              <label className="block text-zinc-400 font-medium mb-1">Critical Task Target</label>
              <input
                type="text"
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                placeholder="e.g. Linear Algebra Midterm, Chemistry Lab Final"
                className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none transition-all
                  ${isDark 
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500' 
                    : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-amber-500 focus:bg-white'}`}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-zinc-400 font-medium mb-1">Exact Deadline</label>
                <select
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border outline-none cursor-pointer transition-all
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-amber-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-amber-500 focus:bg-white'}`}
                >
                  <option value="Tonight">Tonight</option>
                  <option value="Tomorrow Morning">Tomorrow Morning</option>
                  <option value="Tomorrow Afternoon">Tomorrow Afternoon</option>
                  <option value="In 2 Days">In 2 Days</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 font-medium mb-1">Time Left</label>
                <select
                  value={remainingTime}
                  onChange={(e) => setRemainingTime(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border outline-none cursor-pointer transition-all
                    ${isDark 
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-amber-500' 
                      : 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-amber-500 focus:bg-white'}`}
                >
                  <option value="3 Hours">3 Hours</option>
                  <option value="6 Hours">6 Hours</option>
                  <option value="12 Hours">12 Hours</option>
                  <option value="24 Hours">24 Hours</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold cursor-pointer shadow-sm shadow-amber-500/15 transition-all mt-4 uppercase tracking-wider"
            >
              Activate Rescue Mode
            </button>
          </form>
        </div>
      ) : isRescuing ? (
        /* Loading Plan generation state */
        <div className="py-20 text-center space-y-6">
          <MomentumGuide status="thinking" size="lg" />
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Momentum Guide is Calculating Triage Strategy...</h4>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
              We are screening syllabus topics, planning your recovery study schedule, and structuring high-yield checkpoints with Gemini...
            </p>
          </div>
        </div>
      ) : (
        /* Triage Plan Results Desk */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left/Middle Column: Strategic Guidelines & Timelines */}
          <div className="lg:col-span-2 space-y-6">
            
            <button
              onClick={() => {
                setRescuePlan(null);
                setTaskName('');
              }}
              className="text-xs text-amber-500 hover:underline cursor-pointer flex items-center gap-1"
            >
              ← Plan Another Rescue Triage
            </button>

            {/* Strategy Triage Callout Banner */}
            <div className={`p-6 rounded-3xl border transition-all relative overflow-hidden
              ${isDark ? 'bg-amber-950/10 border-amber-900/50' : 'bg-amber-50/30 border-amber-100'}`}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl -z-10" />
              <div className="flex gap-3 items-start">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-sans font-bold text-sm text-amber-600 dark:text-amber-400">Fastest Pacing Strategy</h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-2 leading-relaxed">
                    {rescuePlan?.fastestStrategy}
                  </p>
                </div>
              </div>
            </div>

            {/* Target checklists: Study vs Skip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Focus list */}
              <div className={`p-6 rounded-2xl border transition-all
                ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100'}`}>
                <h4 className="font-sans font-semibold text-xs uppercase tracking-wider text-emerald-500 mb-3 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" />
                  What to Study (High-Yield)
                </h4>
                <ul className="space-y-3">
                  {rescuePlan?.whatToStudy.map((item, idx) => (
                    <li key={idx} className="flex gap-2 items-start text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                      <span className="text-emerald-500 font-bold mt-0.5">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Skip list */}
              <div className={`p-6 rounded-2xl border transition-all
                ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100'}`}>
                <h4 className="font-sans font-semibold text-xs uppercase tracking-wider text-rose-500 mb-3 flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-rose-50 dark:bg-rose-950/20 flex items-center justify-center text-rose-500 font-bold text-[10px]">✕</span>
                  What to Skip (Low-Yield)
                </h4>
                <ul className="space-y-3">
                  {rescuePlan?.whatToSkip.map((item, idx) => (
                    <li key={idx} className="flex gap-2 items-start text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      <span className="text-rose-400 font-bold mt-0.5">✕</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>

            {/* Hour by hour step execution roadmap */}
            <div className={`p-6 rounded-2xl border transition-all
              ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100'}`}>
              <h3 className="font-sans font-semibold text-sm mb-4">Hour-by-Hour Execution Checklist</h3>
              <div className="space-y-4 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-100 dark:before:bg-zinc-800/80">
                {rescuePlan?.stepByStepPlan.map((plan) => (
                  <div key={plan.step} className="flex gap-4 relative">
                    <div className="w-6.5 h-6.5 rounded-full bg-amber-500 text-white font-sans font-bold text-xs flex items-center justify-center shrink-0 z-10 shadow-sm shadow-amber-500/10">
                      {plan.step}
                    </div>
                    <div>
                      <div className="flex gap-2 items-center flex-wrap">
                        <h4 className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">{plan.title}</h4>
                        <span className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold">{plan.duration}</span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{plan.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Emergency Status Gauge */}
          <div className="space-y-6">
            <div className={`p-6 rounded-2xl border transition-all sticky top-24 text-center
              ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100'}`}>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Survival Feasibility</span>
              <h3 className="font-sans font-bold text-sm text-zinc-800 dark:text-zinc-200 mt-1 mb-6 truncate">{rescuePlan?.taskName}</h3>

              {/* Radial Score Gauge */}
              <div className="relative w-32 h-32 mx-auto flex items-center justify-center mb-6">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    className="stroke-zinc-100 dark:stroke-zinc-800"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    className="stroke-amber-500 transition-all duration-500"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="font-mono font-bold text-2xl text-amber-500 block leading-none">{score}%</span>
                  <span className="text-[9px] text-zinc-400 uppercase tracking-widest block mt-1">Confidence</span>
                </div>
              </div>

              <div className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed border-b border-zinc-100 dark:border-zinc-800/60 pb-5 mb-5">
                {score >= 80 
                  ? "Highly feasible. By adhering strictly to the triage guidelines above, you have a solid probability of submission before deadline." 
                  : "Tight margins. Minimize all cognitive fatigue, skip peripheral concepts completely, and execute steps immediately."}
              </div>

              <div className="flex gap-2.5 items-center justify-start text-left p-3.5 bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-100 dark:border-zinc-800/40 rounded-xl">
                <MomentumGuide status="speaking" size="sm" />
                <div>
                  <span className="font-bold text-[11px] text-zinc-700 dark:text-zinc-200 block">Momentum Guide Alert</span>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">Let's execute this step-by-step. You've got this!</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
