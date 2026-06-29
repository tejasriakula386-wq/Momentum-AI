import { useState, useEffect } from 'react';
import { Task, AppTheme, AppScreen, UserProfile } from './types';
import { Home, CheckSquare, BrainCircuit, FileText, ShieldAlert, User, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import HomeView from './components/HomeView';
import TasksView from './components/TasksView';
import StudyView from './components/StudyView';
import NotesView from './components/NotesView';
import RescueView from './components/RescueView';
import ProfileView from './components/ProfileView';
import FocusMode from './components/FocusMode';
import OnboardingFlow from './components/OnboardingFlow';
import NotificationSystem from './components/NotificationSystem';
import MomentumLogo from './components/MomentumLogo';
import { authService } from './lib/firebase';
import { 
  syncUserProfile, 
  saveUserProfile, 
  syncTasks, 
  saveTask, 
  deleteTaskFromDb 
} from './lib/db';

const getDemoDeadline = () => {
  const d = new Date(Date.now() + 29 * 60 * 1000); // 29 minutes from now
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}`
  };
};

const demo = getDemoDeadline();

const SEED_TASKS: Task[] = [
  {
    id: 'seed-demo',
    title: 'Review Organic Chemistry Nomenclature',
    deadline: demo.date,
    dueTime: demo.time,
    priority: 'high',
    category: 'Assignment',
    progress: 0,
    estimatedHours: 1,
    completed: false
  },
  {
    id: 'seed-1',
    title: 'Study Systems Memory Consolidation Theory',
    deadline: '2026-07-02',
    priority: 'high',
    category: 'Exam',
    progress: 0,
    estimatedHours: 4,
    completed: false
  },
  {
    id: 'seed-2',
    title: 'Immunity Lecture 1 Summary Review',
    deadline: '2026-07-04',
    priority: 'medium',
    category: 'Assignment',
    progress: 0,
    estimatedHours: 2,
    completed: false
  },
  {
    id: 'seed-3',
    title: 'Advanced Database Design Project Blueprint',
    deadline: '2026-07-10',
    priority: 'high',
    category: 'Project',
    progress: 0,
    estimatedHours: 12,
    completed: false
  }
];

export default function App() {
  const [theme, setTheme] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('momentum-theme');
    return (saved as AppTheme) || 'light';
  });

  const [screen, setScreen] = useState<AppScreen>('home');

  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('momentum-user');
    return saved ? JSON.parse(saved) : null;
  });

  const [profile, setProfile] = useState<UserProfile>({
    name: 'Syllabus Champion',
    email: 'syllabus.hero@university.edu',
    avatarUrl: '',
    dailyGoalHours: 4,
    focusTimerMinutes: 25,
    streakDays: 5,
    totalStudyHours: 21.7,
    tasksOnTimeCount: 8,
    role: 'Student',
    currentField: 'Computer Science',
    currentGoal: 'Exam Preparation'
  });

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);

  // Subscribe to Firebase Authentication state changes
  useEffect(() => {
    const unsubscribe = authService.onAuthStateChange((firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        localStorage.setItem('momentum-user', JSON.stringify(firebaseUser));
      } else {
        setUser(null);
        localStorage.removeItem('momentum-user');
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync profile and tasks with Firestore if user is logged in, else fall back to local
  useEffect(() => {
    setLoadingProfile(true);
    const userId = user?.uid || '';
    const unsubscribe = syncUserProfile(userId, (updatedProfile) => {
      setProfile(updatedProfile);
      setLoadingProfile(false);
    }, {
      name: user?.displayName || 'Syllabus Champion',
      email: user?.email || 'syllabus.hero@university.edu',
      avatarUrl: user?.photoURL || '',
      dailyGoalHours: 4,
      focusTimerMinutes: 25,
      streakDays: 5,
      totalStudyHours: 21.7,
      tasksOnTimeCount: 8,
      role: 'Student',
      currentField: 'Computer Science',
      currentGoal: 'Exam Preparation'
    });

    return () => unsubscribe();
  }, [user?.uid, user?.displayName, user?.email, user?.photoURL]);

  useEffect(() => {
    setLoadingTasks(true);
    const userId = user?.uid || '';
    const unsubscribe = syncTasks(userId, (updatedTasks) => {
      setTasks(updatedTasks);
      setLoadingTasks(false);
    }, SEED_TASKS);

    return () => unsubscribe();
  }, [user?.uid]);

  const handleOnboardingComplete = (authedUser: any, userProfile: UserProfile) => {
    setUser(authedUser);
    setProfile(userProfile);
    localStorage.setItem('momentum-user', JSON.stringify(authedUser));
    saveUserProfile(authedUser?.uid || '', userProfile);
  };

  const handleProfileChange = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
    saveUserProfile(user?.uid || '', updatedProfile);
  };

  const handleLogout = async () => {
    await authService.signOut();
    setUser(null);
    localStorage.removeItem('momentum-user');
    localStorage.removeItem('momentum-profile');
    setScreen('home');
  };

  const handleDeleteAccount = async () => {
    await authService.deleteAccount();
    setUser(null);
    localStorage.removeItem('momentum-user');
    localStorage.removeItem('momentum-profile');
    setScreen('home');
  };

  // Persist theme & adjust document classes
  useEffect(() => {
    localStorage.setItem('momentum-theme', theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.backgroundColor = '#121214';
    } else if (theme === 'read') {
      root.classList.remove('dark');
      root.style.backgroundColor = '#F5ECD8';
    } else {
      root.classList.remove('dark');
      root.style.backgroundColor = '#FAF9F6';
    }
  }, [theme]);

  const handleAddTask = (newTask: Omit<Task, 'id' | 'completed' | 'progress'>) => {
    const task: Task = {
      ...newTask,
      id: `task-${Date.now()}`,
      completed: false,
      progress: 0
    };
    setTasks(prev => [task, ...prev]);
    saveTask(user?.uid || '', task);
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    deleteTaskFromDb(user?.uid || '', id);
  };

  const handleToggleComplete = (id: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id === id) {
        const updated = { ...t, completed: !t.completed, progress: !t.completed ? 100 : 0 };
        saveTask(user?.uid || '', updated);
        return updated;
      }
      return t;
    }));
  };

  const handleUpdateTasks = (updatedTasks: Task[]) => {
    setTasks(updatedTasks);
    updatedTasks.forEach(task => {
      saveTask(user?.uid || '', task);
    });
  };

  // Render active screen
  const renderScreen = () => {
    switch (screen) {
      case 'home':
        return (
          <HomeView
            tasks={tasks}
            theme={theme}
            onCompleteTask={handleToggleComplete}
            onNavigate={setScreen}
            onAddTaskClick={() => setScreen('tasks')}
            profileName={profile.name}
            onUpdateTasks={handleUpdateTasks}
          />
        );
      case 'tasks':
        return (
          <TasksView
            tasks={tasks}
            theme={theme}
            onAddTask={handleAddTask}
            onDeleteTask={handleDeleteTask}
            onToggleComplete={handleToggleComplete}
            onUpdateTasks={handleUpdateTasks}
          />
        );
      case 'study':
        return <StudyView theme={theme} />;
      case 'notes':
        return <NotesView theme={theme} />;
      case 'rescue':
        return <RescueView theme={theme} />;
      case 'profile':
        return (
          <ProfileView
            theme={theme}
            onThemeChange={setTheme}
            tasks={tasks}
            profile={profile}
            onProfileChange={handleProfileChange}
            onLogout={handleLogout}
            onDeleteAccount={handleDeleteAccount}
          />
        );
      default:
        return null;
    }
  };

  const renderBackgroundBlobs = () => {
    if (theme === 'dark') {
      return (
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-brand-500/10 blur-[120px] animate-drift-1" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[130px] animate-drift-2" />
          <div className="absolute top-[40%] left-[30%] w-[350px] h-[350px] rounded-full bg-brand-500/5 blur-[100px] animate-breathe" />
          <div className="absolute inset-0 bg-gradient-radial from-transparent to-[#121214]/40 pointer-events-none" />
        </div>
      );
    }
    if (theme === 'read') {
      return (
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[-5%] left-[-5%] w-[45%] h-[45%] rounded-full bg-[#d97706]/5 blur-[100px] animate-drift-1" />
          <div className="absolute bottom-[-5%] right-[-5%] w-[50%] h-[50%] rounded-full bg-[#b45309]/5 blur-[110px] animate-drift-2" />
          <div className="absolute top-[35%] left-[25%] w-[300px] h-[300px] rounded-full bg-[#d97706]/3 blur-[90px] animate-breathe" />
          <div className="absolute inset-0 opacity-[0.015] bg-[radial-gradient(#3c2a12_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        </div>
      );
    }
    return (
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-15%] left-[-15%] w-[55%] h-[55%] rounded-full bg-[#818cf8]/15 blur-[110px] animate-drift-1" />
        <div className="absolute bottom-[-15%] right-[-15%] w-[65%] h-[65%] rounded-full bg-[#c7d2fe]/15 blur-[120px] animate-drift-2" />
        <div className="absolute top-[45%] right-[25%] w-[280px] h-[280px] rounded-full bg-[#fdba74]/10 blur-[90px] animate-breathe" />
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-40 pointer-events-none" />
      </div>
    );
  };

  // Determine container style classes based on active theme
  const getLayoutClasses = () => {
    if (theme === 'dark') {
      return 'relative bg-[#121214] text-zinc-100 min-h-screen font-sans selection:bg-indigo-900/40 overflow-x-hidden transition-all duration-500';
    }
    if (theme === 'read') {
      return 'relative bg-[#F5ECD8] text-[#3E2A12] min-h-screen font-serif selection:bg-amber-200/50 overflow-x-hidden transition-all duration-500';
    }
    return 'relative bg-[#FAF9F6] text-zinc-900 min-h-screen font-sans selection:bg-indigo-100 overflow-x-hidden transition-all duration-500';
  };

  const getCardClasses = () => {
    if (theme === 'dark') {
      return 'bg-[#18181B]/90 border-zinc-800';
    }
    if (theme === 'read') {
      return 'bg-[#FAF3E3] border-[#E2D6BB]';
    }
    return 'bg-white border-zinc-100 shadow-sm shadow-zinc-100/30';
  };

  if (user && (loadingProfile || loadingTasks)) {
    return (
      <div className={getLayoutClasses()}>
        {renderBackgroundBlobs()}
        <div className="relative z-10 min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="relative inline-block">
              <div className="w-12 h-12 rounded-full border-4 border-indigo-100 dark:border-indigo-950 border-t-indigo-500 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
              </div>
            </div>
            <p className="text-zinc-500 dark:text-zinc-400 font-medium animate-pulse text-sm">Syncing your study momentum...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={getLayoutClasses()}>
        {renderBackgroundBlobs()}
        <div className="relative z-10 min-h-screen">
          <OnboardingFlow theme={theme} onComplete={handleOnboardingComplete} />
        </div>
      </div>
    );
  }

  return (
    <div className={getLayoutClasses()}>
      {renderBackgroundBlobs()}
      
      <div className="relative z-10">
        {/* Upper Brand Nav bar */}
      <header className={`border-b sticky top-0 z-30 backdrop-blur-md transition-all
        ${theme === 'dark' 
          ? 'bg-[#121214]/85 border-zinc-800/80' 
          : theme === 'read'
            ? 'bg-[#F5ECD8]/85 border-[#E2D6BB]'
            : 'bg-[#FAF9F6]/85 border-zinc-100/60'}`}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setScreen('home')}>
            <MomentumLogo theme={theme} />
          </div>

          <div className="flex items-center gap-2">
            <span className="font-sans text-[11px] text-zinc-400 dark:text-zinc-500 font-medium hidden sm:inline">
              Calm study workspace
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-36">
        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: "easeInOut" }}
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Cozy Pomodoro/Study Timer launcher widget */}
      <FocusMode tasks={tasks} theme={theme} />

      {/* Real-time calm academic deadline notifications */}
      <NotificationSystem
        tasks={tasks}
        theme={theme}
        onCompleteTask={handleToggleComplete}
        onNavigate={setScreen}
      />

      {/* Bottom Sticky Tab Navigation Bar */}
      <nav className={`fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md transition-all
        ${theme === 'dark'
          ? 'bg-[#121214]/90 border-zinc-800/80'
          : theme === 'read'
            ? 'bg-[#F5ECD8]/95 border-[#E2D6BB]'
            : 'bg-[#FAF9F6]/90 border-zinc-200/40 shadow-lg shadow-indigo-100/10'}`}>
        <div className="max-w-xl mx-auto px-6 h-20 flex justify-between items-center">
          
          {/* Home */}
          <button
            onClick={() => setScreen('home')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all shrink-0 w-12
              ${screen === 'home'
                ? 'text-brand-500 scale-105'
                : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
          >
            <Home className="w-5.5 h-5.5" />
            <span className="font-sans text-[9px] font-semibold uppercase tracking-wider">Home</span>
          </button>

          {/* Tasks */}
          <button
            onClick={() => setScreen('tasks')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all shrink-0 w-12
              ${screen === 'tasks'
                ? 'text-brand-500 scale-105'
                : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
          >
            <CheckSquare className="w-5.5 h-5.5" />
            <span className="font-sans text-[9px] font-semibold uppercase tracking-wider">Tasks</span>
          </button>

          {/* Study (AI Mentor) */}
          <button
            onClick={() => setScreen('study')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all shrink-0 w-12
              ${screen === 'study'
                ? 'text-brand-500 scale-105'
                : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
          >
            <BrainCircuit className="w-5.5 h-5.5 animate-pulse" />
            <span className="font-sans text-[9px] font-semibold uppercase tracking-wider">Study</span>
          </button>

          {/* Notes */}
          <button
            onClick={() => setScreen('notes')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all shrink-0 w-12
              ${screen === 'notes'
                ? 'text-brand-500 scale-105'
                : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
          >
            <FileText className="w-5.5 h-5.5" />
            <span className="font-sans text-[9px] font-semibold uppercase tracking-wider">Notes</span>
          </button>

          {/* Rescue */}
          <button
            onClick={() => setScreen('rescue')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all shrink-0 w-12
              ${screen === 'rescue'
                ? 'text-amber-500 scale-105'
                : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
          >
            <ShieldAlert className="w-5.5 h-5.5" />
            <span className="font-sans text-[9px] font-semibold uppercase tracking-wider">Rescue</span>
          </button>

          {/* Profile */}
          <button
            onClick={() => setScreen('profile')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-all shrink-0 w-12
              ${screen === 'profile'
                ? 'text-brand-500 scale-105'
                : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
          >
            <User className="w-5.5 h-5.5" />
            <span className="font-sans text-[9px] font-semibold uppercase tracking-wider">Profile</span>
          </button>

        </div>
      </nav>

      </div>
    </div>
  );
}
