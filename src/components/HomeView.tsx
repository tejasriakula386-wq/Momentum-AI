import { Task } from '../types';
import { Calendar, CheckSquare, BrainCircuit, ShieldAlert, Sparkles, PlusCircle, ArrowRight, BookOpen, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface HomeViewProps {
  tasks: Task[];
  theme: 'light' | 'dark' | 'read';
  onCompleteTask: (id: string) => void;
  onNavigate: (screen: 'home' | 'tasks' | 'study' | 'notes' | 'rescue' | 'profile') => void;
  onAddTaskClick: () => void;
  profileName: string;
  onUpdateTasks: (updatedTasks: Task[]) => void;
}

export default function HomeView({ tasks, theme, onCompleteTask, onNavigate, onAddTaskClick, profileName, onUpdateTasks }: HomeViewProps) {
  const completedTasks = tasks.filter(t => t.completed);
  const completionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

  // Filter tasks due soon or today
  const pendingTasks = tasks.filter(t => !t.completed);
  const todayTasks = pendingTasks.slice(0, 2);
  const urgentTasks = pendingTasks.filter(t => t.priority === 'high').slice(0, 2);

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

  // Time-based greeting
  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good morning';
    if (hours < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  const colors = {
    light: {
      stroke: '#6366f1', // indigo-500
      grid: '#f3f4f6', // gray-100
      text: '#9ca3af' // gray-400
    },
    dark: {
      stroke: '#818cf8', // indigo-400
      grid: '#27272a', // zinc-800
      text: '#71717a' // zinc-500
    },
    read: {
      stroke: '#b45309', // amber-700
      grid: '#f5e8c7', // warm amber grid
      text: '#b45309' // amber-700
    }
  }[theme] || {
    stroke: '#6366f1',
    grid: '#f3f4f6',
    text: '#9ca3af'
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className={`p-2.5 rounded-xl border text-xs shadow-md font-sans font-medium
          ${isDark 
            ? 'bg-zinc-950 border-zinc-800 text-zinc-100' 
            : isRead
              ? 'bg-[#FAF3E3] border-[#E2D6BB] text-[#3E2A12]'
              : 'bg-white border-zinc-200 text-zinc-950'}`}>
          <p className="text-[10px] text-zinc-400 font-semibold mb-0.5">Pacing</p>
          <p className="text-brand-500 font-bold">{`${payload[0].value}% Complete`}</p>
        </div>
      );
    }
    return null;
  };

  const getLast7DaysData = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const result = [];
    const today = new Date();
    
    // Seeded completion rates for previous 6 days to show realistic dynamic progression
    const baselines = [45, 60, 55, 75, 70, 85];
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dayName = days[d.getDay()];
      
      let rate = 0;
      if (i === 0) {
        rate = completionRate;
      } else {
        rate = Math.min(100, Math.max(0, baselines[6 - i] + (tasks.length % 5) * 3));
      }
      
      result.push({
        day: dayName,
        rate: rate,
      });
    }
    return result;
  };

  const chartData = getLast7DaysData();

  const glassCardClasses = isDark 
    ? 'backdrop-blur-md bg-zinc-900/40 border border-zinc-800/80 shadow-2xl shadow-black/20 rounded-3xl transition-all duration-300 hover:shadow-indigo-500/5 hover:-translate-y-0.5 hover:border-zinc-700/80' 
    : isRead
      ? 'backdrop-blur-md bg-[#FAF3E3]/80 border border-[#E2D6BB]/60 shadow-xl shadow-[#3E2A12]/5 rounded-3xl transition-all duration-300 hover:-translate-y-0.5'
      : 'backdrop-blur-md bg-white/75 border border-white/50 shadow-xl shadow-indigo-150/10 rounded-3xl transition-all duration-300 hover:shadow-indigo-150/20 hover:-translate-y-0.5';

  const primaryBtnClasses = 'relative overflow-hidden bg-gradient-to-r from-brand-500 to-indigo-600 hover:from-brand-600 hover:to-indigo-700 text-white shadow-md shadow-brand-500/20 px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-300 hover:shadow-lg hover:shadow-brand-500/30 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2';

  const secondaryBtnClasses = isDark
    ? 'px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wide border border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:bg-zinc-800/80 hover:text-white transition-all duration-300 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2'
    : isRead
      ? 'px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wide border border-[#E2D6BB]/80 bg-[#FAF3E3]/60 text-[#3E2A12] hover:bg-[#FAF3E3]/90 transition-all duration-300 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2'
      : 'px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wide border border-zinc-200/80 bg-white/60 text-zinc-600 hover:bg-zinc-50/80 hover:text-zinc-900 transition-all duration-300 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2';

  // SVG parameters for radial progress
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (completionRate / 100) * circumference;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className={`relative overflow-hidden rounded-3xl p-8 md:p-10 border transition-all duration-500
        ${isDark 
          ? 'bg-gradient-to-br from-brand-600/15 via-indigo-600/10 to-transparent border-zinc-800/80 shadow-2xl shadow-zinc-950/20' 
          : isRead 
            ? 'bg-gradient-to-br from-[#FAF3E3] to-[#FAF3E3]/50 border-[#E2D6BB]/60 shadow-xl shadow-[#3E2A12]/3' 
            : 'bg-gradient-to-br from-brand-50/70 via-indigo-50/40 to-transparent border-white shadow-xl shadow-indigo-150/10'}`}>
        
        {/* Background gradient glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl -z-10" />
        
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-500 flex items-center gap-1.5 mb-3.5">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            Momentum AI Companion
          </span>
          <h2 className={`font-sans font-bold text-3xl md:text-4xl tracking-tight mb-4 leading-tight
            ${isDark ? 'text-zinc-50' : 'text-indigo-950'}`}>
            {getGreeting()}, {profileName}.
          </h2>
          <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
            {tasks.length === 0 
              ? "Your task board is completely clear. Ready to plan your day? Let's formulate some targets." 
              : completionRate === 100 
                ? "Phenomenal! You've accomplished all outstanding tasks. Keep this momentum."
                : `You have ${pendingTasks.length} pending academic objectives. Take a calm approach and tackle them sequentially.`}
          </p>

          <div className="flex flex-wrap gap-3 mt-8">
            <button
              onClick={onAddTaskClick}
              className={primaryBtnClasses}
            >
              <PlusCircle className="w-4 h-4" />
              Add Target
            </button>
            <button
              onClick={() => onNavigate('rescue')}
              className={secondaryBtnClasses}
            >
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              Rescue Mode
            </button>
          </div>
        </div>
      </div>

      {/* Overview Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Progress Summary Pie Chart (Custom SVG radial bar) */}
        <div className={`${glassCardClasses} p-6 flex flex-col justify-between`}>
          <div>
            <h3 className="font-semibold text-xs uppercase tracking-wider text-zinc-400 mb-4">Pacing Summary</h3>
            <div className="flex items-center gap-6">
              {/* Custom SVG Pie Chart */}
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    className="stroke-zinc-100 dark:stroke-zinc-800"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    className="stroke-brand-500 transition-all duration-500"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute font-sans font-bold text-lg text-brand-500">
                  {completionRate}%
                </div>
              </div>

              <div>
                <div className="text-2xl font-bold tracking-tight text-indigo-500">{completedTasks.length}/{tasks.length}</div>
                <div className="text-xs text-zinc-400">Tasks Completed</div>
                <div className="text-xs text-zinc-400 mt-2">
                  {tasks.length > 0 
                    ? `Steady pacing. ${pendingTasks.length} milestones remaining.`
                    : "Plan targets to trace progress."}
                </div>
              </div>
            </div>
          </div>
          
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/60 mt-4 flex justify-between items-center text-xs">
            <span className="text-zinc-400">Weekly Pace</span>
            <span className="font-semibold text-emerald-500">+12% target efficiency</span>
          </div>
        </div>

        {/* Continue Study Card */}
        <div className={`${glassCardClasses} p-6 flex flex-col justify-between`}>
          <div>
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">AI Study Desk</span>
            <h4 className="font-semibold text-base mt-2 mb-1">Interactive Mentoring</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Ask your AI Mentor complex syllabus queries, request a study roadmap, or try custom quiz questions.
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/60">
            <button
              onClick={() => onNavigate('study')}
              className="text-xs font-semibold text-brand-500 flex items-center gap-1.5 cursor-pointer hover:text-brand-600 transition-colors"
            >
              Continue Study Session
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Help Card */}
        <div className={`${glassCardClasses} p-6 flex flex-col justify-between`}>
          <div>
            <span className="text-xs font-semibold text-amber-500 uppercase tracking-wider">Triage & Rescue</span>
            <h4 className="font-semibold text-base mt-2 mb-1">Deadline Rescue Mode</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Facing an emergency tomorrow? Get a highly efficient triage plan explaining what to cover and what to safely skip.
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/60">
            <button
              onClick={() => onNavigate('rescue')}
              className="text-xs font-semibold text-amber-500 flex items-center gap-1.5 cursor-pointer hover:text-amber-600 transition-colors"
            >
              Open Rescue Triage
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* 7-Day Completion Rates Section */}
      <div className={`${glassCardClasses} p-6`}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <span className="text-xs font-semibold text-brand-500 uppercase tracking-wider flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 animate-pulse" />
              Dynamic Pacing
            </span>
            <h3 className={`font-sans font-bold text-lg tracking-tight mt-1
              ${isDark ? 'text-zinc-50' : 'text-indigo-950'}`}>
              7-Day Task Completion Rate
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Consistent focus is key. Today's rate is at {completionRate}%.
            </p>
          </div>
          <div className="text-right">
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold
              ${completionRate >= 80 
                ? 'bg-emerald-500/10 text-emerald-500' 
                : completionRate >= 50 
                  ? 'bg-amber-500/10 text-amber-500' 
                  : 'bg-brand-500/10 text-brand-500'}`}>
              {completionRate >= 80 ? 'Optimal' : completionRate >= 50 ? 'Steady' : 'Building'}
            </span>
          </div>
        </div>

        <div className="h-52 w-full mt-2 font-sans text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.stroke} stopOpacity={isDark ? 0.2 : 0.3}/>
                  <stop offset="95%" stopColor={colors.stroke} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
              <XAxis 
                dataKey="day" 
                stroke={colors.text} 
                fontSize={11} 
                tickLine={false} 
                axisLine={false}
              />
              <YAxis 
                stroke={colors.text} 
                fontSize={11} 
                tickLine={false} 
                axisLine={false} 
                domain={[0, 100]}
                tickFormatter={(val) => `${val}%`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="rate" 
                stroke={colors.stroke} 
                strokeWidth={2.5}
                fillOpacity={1} 
                fill="url(#colorRate)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Double Column Task & Deadline Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Column A: Today's Focus List */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-sans font-semibold text-base tracking-tight flex items-center gap-2">
              <CheckSquare className="w-4.5 h-4.5 text-indigo-500" />
              Focusing Today
            </h3>
            <button 
              onClick={() => onNavigate('tasks')}
              className="text-xs text-zinc-400 hover:text-brand-500 cursor-pointer transition-colors"
            >
              View all tasks
            </button>
          </div>

          <div className="space-y-3">
            {todayTasks.length === 0 ? (
              <div className={`p-6 rounded-2xl border text-center text-xs text-zinc-400 backdrop-blur-sm
                ${isDark ? 'bg-zinc-900/20 border-zinc-800/80' : 'bg-white/40 border-zinc-100'}`}>
                No active tasks listed for today. Add one to anchor focus!
              </div>
            ) : (
              todayTasks.map(task => (
                <div
                  key={task.id}
                  className={`p-4 rounded-2xl border flex flex-col gap-3 transition-all duration-300 backdrop-blur-sm
                    ${isDark 
                      ? 'bg-zinc-900/30 border-zinc-850 hover:border-zinc-700/60 shadow-lg shadow-black/10' 
                      : 'bg-white/70 border-white/50 shadow-sm shadow-zinc-100/10 hover:shadow-md'}`}
                >
                  <div className="flex justify-between items-center w-full">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => onCompleteTask(task.id)}
                        className="w-4.5 h-4.5 text-brand-500 border-zinc-300 rounded focus:ring-brand-500 cursor-pointer accent-brand-500"
                      />
                      <div>
                        <h4 className={`text-sm font-medium transition-all ${task.completed ? 'line-through text-zinc-400' : isDark ? 'text-zinc-100' : 'text-zinc-800'}`}>
                          {task.title}
                        </h4>
                        <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">{task.category}</span>
                      </div>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider
                      ${task.priority === 'high' 
                        ? 'bg-red-500/10 text-red-500 dark:text-red-400' 
                        : task.priority === 'medium' 
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' 
                          : 'bg-zinc-500/10 text-zinc-500 dark:text-zinc-400'}`}>
                      {task.priority}
                    </span>
                  </div>

                  {/* Dynamic interactive progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] font-semibold text-zinc-400 dark:text-zinc-500">
                      <span>Task Progress</span>
                      <span className="text-brand-500 font-bold">{task.progress}%</span>
                    </div>
                    <div className="relative h-1.5 w-full bg-zinc-100 dark:bg-zinc-800/60 rounded-full overflow-hidden">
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
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column B: High Priority Deadlines */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-sans font-semibold text-base tracking-tight flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-indigo-500" />
              Urgent Academic Milestones
            </h3>
            <button 
              onClick={() => onNavigate('tasks')}
              className="text-xs text-zinc-400 hover:text-brand-500 cursor-pointer transition-colors"
            >
              See schedule
            </button>
          </div>

          <div className="space-y-3">
            {urgentTasks.length === 0 ? (
              <div className={`p-6 rounded-2xl border text-center text-xs text-zinc-400 backdrop-blur-sm
                ${isDark ? 'bg-zinc-900/20 border-zinc-800/80' : 'bg-white/40 border-zinc-100'}`}>
                Zero high-priority deadlines. You are ahead of schedule!
              </div>
            ) : (
              urgentTasks.map(task => (
                <div
                  key={task.id}
                  className={`p-4 rounded-2xl border flex flex-col gap-3 transition-all duration-300 backdrop-blur-sm
                    ${isDark 
                      ? 'bg-zinc-900/30 border-zinc-850 hover:border-zinc-700/60 shadow-lg shadow-black/10' 
                      : 'bg-white/70 border-white/50 shadow-sm shadow-zinc-100/10 hover:shadow-md'}`}
                >
                  <div className="flex justify-between items-center w-full">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-500 shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className={`text-sm font-medium ${isDark ? 'text-zinc-100' : 'text-zinc-800'}`}>{task.title}</h4>
                        <div className="flex gap-2 items-center text-xs text-zinc-400 mt-0.5">
                          <span>Due: {task.deadline}</span>
                          <span>•</span>
                          <span>{task.estimatedHours} hrs est.</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onNavigate('rescue')}
                      className="px-3 py-1.5 text-[10px] font-bold text-amber-500 bg-amber-500/10 hover:bg-amber-500/20 rounded-lg cursor-pointer transition-all"
                    >
                      Rescue Triage
                    </button>
                  </div>

                  {/* Dynamic interactive progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px] font-semibold text-zinc-400 dark:text-zinc-500">
                      <span>Milestone Progress</span>
                      <span className="text-brand-500 font-bold">{task.progress}%</span>
                    </div>
                    <div className="relative h-1.5 w-full bg-zinc-100 dark:bg-zinc-800/60 rounded-full overflow-hidden">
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
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
