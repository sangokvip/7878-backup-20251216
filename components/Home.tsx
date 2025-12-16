import React from 'react';
import { Helmet } from 'react-helmet-async';

interface HomeProps {
  onNavigate: (tab: any) => void;
}

const Home: React.FC<HomeProps> = ({ onNavigate }) => {
  return (
    <div className="animate-fade-in w-full">
      <Helmet>
        <title>ADAM TAROT | 塔罗智慧与实战指南</title>
        <meta name="description" content="ADAM TAROT 塔罗互动指南。融合古老智慧与现代科技，提供系统化塔罗架构学习、四大元素解析及实战解牌体验。" />
        <meta name="keywords" content="塔罗入门, 塔罗牌教程, 塔罗占卜, Adam Tarot, 塔罗架构, 占卜指南" />
      </Helmet>
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl mystic-bg text-white shadow-2xl border border-white/10 mb-12">
        {/* Background Elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-30">
          <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-purple-600 rounded-full mix-blend-multiply filter blur-[128px] animate-pulse-slow"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-yellow-600 rounded-full mix-blend-multiply filter blur-[128px] animate-pulse-slow"></div>
        </div>

        <div className="relative z-10 container mx-auto px-4 py-8 md:py-24 flex flex-col-reverse md:flex-row items-center gap-4 md:gap-12">
          
          {/* Text Content (Bottom on mobile, Left on desktop) */}
          <div className="flex-1 text-center md:text-left space-y-4 md:space-y-8 z-20 mt-0 md:mt-0">
            <div className="inline-block px-4 py-1.5 rounded-full border border-yellow-500/30 bg-yellow-500/10 text-yellow-300 text-xs md:text-sm font-bold tracking-wider uppercase mb-1 backdrop-blur-sm shadow-[0_0_10px_rgba(234,179,8,0.2)]">
              ✨ ABOUT MAGIC ABOUT LIFE
            </div>
            <h1 className="font-serif text-3xl md:text-7xl font-bold leading-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-stone-200 to-stone-400 drop-shadow-sm">
              洞悉命运<br/>
              <span className="text-yellow-500 filter drop-shadow-[0_0_15px_rgba(234,179,8,0.5)]">指引未来</span>
            </h1>
            <p className="text-sm md:text-lg text-stone-300 max-w-xl leading-relaxed mx-auto md:mx-0">
              传承古老的塔罗智慧。不仅仅是占卜，更是探索潜意识、洞悉宇宙法则的系统性心灵指南。
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center md:justify-start">
              <button 
                onClick={() => onNavigate('simulation')}
                className="px-6 py-3 md:px-8 md:py-4 bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-500 hover:to-yellow-600 text-white rounded-full font-bold shadow-[0_0_20px_rgba(202,138,4,0.3)] transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 border border-yellow-400/20 text-sm md:text-base"
              >
                <span>🔮</span> 开始实战解牌
              </button>
              <button 
                onClick={() => onNavigate('structure')}
                className="px-6 py-3 md:px-8 md:py-4 bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-full font-bold transition-all flex items-center justify-center gap-2 hover:border-white/40 text-sm md:text-base"
              >
                <span>📚</span> 学习系统架构
              </button>
            </div>
          </div>

          {/* Visual Content (Fan of Cards - Top on mobile, Right on desktop) */}
          <div className="flex-1 w-full flex justify-center items-center relative h-[260px] md:h-[500px] perspective-1000 mb-2 md:my-0">
            
            {/* Ambient Glow behind cards */}
            <div className="absolute w-[200px] h-[200px] md:w-[300px] md:h-[300px] bg-purple-900/40 filter blur-[50px] md:blur-[80px] rounded-full animate-pulse-slow top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"></div>

            {/* Container for cards with scale for mobile */}
            <div className="relative w-full h-full flex justify-center items-center scale-[0.6] sm:scale-100 transform-style-3d">
                
                {/* Card 1: Left (Moon) */}
                <div 
                    className="absolute w-32 h-52 md:w-48 md:h-72 z-10 hover:z-50 transition-all duration-300"
                    style={{ transform: 'translateX(-70px) translateY(10px) rotate(-15deg)' }}
                >
                    <div className="w-full h-full animate-float" style={{ animationDelay: '0s' }}>
                        <div className="w-full h-full bg-stone-900 rounded-xl border-2 border-purple-500/50 shadow-2xl overflow-hidden relative group cursor-pointer transition-transform duration-300 hover:scale-105">
                            <div className="absolute inset-0 bg-gradient-to-br from-purple-900/80 to-stone-900 z-0"></div>
                            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.35)_1px,transparent_0)] bg-[length:18px_18px]"></div>
                            <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-purple-200">
                                <span className="text-4xl md:text-6xl mb-2 filter drop-shadow-[0_0_10px_rgba(168,85,247,0.8)]">🌙</span>
                                <span className="font-serif font-bold uppercase tracking-widest text-[10px] md:text-xs border-t border-purple-500/50 pt-2 mt-2">The Moon</span>
                            </div>
                            {/* Hover Glow */}
                            <div className="absolute inset-0 bg-purple-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        </div>
                    </div>
                </div>

                {/* Card 2: Center (Wheel) - Raised and Center */}
                <div 
                    className="absolute w-36 h-60 md:w-52 md:h-80 z-30 hover:z-50 transition-all duration-300"
                    style={{ transform: 'translateY(-20px)' }}
                >
                    <div className="w-full h-full animate-float" style={{ animationDelay: '1.5s' }}>
                        <div className="w-full h-full bg-stone-900 rounded-xl border-2 border-yellow-500/60 shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden relative group cursor-pointer transition-transform duration-300 hover:scale-105">
                            <div className="absolute inset-0 bg-gradient-to-b from-yellow-900/60 to-stone-900 z-0"></div>
                            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.35)_1px,transparent_0)] bg-[length:18px_18px]"></div>
                            <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-yellow-100">
                                <span className="text-5xl md:text-7xl mb-2 filter drop-shadow-[0_0_15px_rgba(234,179,8,0.8)] animate-spin-slow">☸</span>
                                <span className="font-serif font-bold uppercase tracking-widest text-xs md:text-sm border-t border-yellow-500/50 pt-2 mt-4">The Wheel</span>
                            </div>
                            {/* Shine Effect */}
                            <div className="absolute top-0 left-[-100%] w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 group-hover:left-[100%] transition-all duration-1000 ease-in-out"></div>
                        </div>
                    </div>
                </div>

                {/* Card 3: Right (Star) */}
                <div 
                    className="absolute w-32 h-52 md:w-48 md:h-72 z-10 hover:z-50 transition-all duration-300"
                    style={{ transform: 'translateX(70px) translateY(10px) rotate(15deg)' }}
                >
                    <div className="w-full h-full animate-float" style={{ animationDelay: '3s' }}>
                        <div className="w-full h-full bg-stone-900 rounded-xl border-2 border-cyan-500/50 shadow-2xl overflow-hidden relative group cursor-pointer transition-transform duration-300 hover:scale-105">
                            <div className="absolute inset-0 bg-gradient-to-bl from-cyan-900/80 to-stone-900 z-0"></div>
                            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.35)_1px,transparent_0)] bg-[length:18px_18px]"></div>
                            <div className="relative z-10 w-full h-full flex flex-col items-center justify-center text-cyan-200">
                                <span className="text-4xl md:text-6xl mb-2 filter drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]">⭐</span>
                                <span className="font-serif font-bold uppercase tracking-widest text-[10px] md:text-xs border-t border-cyan-500/50 pt-2 mt-2">The Star</span>
                            </div>
                            {/* Hover Glow */}
                            <div className="absolute inset-0 bg-cyan-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        </div>
                    </div>
                </div>

            </div>
          </div>

        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        <div 
            onClick={() => onNavigate('structure')}
            className="group bg-white p-8 rounded-2xl shadow-sm border border-stone-100 hover:shadow-xl hover:border-purple-200 transition-all cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
             <span className="text-8xl">🏛</span>
          </div>
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:bg-purple-600 group-hover:text-white transition-colors">
            🏛
          </div>
          <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">宏观架构体系</h3>
          <p className="text-stone-500 leading-relaxed">
            从大阿卡纳的愚人旅程到小阿卡纳的数字进阶，系统化掌握塔罗的底层逻辑。
          </p>
        </div>

        <div 
            onClick={() => onNavigate('elements')}
            className="group bg-white p-8 rounded-2xl shadow-sm border border-stone-100 hover:shadow-xl hover:border-orange-200 transition-all cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
             <span className="text-8xl">🔥</span>
          </div>
          <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:bg-orange-600 group-hover:text-white transition-colors">
            🔥
          </div>
          <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">四大元素流变</h3>
          <p className="text-stone-500 leading-relaxed">
            深入解析火、水、风、土在牌面中的能量流动，理解不同牌组的性格与特质。
          </p>
        </div>

        <div 
            onClick={() => onNavigate('simulation')}
            className="group bg-white p-8 rounded-2xl shadow-sm border border-stone-100 hover:shadow-xl hover:border-yellow-200 transition-all cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
             <span className="text-8xl">🤖</span>
          </div>
          <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:bg-yellow-600 group-hover:text-white transition-colors">
            ✨
          </div>
          <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">AI 导师实战</h3>
          <p className="text-stone-500 leading-relaxed">
            结合 Google Gemini 的强大能力，对复杂牌阵进行深度解读，提供正逆位精准分析。
          </p>
        </div>
      </section>
    </div>
  );
};

export default Home;