
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { DrawnCard, Card } from '../types';
import { FULL_DECK } from '../data/tarot-base';
import { PRACTICE_QUESTIONS, SPREADS, SPREAD_CATEGORIES, MARKET_OPTIONS } from '../data/spreads';
import { getTarotReading, getTarotChatStream, sanitizeHtml } from '../services/geminiService';
import { useAuth } from '../contexts/AuthContext';
import { getSpreadTheme } from '../data/simulation-themes';
import CardSelectorModal from './simulation/CardSelectorModal';
import SpreadBoard from './simulation/SpreadBoard';
import { useToast } from './ui/ToastContext';

interface TabSimulationProps {
  isActive?: boolean;
}

const TabSimulation: React.FC<TabSimulationProps> = ({ isActive = true }) => {
  const SPREAD_ACTIVE_BG_BY_THEME: Record<string, string> = {
    default: 'bg-purple-500',
    love: 'bg-rose-500',
    soccer: 'bg-emerald-500',
    wealth: 'bg-yellow-500',
    intellect: 'bg-blue-500',
    nature: 'bg-amber-500'
  };

  const [question, setQuestion] = useState('');
  const [homeTeam, setHomeTeam] = useState('');
  const [awayTeam, setAwayTeam] = useState('');
  const [matchDate, setMatchDate] = useState(new Date().toISOString().split('T')[0]);
  const [stockMarket, setStockMarket] = useState('CN');
  
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [allowReversal, setAllowReversal] = useState(true);
  const [activeCategoryId, setActiveCategoryId] = useState('classic');
  const [activeSpreadId, setActiveSpreadId] = useState<keyof typeof SPREADS>('holy_triangle');
  const activeSpread = SPREADS[activeSpreadId];
  const currentTheme = getSpreadTheme(activeSpreadId);
  const activeSpreadBtnBg = SPREAD_ACTIVE_BG_BY_THEME[currentTheme.id] || SPREAD_ACTIVE_BG_BY_THEME.default;

  const [drawnCards, setDrawnCards] = useState<Record<number, DrawnCard | null>>({});
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});

  const [isDealt, setIsDealt] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiResponse, setAiResponse] = useState<string>(''); 
  const [aiError, setAiError] = useState<string | null>(null);
  
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'model'; content: string }[]>([]);
  const [followUpInput, setFollowUpInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSelectPos, setCurrentSelectPos] = useState<number | null>(null);
  const [manualReversal, setManualReversal] = useState(false);
  const [filter, setFilter] = useState('all');
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);

  const { showToast } = useToast();

  const aiResultRef = useRef<HTMLDivElement>(null);
  const readingAbortRef = useRef<AbortController | null>(null);
  const chatAbortRef = useRef<AbortController | null>(null);

  const aiStreamBufferRef = useRef<string>('');
  const aiStreamFlushTimerRef = useRef<number | null>(null);
  const chatStreamBufferRef = useRef<string>('');
  const chatStreamFlushTimerRef = useRef<number | null>(null);

  const didAutoScrollReadingRef = useRef(false);

  const isSoccerSpread = activeSpreadId === 'soccer_regular' || activeSpreadId === 'soccer_knockout';
  const isStockSpread = activeSpreadId === 'stock_pentagram' || activeSpreadId === 'stock_cross';

  const { refreshProfile, systemConfig, user } = useAuth();

  // Calculate cost based on system config
  const cost = systemConfig?.cost_config?.spread_overrides?.[activeSpreadId] ?? systemConfig?.cost_config?.default_spread ?? null;
  const freeCredits = systemConfig?.regular_credits ?? 5; // Fallback display

  const resetCards = () => {
    const initialCards: Record<number, null> = {};
    const initialFlipped: Record<number, boolean> = {};
    activeSpread.positions.forEach(pos => {
      initialCards[pos.id] = null;
      initialFlipped[pos.id] = false;
    });
    setDrawnCards(initialCards);
    setFlipped(initialFlipped);
    setAiResponse('');
    setAiError(null);
    setChatHistory([]); // Reset chat
    setSelectedCardId(null);
  };

  const resetAll = () => {
      resetCards();
      setIsDealt(false);
      setIsShuffling(false);
  };

  useEffect(() => {
    resetAll();
    if (activeSpreadId === 'four_seasons') setQuestion("我在接下来的一个季度中的综合运势？");
    else if (activeSpreadId === 'secret_crush') setQuestion("我和暗恋的TA会有结果吗？");
    else if (activeSpreadId === 'object_search_7') setQuestion("我的东西丢在哪里了？");
    else if (activeSpreadId === 'development_trend') setQuestion("关于目前处境及未来发展趋势？");
    else if (isStockSpread) setQuestion(""); 
    else setQuestion('');
    setHomeTeam(''); setAwayTeam(''); setMatchDate(new Date().toISOString().split('T')[0]);
  }, [activeSpreadId]);

  const handleCategoryChange = (categoryId: string) => {
    React.startTransition(() => {
      setActiveCategoryId(categoryId);
      const category = SPREAD_CATEGORIES.find(c => c.id === categoryId);
      if (category && category.spreads.length > 0) setActiveSpreadId(category.spreads[0] as keyof typeof SPREADS);
    });
  };

  useEffect(() => {
    if (!loadingAI) {
      didAutoScrollReadingRef.current = false;
      return;
    }
    if (didAutoScrollReadingRef.current) return;
    if (aiResultRef.current) {
      didAutoScrollReadingRef.current = true;
      aiResultRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [loadingAI]);

  useEffect(() => {
    if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isChatLoading]);

  const clearAiFlushTimer = () => {
    if (aiStreamFlushTimerRef.current !== null) {
      window.clearTimeout(aiStreamFlushTimerRef.current);
      aiStreamFlushTimerRef.current = null;
    }
  };

  const clearChatFlushTimer = () => {
    if (chatStreamFlushTimerRef.current !== null) {
      window.clearTimeout(chatStreamFlushTimerRef.current);
      chatStreamFlushTimerRef.current = null;
    }
  };

  const flushAiBufferNow = useCallback(() => {
    clearAiFlushTimer();
    const buf = aiStreamBufferRef.current;
    if (!buf) return;
    aiStreamBufferRef.current = '';
    setAiResponse((prev) => prev + buf);
  }, []);

  const appendAiChunk = useCallback((chunk: string) => {
    aiStreamBufferRef.current += chunk;
    if (aiStreamFlushTimerRef.current !== null) return;
    aiStreamFlushTimerRef.current = window.setTimeout(() => {
      aiStreamFlushTimerRef.current = null;
      flushAiBufferNow();
    }, 60);
  }, [flushAiBufferNow]);

  const flushChatBufferNow = useCallback(() => {
    clearChatFlushTimer();
    const buf = chatStreamBufferRef.current;
    if (!buf) return;
    chatStreamBufferRef.current = '';
    setChatHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      const others = prev.slice(0, -1);
      return [...others, { ...last, content: (last.content || '') + buf }];
    });
  }, []);

  const appendChatChunk = useCallback((chunk: string) => {
    chatStreamBufferRef.current += chunk;
    if (chatStreamFlushTimerRef.current !== null) return;
    chatStreamFlushTimerRef.current = window.setTimeout(() => {
      chatStreamFlushTimerRef.current = null;
      flushChatBufferNow();
    }, 60);
  }, [flushChatBufferNow]);

  useEffect(() => {
    if (isActive) return;
    if (readingAbortRef.current) readingAbortRef.current.abort();
    if (chatAbortRef.current) chatAbortRef.current.abort();
    readingAbortRef.current = null;
    chatAbortRef.current = null;
    setLoadingAI(false);
    setIsChatLoading(false);
    aiStreamBufferRef.current = '';
    chatStreamBufferRef.current = '';
    clearAiFlushTimer();
    clearChatFlushTimer();
  }, [isActive]);

  useEffect(() => {
    return () => {
      if (readingAbortRef.current) readingAbortRef.current.abort();
      if (chatAbortRef.current) chatAbortRef.current.abort();
      readingAbortRef.current = null;
      chatAbortRef.current = null;
      clearAiFlushTimer();
      clearChatFlushTimer();
    };
  }, []);

  const handleDraw = () => {
    setIsShuffling(true); resetCards();
    setTimeout(() => {
      const newCards: Record<number, DrawnCard> = {};
      const newFlipped: Record<number, boolean> = {};
      if (activeSpreadId === 'four_seasons') {
        const majors = FULL_DECK.filter(c => c.type === 'major');
        const wands = FULL_DECK.filter(c => c.type === 'wands');
        const cups = FULL_DECK.filter(c => c.type === 'cups');
        const swords = FULL_DECK.filter(c => c.type === 'swords');
        const pentacles = FULL_DECK.filter(c => c.type === 'pentacles');
        const getRandom = (deck: Card[]) => deck[Math.floor(Math.random() * deck.length)];
        const drawMap: Record<number, Card> = { 1: getRandom(majors), 2: getRandom(wands), 3: getRandom(cups), 4: getRandom(swords), 5: getRandom(pentacles) };
        activeSpread.positions.forEach((pos) => { const isRev = allowReversal ? (Math.random() < 0.5) : false; newCards[pos.id] = { ...drawMap[pos.id], isReversed: isRev }; newFlipped[pos.id] = false; });
      } else {
        const shuffled = [...FULL_DECK].sort(() => 0.5 - Math.random());
        activeSpread.positions.forEach((pos, index) => { const isRev = allowReversal ? (Math.random() < 0.5) : false; newCards[pos.id] = { ...shuffled[index], isReversed: isRev }; newFlipped[pos.id] = false; });
      }
      setDrawnCards(newCards); setFlipped(newFlipped); setIsDealt(true); setIsShuffling(false);
    }, 600);
  };

  const handleFlipAll = () => {
    if (!isDealt || isShuffling) return;
    const newFlipped: Record<number, boolean> = { ...flipped };
    activeSpread.positions.forEach(pos => newFlipped[pos.id] = true);
    setFlipped(newFlipped);
  };

  const handleCardClickWithSelection = useCallback((pos: number) => {
    if (mode === 'auto') { 
        if (!isDealt) { showToast("请先点击'洗牌与抽牌'按钮。", "info"); return; }
        if (!flipped[pos]) setFlipped(prev => ({ ...prev, [pos]: true })); 
        setSelectedCardId(prev => prev === pos ? null : pos); 
    } else { 
        setCurrentSelectPos(pos); 
        setIsModalOpen(true); 
    }
  }, [mode, isDealt, flipped]);

  const handleManualSelect = (card: Card) => {
    if (!currentSelectPos) return;
    setDrawnCards(prev => ({ ...prev, [currentSelectPos]: { ...card, isReversed: manualReversal } })); setFlipped(prev => ({ ...prev, [currentSelectPos]: true })); setIsModalOpen(false);
  };

  const handleAIReading = async () => {
    const allPresent = activeSpread.positions.every(pos => drawnCards[pos.id] !== null);
    if (!allPresent) return;
    setLoadingAI(true); setAiResponse(''); setAiError(null); setChatHistory([]);
    
    let finalQuestion = question;
    
    if (isSoccerSpread) {
        const h = homeTeam.trim() || "主队"; 
        const a = awayTeam.trim() || "客队"; 
        finalQuestion = `${h} vs ${a}`;
    } else if (isStockSpread) {
        const marketLabel = MARKET_OPTIONS.find(m => m.value === stockMarket)?.label || stockMarket; 
        finalQuestion = `${marketLabel} ${question}`;
    } else { 
        finalQuestion = question.trim() || "无提问 (General)"; 
    }

    try {
      if (readingAbortRef.current) readingAbortRef.current.abort();
      const controller = new AbortController();
      readingAbortRef.current = controller;
      aiStreamBufferRef.current = '';
      clearAiFlushTimer();

      const cardsForAI: any = {};
      activeSpread.positions.forEach(pos => { if (drawnCards[pos.id]) cardsForAI[pos.id] = { ...drawnCards[pos.id], positionName: pos.name }; });
      await getTarotReading(finalQuestion, cardsForAI, activeSpreadId, activeSpread.name, matchDate, (chunk) => appendAiChunk(chunk), controller.signal);
      flushAiBufferNow();
      refreshProfile();
    } catch (e: any) {
      console.error("AI Error", e);
      if (e?.name !== 'AbortError') setAiError(e.message || "连接解读服务失败");
    } finally {
      flushAiBufferNow();
      setLoadingAI(false);
      readingAbortRef.current = null;
    }
  };

  const handleSendChat = async () => {
    if (!followUpInput.trim() || isChatLoading) return;
    const userMsg = followUpInput.trim(); setFollowUpInput('');
    const newHistory = [...chatHistory, { role: 'user' as const, content: userMsg }]; setChatHistory(newHistory); setChatHistory(prev => [...prev, { role: 'model', content: '' }]); setIsChatLoading(true);

    let finalQuestion = question;
    if (isSoccerSpread) {
         const h = homeTeam.trim() || "主队"; 
         const a = awayTeam.trim() || "客队";
         finalQuestion = `${h} vs ${a}`;
    } else if (isStockSpread) { 
         const marketLabel = MARKET_OPTIONS.find(m => m.value === stockMarket)?.label || stockMarket; 
         finalQuestion = `${marketLabel} ${question}`; 
    }

    const cardsForAI: any = {}; activeSpread.positions.forEach(pos => { if (drawnCards[pos.id]) cardsForAI[pos.id] = { ...drawnCards[pos.id], positionName: pos.name }; });

    try {
      if (chatAbortRef.current) chatAbortRef.current.abort();
      const controller = new AbortController();
      chatAbortRef.current = controller;
      chatStreamBufferRef.current = '';
      clearChatFlushTimer();

      await getTarotChatStream(
        { question: finalQuestion, cards: cardsForAI, spreadName: activeSpread.name },
        newHistory,
        userMsg,
        (chunk) => appendChatChunk(chunk),
        controller.signal
      );
      flushChatBufferNow();
      refreshProfile();
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        flushChatBufferNow();
        setChatHistory(prev => {
          const last = prev[prev.length - 1];
          const others = prev.slice(0, -1);
          return [...others, { ...last, content: (last.content || '') + `\n本次 AI 追问失败，请稍后重试。` }];
        });
      }
    } finally {
      flushChatBufferNow();
      setIsChatLoading(false);
      chatAbortRef.current = null;
    }
  };

  const setRandomQuestion = (category: keyof typeof PRACTICE_QUESTIONS) => {
    const questions = PRACTICE_QUESTIONS[category]; const randomQ = questions[Math.floor(Math.random() * questions.length)]; setQuestion(randomQ);
  };

  const allRevealed = activeSpread.positions.every(pos => flipped[pos.id] && drawnCards[pos.id]);

  return (
    <div className={`rounded-2xl shadow-xl border overflow-hidden min-h-[80vh] flex flex-col animate-fade-in bg-gradient-to-br ${currentTheme.backGradient} ${currentTheme.activeBorder}`}>
      <Helmet>
        <title>在线塔罗实战模拟 | AI 智能解牌 | ADAM TAROT</title>
        <meta name="description" content="选择经典牌阵、输入问题，体验真实的洗牌与抽牌过程。Google Gemini AI 将为您提供深度、专业的塔罗解读。" />
      </Helmet>
      {!user && (
          <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-900 text-white/90 text-xs md:text-sm py-2 px-4 text-center border-b border-white/10 flex flex-col md:flex-row justify-center items-center gap-2"><span>🎁 注册用户即可获得 <strong className="text-yellow-400">{freeCredits}</strong> 次免费深度解读次数</span><span className="hidden md:inline text-white/30">|</span><span className="text-purple-200">管理员联系方式：微信 <strong className="text-white select-all">adamworks78</strong></span></div>
      )}
      <div className="p-4 md:p-6 bg-black/20 border-b border-white/10 text-white flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="grid grid-cols-2 gap-2 w-full md:flex md:flex-wrap md:w-auto md:gap-4 no-scrollbar">{SPREAD_CATEGORIES.map(cat => (<button key={cat.id} onClick={() => handleCategoryChange(cat.id)} className={`px-2 py-2 md:px-3 md:py-1.5 rounded-lg md:rounded-full text-[10px] md:text-sm font-bold transition-all border flex items-center justify-center ${activeCategoryId === cat.id ? 'bg-white text-stone-900 border-white shadow-lg md:scale-105' : 'bg-black/20 text-stone-300 border-white/10 hover:bg-white/10'}`}>{cat.name}</button>))}</div>
          <div className="flex items-center gap-3 w-full md:w-auto justify-end"><div className="flex gap-2 bg-black/30 p-1 rounded-lg"><button onClick={() => setMode('auto')} className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${mode === 'auto' ? 'bg-white text-stone-900' : 'text-stone-400 hover:text-white'}`}>自动抽牌</button><button onClick={() => setMode('manual')} className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${mode === 'manual' ? 'bg-white text-stone-900' : 'text-stone-400 hover:text-white'}`}>手动选牌</button></div></div>
      </div>
      <div className="p-4 md:p-6 bg-white/5 border-b border-white/5 space-y-4">
          <div className="flex flex-wrap gap-2 justify-center md:justify-start">{SPREAD_CATEGORIES.find(c => c.id === activeCategoryId)?.spreads.map(sId => { const spread = SPREADS[sId as keyof typeof SPREADS]; return (<button key={spread.id} onClick={() => React.startTransition(() => setActiveSpreadId(spread.id as keyof typeof SPREADS))} className={`px-3 py-1.5 rounded-lg text-xs md:text-sm transition-all border ${activeSpreadId === spread.id ? `${activeSpreadBtnBg} text-white border-transparent font-bold shadow-md` : 'bg-white/5 text-stone-300 border-white/10 hover:border-white/30'}`}>{spread.name}</button>) })}</div>
          
          <div className="w-full bg-white/10 border border-white/10 rounded-xl p-4 text-white">
              <div className="flex flex-col md:flex-row gap-4 items-start">
                  <div className="flex-1">
                      <h3 className="font-bold text-lg mb-1 flex items-center gap-2">
                          {activeSpread.name}
                          <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-normal">{activeSpread.cardCount} 张牌</span>
                      </h3>
                      <p className="text-sm opacity-80 leading-relaxed mb-3">{activeSpread.description}</p>
                      {activeSpread.questions && activeSpread.questions.length > 0 && (
                          <div className="bg-black/20 rounded-lg p-3 text-xs">
                              <span className="font-bold text-yellow-400 block mb-1">💡 适合提问 (Recommended Questions):</span>
                              <ul className="list-disc list-inside space-y-1 opacity-90">
                                  {(activeSpread.questions as string[]).map((q, i) => (
                                      <li key={i}>{q}</li>
                                  ))}
                              </ul>
                          </div>
                      )}
                  </div>
              </div>
          </div>

          <div className="bg-white/10 rounded-xl p-4 md:p-6 border border-white/10">
              <div className="flex flex-col md:flex-row gap-4 items-end">
                  <div className="flex-grow w-full space-y-3">
                      {isSoccerSpread ? (<div className="grid grid-cols-1 md:grid-cols-3 gap-3"><input type="text" value={homeTeam} onChange={(e) => setHomeTeam(e.target.value)} placeholder="主队名称 (Home)" className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:ring-2 focus:ring-emerald-500 outline-none" /><input type="text" value={awayTeam} onChange={(e) => setAwayTeam(e.target.value)} placeholder="客队名称 (Away)" className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-white/30 focus:ring-2 focus:ring-emerald-500 outline-none" /><input type="date" value={matchDate} onChange={(e) => setMatchDate(e.target.value)} className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none" /></div>) 
                      : isStockSpread ? (<div className="flex flex-col md:flex-row gap-2 w-full"><div className="w-full md:w-1/3 min-w-[120px] relative shrink-0"><select value={stockMarket} onChange={(e) => setStockMarket(e.target.value)} className="w-full bg-black/20 border border-yellow-500/30 rounded-lg pl-3 pr-8 py-3 text-white text-sm focus:ring-2 focus:ring-yellow-500 outline-none appearance-none cursor-pointer">{MARKET_OPTIONS.map(opt => (<option key={opt.value} value={opt.value} className="bg-stone-800">{opt.label}</option>))}</select><div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/50 text-xs">▼</div></div><div className="w-full md:flex-grow relative min-w-0"><input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="输入股票代码或名称 (如: 00700 腾讯)..." className="w-full bg-black/20 border border-yellow-500/30 rounded-lg pl-4 pr-10 py-3 text-white placeholder-white/30 focus:ring-2 focus:ring-yellow-500 outline-none" /><button onClick={() => setRandomQuestion('wealth')} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1" title="随机股票">🎲</button></div></div>) 
                      : (<div className="relative"><input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="在此输入你想问的问题..." className={`w-full bg-black/20 border border-white/10 rounded-lg pl-4 pr-10 py-3 text-white placeholder-white/30 focus:ring-2 outline-none ${currentTheme.id === 'love' ? 'focus:ring-rose-500' : 'focus:ring-purple-500'}`} /><button onClick={() => setRandomQuestion(activeCategoryId === 'classic' ? 'general' : activeCategoryId as any)} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1" title="随机问题">🎲</button></div>)}
                  </div>
                  <div className="flex flex-wrap md:flex-nowrap gap-2 md:gap-3 w-full md:w-auto justify-stretch md:justify-start mt-2 md:mt-0">
                        {mode === 'auto' && (
                          <button
                            onClick={handleDraw}
                            disabled={isShuffling}
                            className={`basis-0 flex-1 md:basis-auto md:flex-none min-w-0 px-4 md:px-6 py-3 rounded-lg font-bold text-white shadow-lg flex items-center justify-center gap-2 whitespace-nowrap transition-all ${currentTheme.id === 'love' ? 'bg-rose-600 hover:bg-rose-500' : currentTheme.id === 'soccer' ? 'bg-emerald-600 hover:bg-emerald-500' : currentTheme.id === 'wealth' ? 'bg-yellow-600 hover:bg-yellow-500' : 'bg-purple-600 hover:bg-purple-500'} ${isShuffling ? 'opacity-80 cursor-wait' : 'transform active:scale-95'}`}
                          >
                            {isShuffling ? (
                              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                            ) : (
                              <span>🔀</span>
                            )}
                            {isShuffling ? '洗牌中...' : '洗牌与抽牌'}
                          </button>
                        )}
                        <button
                          onClick={handleFlipAll}
                          disabled={isShuffling || !isDealt}
                          className={`basis-0 flex-1 md:basis-auto md:flex-none min-w-0 px-4 py-3 text-white rounded-lg font-bold border border-white/20 transition-all whitespace-nowrap ${isShuffling || !isDealt ? 'bg-white/5 text-white/50 border-white/10 cursor-not-allowed opacity-50' : 'bg-white/10 hover:bg-white/20'}`}
                        >
                          全部翻开
                        </button>
                  </div>
              </div>
          </div>
      </div>
      
      {/* Spread Layout Board */}
      <div className="flex-grow relative overflow-y-auto p-4 flex flex-col items-center">
          <SpreadBoard 
              spreadId={activeSpreadId}
              positions={activeSpread.positions}
              drawnCards={drawnCards}
              flipped={flipped}
              selectedCardId={selectedCardId}
              theme={currentTheme}
              mode={mode}
              onCardClick={handleCardClickWithSelection}
          />
      </div>

      {(allRevealed || aiResponse) && (
          <div className="bg-white text-stone-800 rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.2)] animate-slide-up overflow-hidden">
              <div className="p-6 md:p-8 max-w-4xl mx-auto">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                        <h3 className={`font-serif text-2xl font-bold flex items-center gap-2 ${currentTheme.accentColor}`}>
                          <span>🔮</span>
                          <span className="leading-tight">
                            <span className="block sm:inline">Adam Tarot</span>
                            <span className="block sm:inline sm:ml-2">深度解读</span>
                          </span>
                        </h3>
                        {!aiResponse && !loadingAI && (
                            <button 
                                onClick={handleAIReading} 
                                disabled={cost === null}
                                className={`px-4 sm:px-6 py-2 rounded-full font-bold text-white shadow-md hover:shadow-lg transition-all transform hover:-translate-y-1 inline-flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 self-start sm:self-auto ${currentTheme.id === 'love' ? 'bg-gradient-to-r from-rose-500 to-pink-600' : currentTheme.id === 'soccer' ? 'bg-gradient-to-r from-emerald-500 to-green-600' : currentTheme.id === 'wealth' ? 'bg-gradient-to-r from-yellow-600 to-orange-600' : 'bg-gradient-to-r from-purple-600 to-indigo-600'}`}
                            >
                                <span className="leading-tight whitespace-nowrap">
                                  开始解读（{cost === null ? '加载价格...' : `-${cost}积分`}）
                                </span>
                            </button>
                        )}
                  </div>
                  <div ref={aiResultRef} className="min-h-[100px] text-stone-700 leading-loose font-serif text-lg">
                        {loadingAI && !aiResponse && !aiError && (<div className="flex flex-col items-center justify-center py-8 gap-4 text-stone-400"><div className={`w-8 h-8 border-4 border-t-transparent rounded-full animate-spin ${currentTheme.activeBorder.replace('border', 'border-t')}`}></div><p className="animate-pulse">正在链接宇宙阿卡纳记录...大约需要36秒...</p></div>)}
                        {aiError && (<div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-100 text-center">{aiError}</div>)}
                        {aiResponse && (
                            <div className="animate-fade-in space-y-6">
                                <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiResponse).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') }} />
                                {loadingAI && <span className="inline-block w-2 h-5 bg-stone-400 animate-pulse ml-1 align-middle"></span>}
                                {!loadingAI && (
                                    <div className="mt-8 border-t border-stone-100 pt-6">
                                        <h4 className="font-bold text-stone-400 text-sm uppercase tracking-widest mb-4">追问导师 (Follow-up Chat) - 前2次免费，后续每次1积分</h4>
                                        <div className="space-y-4 mb-4">
                                            {chatHistory.map((msg, idx) => (
                                                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'bg-stone-100 text-stone-800 rounded-br-none' : 'bg-purple-50 text-purple-900 border border-purple-100 rounded-bl-none'}`}>{msg.content ? (<div dangerouslySetInnerHTML={{ __html: sanitizeHtml(msg.content).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') }} />) : (<span className="flex gap-1 items-center h-5"><span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce"></span><span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce delay-100"></span><span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce delay-200"></span></span>)}</div></div>
                                            ))}
                                            <div ref={chatEndRef}></div>
                                        </div>
                                        <div className="flex gap-2 relative">
                                            <input type="text" value={followUpInput} onChange={(e) => setFollowUpInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendChat()} placeholder={chatHistory.filter(h => h.role === 'user').length < 2 ? "对解读有疑问？继续追问 (免费)..." : "对解读有疑问？继续追问 (-1 积分)..."} disabled={isChatLoading} className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none pr-12 transition-all disabled:opacity-50" />
                                            <button onClick={handleSendChat} disabled={!followUpInput.trim() || isChatLoading} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-purple-600 text-white rounded-lg flex items-center justify-center hover:bg-purple-700 disabled:bg-stone-300 transition-colors">↑</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                  </div>
              </div>
          </div>
      )}
      <CardSelectorModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          onSelect={handleManualSelect} 
          filter={filter} 
          setFilter={setFilter} 
          manualReversal={manualReversal} 
          setManualReversal={setManualReversal} 
      />
    </div>
  );
};

export default TabSimulation;
