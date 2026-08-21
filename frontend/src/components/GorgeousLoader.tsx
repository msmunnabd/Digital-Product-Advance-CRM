import React from 'react';
import { Sparkles } from 'lucide-react';

interface GorgeousLoaderProps {
  message?: string;
  subMessage?: string;
  size?: 'sm' | 'md' | 'lg' | 'fullscreen';
}

export const GorgeousLoader: React.FC<GorgeousLoaderProps> = ({
  message = 'Loading workspace...',
  subMessage,
  size = 'md'
}) => {
  if (size === 'fullscreen') {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
        {/* Ambient Neon Glow Aura */}
        <div className="absolute w-72 h-72 bg-gradient-to-tr from-blue-600/30 via-indigo-600/20 to-purple-600/30 rounded-full blur-3xl animate-pulse pointer-events-none" />

        <div className="relative flex flex-col items-center gap-6 z-10">
          {/* Multi-Ring Orbital Holographic Spinner */}
          <div className="relative w-16 h-16 flex items-center justify-center">
            {/* Outer Fast Ring */}
            <div 
              className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-500 border-r-indigo-500 shadow-[0_0_15px_rgba(59,130,246,0.4)]"
              style={{ animation: 'precision-spin 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite' }}
            />
            {/* Inner Counter-Rotating Ring */}
            <div 
              className="absolute inset-2 rounded-full border-2 border-transparent border-b-purple-500 border-l-cyan-400 shadow-[0_0_10px_rgba(168,85,247,0.35)]"
              style={{ animation: 'precision-spin-reverse 1.5s cubic-bezier(0.5, 0, 0.5, 1) infinite' }}
            />
            {/* Central Glowing Core Orb */}
            <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 animate-pulse shadow-[0_0_15px_rgba(99,102,241,0.7)] flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            </div>
          </div>

          {/* Animated Glowing Typography */}
          <div className="text-center space-y-1">
            <h3 className="text-sm font-bold tracking-wider bg-gradient-to-r from-blue-400 via-indigo-200 to-purple-400 bg-clip-text text-transparent">
              {message}
            </h3>
            {subMessage && (
              <p className="text-xs text-slate-400 font-medium">
                {subMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (size === 'sm') {
    return (
      <div className="inline-flex items-center gap-2.5">
        <div className="relative w-4 h-4 flex items-center justify-center">
          <div 
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-500 border-r-indigo-500"
            style={{ animation: 'precision-spin 1s linear infinite' }}
          />
          <div className="w-1 h-1 rounded-full bg-blue-400 animate-ping" />
        </div>
        {message && <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{message}</span>}
      </div>
    );
  }

  // Default 'md' and 'lg'
  return (
    <div className="min-h-[260px] flex flex-col items-center justify-center gap-4 p-6 relative overflow-hidden">
      {/* Ambient Soft Aura */}
      <div className="absolute w-40 h-40 bg-gradient-to-tr from-blue-500/10 via-indigo-500/10 to-purple-500/10 rounded-full blur-2xl animate-pulse pointer-events-none" />

      {/* Multi-Ring Orbital Holographic Spinner */}
      <div className="relative w-12 h-12 flex items-center justify-center z-10">
        {/* Outer Ring */}
        <div 
          className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-500 border-r-indigo-500 shadow-[0_0_12px_rgba(59,130,246,0.4)]"
          style={{ animation: 'precision-spin 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite' }}
        />
        {/* Inner Counter Ring */}
        <div 
          className="absolute inset-1.5 rounded-full border-2 border-transparent border-b-purple-500 border-l-cyan-400"
          style={{ animation: 'precision-spin-reverse 1.5s cubic-bezier(0.5, 0, 0.5, 1) infinite' }}
        />
        {/* Center Indicator */}
        <div className="w-3 h-3 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 shadow-[0_0_12px_rgba(59,130,246,0.6)] flex items-center justify-center">
          <div className="w-1 h-1 rounded-full bg-white animate-ping" />
        </div>
      </div>

      {/* Typography */}
      <div className="text-center space-y-1 z-10">
        <h4 className="text-xs font-bold tracking-wider bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 bg-clip-text text-transparent">
          {message}
        </h4>
        {subMessage && (
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            {subMessage}
          </p>
        )}
      </div>
    </div>
  );
};
