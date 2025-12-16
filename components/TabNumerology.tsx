
import React, { useState } from 'react';
import { BarChart, Bar, XAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Helmet } from 'react-helmet-async';
import { NUMEROLOGY_DATA } from '../data/tarot-encyclopedia';
import { TWO_LAYERS_PAIRS, THREE_ORDERS, VERTICAL_PATHS } from '../data/numerology-extra';

const TabNumerology: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number>(0); // Default to Ace (Index 0)

  const activeData = NUMEROLOGY_DATA[activeIndex];

  const handleNumberSelect = (index: number) => {
    setActiveIndex(index);
  };
  
  const getChartColor = (val: number) => {
      if (val < 40) return '#f43f5e'; // rose-500
      if (val < 70) return '#eab308'; // yellow-500
      return '#10b981'; // emerald-500
  };

  return (
    <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in space-y-16">
      <Helmet>
        <title>塔罗灵数流变 | 愚人之旅 | ADAM TAROT</title>
        <meta name="description" content="从灵数角度解析塔罗牌。探索Ace到10的能量演变，以及大阿卡纳的二阶与三阶愚人之旅，理解身心灵的进化阶梯。" />
        <meta name="keywords" content="塔罗灵数, 愚人之旅, 塔罗数字学, 大阿卡纳旅程, 塔罗进阶, 生命灵数" />
      </Helmet>

      {/* 1. Header Section */}
      <div>
        <h2 className="font-serif text-2xl md:text-3xl font-bold text-slate-700 mb-4 border-l-4 border-yellow-600 pl-4">
          灵数流变：从1到10的旅程
        </h2>
        <p className="text-stone-600 text-lg">
           数字是塔罗的骨架。从小阿卡纳的 1 (Ace) 到 10，展现了能量从萌芽到圆满的完整周期。
        </p>
      </div>

      {/* 2. Number Detail View (1-10) */}
      <div className="space-y-8">
          {/* Selector */}
          <div className="relative">
            <div className="flex overflow-x-auto pb-4 gap-3 no-scrollbar snap-x">
                {NUMEROLOGY_DATA.map((data, index) => {
                    const isActive = activeIndex === index;
                    return (
                        <button
                            key={data.num}
                            onClick={() => handleNumberSelect(index)}
                            className={`flex-shrink-0 w-16 h-20 md:w-20 md:h-24 rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-300 border-2 snap-center
                                ${isActive 
                                    ? 'bg-stone-800 border-stone-800 text-yellow-500 shadow-lg scale-105' 
                                    : 'bg-stone-50 border-stone-200 text-stone-400 hover:border-purple-300 hover:bg-white'
                                }`}
                        >
                            <span className={`font-serif font-bold text-2xl md:text-3xl ${isActive ? 'text-yellow-400' : 'text-stone-600'}`}>
                                {data.num}
                            </span>
                            <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">
                                {index === 0 ? 'Ace' : index === 10 ? 'Page' : data.label.split(' ')[0]}
                            </span>
                        </button>
                    )
                })}
            </div>
            <div className="absolute right-0 top-0 bottom-4 w-12 bg-gradient-to-l from-white to-transparent pointer-events-none md:hidden"></div>
          </div>

          {/* Card Content */}
          <div className="bg-white rounded-3xl border border-stone-200 shadow-xl overflow-hidden ring-1 ring-stone-900/5 transition-all">
              <div className="bg-stone-900 text-white p-6 md:p-8 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-10 opacity-10 font-serif text-9xl font-bold select-none">
                      {activeData.num}
                  </div>
                  <div className="relative z-10">
                      <div className="flex flex-col md:flex-row md:items-end gap-4 mb-4">
                          <h3 className="text-3xl md:text-4xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-amber-500">
                              {activeData.label}
                          </h3>
                          <span className="text-stone-400 font-serif italic text-lg pb-1">
                              —— {activeData.mean}
                          </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                          {activeData.keywords.map(k => (
                              <span key={k} className="px-2 py-1 bg-white/10 rounded text-xs text-stone-300 border border-white/10">
                                  #{k}
                              </span>
                          ))}
                      </div>
                  </div>
              </div>

              <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                      <p className="text-stone-700 leading-relaxed text-justify text-base font-serif">
                          {activeData.philosophy}
                      </p>
                      <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 text-stone-800 text-sm italic">
                           💡 "{activeData.advice}"
                      </div>
                  </div>
                  <div className="lg:col-span-1 grid grid-cols-1 gap-2">
                      {activeData.cards.map((c, i) => (
                        <div key={i} className="flex items-center gap-3 p-2 rounded-lg border border-stone-100 bg-stone-50/50">
                            <span className="text-xl">{c.icon}</span>
                            <div>
                                <div className="font-bold text-xs text-stone-700">{c.name}</div>
                                <div className="text-[10px] text-stone-400">{c.desc}</div>
                            </div>
                        </div>
                      ))}
                  </div>
              </div>
          </div>
          
          {/* Chart */}
          <div className="h-[200px] w-full border-t border-stone-100 pt-6">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={NUMEROLOGY_DATA} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e4" />
                  <XAxis dataKey="num" tick={{fill: '#a8a29e', fontSize: 10}} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{fill: '#f5f5f4'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="stability" radius={[4, 4, 0, 0]} onClick={(data, index) => handleNumberSelect(index)} cursor="pointer">
                    {NUMEROLOGY_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getChartColor(entry.stability)} opacity={activeIndex === index ? 1 : 0.3} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
          </div>
      </div>

      <hr className="border-stone-200" />

      {/* 3. The Two Layers (Decimal Progression) */}
      <div>
         <div className="mb-8">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 mb-4 border-l-4 border-indigo-600 pl-4">
              二阶愚人之旅：十进位的对应 (The Two Layers)
            </h2>
            <p className="text-stone-600 leading-relaxed mb-4">
              如果我们将1到10号牌排成一列，再将11到20号牌排在下方，会发现它们在灵数上存在着深刻的上下对应关系。
              <span className="font-bold text-indigo-800">上层（1-10）</span>通常代表力量的初次展现与外在事件，而<span className="font-bold text-indigo-800">下层（11-20）</span>则代表该能量的内化、升华与灵性层面的运作。
            </p>
            <div className="flex items-center gap-4 text-sm text-stone-500 italic bg-stone-50 p-3 rounded-lg border border-stone-200 inline-block">
               <span>🥚 起点: 0 愚人 (The Fool)</span>
               <span className="text-stone-300">|</span>
               <span>🌍 终点: 21 世界 (The World)</span>
            </div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {TWO_LAYERS_PAIRS.map((pair) => (
                <div key={pair.id} className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-shadow">
                    <div className="bg-stone-100/50 p-2 text-center text-xs font-bold text-stone-500 uppercase tracking-wider border-b border-stone-100">
                        {pair.theme}
                    </div>
                    <div className="flex-grow flex flex-col">
                        {/* Top Card */}
                        <div className="p-3 flex items-center gap-3 border-b border-stone-100 bg-white group-hover:bg-indigo-50/30 transition-colors">
                            <div className="w-8 h-8 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center text-lg shadow-sm">
                                {pair.top.icon}
                            </div>
                            <div>
                                <div className="text-xs font-bold text-stone-800">{pair.top.num} {pair.top.name}</div>
                                <div className="text-[10px] text-stone-500">{pair.top.desc}</div>
                            </div>
                        </div>
                        {/* Bottom Card */}
                        <div className="p-3 flex items-center gap-3 bg-stone-50 group-hover:bg-indigo-50 transition-colors">
                            <div className="w-8 h-8 rounded bg-purple-100 text-purple-700 flex items-center justify-center text-lg shadow-sm">
                                {pair.bottom.icon}
                            </div>
                            <div>
                                <div className="text-xs font-bold text-stone-800">{pair.bottom.num} {pair.bottom.name}</div>
                                <div className="text-[10px] text-stone-500">{pair.bottom.desc}</div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
         </div>
      </div>

      <hr className="border-stone-200" />

      {/* 4. The Three Orders (Septenaries) - HORIZONTAL */}
      <div>
          <div className="mb-8">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 mb-4 border-l-4 border-purple-600 pl-4">
              三阶愚人之旅：横向的意识演化 (The Three Orders)
            </h2>
            <p className="text-stone-600 leading-relaxed">
              除了十进位，大阿卡纳常被分为三组七张牌，分别对应人类意识进化的三个层面：
              <span className="font-bold text-blue-700">显意识 (Body)</span>、
              <span className="font-bold text-purple-700">潜意识 (Mind)</span> 与 
              <span className="font-bold text-amber-700">超意识 (Spirit)</span>。
            </p>
          </div>

          <div className="space-y-6">
              {THREE_ORDERS.map((order) => (
                  <div key={order.id} className={`rounded-2xl border bg-gradient-to-r ${order.color} p-6 shadow-sm`}>
                      <div className="flex flex-col md:flex-row md:items-start gap-6">
                          {/* Header Info */}
                          <div className="md:w-1/3 flex-shrink-0">
                              <div className="flex items-center gap-3 mb-2">
                                  <div className={`text-3xl font-bold opacity-20`}>0{order.id}</div>
                                  <h3 className="font-serif text-xl font-bold">{order.title}</h3>
                              </div>
                              <div className={`inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/60 border mb-4 shadow-sm ${order.iconColor}`}>
                                  {order.concept}
                              </div>
                              <p className="text-sm leading-relaxed opacity-90 text-justify">
                                  {order.desc}
                              </p>
                          </div>

                          {/* Cards Visual */}
                          <div className="md:w-2/3 grid grid-cols-7 gap-2">
                              {order.cards.map((card, idx) => (
                                  <div key={idx} className="flex flex-col items-center gap-2 group cursor-default">
                                      <div className={`w-full aspect-[2/3] bg-white rounded-lg flex items-center justify-center text-2xl border border-black/5 shadow-sm transition-transform group-hover:-translate-y-1 group-hover:shadow-md ${order.iconColor}`}>
                                          {card.icon}
                                      </div>
                                      <div className="text-[10px] font-bold text-center leading-none opacity-60 group-hover:opacity-100 transition-opacity">
                                          <span className="block mb-0.5">{card.num}</span>
                                          {card.name}
                                      </div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  </div>
              ))}
          </div>
      </div>

      <hr className="border-stone-200" />

      {/* 5. The Seven Vertical Paths */}
      <div>
          <div className="mb-8">
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 mb-4 border-l-4 border-pink-600 pl-4">
              纵向的七重阶梯：深层共鸣 (The Seven Vertical Paths)
            </h2>
            <p className="text-stone-600 leading-relaxed">
              如果不横向看，而是将这三层排列成 7 列（如 1-8-15），我们会发现每一列都探讨了同一个生命课题，但深度逐层递进。
              这是从<span className="font-bold text-blue-600">表层行为</span>，到<span className="font-bold text-purple-600">内在修养</span>，再到<span className="font-bold text-amber-600">灵魂考验</span>的升华。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
              {VERTICAL_PATHS.map((path) => (
                  <div key={path.id} className="bg-stone-50 rounded-xl border border-stone-200 p-4 flex flex-col hover:border-pink-300 hover:shadow-md transition-all">
                      <div className="font-bold text-stone-800 mb-3 text-center border-b border-stone-200 pb-2 bg-white/50 rounded-lg">
                          {path.title}
                      </div>
                      
                      {/* The Pillar Visual */}
                      <div className="flex flex-col gap-2 mb-4">
                          {path.cards.map((card, idx) => (
                              <div key={idx} className={`p-2 rounded-lg text-center text-xs font-bold border
                                  ${idx === 0 ? 'bg-blue-50 text-blue-800 border-blue-100' : 
                                    idx === 1 ? 'bg-purple-50 text-purple-800 border-purple-100' : 
                                    'bg-amber-50 text-amber-800 border-amber-100'}`}>
                                  <span className="opacity-60 mr-1">{card.n}</span>
                                  {card.t}
                              </div>
                          ))}
                      </div>

                      <div className="text-[11px] text-stone-500 leading-relaxed text-justify mt-auto">
                          {path.desc}
                      </div>
                  </div>
              ))}
          </div>
      </div>

    </div>
  );
};

export default TabNumerology;
