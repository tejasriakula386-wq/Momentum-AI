import { useState, useRef, ChangeEvent, FormEvent } from 'react';
import { AppTheme, UserProfile } from '../types';
import { authService, isRealFirebase } from '../lib/firebase';
import { 
  Sparkles, ArrowRight, User, Camera, Mail, Lock, 
  Smartphone, Eye, EyeOff, Loader2, Check, ShieldCheck, 
  BookOpen, ChevronRight 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import MomentumLogo from './MomentumLogo';

interface OnboardingFlowProps {
  theme: AppTheme;
  onComplete: (user: any, profile: UserProfile) => void;
}

export default function OnboardingFlow({ theme, onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0); // 0: Welcome, 1: About You, 2: Login/Sign Up
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // About You (Step 1) States
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [age, setAge] = useState<string>('');
  const [role, setRole] = useState<string>('Student');
  const [gender, setGender] = useState<string>('');
  const [currentField, setCurrentField] = useState('');
  const [currentGoal, setCurrentGoal] = useState('Exam Preparation');

  // Auth (Step 2) States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [recoveryMobile, setRecoveryMobile] = useState('');
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isDark = theme === 'dark';
  const isRead = theme === 'read';

  // Card themes
  const cardBg = isDark 
    ? 'backdrop-blur-md bg-zinc-900/60 border border-zinc-800/80 text-zinc-100 shadow-2xl shadow-black/40 rounded-3xl' 
    : isRead
      ? 'backdrop-blur-md bg-[#FAF3E3]/85 border border-[#E2D6BB]/70 text-[#3E2A12] shadow-xl shadow-[#3E2A12]/4 rounded-3xl'
      : 'backdrop-blur-md bg-white/75 border border-white/50 text-zinc-900 shadow-xl shadow-indigo-150/10 rounded-3xl';

  const textMuted = isDark 
    ? 'text-zinc-400' 
    : isRead 
      ? 'text-amber-800/80' 
      : 'text-zinc-500';

  const inputBg = isDark 
    ? 'bg-zinc-950/80 border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:border-indigo-500' 
    : 'bg-zinc-50/50 border-zinc-200 text-zinc-900 placeholder-zinc-400 focus:border-indigo-500';

  // Step 1: Handle Photo Upload
  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Step 2: Skip or Submit personalization, then go to Authentication
  const handleNextToLogin = () => {
    setStep(2);
  };

  const handleSkipPersonalization = () => {
    // Fill in placeholders if skipped
    setDisplayName(displayName || 'Syllabus Champion');
    setStep(2);
  };

  // Skip Login option
  const handleSkipLogin = () => {
    // Generate an anonymous/guest session directly
    const guestUser = {
      uid: 'guest-' + Date.now(),
      email: email || 'guest@momentum.ai',
      displayName: displayName || 'Calm Learner',
      photoURL: avatarUrl || ''
    };
    const finalProfile: UserProfile = {
      name: guestUser.displayName,
      email: guestUser.email,
      avatarUrl: guestUser.photoURL,
      dailyGoalHours: 4,
      focusTimerMinutes: 25,
      streakDays: 1,
      totalStudyHours: 0,
      tasksOnTimeCount: 0,
      age: age ? parseInt(age) : undefined,
      role: role || 'Student',
      gender: gender || undefined,
      currentField: currentField || 'Computer Science',
      currentGoal: currentGoal || 'Exam Preparation',
      recoveryMobile: recoveryMobile || undefined
    };
    onComplete(guestUser, finalProfile);
  };

  // Step 3: Auth Operations
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await authService.signInWithGoogle();
      
      const finalProfile: UserProfile = {
        name: displayName || user.displayName || 'Google Scholar',
        email: user.email || 'partner@google.com',
        avatarUrl: avatarUrl || user.photoURL || '',
        dailyGoalHours: 4,
        focusTimerMinutes: 25,
        streakDays: 1,
        totalStudyHours: 0,
        tasksOnTimeCount: 0,
        age: age ? parseInt(age) : undefined,
        role: role || 'Student',
        gender: gender || undefined,
        currentField: currentField || 'Computer Science',
        currentGoal: currentGoal || 'Exam Preparation',
        recoveryMobile: recoveryMobile || undefined
      };

      onComplete(user, finalProfile);
    } catch (err: any) {
      setError(err.message || "Failed to authenticating with Google account");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all email and password fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password should be at least 6 characters long.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let user;
      if (isSignUp) {
        user = await authService.signUpWithEmail(email, password, displayName || 'Calm Learner');
      } else {
        user = await authService.signInWithEmail(email, password);
      }

      const finalProfile: UserProfile = {
        name: displayName || user.displayName || 'Syllabus Hero',
        email: user.email || email,
        avatarUrl: avatarUrl || user.photoURL || '',
        dailyGoalHours: 4,
        focusTimerMinutes: 25,
        streakDays: 1,
        totalStudyHours: 0,
        tasksOnTimeCount: 0,
        age: age ? parseInt(age) : undefined,
        role: role || 'Student',
        gender: gender || undefined,
        currentField: currentField || 'Computer Science',
        currentGoal: currentGoal || 'Exam Preparation',
        recoveryMobile: recoveryMobile || undefined
      };

      onComplete(user, finalProfile);
    } catch (err: any) {
      setError(err.message || "Authentication failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = (e: FormEvent) => {
    e.preventDefault();
    if (!forgotPasswordEmail) return;
    setLoading(true);
    setTimeout(() => {
      setForgotSuccess(true);
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 select-none relative overflow-hidden font-sans">
      
      {/* Dynamic Background Elements */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl -z-10 animate-pulse duration-[8000ms]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -z-10 animate-pulse duration-[12000ms]" />

      <AnimatePresence mode="wait">
        
        {/* ================= STEP 0: WELCOME SCREEN ================= */}
        {step === 0 && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-lg text-center"
          >
            <div className="flex justify-center mb-8">
              <MomentumLogo variant="icon" theme={theme} size="xl" className="w-24 h-24" />
            </div>
            
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-zinc-900 dark:text-zinc-50 font-sans">
              Welcome to <span className="text-brand-500 bg-gradient-to-r from-brand-500 to-indigo-500 bg-clip-text text-transparent">Momentum AI</span>
            </h1>
            
            <p className="text-sm md:text-base font-medium text-zinc-500 dark:text-zinc-400 max-w-md mx-auto mb-10 leading-relaxed">
              Plan. Learn. Execute. Finish.
              <br />
              <span className="text-xs font-normal opacity-80 block mt-2">A tranquil academic workspace designed to protect your focus and conquer deadlines.</span>
            </p>

            <div className="space-y-4 max-w-sm mx-auto">
              <button
                onClick={() => setStep(1)}
                id="welcome-start-btn"
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-600 hover:from-brand-600 hover:to-indigo-750 active:scale-95 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg shadow-brand-500/20"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={handleSkipLogin}
                id="welcome-skip-btn"
                className="w-full py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Skip Login & Enter Workspace
              </button>
            </div>
          </motion.div>
        )}

        {/* ================= STEP 1: ABOUT YOU SCREEN ================= */}
        {step === 1 && (
          <motion.div
            key="about-you"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4 }}
            className={`w-full max-w-2xl p-8 rounded-3xl border shadow-xl ${cardBg} backdrop-blur-md`}
          >
            {/* Header with Progress Indicator */}
            <div className="flex items-center justify-between mb-6 border-b border-zinc-100 dark:border-zinc-800 pb-4">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-brand-500 font-bold">Personalize Experience</span>
                <h2 className="text-xl font-bold tracking-tight mt-0.5">Tell us about you</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-zinc-400">Step 2 of 3</span>
                <div className="w-16 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="w-2/3 h-full bg-brand-500 rounded-full" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs mb-8">
              
              {/* Left Column: Core Identity */}
              <div className="space-y-4">
                
                {/* Avatar upload */}
                <div className="flex items-center gap-4 p-3 bg-zinc-50/50 dark:bg-zinc-950/30 rounded-2xl border border-zinc-150 dark:border-zinc-800">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 relative cursor-pointer group overflow-hidden border border-zinc-200 dark:border-zinc-700"
                  >
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-6 h-6" />
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <span className="font-semibold block text-[11px]">Profile Photo</span>
                    <span className={`text-[10px] ${textMuted}`}>Optional image (drag-drop/click)</span>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handlePhotoUpload} 
                      className="hidden" 
                      accept="image/*" 
                    />
                  </div>
                </div>

                {/* Display Name */}
                <div>
                  <label className="block font-semibold mb-1.5 text-zinc-500 dark:text-zinc-400">Display Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    placeholder="E.g., Syllabus Champion"
                    className={`w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 ${inputBg}`}
                  />
                </div>

                {/* Age & Gender Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1.5 text-zinc-500 dark:text-zinc-400">Age</label>
                    <input
                      type="number"
                      value={age}
                      onChange={e => setAge(e.target.value)}
                      placeholder="E.g., 20"
                      className={`w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1.5 text-zinc-500 dark:text-zinc-400">Gender <span className="opacity-60">(Optional)</span></label>
                    <input
                      type="text"
                      value={gender}
                      onChange={e => setGender(e.target.value)}
                      placeholder="E.g., Female"
                      className={`w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                    />
                  </div>
                </div>

                {/* Current Study Field */}
                <div>
                  <label className="block font-semibold mb-1.5 text-zinc-500 dark:text-zinc-400">Current Field of Study</label>
                  <input
                    type="text"
                    value={currentField}
                    onChange={e => setCurrentField(e.target.value)}
                    placeholder="E.g., Computer Science, Pre-Med"
                    className={`w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                </div>

              </div>

              {/* Right Column: Roles & Academic Goals */}
              <div className="space-y-4">
                
                {/* Role selection */}
                <div>
                  <label className="block font-semibold mb-2 text-zinc-500 dark:text-zinc-400">Your Current Role</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Student', 'Working Professional', 'Teacher', 'Professor', 'Other'].map(r => {
                      const active = role === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRole(r)}
                          className={`py-2 px-3 rounded-xl border font-semibold text-center transition-all cursor-pointer text-[10px]
                            ${active 
                              ? 'bg-brand-500/10 border-brand-500 text-brand-600 dark:text-brand-400' 
                              : 'bg-zinc-50/20 dark:bg-zinc-950/20 border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'}`}
                        >
                          {r}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Current Target Focus Goal */}
                <div>
                  <label className="block font-semibold mb-2 text-zinc-500 dark:text-zinc-400">Current Study Goal</label>
                  <div className="space-y-2">
                    {[
                      { id: 'Exam Preparation', label: '📖 Exam Preparation' },
                      { id: 'Assignments', label: '✍️ Assignments & homework' },
                      { id: 'Projects', label: '💻 Building major projects' },
                      { id: 'Interviews', label: '🤝 Interview & job prep' },
                      { id: 'Deadline Management', label: '⏰ Strict deadline survival' }
                    ].map(g => {
                      const active = currentGoal === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setCurrentGoal(g.id)}
                          className={`w-full py-2 px-3 rounded-xl border text-left font-semibold transition-all cursor-pointer text-[10px] flex items-center justify-between
                            ${active 
                              ? 'bg-brand-500/15 border-brand-500 text-brand-600 dark:text-brand-400' 
                              : 'bg-zinc-50/20 dark:bg-zinc-950/20 border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'}`}
                        >
                          <span>{g.label}</span>
                          {active && <Check className="w-3.5 h-3.5 text-brand-500" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>

            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800 pt-5">
              <button
                onClick={handleSkipPersonalization}
                className="py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Skip personalization
              </button>

              <button
                onClick={handleNextToLogin}
                className="py-2.5 px-5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-all shadow-md shadow-brand-500/10 active:scale-95"
              >
                <span>Continue</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ================= STEP 2: LOGIN / ACCOUNT CREATION SCREEN ================= */}
        {step === 2 && (
          <motion.div
            key="login"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4 }}
            className={`w-full max-w-md p-8 rounded-3xl border shadow-xl ${cardBg} backdrop-blur-md`}
          >
            {/* Header */}
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-brand-600 flex items-center justify-center text-white font-bold text-lg mx-auto mb-3 shadow-md shadow-brand-500/20">
                M
              </div>
              <h2 className="text-xl font-bold tracking-tight">
                {isSignUp ? "Create your account" : "Welcome back"}
              </h2>
              <p className={`text-xs ${textMuted} mt-1`}>
                {isSignUp ? "Secure your workspace statistics & progress" : "Access your workspace and plan calmly"}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Google Authentication (Primary) */}
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className={`w-full py-2.5 rounded-xl border font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all mb-4
                ${isDark 
                  ? 'bg-zinc-950 hover:bg-zinc-900 border-zinc-800 text-zinc-100' 
                  : 'bg-zinc-50 hover:bg-zinc-100 border-zinc-200 text-zinc-700'}`}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3 mb-4 text-[9px] text-zinc-400 font-bold uppercase tracking-wider justify-center">
              <span className="h-px bg-zinc-200 dark:bg-zinc-800 w-12" />
              <span>Or email login</span>
              <span className="h-px bg-zinc-200 dark:bg-zinc-800 w-12" />
            </div>

            {/* Email form */}
            <form onSubmit={handleEmailAuthSubmit} className="space-y-3.5 text-xs">
              
              {/* Optional Recovery Mobile Number (For recovery option) */}
              {isSignUp && (
                <div>
                  <label className="block font-semibold mb-1 text-zinc-500 dark:text-zinc-400">Recovery Mobile Number <span className="opacity-60">(Optional)</span></label>
                  <div className="relative">
                    <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                    <input
                      type="tel"
                      value={recoveryMobile}
                      onChange={e => setRecoveryMobile(e.target.value)}
                      placeholder="+1 (555) 019-2834"
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                    />
                  </div>
                </div>
              )}

              {/* Email field */}
              <div>
                <label className="block font-semibold mb-1 text-zinc-500 dark:text-zinc-400">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                </div>
              </div>

              {/* Password field */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block font-semibold text-zinc-500 dark:text-zinc-400">Password</label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => {
                        setForgotPasswordEmail(email);
                        setShowForgotModal(true);
                      }}
                      className="text-[10px] text-brand-500 hover:underline font-semibold cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember me & Account Mode switcher */}
              <div className="flex items-center justify-between py-1">
                <label className="flex items-center gap-2 cursor-pointer text-zinc-500 dark:text-zinc-400 font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="rounded border-zinc-300 text-brand-600 focus:ring-brand-500 w-3.5 h-3.5"
                  />
                  <span>Remember Me</span>
                </label>
                
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setError(null);
                  }}
                  className="text-brand-500 hover:underline font-semibold text-[11px] cursor-pointer"
                >
                  {isSignUp ? "Already have an account?" : "Need an account?"}
                </button>
              </div>

              {/* Submit Buttons */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md shadow-brand-500/15 disabled:opacity-50 active:scale-95 mt-4"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <span>{isSignUp ? "Create Workspace & Open App" : "Login & Open App"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>

            {/* Recovery / Cancel options */}
            <div className="mt-6 pt-5 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <button
                onClick={() => setStep(1)}
                className="text-xs font-semibold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Back to Personalization
              </button>
              
              <button
                onClick={handleSkipLogin}
                className="text-xs font-semibold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Skip Login
              </button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`p-6 rounded-2xl border max-w-sm w-full text-xs space-y-4 ${cardBg}`}>
            <div>
              <h3 className="text-sm font-bold">Recover Account</h3>
              <p className={`text-[11px] ${textMuted} mt-0.5`}>Enter your email to receive recovery parameters</p>
            </div>

            {forgotSuccess ? (
              <div className="p-3 bg-brand-500/10 border border-brand-500/20 rounded-xl text-brand-600 dark:text-brand-400 text-[11px] font-medium flex gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <div>
                  <span className="font-bold">Check your inbox</span>
                  <p className="mt-0.5 font-normal opacity-90">Recovery guidelines have been sent successfully to your email.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-3">
                <div>
                  <label className="block font-semibold mb-1 text-zinc-500 dark:text-zinc-400">Email Address</label>
                  <input
                    type="email"
                    required
                    value={forgotPasswordEmail}
                    onChange={e => setForgotPasswordEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className={`w-full px-4 py-2 rounded-xl border text-xs focus:outline-none ${inputBg}`}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold cursor-pointer transition-colors"
                >
                  {loading ? 'Sending...' : 'Send Recovery Parameters'}
                </button>
              </form>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => {
                  setShowForgotModal(false);
                  setForgotSuccess(false);
                }}
                className="py-1 px-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 font-semibold cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
