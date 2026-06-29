import { useState, useEffect, useRef, ChangeEvent, FormEvent } from 'react';
import { AppTheme, Task, Badge, UserProfile } from '../types';
import { Sun, Moon, BookOpen, Settings, BarChart2, Star, Check, Award, LogOut, LogIn, Edit2, Camera, Share2, Sparkles, Flame, CheckCircle, Zap, ShieldCheck, Timer } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProfileViewProps {
  theme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
  tasks: Task[];
  profile: UserProfile;
  onProfileChange: (profile: UserProfile) => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
}

export default function ProfileView({ 
  theme, 
  onThemeChange, 
  tasks,
  profile,
  onProfileChange,
  onLogout,
  onDeleteAccount
}: ProfileViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedEmail, setEditedEmail] = useState('');

  // File upload ref for profile picture
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Interactive Badges (Feature 2)
  const [badges, setBadges] = useState<Badge[]>([
    {
      id: 'badge-1',
      title: 'Focused Mind',
      description: 'Acquire a 3-day consistency streak.',
      iconName: 'brain',
      unlocked: true,
      unlockedAt: '2026-06-25',
      progress: 100,
      target: '3 Days'
    },
    {
      id: 'badge-2',
      title: 'Deep Learner',
      description: 'Log 7 continuous hours of study.',
      iconName: 'book',
      unlocked: true,
      unlockedAt: '2026-06-27',
      progress: 100,
      target: '7 Hours'
    },
    {
      id: 'badge-3',
      title: 'Deadline Hero',
      description: 'Resolve high-priority task with hours to spare.',
      iconName: 'zap',
      unlocked: true,
      unlockedAt: '2026-06-28',
      progress: 100,
      target: '1 Urgent'
    },
    {
      id: 'badge-4',
      title: 'Consistency Star',
      description: 'Complete 7 pending objectives on time.',
      iconName: 'star',
      unlocked: true,
      unlockedAt: '2026-06-29',
      progress: 100,
      target: '7 Tasks'
    },
    {
      id: 'badge-5',
      title: 'Momentum Master',
      description: 'Acquire a 30-day consistency streak.',
      iconName: 'award',
      unlocked: false,
      progress: 16, // 5 / 30 days
      target: '30 Days'
    }
  ]);

  // Selected chart type: Line vs Pie chart only (Feature 7)
  const [chartType, setChartType] = useState<'line' | 'pie'>('line');

  // Sharing states
  const [shareModalContent, setShareModalContent] = useState<{ title: string; desc: string; type: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Focus Mode seconds state
  const [focusSeconds, setFocusSeconds] = useState(() => {
    try {
      const saved = localStorage.getItem('momentum-focus-seconds');
      return saved ? parseInt(saved) : 7500; // 125 minutes default seed
    } catch {
      return 7500;
    }
  });

  useEffect(() => {
    // Sync initial state if localStorage hasn't been set yet
    try {
      if (!localStorage.getItem('momentum-focus-seconds')) {
        localStorage.setItem('momentum-focus-seconds', '7500');
      }
    } catch {}
  }, []);

  // Sync state periodically in case focus session is running in background
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const saved = localStorage.getItem('momentum-focus-seconds');
        if (saved) {
          setFocusSeconds(parseInt(saved));
        }
      } catch {}
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const focusMinutes = Math.floor(focusSeconds / 60);
  const focusHours = Math.floor(focusMinutes / 60);
  const focusMinsRemaining = focusMinutes % 60;

  // Calculate statistics
  const completedCount = tasks.filter(t => t.completed).length;
  const pendingCount = tasks.filter(t => !t.completed).length;

  const weeklyStudyHours = [
    { day: 'Mon', hours: 2.5 },
    { day: 'Tue', hours: 4.0 },
    { day: 'Wed', hours: 3.2 },
    { day: 'Thu', hours: 1.5 },
    { day: 'Fri', hours: 5.0 },
    { day: 'Sat', hours: 2.0 },
    { day: 'Sun', hours: 3.5 }
  ];

  const maxHours = Math.max(...weeklyStudyHours.map(d => d.hours));
  const totalWeeklyHours = weeklyStudyHours.reduce((sum, d) => sum + d.hours, 0);

  useEffect(() => {
    const totalFocusHours = focusMinutes / 60;
    const streak = profile.streakDays;

    setBadges([
      {
        id: 'badge-1',
        title: 'Focused Mind',
        description: 'Acquire a 3-day consistency streak.',
        iconName: 'brain',
        unlocked: streak >= 3,
        unlockedAt: streak >= 3 ? '2026-06-25' : undefined,
        progress: Math.min(100, Math.round((streak / 3) * 100)),
        target: '3 Days'
      },
      {
        id: 'badge-2',
        title: 'Deep Learner',
        description: 'Log 7 hours of focus session.',
        iconName: 'book',
        unlocked: totalFocusHours >= 7,
        unlockedAt: totalFocusHours >= 7 ? '2026-06-27' : undefined,
        progress: Math.min(100, Math.round((totalFocusHours / 7) * 100)),
        target: '7 Hours'
      },
      {
        id: 'badge-3',
        title: 'Deadline Hero',
        description: 'Resolve high-priority task with hours to spare.',
        iconName: 'zap',
        unlocked: completedCount >= 1,
        unlockedAt: completedCount >= 1 ? '2026-06-28' : undefined,
        progress: completedCount >= 1 ? 100 : 0,
        target: '1 Urgent'
      },
      {
        id: 'badge-4',
        title: 'Consistency Star',
        description: 'Complete 7 pending objectives on time.',
        iconName: 'star',
        unlocked: completedCount >= 7,
        unlockedAt: completedCount >= 7 ? '2026-06-29' : undefined,
        progress: Math.min(100, Math.round((completedCount / 7) * 100)),
        target: '7 Tasks'
      },
      {
        id: 'badge-5',
        title: 'Momentum Master',
        description: 'Acquire a 30-day consistency streak.',
        iconName: 'award',
        unlocked: streak >= 30,
        unlockedAt: streak >= 30 ? '2026-06-30' : undefined,
        progress: Math.min(100, Math.round((streak / 30) * 100)),
        target: '30 Days'
      }
    ]);
  }, [tasks, profile.streakDays, focusMinutes, completedCount]);

  // Auth simulators
  const handleEditSave = () => {
    onProfileChange({
      ...profile,
      name: editedName.trim() || profile.name,
      email: editedEmail.trim() || profile.email
    });
    setIsEditing(false);
  };

  // Image Upload handler
  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onProfileChange({
          ...profile,
          avatarUrl: reader.result as string
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerUploadClick = () => {
    fileInputRef.current?.click();
  };

  // Trigger Badge Sharing
  const handleShareBadge = (badge: Badge) => {
    setShareModalContent({
      title: `Unlocked Achievement: ${badge.title}!`,
      desc: `I successfully unlocked the ${badge.title} badge on Momentum AI by achieving: ${badge.target}. Join me to beat academic deadlines together!`,
      type: 'Badge'
    });
  };

  const handleShareStats = () => {
    setShareModalContent({
      title: "My Academic Momentum Progress",
      desc: `I have completed ${completedCount} objectives, logged ${totalWeeklyHours} study hours, and maintained a ${profile.streakDays}-day streak on Momentum AI.`,
      type: 'Progress'
    });
  };

  const copyShareText = () => {
    if (!shareModalContent) return;
    navigator.clipboard.writeText(`${shareModalContent.title}\n\n${shareModalContent.desc}\n\nJoin at: ${window.location.origin}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  // SVG parameters for PIE CHART
  const totalPieHours = weeklyStudyHours.reduce((sum, d) => sum + d.hours, 0);
  let accumulatedAngle = 0;

  return (
    <div className="space-y-8 max-w-4xl mx-auto font-sans">
      
      {/* PROFILE DASHBOARD */}
      <div className="space-y-8">
        
        {/* Dynamic Google Header / Settings Toolbar */}
        <div className="flex justify-between items-center gap-4 border-b border-zinc-100 dark:border-zinc-800/80 pb-3 flex-wrap">
          <div>
            <h2 className="font-sans font-bold text-xl tracking-tight">Student Account Panel</h2>
            {profile.role && (
              <p className="text-xs text-zinc-400 mt-0.5">
                Role: <span className="font-semibold text-brand-500">{profile.role}</span>
                {profile.currentField && <> • Field: <span className="font-semibold text-indigo-500">{profile.currentField}</span></>}
              </p>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={onLogout}
              className="text-xs font-semibold text-rose-500 hover:text-rose-600 flex items-center gap-1.5 cursor-pointer bg-rose-500/5 px-3 py-1.5 rounded-xl border border-rose-500/10"
            >
              <LogOut className="w-3.5 h-3.5 animate-pulse" />
              Sign Out
            </button>
            
            <button
              onClick={() => {
                if (window.confirm("Are you absolutely sure you want to delete your account? This will clear all your session statistics permanent.")) {
                  onDeleteAccount();
                }
              }}
              className="text-xs font-semibold text-zinc-400 hover:text-rose-600 hover:border-rose-500/30 flex items-center gap-1.5 cursor-pointer bg-zinc-500/5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 transition-colors"
            >
              Delete Account
            </button>
          </div>
        </div>

          {/* Edit Profile banner with photo upload */}
          <div className={`p-8 rounded-3xl border transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden
            ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100 shadow-sm shadow-zinc-100/5'}`}>
            
            <div className="flex gap-5 items-center flex-wrap">
              {/* Profile Photo Avatar Frame */}
              <div className="relative group cursor-pointer" onClick={triggerUploadClick}>
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-full object-cover border border-zinc-200 dark:border-zinc-800"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white font-bold text-xl uppercase shadow-md">
                    {profile.name.slice(0, 1)}
                  </div>
                )}
                {/* Camera hover trigger */}
                <div className="absolute inset-0 bg-black/45 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="w-4 h-4" />
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              <div>
                {isEditing ? (
                  <div className="space-y-2 mt-1">
                    <input
                      type="text"
                      value={editedName}
                      onChange={(e) => setEditedName(e.target.value)}
                      className={`px-2.5 py-1 rounded-lg border text-xs outline-none focus:border-brand-500
                        ${isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-zinc-50 border-zinc-200 text-zinc-800'}`}
                    />
                    <input
                      type="email"
                      value={editedEmail}
                      onChange={(e) => setEditedEmail(e.target.value)}
                      className={`px-2.5 py-1 rounded-lg border text-xs block outline-none focus:border-brand-500
                        ${isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-zinc-50 border-zinc-200 text-zinc-800'}`}
                    />
                  </div>
                ) : (
                  <>
                    <h3 className="font-bold text-lg leading-none text-zinc-800 dark:text-zinc-100 flex items-center gap-1.5">
                      {profile.name}
                      <Flame className="w-4 h-4 text-orange-500 animate-pulse fill-orange-500" />
                    </h3>
                    <span className="text-xs text-zinc-400 block mt-1">{profile.email}</span>
                  </>
                )}

                <div className="flex gap-2 items-center mt-3.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    Top Finisher Badge
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 text-[10px] font-semibold flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" />
                    {profile.streakDays} Day Study Streak
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2.5 shrink-0 self-end md:self-center">
              {isEditing ? (
                <>
                  <button
                    onClick={handleEditSave}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all"
                  >
                    Save Changes
                  </button>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 bg-zinc-500/10 hover:bg-zinc-500/20 text-zinc-400 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    setEditedName(profile.name);
                    setEditedEmail(profile.email);
                    setIsEditing(true);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all
                    ${isDark 
                      ? 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800' 
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'}`}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Student Profile
                </button>
              )}
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Preferences Sliders Card */}
            <div className="space-y-6">
              
              {/* Accumulated Focus Mode Summary Section */}
              <div className={`p-6 rounded-2xl border transition-all relative overflow-hidden
                ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100 shadow-sm shadow-zinc-100/10'}`}>
                
                {/* Ambient background accent */}
                <div className="absolute -right-10 -top-10 w-32 h-32 bg-brand-500/10 rounded-full blur-2xl pointer-events-none" />
                
                <h4 className="font-semibold text-xs mb-4 flex items-center gap-1.5 text-zinc-400 uppercase tracking-wider relative z-10">
                  <Timer className="w-4 h-4 text-brand-500" />
                  Focus Time Accumulated
                </h4>

                <div className="flex items-center gap-5 relative z-10">
                  {/* Elegant Circular Counter Style */}
                  <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                    {/* Ring background */}
                    <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="transparent"
                        className="stroke-zinc-100 dark:stroke-zinc-850"
                        strokeWidth="8"
                      />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="transparent"
                        className="stroke-brand-500"
                        strokeWidth="8"
                        strokeDasharray="251.2"
                        initial={{ strokeDashoffset: 251.2 }}
                        animate={{ strokeDashoffset: 251.2 - (251.2 * Math.min(focusMinutes, 200)) / 200 }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                        strokeLinecap="round"
                      />
                    </svg>

                    {/* Timer icon overlay with active pulse */}
                    <div className="flex flex-col items-center justify-center text-center">
                      <Zap className="w-4 h-4 text-amber-500 animate-pulse" />
                    </div>
                  </div>

                  {/* Elegant Counter Info */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-brand-500 block">
                      Total Focus Locked
                    </span>
                    
                    {/* Beautiful counter numbers */}
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-sans font-extrabold text-2xl tracking-tight text-zinc-800 dark:text-zinc-100">
                        {focusHours > 0 ? `${focusHours}h ` : ''}{focusMinsRemaining}m
                      </span>
                      <span className="text-xs text-zinc-400 font-medium">accumulated</span>
                    </div>

                    <p className="text-[11px] text-zinc-400 dark:text-zinc-500 leading-normal font-medium">
                      You have logged <span className="text-indigo-500 font-bold">{Math.floor(focusMinutes / 25)} intervals</span>. Your cognitive concentration streak is <span className="text-emerald-500 font-bold">highly consistent</span>.
                    </p>
                  </div>
                </div>

                {/* Micro interactive indicator / shortcut to launcher */}
                <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1 text-zinc-400">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Consistency Multiplier active</span>
                  </div>
                  
                  <span className="text-brand-500 font-semibold hover:underline cursor-pointer flex items-center gap-0.5" onClick={() => {
                    const btn = document.getElementById('focus-mode-launcher');
                    if (btn) {
                      btn.click();
                    } else {
                      alert('To start a new focus session, use the floating Focus Session launcher at the bottom-right corner of the window.');
                    }
                  }}>
                    Start Focus Now →
                  </span>
                </div>

              </div>

              <div className={`p-6 rounded-2xl border transition-all
                ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100 shadow-sm shadow-zinc-100/10'}`}>
                <h4 className="font-semibold text-sm mb-4 flex items-center gap-1.5 text-zinc-400 uppercase tracking-wider">
                  <Settings className="w-4 h-4 text-zinc-400" />
                  Study Environments & Themes
                </h4>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => onThemeChange('light')}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all
                      ${theme === 'light'
                        ? 'border-brand-500 bg-brand-50/10 text-brand-600'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-300'}`}
                  >
                    <Sun className="w-4 h-4 text-amber-500" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Light</span>
                  </button>

                  <button
                    onClick={() => onThemeChange('dark')}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all
                      ${theme === 'dark'
                        ? 'border-brand-500 bg-brand-500/10 text-brand-400'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-300'}`}
                  >
                    <Moon className="w-4 h-4 text-indigo-400" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Dark</span>
                  </button>

                  <button
                    onClick={() => onThemeChange('read')}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer transition-all
                      ${theme === 'read'
                        ? 'border-[#8F6C40] bg-[#FAF3E3] text-[#8F6C40]'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-300'}`}
                  >
                    <BookOpen className="w-4 h-4 text-amber-700" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Read</span>
                  </button>
                </div>
              </div>

              {/* Study target focus configurations */}
              <div className={`p-6 rounded-2xl border transition-all text-xs space-y-4
                ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100 shadow-sm shadow-zinc-100/10'}`}>
                <h4 className="font-semibold text-sm flex items-center gap-1.5 text-zinc-400 uppercase tracking-wider">
                  <Star className="w-4 h-4 text-zinc-400" />
                  Syllabus Study Preferences
                </h4>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span>Daily Pacing Goal</span>
                    <span className="font-semibold text-brand-500">{profile.dailyGoalHours} hours</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={profile.dailyGoalHours}
                    onChange={(e) => onProfileChange({ ...profile, dailyGoalHours: parseInt(e.target.value) })}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span>Standard Focus Timer</span>
                    <span className="font-semibold text-brand-500">{profile.focusTimerMinutes} minutes</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="60"
                    step="5"
                    value={profile.focusTimerMinutes}
                    onChange={(e) => onProfileChange({ ...profile, focusTimerMinutes: parseInt(e.target.value) })}
                    className="w-full accent-brand-500 cursor-pointer"
                  />
                </div>
              </div>

            </div>

            {/* Custom SVG LINE vs PIE Progress Visualization Chart ONLY (Feature 7) */}
            <div className={`p-6 rounded-2xl border transition-all flex flex-col justify-between
              ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100 shadow-sm shadow-zinc-100/10'}`}>
              <div>
                
                <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                  <h4 className="font-semibold text-xs text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <BarChart2 className="w-4 h-4" />
                    Course Study Distribution
                  </h4>

                  {/* Switch only between Line Chart vs Pie Chart */}
                  <div className="flex bg-zinc-500/5 p-0.5 rounded-lg border border-zinc-100 dark:border-zinc-800/40">
                    <button
                      onClick={() => setChartType('line')}
                      className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer transition-all
                        ${chartType === 'line' ? 'bg-brand-500 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
                    >
                      Line Chart
                    </button>
                    <button
                      onClick={() => setChartType('pie')}
                      className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer transition-all
                        ${chartType === 'pie' ? 'bg-brand-500 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
                    >
                      Pie Chart
                    </button>
                  </div>
                </div>

                {/* Switch Render */}
                {chartType === 'line' ? (
                  /* Premium Custom SVG Line Chart */
                  <div className="h-44 pt-4 relative">
                    <svg className="w-full h-full overflow-visible" viewBox="0 0 350 140">
                      {/* Grid lines */}
                      <line x1="20" y1="20" x2="340" y2="20" stroke="#888" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.15" />
                      <line x1="20" y1="60" x2="340" y2="60" stroke="#888" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.15" />
                      <line x1="20" y1="100" x2="340" y2="100" stroke="#888" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.15" />
                      
                      {/* Baseline */}
                      <line x1="20" y1="120" x2="340" y2="120" stroke="#888" strokeWidth="1" opacity="0.25" />

                      {/* Coordinates path */}
                      {/* Mon: 2.5h (y=120-2.5*20 = 70), Tue: 4h (y=40), Wed: 3.2h (y=56), Thu: 1.5h (y=90), Fri: 5h (y=20), Sat: 2h (y=80), Sun: 3.5h (y=50) */}
                      {/* x steps: Mon=30, Tue=80, Wed=130, Thu=180, Fri=230, Sat=280, Sun=330 */}
                      <path
                        d="M 30 80 Q 80 40 130 56 T 230 20 Q 280 80 330 50"
                        fill="none"
                        stroke="#8B5CF6"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />

                      {/* Line Dots */}
                      <circle cx="30" cy="80" r="5" fill="#8B5CF6" className="cursor-pointer hover:r-7 transition-all" />
                      <circle cx="80" cy="40" r="5" fill="#8B5CF6" className="cursor-pointer hover:r-7 transition-all" />
                      <circle cx="130" cy="56" r="5" fill="#8B5CF6" className="cursor-pointer hover:r-7 transition-all" />
                      <circle cx="180" cy="90" r="5" fill="#8B5CF6" className="cursor-pointer hover:r-7 transition-all" />
                      <circle cx="230" cy="20" r="5" fill="#8B5CF6" className="cursor-pointer hover:r-7 transition-all" />
                      <circle cx="280" cy="80" r="5" fill="#8B5CF6" className="cursor-pointer hover:r-7 transition-all" />
                      <circle cx="330" cy="50" r="5" fill="#8B5CF6" className="cursor-pointer hover:r-7 transition-all" />

                      {/* Day Labels */}
                      <text x="30" y="135" fill="#999" fontSize="10" textAnchor="middle">M</text>
                      <text x="80" y="135" fill="#999" fontSize="10" textAnchor="middle">T</text>
                      <text x="130" y="135" fill="#999" fontSize="10" textAnchor="middle">W</text>
                      <text x="180" y="135" fill="#999" fontSize="10" textAnchor="middle">T</text>
                      <text x="230" y="135" fill="#999" fontSize="10" textAnchor="middle">F</text>
                      <text x="280" y="135" fill="#999" fontSize="10" textAnchor="middle">S</text>
                      <text x="330" y="135" fill="#999" fontSize="10" textAnchor="middle">S</text>
                    </svg>
                  </div>
                ) : (
                  /* Premium Custom SVG Pie Chart */
                  <div className="h-44 pt-2 flex items-center justify-center gap-6">
                    <svg className="w-32 h-32 overflow-visible transform -rotate-90" viewBox="0 0 100 100">
                      {weeklyStudyHours.map((d, idx) => {
                        const sliceAngle = (d.hours / totalPieHours) * 360;
                        const x1 = 50 + 40 * Math.cos((accumulatedAngle * Math.PI) / 180);
                        const y1 = 50 + 40 * Math.sin((accumulatedAngle * Math.PI) / 180);
                        accumulatedAngle += sliceAngle;
                        const x2 = 50 + 40 * Math.cos((accumulatedAngle * Math.PI) / 180);
                        const y2 = 50 + 40 * Math.sin((accumulatedAngle * Math.PI) / 180);
                        const largeArc = sliceAngle > 180 ? 1 : 0;

                        // Give distinct nice violet/indigo shades to each day
                        const shades = [
                          '#6D28D9', // Mon
                          '#7C3AED', // Tue
                          '#8B5CF6', // Wed
                          '#A78BFA', // Thu
                          '#C4B5FD', // Fri
                          '#DDD6FE', // Sat
                          '#EDE9FE'  // Sun
                        ];

                        return (
                          <path
                            key={idx}
                            d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`}
                            fill={shades[idx]}
                            stroke={isDark ? '#18181b' : '#fff'}
                            strokeWidth="1.5"
                            className="cursor-pointer transition-transform hover:scale-105 duration-200"
                            title={`${d.day}: ${d.hours}h`}
                          />
                        );
                      })}
                    </svg>

                    {/* Small legend table */}
                    <div className="text-[10px] space-y-1 max-h-36 overflow-y-auto">
                      {weeklyStudyHours.map((d, idx) => {
                        const shades = ['#6D28D9', '#7C3AED', '#8B5CF6', '#A78BFA', '#C4B5FD', '#DDD6FE', '#EDE9FE'];
                        return (
                          <div key={idx} className="flex items-center gap-1.5 text-zinc-500">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: shades[idx] }} />
                            <span className="font-semibold">{d.day}:</span>
                            <span>{d.hours} Hours</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>

              {/* Progress and Sharing actions */}
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/60 flex justify-between items-center text-xs mt-4">
                <span className="text-zinc-400">Total Hours Logged</span>
                <button
                  onClick={handleShareStats}
                  className="px-2.5 py-1 rounded bg-indigo-50/25 dark:bg-zinc-800 border border-indigo-100/30 text-brand-600 dark:text-indigo-400 hover:opacity-80 text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-all"
                >
                  <Share2 className="w-3 h-3" />
                  Share Progress Card
                </button>
              </div>
            </div>

          </div>

          {/* 3. STREAKS & BADGES SYSTEM GALLERY (Feature 2) */}
          <div className={`p-8 rounded-3xl border transition-all
            ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100'}`}>
            
            <div className="flex justify-between items-center mb-6 flex-wrap gap-2">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Award className="w-5 h-5 text-indigo-500 animate-bounce" />
                  Badges & Achievements Gallery
                </h3>
                <p className="text-xs text-zinc-400 mt-1">Consistency milestones earned & outstanding challenges</p>
              </div>

              <div className="flex gap-2 items-center px-3 py-1.5 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/10 text-xs font-semibold">
                <Flame className="w-4 h-4 text-orange-500 fill-orange-500 animate-pulse" />
                Streak: {profile.streakDays} Days
              </div>
            </div>

            {/* Badge Cards grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              {badges.map(badge => (
                <div
                  key={badge.id}
                  className={`p-4 rounded-2xl border text-center relative flex flex-col justify-between h-48 transition-all
                    ${badge.unlocked 
                      ? isDark ? 'bg-indigo-950/15 border-brand-800/60' : 'bg-brand-50/15 border-brand-100'
                      : isDark ? 'bg-zinc-950/40 border-zinc-900 opacity-60' : 'bg-zinc-50/50 border-zinc-100 opacity-70'}`}
                >
                  <div className="space-y-2">
                    {/* Unlocked stamp badge indicator */}
                    {badge.unlocked && (
                      <span className="absolute top-2 right-2 bg-emerald-500 text-white rounded-full p-0.5" title="Unlocked">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}

                    {/* Badge Icon based on config */}
                    <div className={`w-11 h-11 rounded-full mx-auto flex items-center justify-center shadow-sm
                      ${badge.unlocked
                        ? 'bg-gradient-to-tr from-brand-600 to-indigo-500 text-white'
                        : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400'}`}>
                      {badge.iconName === 'brain' && <Flame className="w-5 h-5" />}
                      {badge.iconName === 'book' && <BookOpen className="w-5 h-5" />}
                      {badge.iconName === 'zap' && <Zap className="w-5 h-5" />}
                      {badge.iconName === 'star' && <Star className="w-5 h-5" />}
                      {badge.iconName === 'award' && <Award className="w-5 h-5" />}
                    </div>

                    <div>
                      <h4 className="font-bold text-xs truncate text-zinc-800 dark:text-zinc-100">{badge.title}</h4>
                      <p className="text-[10px] text-zinc-400 leading-normal mt-1 block">
                        {badge.description}
                      </p>
                    </div>
                  </div>

                  {/* Unlock details / progress bar */}
                  <div className="space-y-1.5 pt-2 border-t border-dashed border-zinc-200/50 dark:border-zinc-800/40">
                    <div className="flex justify-between items-center text-[9px] text-zinc-400">
                      <span>Progress:</span>
                      <span className="font-bold">{badge.progress}%</span>
                    </div>
                    <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-1 rounded-full overflow-hidden">
                      <div className="bg-brand-500 h-full" style={{ width: `${badge.progress}%` }} />
                    </div>

                    {badge.unlocked ? (
                      <button
                        onClick={() => handleShareBadge(badge)}
                        className="w-full py-1 rounded bg-brand-500 text-white text-[9px] font-bold cursor-pointer hover:bg-brand-600 transition-all flex items-center justify-center gap-1 mt-1"
                      >
                        <Share2 className="w-2.5 h-2.5" />
                        Share Badge
                      </button>
                    ) : (
                      <span className="text-[9px] text-zinc-400 block font-semibold uppercase tracking-wider mt-1">Locked</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Next reward alert */}
            <div className={`p-4 rounded-xl border flex gap-3 text-xs leading-relaxed mt-6
              ${isDark ? 'bg-zinc-950/40 border-zinc-900 text-zinc-400' : 'bg-zinc-50/50 border-zinc-200 text-zinc-500'}`}>
              <Sparkles className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-zinc-700 dark:text-zinc-300">Next Consistency Unlock</span>
                Reach <span className="font-semibold text-brand-500">6 Streak Days</span> to unlock premium theme modifications and complete the <span className="font-semibold text-indigo-500">Momentum Master</span> challenge progress further.
              </div>
            </div>

          </div>

          {/* 4. PROGRESS HISTORY LIST */}
          <div className={`p-6 rounded-2xl border transition-all text-xs space-y-4
            ${isDark ? 'bg-zinc-900/30 border-zinc-800' : 'bg-white border-zinc-100 shadow-sm shadow-zinc-100/10'}`}>
            <h4 className="font-semibold text-sm flex items-center gap-1.5 text-zinc-400 uppercase tracking-wider">
              <CheckCircle className="w-4 h-4 text-zinc-400" />
              Progress History Log
            </h4>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              <div className="flex justify-between items-center p-3 rounded-lg bg-zinc-500/5 border border-zinc-100/10">
                <div>
                  <span className="font-bold block text-zinc-800 dark:text-zinc-200">Memory Consolidation Note Analysis</span>
                  <span className="text-[10px] text-zinc-400">Processed through AI Study Desk</span>
                </div>
                <span className="font-semibold text-indigo-500">+30 xp</span>
              </div>

              <div className="flex justify-between items-center p-3 rounded-lg bg-zinc-500/5 border border-zinc-100/10">
                <div>
                  <span className="font-bold block text-zinc-800 dark:text-zinc-200">Pomodoro Focus Cycle (25m)</span>
                  <span className="text-[10px] text-zinc-400">Completed in Immunology Lecture 1 topic</span>
                </div>
                <span className="font-semibold text-brand-500">+150 xp</span>
              </div>

              <div className="flex justify-between items-center p-3 rounded-lg bg-zinc-500/5 border border-zinc-100/10">
                <div>
                  <span className="font-bold block text-zinc-800 dark:text-zinc-200">Linear Algebra Midterm Rescue Triage Plan</span>
                  <span className="text-[10px] text-zinc-400">Formulated strategic study checklist</span>
                </div>
                <span className="font-semibold text-amber-500">+50 xp</span>
              </div>
            </div>
          </div>

        </div>

      {/* 5. GORGEOUS SHARING DIALOG OVERLAY (Feature 5) */}
      <AnimatePresence>
        {shareModalContent && (
          <div className="fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`p-6 rounded-3xl border max-w-md w-full relative space-y-4
                ${isDark ? 'bg-zinc-900 border-zinc-800 text-zinc-200 shadow-xl' : 'bg-white border-zinc-200 text-zinc-800 shadow-2xl'}`}
            >
              <button
                onClick={() => {
                  setShareModalContent(null);
                  setCopied(false);
                }}
                className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-sm cursor-pointer font-bold"
              >
                ✕
              </button>

              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-zinc-800 text-brand-500 flex items-center justify-center mx-auto">
                  <Share2 className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-base tracking-tight">{shareModalContent.title}</h4>
                <p className="text-xs text-zinc-400 leading-normal">
                  Generate a simple invitation link or share achievement copy-text to send materials to friends and study together!
                </p>
              </div>

              {/* Text Area Card with achievement description */}
              <div className={`p-4 rounded-xl border text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 select-all
                ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                {shareModalContent.desc}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={copyShareText}
                  className="w-full py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-white" />
                      Copied Link!
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      Copy Shareable Card & Invite Link
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
