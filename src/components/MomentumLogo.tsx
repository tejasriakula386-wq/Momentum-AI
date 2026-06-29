import { motion } from 'motion/react';
import { AppTheme } from '../types';

interface MomentumLogoProps {
  variant?: 'main' | 'icon' | 'monogram' | 'dark' | 'light';
  theme?: AppTheme;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function MomentumIcon({ size = 'md', className = '' }: { size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const sizeMap = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24'
  };

  return (
    <div className={`relative ${sizeMap[size]} ${className}`}>
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          {/* Main forward momentum gradient */}
          <linearGradient id="momentumGrad" x1="10%" y1="90%" x2="90%" y2="10%">
            <stop offset="0%" stopColor="#4F46E5" /> {/* Deep Indigo */}
            <stop offset="50%" stopColor="#818CF8" /> {/* Indigo / Blue Glow */}
            <stop offset="100%" stopColor="#C084FC" /> {/* Soft Lavender */}
          </linearGradient>

          {/* Underlay glow gradient */}
          <linearGradient id="glowGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#312E81" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#4F46E5" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
          </linearGradient>

          {/* Fine secondary line gradient */}
          <linearGradient id="accentGrad" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#E0E7FF" stopOpacity="0.9" />
          </linearGradient>

          {/* Blue glow filter for absolute premium depth */}
          <filter id="premiumGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Ambient background glow path */}
        <motion.path
          d="M 22 74 C 22 45, 38 28, 48 50 C 58 72, 70 70, 78 28"
          stroke="url(#glowGrad)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.4 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />

        {/* Dynamic flowing background pattern */}
        <motion.path
          d="M 28 68 C 28 48, 40 38, 48 50 C 56 62, 66 62, 72 38"
          stroke="url(#accentGrad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.8, delay: 0.3, ease: "easeInOut" }}
        />

        {/* Primary highly-curated continuous progress path (forms abstract 'M' and forward-upward arrow motion) */}
        <motion.path
          d="M 22 74 C 22 45, 38 28, 48 50 C 58 72, 70 70, 78 28"
          stroke="url(#momentumGrad)"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#premiumGlow)"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
        />

        {/* Leading active spark particle representing "AI intelligence" at the tip of upward trajectory */}
        <motion.circle
          cx="78"
          cy="28"
          r="4.5"
          fill="#E0E7FF"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [1, 1.4, 1], opacity: 1 }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          style={{ filter: 'drop-shadow(0px 0px 5px #818CF8)' }}
        />

        {/* Subtle companion intelligence dot traveling behind the flow */}
        <motion.circle
          cx="48"
          cy="50"
          r="3"
          fill="#C084FC"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      </svg>
    </div>
  );
}

export default function MomentumLogo({ variant = 'main', theme = 'dark', className = '', size = 'md' }: MomentumLogoProps) {
  const isDark = theme === 'dark' || variant === 'dark';
  const isLight = theme === 'light' || variant === 'light';

  // Standalone premium App Icon view
  if (variant === 'icon') {
    return (
      <div className={`relative flex items-center justify-center rounded-3xl p-4 overflow-hidden transition-all duration-300
        ${isDark 
          ? 'bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 border border-zinc-800/80 shadow-2xl shadow-black/50' 
          : 'bg-gradient-to-br from-white via-zinc-50 to-zinc-100 border border-zinc-200/60 shadow-xl shadow-zinc-200/40'} ${className}`}
      >
        {/* Subtle internal grid lines for technical Apple-level engineering feel */}
        <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
        <MomentumIcon size={size} />
      </div>
    );
  }

  // Monogram conceptual view representing M + AI
  if (variant === 'monogram') {
    return (
      <div className={`flex items-center gap-1.5 font-sans font-extrabold ${className}`}>
        <MomentumIcon size="sm" />
        <span className={`text-xs tracking-widest font-mono uppercase px-1.5 py-0.5 rounded-md border
          ${isDark 
            ? 'bg-zinc-900/60 border-zinc-800 text-brand-400' 
            : 'bg-zinc-50 border-zinc-200 text-brand-600'}`}>
          M // AI
        </span>
      </div>
    );
  }

  // Main logo containing original icon + wordmark + elegant sub-tagline
  return (
    <div className={`flex items-center gap-3.5 select-none transition-all ${className}`}>
      {/* Absolute original vector-drawn motion logo */}
      <MomentumIcon size={size === 'xl' ? 'lg' : size === 'lg' ? 'md' : 'sm'} />
      
      <div className="flex flex-col">
        {/* Customized typography */}
        <div className="flex items-baseline gap-1">
          <h1 className={`font-sans font-extrabold text-base tracking-tight leading-none
            ${isDark ? 'text-zinc-50' : 'text-zinc-900'}`}>
            Momentum
          </h1>
          <span className="text-sm font-bold bg-gradient-to-r from-brand-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent leading-none">
            AI
          </span>
        </div>
        
        {/* Premium subtle tagline */}
        <p className="font-sans text-[8.5px] uppercase tracking-[0.2em] text-zinc-400/80 font-bold leading-none mt-1">
          Plan. Learn. Execute. Finish.
        </p>
      </div>
    </div>
  );
}
