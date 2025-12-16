import React from 'react';

interface MagicLoaderProps {
  fullScreen?: boolean;
}

const MagicLoader: React.FC<MagicLoaderProps> = ({ fullScreen = false }) => (
  <div className={`${fullScreen ? 'fixed inset-0 z-[100] bg-[#0c0a09]' : 'w-full min-h-[60vh]'} flex flex-col items-center justify-center overflow-hidden transition-opacity duration-700`}>
    
    {/* Mystic Container */}
    <div className="relative w-40 h-40 flex items-center justify-center">
      
      {/* Background Glow */}
      <div className="absolute inset-0 bg-purple-600/20 blur-[60px] rounded-full animate-pulse-slow"></div>

      {/* Ring 1: Outer Runes (CSS Dashed Border rotating slowly) */}
      <div className="absolute w-full h-full rounded-full border border-stone-700/30 animate-[spin_10s_linear_infinite]">
         <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-1.5 h-1.5 bg-stone-500 rounded-full shadow-[0_0_5px_rgba(120,113,108,0.8)]"></div>
         <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1 w-1.5 h-1.5 bg-stone-500 rounded-full shadow-[0_0_5px_rgba(120,113,108,0.8)]"></div>
         <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 w-1.5 h-1.5 bg-stone-500 rounded-full shadow-[0_0_5px_rgba(120,113,108,0.8)]"></div>
         <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1 w-1.5 h-1.5 bg-stone-500 rounded-full shadow-[0_0_5px_rgba(120,113,108,0.8)]"></div>
      </div>

      {/* Ring 2: Purple Energy (Rotating Fast) */}
      <div className="absolute w-28 h-28 rounded-full border-t-2 border-r-2 border-purple-500/60 shadow-[0_0_15px_rgba(168,85,247,0.4)] animate-spin"></div>
      
      {/* Ring 3: Gold Energy (Counter Rotating) */}
      <div className="absolute w-20 h-20 rounded-full border-b-2 border-l-2 border-yellow-500/60 shadow-[0_0_15px_rgba(234,179,8,0.4)] animate-[spin_3s_linear_infinite_reverse]"></div>
      
    </div>

    <div className="mt-8 text-center relative z-10 space-y-3">
      <h2 className="font-serif text-xl md:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-200 via-yellow-100 to-purple-200 tracking-[0.2em] animate-pulse">
        ADAM TAROT
      </h2>
      <div className="flex flex-col items-center gap-2">
        <div className="h-0.5 w-12 bg-gradient-to-r from-transparent via-purple-500 to-transparent"></div>
        <p className="text-[10px] text-purple-300/50 uppercase tracking-[0.4em] font-medium animate-fade-in">
          Loading Destiny...
        </p>
      </div>
    </div>
  </div>
);

export default MagicLoader;