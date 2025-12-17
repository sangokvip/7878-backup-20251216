
import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { FULL_DECK } from '../../data/tarot-base';
import { useAuth } from '../../contexts/AuthContext';

const sanitizeHtml = (html: string): string => {
    if (!html) return "";
    return html
      .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gim, "")
      .replace(/<iframe\b[^>]*>([\s\S]*?)<\/iframe>/gim, "")
      .replace(/<object\b[^>]*>([\s\S]*?)<\/object>/gim, "")
      .replace(/on\w+="[^"]*"/g, "")
      .replace(/javascript:/gi, "");
};

const DeckArchitectureView: React.FC = () => {
    const data = [{ name: '大阿卡纳', value: 22, color: '#581c87' }, { name: '权杖 (火)', value: 14, color: '#c2410c' }, { name: '圣杯 (水)', value: 14, color: '#0e7490' }, { name: '宝剑 (风)', value: 14, color: '#475569' }, { name: '星币 (土)', value: 14, color: '#047857' }];
    
    // --- Logic for Encyclopedia ---
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState<string>('all');
    const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
    const [cols, setCols] = useState(3);
    const [aiAnalysis, setAiAnalysis] = useState<string>('');
    const [isAnalysing, setIsAnalysing] = useState(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);
    const [analysisCache, setAnalysisCache] = useState<Record<string, string>>({});
    const aiResultRef = useRef<HTMLDivElement>(null);
    const [cost, setCost] = useState(1);
    const { refreshProfile } = useAuth();

    const [cardDetails, setCardDetails] = useState<any>(null);
    const [recharts, setRecharts] = useState<any>(null);

    useEffect(() => {
        fetch('/api/tarot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'get_reg_status' }) }).then(res => res.json()).then(d => { if (d.cost_config?.single_card_analysis) setCost(d.cost_config.single_card_analysis); }).catch((e) => { if (import.meta.env.DEV) console.error(e); });
        const updateCols = () => { const w = window.innerWidth; if (w >= 1024) setCols(8); else if (w >= 768) setCols(6); else if (w >= 640) setCols(4); else setCols(3); };
        updateCols(); window.addEventListener('resize', updateCols); return () => window.removeEventListener('resize', updateCols);
    }, []);

    useEffect(() => {
        let cancelled = false;
        const w: any = window;
        const schedule = (fn: () => void) => {
            if (typeof w.requestIdleCallback === 'function') return w.requestIdleCallback(fn, { timeout: 1200 });
            return window.setTimeout(fn, 200);
        };
        const id = schedule(() => {
            import('recharts')
                .then((m) => { if (!cancelled) setRecharts(m); })
                .catch(() => {});
        });
        return () => {
            cancelled = true;
            if (typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(id);
            else clearTimeout(id);
        };
    }, []);

    useEffect(() => {
        if (selectedCardId && analysisCache[selectedCardId]) { setAiAnalysis(analysisCache[selectedCardId]); setAnalysisError(null); setIsAnalysing(false); } 
        else { setAiAnalysis(''); setAnalysisError(null); setIsAnalysing(false); }
    }, [selectedCardId]); 

    useEffect(() => {
        let cancelled = false;
        if (!selectedCardId) {
            setCardDetails(null);
            return;
        }
        const selected = FULL_DECK.find(c => c.id === selectedCardId) || null;
        if (!selected) {
            setCardDetails(null);
            return;
        }
        import('../../data/tarot-encyclopedia')
            .then((m) => {
                if (cancelled) return;
                setCardDetails(m.getCardExtraDetails(selected));
            })
            .catch(() => {
                if (cancelled) return;
                setCardDetails(null);
            });
        return () => { cancelled = true; };
    }, [selectedCardId]);

    useEffect(() => { if ((isAnalysing || aiAnalysis) && aiResultRef.current && aiAnalysis.length < 50) setTimeout(() => { aiResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 100); }, [isAnalysing, aiAnalysis]);

    const filteredCards = useMemo(() => FULL_DECK.filter(card => (card.name.includes(searchTerm) || card.keywords.includes(searchTerm)) && (filterType === 'all' || card.type === filterType)), [searchTerm, filterType]);
    const selectedCard = useMemo(() => FULL_DECK.find(c => c.id === selectedCardId) || null, [selectedCardId]);

    const handleCardClick = useCallback((id: string) => { if (selectedCardId === id) setSelectedCardId(null); else setSelectedCardId(id); }, [selectedCardId]);
    const handleAiAnalysis = useCallback(async () => {
        if (!selectedCard) return;
        if (analysisCache[selectedCard.id]) { setAiAnalysis(analysisCache[selectedCard.id]); return; }
        if (!confirm(`查看深度 AI 解析将消耗 ${cost} 积分。确定继续吗？`)) return;
        setIsAnalysing(true); setAiAnalysis(''); setAnalysisError(null);
        try {
            const { getTarotReading } = await import('../../services/geminiService');
            const result = await getTarotReading(`Analysis request for ${selectedCard.name}`, { 1: selectedCard }, 'single_card_definition', '单牌百科', undefined, (chunk) => setAiAnalysis(prev => prev + chunk));
            setAnalysisCache(prev => ({ ...prev, [selectedCard.id]: result })); refreshProfile();
        } catch (e: any) {
            if (import.meta.env.DEV) console.error("Analysis Failed", e);
            setAnalysisError(e.message || "AI 连接失败，请稍后重试。");
        } finally { setIsAnalysing(false); }
    }, [analysisCache, cost, refreshProfile, selectedCard]);

    const renderDetailPanel = () => {
        if (!selectedCard || !cardDetails) return null;
        return (
            <div key="detail-panel" className="col-span-full my-4 animate-fade-in w-full">
              <div className="bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden ring-1 ring-stone-900/5 relative">
                <div className={`p-6 md:p-8 flex items-center gap-6 ${selectedCard.type === 'major' ? 'bg-gradient-to-r from-purple-900 to-indigo-900 text-white' : selectedCard.type === 'wands' ? 'bg-gradient-to-r from-orange-700 to-red-800 text-white' : selectedCard.type === 'cups' ? 'bg-gradient-to-r from-cyan-700 to-blue-800 text-white' : selectedCard.type === 'swords' ? 'bg-gradient-to-r from-slate-600 to-slate-800 text-white' : 'bg-gradient-to-r from-emerald-700 to-green-900 text-white'}`}>
                  <div className="h-20 w-20 md:h-24 md:w-24 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-5xl md:text-6xl shadow-inner border border-white/20 flex-shrink-0">{selectedCard.icon}</div>
                  <div className="flex-grow">
                    <div className="flex flex-wrap items-center gap-3 mb-2"><h3 className="text-3xl md:text-4xl font-serif font-bold">{selectedCard.name}</h3><button onClick={(e) => { e.stopPropagation(); handleAiAnalysis(); }} disabled={isAnalysing || !!aiAnalysis} className={`ml-auto md:ml-2 border backdrop-blur-md px-4 py-1.5 rounded-full text-xs md:text-sm font-bold flex items-center gap-2 transition-all shadow-sm ${aiAnalysis ? 'bg-green-500/20 border-green-400 text-white cursor-default' : 'bg-white/10 hover:bg-white/20 border-white/40 active:scale-95'}`}>{isAnalysing ? (<><span className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full"></span><span>解析中...</span></>) : aiAnalysis ? (<><span>✓</span> 解析已完成</>) : (<><span>🤖</span> 查看详细牌义 (-{cost} 积分)</>)}</button><button onClick={(e) => { e.stopPropagation(); setSelectedCardId(null); }} className="md:hidden ml-2 text-white/70 hover:text-white">✕</button></div>
                    <div className="flex gap-2 text-sm md:text-base opacity-90 font-light"><span className="flex items-center gap-1">{selectedCard.type === 'major' ? '✦ 大阿卡纳' : selectedCard.type === 'wands' ? '🔥 火元素' : selectedCard.type === 'cups' ? '💧 水元素' : selectedCard.type === 'swords' ? '⚔️ 风元素' : '🌟 土元素'}</span><span>•</span><span>{selectedCard.keywords}</span></div>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2"><div className="p-6 md:p-8 bg-stone-50 border-b md:border-b-0 md:border-r border-stone-200"><h4 className="flex items-center gap-2 font-bold text-stone-800 mb-4 text-lg"><span className="text-xl">🖼️</span> 牌面意象 (Visuals)</h4><p className="text-stone-700 leading-relaxed text-justify font-serif">{cardDetails.imagery}</p></div><div className="p-6 md:p-8 space-y-6"><div><h4 className="flex items-center gap-2 font-bold text-emerald-700 mb-2"><span className="text-xl">▲</span> 正位含义 (Upright)</h4><p className="text-stone-600 leading-relaxed bg-emerald-50/50 p-4 rounded-lg border border-emerald-100">{cardDetails.upright}</p></div><div><h4 className="flex items-center gap-2 font-bold text-rose-700 mb-2"><span className="text-xl">▼</span> 逆位含义 (Reversed)</h4><p className="text-stone-600 leading-relaxed bg-rose-50/50 p-4 rounded-lg border border-rose-100">{cardDetails.reversed}</p></div></div></div>
                {(aiAnalysis || analysisError || isAnalysing) && (<div ref={aiResultRef} className="border-t border-stone-200 bg-gradient-to-b from-purple-50/50 to-white p-6 md:p-8 animate-fade-in"><div className="max-w-4xl mx-auto">{isAnalysing && !aiAnalysis && !analysisError && (<div className="flex flex-col items-center justify-center py-12"><div className="w-10 h-10 border-4 border-purple-200 border-t-purple-800 rounded-full animate-spin mb-4"></div><p className="text-stone-500 font-serif animate-pulse">正在以此牌面链接宇宙阿卡纳记录...大概需要20秒</p></div>)}{analysisError && <div className="text-center text-red-500 py-4 bg-red-50 rounded-lg border border-red-100 font-bold">{analysisError}</div>}{(aiAnalysis || (isAnalysing && aiAnalysis)) && (<div><h4 className="font-serif text-2xl font-bold text-purple-900 mb-6 flex items-center gap-3 border-b border-purple-200 pb-4"><span className="text-3xl">🔮</span> Adam Tarot 全方位深度解析{isAnalysing && <span className="text-sm font-sans font-normal text-stone-500 animate-pulse ml-2">正在输入...</span>}</h4><div className="text-stone-700 leading-loose font-serif ai-content text-lg min-h-[100px]" dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiAnalysis).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') }} />{isAnalysing && <div className="inline-block w-2 h-5 bg-purple-500 animate-pulse ml-1 align-middle"></div>}</div>)}</div></div>)}
              </div>
            </div>
        );
    };

    const renderGridItems = () => {
        const items = [];
        const selectedIndex = filteredCards.findIndex(c => c.id === selectedCardId);
        const selectedRow = selectedIndex !== -1 ? Math.floor(selectedIndex / cols) : -1;
        for (let i = 0; i < filteredCards.length; i++) {
            const card = filteredCards[i];
            items.push(
                <button key={card.id} onClick={() => handleCardClick(card.id)} className={`flex flex-col items-center justify-center p-3 rounded-lg border transition-all duration-300 aspect-[3/4] relative ${selectedCardId === card.id ? 'bg-purple-900 text-white border-purple-900 ring-4 ring-purple-100 scale-105 shadow-xl z-20' : 'bg-white text-stone-600 border-stone-200 hover:border-purple-300 hover:shadow-md hover:-translate-y-1'}`}><div className="text-3xl mb-1">{card.icon}</div><div className="text-xs font-bold text-center leading-tight">{card.name}</div>{selectedCardId === card.id && (<div className="absolute -bottom-2 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[8px] border-t-purple-900"></div>)}</button>
            );
            const currentRow = Math.floor(i / cols);
            const isEndOfRow = (i + 1) % cols === 0;
            const isLastCard = i === filteredCards.length - 1;
            if (selectedCardId && currentRow === selectedRow && (isEndOfRow || isLastCard)) { items.push(renderDetailPanel()); }
        }
        return items;
    };

    return (
        <div className="space-y-12 animate-fade-in">
             {/* Chart Section */}
             <div>
                <div className="mb-8">
                  <h2 className="font-serif text-2xl md:text-3xl font-bold text-purple-900 mb-4 border-l-4 border-yellow-600 pl-4">塔罗的宏观架构</h2>
                  <p className="text-stone-600 leading-relaxed text-lg">完整的塔罗系统由 <strong>78张牌</strong> 组成。</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="h-[350px] w-full">
                    {!recharts ? (
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-800 rounded-full animate-spin"></div>
                      </div>
                    ) : (
                      <recharts.ResponsiveContainer width="100%" height="100%">
                        <recharts.PieChart>
                          <recharts.Pie data={data} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                            {data.map((entry: any, index: number) => <recharts.Cell key={`cell-${index}`} fill={entry.color} />)}
                          </recharts.Pie>
                          <recharts.Tooltip />
                          <recharts.Legend verticalAlign="bottom" height={36} />
                        </recharts.PieChart>
                      </recharts.ResponsiveContainer>
                    )}
                  </div>
                  <div className="space-y-6">
                    <div className="bg-stone-50 p-6 rounded-xl border-l-4 border-purple-800 shadow-sm"><h3 className="font-bold text-purple-900 text-xl mb-2">大阿卡纳 (22张)</h3><p className="text-sm text-stone-700">The Fool (0) 到 The World (21)。象征原型能量。</p></div>
                    <div className="bg-stone-50 p-6 rounded-xl border-l-4 border-stone-500 shadow-sm"><h3 className="font-bold text-stone-800 text-xl mb-2">小阿卡纳 (56张)</h3><p className="text-sm text-stone-700">4组 x 14张。描述具体事件。</p></div>
                  </div>
                </div>
             </div>
             
             <hr className="border-stone-200" />
             
             {/* Deck Encyclopedia */}
             <div id="encyclopedia">
                <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                  <div><h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 mb-2 border-l-4 border-stone-500 pl-4">全牌图鉴与含义</h2><p className="text-stone-500 text-sm">点击卡牌可展开/收起详情。</p></div>
                  <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto"><input type="text" placeholder="搜索牌名或关键词..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="px-4 py-2 rounded-lg border border-stone-300 focus:ring-2 focus:ring-purple-500 outline-none bg-stone-50 text-sm w-full sm:w-64" /><select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="px-4 py-2 rounded-lg border border-stone-300 bg-white text-sm outline-none cursor-pointer"><option value="all">全部牌组</option><option value="major">大阿卡纳 (Major)</option><option value="wands">权杖 (Fire)</option><option value="cups">圣杯 (Water)</option><option value="swords">宝剑 (风)</option><option value="pentacles">星币 (Earth)</option></select></div>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 p-2 md:p-4 bg-stone-50 rounded-xl border border-stone-200 mb-8 items-start">
                  {renderGridItems()}
                  {filteredCards.length === 0 && <div className="col-span-full py-10 text-center text-stone-400">未找到匹配的卡牌</div>}
                </div>
             </div>
        </div>
    );
};

export default DeckArchitectureView;
