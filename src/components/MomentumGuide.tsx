import { motion } from 'motion/react';
import { Sparkles, MessageSquare } from 'lucide-react';

interface MomentumGuideProps {
  status?: 'idle' | 'thinking' | 'speaking' | 'success';
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

export default function MomentumGuide({
  status = 'idle',
  size = 'md',
  label,
  className = ''
}: MomentumGuideProps) {
  
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-16 h-16',
    lg: 'w-28 h-28'
  };

  const glowGradients = {
    idle: 'from-brand-500 via-indigo-500 to-purple-600',
    thinking: 'from-amber-400 via-orange-500 to-rose-500',
    speaking: 'from-emerald-400 via-teal-500 to-indigo-500',
    success: 'from-teal-400 via-emerald-500 to-sky-500'
  };

  const liquidVariants = {
    animate: {
      borderRadius: [
        "42% 58% 70% 30% / 45% 45% 55% 55%",
        "70% 30% 52% 48% / 60% 40% 60% 40%",
        "30% 70% 41% 59% / 40% 65% 35% 60%",
        "42% 58% 70% 30% / 45% 45% 55% 55%"
      ],
      rotate: [0, 120, 240, 360],
      scale: status === 'thinking' ? [0.96, 1.05, 0.96] : status === 'speaking' ? [1, 1.12, 1] : [0.98, 1.02, 0.98]
    }
  };

  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      
      {/* Container for the 3D fluid orb */}
      <div className="relative flex items-center justify-center">
        
        {/* Layer 1: Intense Ambient Background Glow */}
        <div 
          className={`absolute rounded-full blur-2xl opacity-45 transition-all duration-700
            ${size === 'sm' ? 'w-14 h-14' : size === 'md' ? 'w-24 h-24' : 'w-44 h-44'}
            bg-gradient-to-tr ${glowGradients[status]}`}
        />

        {/* Layer 2: Soft External Rotating Orbit Ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          className={`absolute rounded-full border border-dashed border-indigo-400/25 transition-all duration-500
            ${size === 'sm' ? 'w-12 h-12' : size === 'md' ? 'w-22 h-22' : 'w-36 h-36'}`}
        />

        {/* Layer 3: Organic Morphing Fluid Core */}
        <motion.div
          variants={liquidVariants}
          animate="animate"
          transition={{
            duration: status === 'thinking' ? 4 : status === 'speaking' ? 3 : 6,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className={`relative overflow-hidden flex items-center justify-center text-white select-none transition-all duration-500 shadow-xl shadow-indigo-500/10
            ${sizeClasses[size]} bg-gradient-to-tr ${glowGradients[status]}`}
        >
          {/* Internal Glare / Glass Lens Reflection */}
          <div className="absolute top-1 left-2 w-1/3 h-1/3 bg-white/20 rounded-full blur-[1px] transform -rotate-12" />
          <div className="absolute bottom-1 right-2 w-1/4 h-1/4 bg-white/10 rounded-full blur-[2px]" />

          {/* Inner Content Icon/Sparkle with Soft Pulse */}
          <motion.div
            animate={{
              scale: status === 'speaking' ? [1, 1.15, 1] : [0.95, 1.05, 0.95]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="z-10 flex items-center justify-center"
          >
            {status === 'thinking' ? (
              <Sparkles className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-6 h-6' : 'w-10 h-10'} text-amber-100 drop-shadow-md`} />
            ) : status === 'speaking' ? (
              <MessageSquare className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-6 h-6' : 'w-10 h-10'} text-emerald-50 drop-shadow-md`} />
            ) : (
              <Sparkles className={`${size === 'sm' ? 'w-4 h-4' : size === 'md' ? 'w-6 h-6' : 'w-10 h-10'} text-indigo-50 drop-shadow-md`} />
            )}
          </motion.div>
        </motion.div>
      </div>

      {label && (
        <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 tracking-wider uppercase mt-4.5 select-none">
          {label}
        </span>
      )}

    </div>
  );
}
