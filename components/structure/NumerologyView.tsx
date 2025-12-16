
import React, { useState } from 'react';
import { BarChart, Bar, XAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { NUMEROLOGY_DATA } from '../../data/tarot-encyclopedia';

const NumerologyView: React.FC = () => {
    const [activeIndex, setActiveIndex] = useState<number>(0);
    const activeData = NUMEROLOGY_DATA[activeIndex];
    
    const handleNumberSelect = (index: number) => { setActiveIndex(index); };
    const getChartColor = (val: number) => { if (val < 40) return '#f43f5e'; if (val < 70) return '#eab308'; return '#10b981'; };

    // --- Static Data for Numerology ---
    const TWO_LAYERS_PAIRS = [
        { id: 1, theme: "力量的展现 (Power)", top: { num: 'I', name: '魔术师', icon: '🪄', desc: '力量的完全开展' }, bottom: { num: 'XI', name: '正义', icon: '⚖️', desc: '力量的理性使用' } },
        { id: 2, theme: "内在的智慧 (Wisdom)", top: { num: 'II', name: '女祭司', icon: '📜', desc: '静默与直觉' }, bottom: { num: 'XII', name: '倒吊人', icon: '🙃', desc: '无为与新视角' } },
        { id: 3, theme: "生命的过程 (Life)", top: { num: 'III', name: '女皇', icon: '👑', desc: '生命的丰饶开展' }, bottom: { num: 'XIII', name: '死神', icon: '💀', desc: '生命的转化结束' } },
        { id: 4, theme: "秩序与调和 (Order)", top: { num: 'IV', name: '皇帝', icon: '🏰', desc: '建立权威统治' }, bottom: { num: 'XIV', name: '节制', icon: '🍷', desc: '寻求和平妥协' } },
        { id: 5, theme: "信仰与物质 (Belief)", top: { num: 'V', name: '教皇', icon: '⛪', desc: '灵性的传统指引' }, bottom: { num: 'XV', name: '恶魔', icon: '👿', desc: '物欲的沉沦束缚' } },
        { id: 6, theme: "选择与剧变 (Choice)", top: { num: 'VI', name: '恋人', icon: '💞', desc: '上天的祝福与爱' }, bottom: { num: 'XVI', name: '高塔', icon: '⚡', desc: '上天的雷罚剧变' } },
        { id: 7, theme: "胜利与宁静 (Victory)", top: { num: 'VII', name: '战车', icon: '🛒', desc: '外在的意志胜利' }, bottom: { num: 'XVII', name: '星星', icon: '✨', desc: '内在的宁静希望' } },
        { id: 8, theme: "力量的转化 (Strength)", top: { num: 'VIII', name: '力量', icon: '🦁', desc: '柔性克刚的韧性' }, bottom: { num: 'XVIII', name: '月亮', icon: '🌙', desc: '克服内在的恐惧' } },
        { id: 9, theme: "追寻与光明 (Seeking)", top: { num: 'IX', name: '隐士', icon: '🕯️', desc: '独自的灵性追寻' }, bottom: { num: 'XIX', name: '太阳', icon: '☀️', desc: '获得的全面胜利' } },
        { id: 10, theme: "宿命与感召 (Karma)", top: { num: 'X', name: '命运之轮', icon: '🎡', desc: '外在命运的流转' }, bottom: { num: 'XX', name: '审判', icon: '🎺', desc: '内在灵魂的感召' } }
    ];
    const THREE_ORDERS = [
        { id: 1, title: "第一阶：显意识与身", range: "I - VII", concept: "身 (Body)", desc: "愚人在这一阶段主要关注外在世界，学习如何在这个社会中生存、建立身份、运用力量。", color: "from-blue-50 to-white border-blue-200 text-blue-900", iconColor: "text-blue-600", cards: [{ num: 'I', name: '魔术师', icon: '🪄' }, { num: 'II', name: '女祭司', icon: '📜' }, { num: 'III', name: '女皇', icon: '👑' }, { num: 'IV', name: '皇帝', icon: '🏰' }, { num: 'V', name: '教皇', icon: '⛪' }, { num: 'VI', name: '恋人', icon: '💞' }, { num: 'VII', name: '战车', icon: '🛒' }] },
        { id: 2, title: "第二阶：潜意识与心", range: "VIII - XIV", concept: "心 (Mind)", desc: "愚人开始向内转，脱离对外在名利的单纯追求。他在“力量”中学会克制，在“隐士”中学会独处，在“死神”中经历转化。", color: "from-purple-50 to-white border-purple-200 text-purple-900", iconColor: "text-purple-600", cards: [{ num: 'VIII', name: '力量', icon: '🦁' }, { num: 'IX', name: '隐士', icon: '🕯️' }, { num: 'X', name: '命运之轮', icon: '🎡' }, { num: 'XI', name: '正义', icon: '⚖️' }, { num: 'XII', name: '倒吊人', icon: '🙃' }, { num: 'XIII', name: '死神', icon: '💀' }, { num: 'XIV', name: '节制', icon: '🍷' }] },
        { id: 3, title: "第三阶：超意识与灵", range: "XV - XXI", concept: "灵 (Spirit)", desc: "这是通往开悟的必经之路。愚人必须面对最深层的恐惧，穿越幻象，最终获得宇宙意识。", color: "from-amber-50 to-white border-amber-200 text-amber-900", iconColor: "text-amber-600", cards: [{ num: 'XV', name: '恶魔', icon: '👿' }, { num: 'XVI', name: '高塔', icon: '⚡' }, { num: 'XVII', name: '星星', icon: '✨' }, { num: 'XVIII', name: '月亮', icon: '🌙' }, { num: 'XIX', name: '太阳', icon: '☀️' }, { num: 'XX', name: '审判', icon: '🎺' }, { num: 'XXI', name: '世界', icon: '🌍' }] }
    ];
    const VERTICAL_PATHS = [
        { id: 1, title: "第1柱：能力与束缚", cards: [{ n: 'I', t: '魔术师' }, { n: 'VIII', t: '力量' }, { n: 'XV', t: '恶魔' }], desc: "关于「能动性」的课题。" },
        { id: 2, title: "第2柱：智慧与启示", cards: [{ n: 'II', t: '女祭司' }, { n: 'IX', t: '隐士' }, { n: 'XVI', t: '高塔' }], desc: "关于「知晓」的课题。" },
        { id: 3, title: "第3柱：创造与自然", cards: [{ n: 'III', t: '女皇' }, { n: 'X', t: '命运之轮' }, { n: 'XVII', t: '星星' }], desc: "关于「自然法则」的课题。" },
        { id: 4, title: "第4柱：秩序与现实", cards: [{ n: 'IV', t: '皇帝' }, { n: 'XI', t: '正义' }, { n: 'XVIII', t: '月亮' }], desc: "关于「规则」的课题。" },
        { id: 5, title: "第5柱：教导与悟道", cards: [{ n: 'V', t: '教皇' }, { n: 'XII', t: '倒吊人' }, { n: 'XIX', t: '太阳' }], desc: "关于「信仰」的课题。" },
        { id: 6, title: "第6柱：抉择与重生", cards: [{ n: 'VI', t: '恋人' }, { n: 'XIII', t: '死神' }, { n: 'XX', t: '审判' }], desc: "关于「转化」的课题。" },
        { id: 7, title: "第7柱：胜利与圆满", cards: [{ n: 'VII', t: '战车' }, { n: 'XIV', t: '节制' }, { n: 'XXI', t: '世界' }], desc: "关于「成功」的课题。" }
    ];

    return (
        <div className="space-y-16 animate-fade-in">
             {/* Header Section */}
             <div>
                <h2 className="font-serif text-2xl md:text-3xl font-bold text-slate-700 mb-4 border-l-4 border-yellow-600 pl-4">
                  灵数流变：从1到10的旅程
                </h2>
                <p className="text-stone-600 text-lg">
                   数字是塔罗的骨架。从小阿卡纳的 1 (Ace) 到 10，展现了能量从萌芽到圆满的完整周期。
                </p>
             </div>
             
             {/* 1-10 Slider */}
             <div className="space-y-8">
                <div className="relative">
                    <div className="flex overflow-x-auto pb-4 gap-3 no-scrollbar snap-x">
                        {NUMEROLOGY_DATA.map((data, index) => {
                            const isActive = activeIndex === index;
                            return (
                                <button key={data.num} onClick={() => handleNumberSelect(index)} className={`flex-shrink-0 w-16 h-20 md:w-20 md:h-24 rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-300 border-2 snap-center ${isActive ? 'bg-stone-800 border-stone-800 text-yellow-500 shadow-lg scale-105' : 'bg-stone-50 border-stone-200 text-stone-400 hover:border-purple-300 hover:bg-white'}`}>
                                    <span className={`font-serif font-bold text-2xl md:text-3xl ${isActive ? 'text-yellow-400' : 'text-stone-600'}`}>{data.num}</span>
                                    <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">{index === 0 ? 'Ace' : index === 10 ? 'Page' : data.label.split(' ')[0]}</span>
                                </button>
                            )
                        })}
                    </div>
                </div>
                {/* Content Card */}
                <div className="bg-white rounded-3xl border border-stone-200 shadow-xl overflow-hidden ring-1 ring-stone-900/5 transition-all">
                    <div className="bg-stone-900 text-white p-6 md:p-8 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-10 opacity-10 font-serif text-9xl font-bold select-none">{activeData.num}</div>
                        <div className="relative z-10">
                            <div className="flex flex-col md:flex-row md:items-end gap-4 mb-4">
                                <h3 className="text-3xl md:text-4xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 to-amber-500">{activeData.label}</h3>
                                <span className="text-stone-400 font-serif italic text-lg pb-1">—— {activeData.mean}</span>
                            </div>
                            <div className="flex flex-wrap gap-2">{activeData.keywords.map(k => (<span key={k} className="px-2 py-1 bg-white/10 rounded text-xs text-stone-300 border border-white/10">#{k}</span>))}</div>
                        </div>
                    </div>
                    <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-6">
                            <p className="text-stone-700 leading-relaxed text-justify text-base font-serif">{activeData.philosophy}</p>
                            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 text-stone-800 text-sm italic">💡 "{activeData.advice}"</div>
                        </div>
                        <div className="lg:col-span-1 grid grid-cols-1 gap-2">{activeData.cards.map((c, i) => (<div key={i} className="flex items-center gap-3 p-2 rounded-lg border border-stone-100 bg-stone-50/50"><span className="text-xl">{c.icon}</span><div><div className="font-bold text-xs text-stone-700">{c.name}</div><div className="text-[10px] text-stone-400">{c.desc}</div></div></div>))}</div>
                    </div>
                </div>
                {/* Chart */}
                <div className="h-[200px] w-full border-t border-stone-100 pt-6">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={NUMEROLOGY_DATA} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e4" />
                          <XAxis dataKey="num" tick={{fill: '#a8a29e', fontSize: 10}} axisLine={false} tickLine={false} />
                          <Tooltip cursor={{fill: '#f5f5f4'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                          <Bar dataKey="stability" radius={[4, 4, 0, 0]} onClick={(data, index) => handleNumberSelect(index)} cursor="pointer">{NUMEROLOGY_DATA.map((entry, index) => (<Cell key={`cell-${index}`} fill={getChartColor(entry.stability)} opacity={activeIndex === index ? 1 : 0.3} />))}</Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
             </div>

             {/* ... Two Layers & Three Orders Sections ... */}
             <hr className="border-stone-200" />
             
             {/* Two Layers */}
             <div>
                <div className="mb-8">
                   <h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 mb-4 border-l-4 border-indigo-600 pl-4">二阶愚人之旅：十进位的对应</h2>
                   <p className="text-stone-600 leading-relaxed">上层（1-10）代表力量的初次展现，下层（11-20）代表内化与升华。</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {TWO_LAYERS_PAIRS.map((pair) => (
                        <div key={pair.id} className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-shadow">
                            <div className="bg-stone-100/50 p-2 text-center text-xs font-bold text-stone-500 uppercase tracking-wider border-b border-stone-100">{pair.theme}</div>
                            <div className="flex-grow flex flex-col">
                                <div className="p-3 flex items-center gap-3 border-b border-stone-100 bg-white group-hover:bg-indigo-50/30 transition-colors">
                                    <div className="w-8 h-8 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center text-lg shadow-sm">{pair.top.icon}</div>
                                    <div><div className="text-xs font-bold text-stone-800">{pair.top.num} {pair.top.name}</div><div className="text-[10px] text-stone-500">{pair.top.desc}</div></div>
                                </div>
                                <div className="p-3 flex items-center gap-3 bg-stone-50 group-hover:bg-indigo-50 transition-colors">
                                    <div className="w-8 h-8 rounded bg-purple-100 text-purple-700 flex items-center justify-center text-lg shadow-sm">{pair.bottom.icon}</div>
                                    <div><div className="text-xs font-bold text-stone-800">{pair.bottom.num} {pair.bottom.name}</div><div className="text-[10px] text-stone-500">{pair.bottom.desc}</div></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
             </div>

             <hr className="border-stone-200" />
             
             {/* Three Orders */}
             <div>
                  <div className="mb-8"><h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 mb-4 border-l-4 border-purple-600 pl-4">三阶愚人之旅：意识演化</h2></div>
                  <div className="space-y-6">
                      {THREE_ORDERS.map((order) => (
                          <div key={order.id} className={`rounded-2xl border bg-gradient-to-r ${order.color} p-6 shadow-sm`}>
                              <div className="flex flex-col md:flex-row md:items-start gap-6">
                                  <div className="md:w-1/3 flex-shrink-0">
                                      <h3 className="font-serif text-xl font-bold mb-2">{order.title}</h3>
                                      <p className="text-sm leading-relaxed opacity-90">{order.desc}</p>
                                  </div>
                                  <div className="md:w-2/3 grid grid-cols-7 gap-2">
                                      {order.cards.map((card, idx) => (
                                          <div key={idx} className="flex flex-col items-center gap-2 group"><div className={`w-full aspect-[2/3] bg-white rounded-lg flex items-center justify-center text-2xl border border-black/5 shadow-sm transition-transform group-hover:-translate-y-1 ${order.iconColor}`}>{card.icon}</div><div className="text-[10px] font-bold text-center leading-none opacity-60 group-hover:opacity-100">{card.name}</div></div>
                                      ))}
                                  </div>
                              </div>
                          </div>
                      ))}
                  </div>
             </div>
             
             {/* 7 Pillars */}
             <div>
                  <div className="mb-8"><h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 mb-4 border-l-4 border-pink-600 pl-4">纵向的七重阶梯</h2></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
                      {VERTICAL_PATHS.map((path) => (
                          <div key={path.id} className="bg-stone-50 rounded-xl border border-stone-200 p-4 flex flex-col hover:border-pink-300 hover:shadow-md transition-all">
                              <div className="font-bold text-stone-800 mb-3 text-center border-b border-stone-200 pb-2 bg-white/50 rounded-lg">{path.title}</div>
                              <div className="flex flex-col gap-2 mb-4">
                                  {path.cards.map((card, idx) => (
                                      <div key={idx} className={`p-2 rounded-lg text-center text-xs font-bold border ${idx === 0 ? 'bg-blue-50 text-blue-800 border-blue-100' : idx === 1 ? 'bg-purple-50 text-purple-800 border-purple-100' : 'bg-amber-50 text-amber-800 border-amber-100'}`}><span className="opacity-60 mr-1">{card.n}</span>{card.t}</div>
                                  ))}
                              </div>
                              <div className="text-[11px] text-stone-500 leading-relaxed text-justify mt-auto">{path.desc}</div>
                          </div>
                      ))}
                  </div>
             </div>
        </div>
    );
};

export default NumerologyView;
