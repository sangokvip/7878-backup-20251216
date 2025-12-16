
import React, { useState } from 'react';
import { ELEMENT_DATA } from '../../data/tarot-base';
import { ELEMENT_DEEP_DATA } from '../../data/tarot-encyclopedia';

const ElementsView: React.FC = () => {
    const [activeElement, setActiveElement] = useState<string>('wands');
    const data = ELEMENT_DATA[activeElement];
    const deepData = ELEMENT_DEEP_DATA[activeElement];

    return (
        <div className="space-y-10 animate-fade-in">
             <div className="flex flex-col md:flex-row justify-between items-center gap-4 border-b border-stone-100 pb-6">
                <div className="flex flex-col items-center md:items-start text-center md:text-left">
                   <h2 className="font-serif text-2xl md:text-3xl font-bold text-amber-700 mb-2 border-b-4 md:border-b-0 md:border-l-4 border-yellow-600 pb-2 md:pb-0 md:pl-4">
                     四大元素 (The Four Elements)
                   </h2>
                   <p className="text-stone-500 text-sm md:text-base mt-2 md:mt-0">
                     塔罗牌中的四大元素不仅构成小阿卡纳，更是理解世界能量流动的基石。
                   </p>
                </div>
                
                <div className="flex bg-stone-100 p-1 rounded-lg">
                   {Object.entries(ELEMENT_DATA).map(([key, info]) => (
                      <button
                        key={key}
                        onClick={() => setActiveElement(key)}
                        className={`px-4 py-2 rounded-md text-sm font-bold transition-all flex items-center gap-2
                          ${activeElement === key 
                            ? 'bg-white text-stone-900 shadow-sm' 
                            : 'text-stone-500 hover:text-stone-700'
                          }`}
                      >
                        <span>{info.icon}</span>
                        <span className="hidden sm:inline">{info.title.split(' ')[0]}</span>
                      </button>
                   ))}
                </div>
              </div>

              {/* Hero Section */}
              <div className={`rounded-2xl p-6 md:p-8 border ${data.colorBorder} ${data.colorBg} relative overflow-hidden`}>
                  <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center">
                     <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100 flex-shrink-0 text-center w-full md:w-auto">
                         <div className="text-7xl mb-2">{data.icon}</div>
                         <h2 className={`text-2xl font-bold ${data.colorText}`}>{data.title.split(' ')[0]}</h2>
                         <p className="text-stone-400 font-serif italic">{data.english}</p>
                     </div>
                     <div className="flex-grow space-y-4 text-center md:text-left">
                         <div className="inline-block px-4 py-1 bg-white/60 backdrop-blur-sm rounded-full text-stone-600 font-serif font-bold tracking-widest text-sm mb-2 border border-stone-200">
                            "{data.motto}"
                         </div>
                         <div className="grid grid-cols-2 gap-4 text-sm bg-white/40 p-4 rounded-xl">
                            <div>
                                <span className="block text-stone-500 text-xs uppercase tracking-wider mb-1">灵性对应</span>
                                <span className="font-bold text-stone-800">{data.astrology}</span>
                            </div>
                            <div>
                                <span className="block text-stone-500 text-xs uppercase tracking-wider mb-1">方位</span>
                                <span className="font-bold text-stone-800">{data.direction}</span>
                            </div>
                         </div>
                         <div className="flex flex-wrap justify-center md:justify-start gap-2">
                            {data.keywords.map(k => (
                                <span key={k} className="px-3 py-1 bg-white shadow-sm rounded-lg text-xs font-bold text-stone-600">
                                    {k}
                                </span>
                            ))}
                         </div>
                     </div>
                  </div>
                  {/* Background decoration */}
                  <div className="absolute -right-10 -bottom-10 text-9xl opacity-5 pointer-events-none">
                     {data.icon}
                  </div>
              </div>

              {/* Diagnosis & Timing */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <section className="bg-stone-50 rounded-xl border border-stone-200 p-6 shadow-sm hover:shadow-md transition-shadow">
                       <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-800 mb-4 border-b border-stone-200 pb-2">
                          <span className="text-xl">🩺</span> 能量状态诊断 (Diagnosis)
                       </h3>
                       <div className="space-y-4 text-sm">
                           <div>
                               <div className="flex items-center gap-2 mb-1">
                                   <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                   <span className="font-bold text-stone-700">平衡 (Balanced)</span>
                               </div>
                               <p className="text-stone-600 pl-4">{deepData.diagnosis.balanced}</p>
                           </div>
                           <div>
                               <div className="flex items-center gap-2 mb-1">
                                   <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                   <span className="font-bold text-stone-700">过量 (Excess)</span>
                               </div>
                               <p className="text-stone-600 pl-4">{deepData.diagnosis.excess}</p>
                           </div>
                           <div>
                               <div className="flex items-center gap-2 mb-1">
                                   <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                                   <span className="font-bold text-stone-700">匮乏 (Deficient)</span>
                               </div>
                               <p className="text-stone-600 pl-4">{deepData.diagnosis.deficient}</p>
                           </div>
                       </div>
                  </section>

                  <section className="bg-stone-50 rounded-xl border border-stone-200 p-6 shadow-sm hover:shadow-md transition-shadow">
                       <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-800 mb-4 border-b border-stone-200 pb-2">
                          <span className="text-xl">⏳</span> 时令与显化 (Timing)
                       </h3>
                       <div className="grid grid-cols-2 gap-4">
                           <div className="bg-white p-4 rounded-lg border border-stone-100 text-center">
                               <span className="block text-2xl mb-1">🍂</span>
                               <span className="block text-xs font-bold text-stone-400 uppercase tracking-wider">季节 (Season)</span>
                               <span className="font-bold text-stone-800">{deepData.timing.season}</span>
                           </div>
                           <div className="bg-white p-4 rounded-lg border border-stone-100 text-center">
                               <span className="block text-2xl mb-1">⚡</span>
                               <span className="block text-xs font-bold text-stone-400 uppercase tracking-wider">速度 (Speed)</span>
                               <span className="font-bold text-stone-800">{deepData.timing.speed}</span>
                           </div>
                           <div className="col-span-2 bg-white p-4 rounded-lg border border-stone-100 flex items-center justify-between">
                               <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">主要时间单位 (Time Unit)</span>
                               <span className="font-bold text-stone-800 text-lg">{deepData.timing.unit}</span>
                           </div>
                       </div>
                       <p className="text-xs text-stone-400 mt-4 italic text-center">
                           * 基于黄金黎明 (Golden Dawn) 体系的标准时间对应法则。
                       </p>
                  </section>
              </div>

              {/* Deep Dive Content Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="space-y-6">
                      <section>
                          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-stone-800 mb-4">
                              <span className="bg-stone-200 w-8 h-8 rounded-full flex items-center justify-center text-sm">1</span>
                              哲学内核 (Core Philosophy)
                          </h3>
                          <div className="bg-stone-50 p-6 rounded-xl border border-stone-200 text-stone-700 leading-relaxed text-justify shadow-sm">
                              {deepData.philosophy}
                          </div>
                      </section>

                      <section>
                          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-stone-800 mb-4">
                              <span className="bg-stone-200 w-8 h-8 rounded-full flex items-center justify-center text-sm">2</span>
                              元素生克 (Interactions)
                          </h3>
                          <div className="grid grid-cols-1 gap-3">
                              <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                                  <span className="text-xl">🤝</span>
                                  <div>
                                      <span className="font-bold text-emerald-800 text-sm">相生/友好: {deepData.interaction.friend}</span>
                                  </div>
                              </div>
                              <div className="flex items-center gap-3 p-3 bg-rose-50 rounded-lg border border-rose-100">
                                  <span className="text-xl">⚔️</span>
                                  <div>
                                      <span className="font-bold text-rose-800 text-sm">相克/挑战: {deepData.interaction.foe}</span>
                                  </div>
                              </div>
                              <div className="p-4 bg-white rounded-lg border border-stone-200 text-sm text-stone-600 italic">
                                  "{deepData.interaction.dynamic}"
                              </div>
                          </div>
                      </section>
                  </div>

                  <div className="space-y-6">
                     <section>
                          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-stone-800 mb-4">
                              <span className="bg-stone-200 w-8 h-8 rounded-full flex items-center justify-center text-sm">3</span>
                              宫廷人物 (Court Personas)
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {[
                                  { rank: 'Page', ...deepData.court.page },
                                  { rank: 'Knight', ...deepData.court.knight },
                                  { rank: 'Queen', ...deepData.court.queen },
                                  { rank: 'King', ...deepData.court.king }
                              ].map((c) => (
                                  <div key={c.rank} className="p-3 border border-stone-200 rounded-lg bg-white hover:border-purple-300 transition-colors">
                                      <div className="text-xs font-bold text-stone-400 uppercase mb-1">{c.rank}</div>
                                      <div className="font-bold text-stone-800 text-sm mb-1">{c.title}</div>
                                      <p className="text-xs text-stone-500 leading-snug">{c.desc}</p>
                                  </div>
                              ))}
                          </div>
                      </section>

                      <section>
                          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-stone-800 mb-4">
                              <span className="bg-stone-200 w-8 h-8 rounded-full flex items-center justify-center text-sm">4</span>
                              数字旅程 (Ace to Ten)
                          </h3>
                          <div className="bg-gradient-to-r from-stone-50 to-white p-5 rounded-xl border border-stone-200 relative">
                              <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-transparent via-stone-300 to-transparent"></div>
                              <p className="text-stone-700 leading-relaxed text-sm pl-4 relative z-10">
                                  {deepData.journey}
                              </p>
                          </div>
                      </section>
                  </div>
              </div>
        </div>
    );
};

export default ElementsView;
