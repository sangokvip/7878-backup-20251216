import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Helmet } from 'react-helmet-async';
import { FULL_DECK } from '../data/tarot-base';
import { ART_STYLES } from '../data/styles';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from './ui/ToastContext';

interface TabCardSpiritProps {
    onNavigate?: (tab: any) => void;
    isActive?: boolean;
}

type SpiritSubTab = 'plaza' | 'generate';

type SpiritPlazaItem = {
    id: string;
    question?: string;
    cards?: any;
    interpretation: string;
    image_deferred?: boolean;
    created_at?: string;
};

const SpiritPlazaImage = memo(({ item, onView, getImageSrc, eager }: { item: SpiritPlazaItem; onView: (src: string, title: string) => void; getImageSrc: (id: string) => Promise<string>; eager?: boolean }) => {
    const holderRef = useRef<HTMLDivElement | null>(null);
    const [shouldLoad, setShouldLoad] = useState(!!eager);
    const [loaded, setLoaded] = useState(false);
    const [src, setSrc] = useState<string>(item.interpretation || '');

    const meta = item.cards || {};
    const title = (meta.cardName || item.question || 'Untitled') as string;

    useEffect(() => {
        setSrc(item.interpretation || '');
        setLoaded(false);
    }, [item.id, item.interpretation]);

    useEffect(() => {
        if (shouldLoad) return;
        if (eager) {
            setShouldLoad(true);
            return;
        }
        const el = holderRef.current;
        if (!el) return;

        const obs = new IntersectionObserver(
            (entries) => {
                for (const e of entries) {
                    if (e.isIntersecting) {
                        setShouldLoad(true);
                        obs.disconnect();
                        break;
                    }
                }
            },
            { root: null, rootMargin: '200px', threshold: 0.01 }
        );
        obs.observe(el);
        return () => obs.disconnect();
    }, [eager, shouldLoad]);

    useEffect(() => {
        let cancelled = false;
        if (!shouldLoad) return;
        if (src) return;
        if (!item.image_deferred) return;

        getImageSrc(item.id)
            .then((nextSrc) => {
                if (cancelled) return;
                if (nextSrc) setSrc(nextSrc);
            })
            .catch(() => {});

        return () => { cancelled = true; };
    }, [getImageSrc, item.id, item.image_deferred, shouldLoad, src]);

    const imgExtraProps = eager ? ({ fetchPriority: 'high' } as any) : ({} as any);

    return (
        <div className="group relative rounded-xl overflow-hidden shadow-md border border-stone-200 bg-stone-50 hover:shadow-xl transition-all">
            <div
                ref={holderRef}
                className="w-full aspect-[3/4] cursor-zoom-in relative bg-stone-200"
                onClick={() => {
                    if (src) {
                        onView(src, title);
                        return;
                    }
                    getImageSrc(item.id)
                        .then((nextSrc) => {
                            if (nextSrc) {
                                setSrc(nextSrc);
                                onView(nextSrc, title);
                            }
                        })
                        .catch(() => {});
                }}
                style={{ contentVisibility: 'auto', containIntrinsicSize: '300px 400px' } as any}
            >
                {shouldLoad && src ? (
                    <img
                        src={src}
                        alt={title}
                        className={`w-full h-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
                        loading={eager ? 'eager' : 'lazy'}
                        decoding="async"
                        onLoad={() => setLoaded(true)}
                        {...imgExtraProps}
                    />
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-stone-200 to-stone-300 flex items-center justify-center">
                        {shouldLoad && item.image_deferred ? (
                            <div className="w-6 h-6 border-4 border-white/60 border-t-white rounded-full animate-spin" />
                        ) : null}
                    </div>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors"></div>
            </div>

            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex flex-col justify-end gap-1 translate-y-2 group-hover:translate-y-0 transition-transform">
                <div className="text-white">
                    <h4 className="font-bold text-xs truncate">{title}</h4>
                    <p className="text-white/60 text-[10px]">{(meta.style || 'Art') as string}</p>
                </div>
            </div>
        </div>
    );
}, (prev, next) => prev.item.id === next.item.id);

const TabCardSpirit: React.FC<TabCardSpiritProps> = ({ onNavigate, isActive = true }) => {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState<SpiritSubTab>('plaza');

  const [plazaItems, setPlazaItems] = useState<SpiritPlazaItem[]>([]);
  const [plazaLoading, setPlazaLoading] = useState(false);
  const [plazaError, setPlazaError] = useState<string | null>(null);
  const [plazaViewingImage, setPlazaViewingImage] = useState<{ src: string; title: string } | null>(null);

  const [cardCategory, setCardCategory] = useState<string>('major');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [selectedStyleId, setSelectedStyleId] = useState<string>('3d_blind_box'); // Default to new popular style
  
  // Custom Prompt State
  const [customPrompt, setCustomPrompt] = useState('');
  const [useCustomOnly, setUseCustomOnly] = useState(false);
  const [isRefining, setIsRefining] = useState(false);

  const [signature, setSignature] = useState('');
  const [provider, setProvider] = useState<'gemini' | 'pollinations'>('gemini');
  
  const [loading, setLoading] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showFallback, setShowFallback] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewingBigImage, setViewingBigImage] = useState(false);
  
  const [thoughts, setThoughts] = useState<string>('');
  const thoughtsRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const elapsedTimerRef = useRef<number | null>(null);
  const thoughtsBufferRef = useRef<string>('');
  const thoughtsFlushTimerRef = useRef<number | null>(null);

  const clearThoughtsFlushTimer = () => {
      if (thoughtsFlushTimerRef.current !== null) {
          window.clearTimeout(thoughtsFlushTimerRef.current);
          thoughtsFlushTimerRef.current = null;
      }
  };

  const flushThoughtsNow = useCallback(() => {
      clearThoughtsFlushTimer();
      const buf = thoughtsBufferRef.current;
      if (!buf) return;
      thoughtsBufferRef.current = '';
      setThoughts((prev) => prev + buf);
  }, []);

  const appendThoughtChunk = useCallback((chunk: string) => {
      thoughtsBufferRef.current += chunk;
      if (thoughtsFlushTimerRef.current !== null) return;
      thoughtsFlushTimerRef.current = window.setTimeout(() => {
          thoughtsFlushTimerRef.current = null;
          flushThoughtsNow();
      }, 60);
  }, [flushThoughtsNow]);

  const plazaImageCacheRef = useRef<Map<string, string>>(new Map());

  const selectedCard = FULL_DECK.find(c => c.id === selectedCardId);
  const selectedStyle = ART_STYLES.find(s => s.id === selectedStyleId);

  const { refreshProfile, user, profile, systemConfig } = useAuth();
  const { showToast } = useToast();

  // Get cost from global config, default to null if not loaded yet
  const cost = systemConfig?.cost_config?.image_generation ?? null;
  const isVip = profile?.membership_tier === 'vip';

  const fetchSpiritPlaza = useCallback(async () => {
      setPlazaLoading(true);
      setPlazaError(null);
      try {
          const res = await fetch('/api/tarot', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: 'get_spirit_plaza', limit: 20, pool: 200 })
          });
          const data = await res.json();
          if (!data?.success) throw new Error(data?.error || '加载失败');
          setPlazaItems(Array.isArray(data.items) ? data.items : []);
      } catch (e: any) {
          setPlazaError(e?.message || '加载失败');
      } finally {
          setPlazaLoading(false);
      }
  }, []);

  const getPlazaImageSrc = useCallback(async (id: string) => {
      const cached = plazaImageCacheRef.current.get(id);
      if (cached) return cached;
      const src = `/api/tarot?mode=spirit_plaza_image&id=${encodeURIComponent(id)}`;
      plazaImageCacheRef.current.set(id, src);
      return src;
  }, []);

  useEffect(() => {
      if (subTab !== 'plaza') return;
      if (plazaItems.length > 0 || plazaLoading) return;
      fetchSpiritPlaza();
  }, [fetchSpiritPlaza, plazaItems.length, plazaLoading, subTab]);

  useEffect(() => {
    if (thoughtsRef.current) thoughtsRef.current.scrollTop = thoughtsRef.current.scrollHeight;
  }, [thoughts]);

  useEffect(() => {
      if (isActive) return;
      if (abortControllerRef.current) {
          abortControllerRef.current.abort();
      }
      abortControllerRef.current = null;

      if (elapsedTimerRef.current !== null) {
          window.clearInterval(elapsedTimerRef.current);
          elapsedTimerRef.current = null;
      }

      clearThoughtsFlushTimer();
      thoughtsBufferRef.current = '';
      setLoading(false);
  }, [isActive]);

  useEffect(() => {
      return () => {
          if (abortControllerRef.current) abortControllerRef.current.abort();
          abortControllerRef.current = null;
          if (elapsedTimerRef.current !== null) window.clearInterval(elapsedTimerRef.current);
          elapsedTimerRef.current = null;
          clearThoughtsFlushTimer();
      };
  }, []);

  const handleRefinePrompt = async () => {
      if (!customPrompt.trim()) return showToast("请先输入咒语内容", "warning");
      if (!user) return showToast("请先登录", "warning");
      // Optional: block text refinement for free users too? The prompt didn't specify, but let's keep it safe or allow it.
      // Assuming allowed for now, but rate limit will catch it in API.
      
      if (!confirm("AI 润色将消耗 1 积分。确定继续吗？")) return;

      setIsRefining(true);
      try {
          const { data: { session } } = await import('../lib/supabase').then(m => m.supabase.auth.getSession());
          if (!session) return;

          const res = await fetch('/api/tarot', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
              body: JSON.stringify({ mode: 'optimize_prompt', raw_prompt: customPrompt })
          });
          const data = await res.json();
          if (data.success && data.optimized_prompt) {
              setCustomPrompt(data.optimized_prompt);
              refreshProfile();
          } else {
              throw new Error(data.error || "润色失败");
          }
      } catch (e: any) {
          showToast(e.message, "error");
      } finally {
          setIsRefining(false);
      }
  };

  const handleNavigateToRecharge = () => {
      navigate('/user/recharge');
  };

  const handleGenerate = async () => {
    if (!selectedCard) return;
    if (!useCustomOnly && !selectedStyle) return;
    if (!isVip && user) {
        showToast("生图功能仅限 VIP 会员使用。请前往充值中心升级。", "warning");
        handleNavigateToRecharge();
        return;
    }
    
    // Auto scroll to result area on mobile
    if (window.innerWidth < 1024 && resultRef.current) {
        setTimeout(() => {
            resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    // Cancel any ongoing request
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true); 
    setError(null); 
    setGeneratedImage(null); 
    setGeneratedPrompt(null);
    setShowFallback(false); 
    setThoughts('Connecting to spirit realm (Stabilizing stream)...\n');
    setElapsedTime(0);
    setSaving(false);

    const startTime = Date.now();

    if (elapsedTimerRef.current !== null) {
        window.clearInterval(elapsedTimerRef.current);
        elapsedTimerRef.current = null;
    }

    const timerInterval = window.setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    elapsedTimerRef.current = timerInterval;

    try {
      const { generateSpiritImage, saveGeneratedImage } = await import('../services/geminiService');
      // Use English Name for prompt construction (e.g. "Six of Wands" instead of "权杖6")
      const cardNameForPrompt = selectedCard.nameEn || selectedCard.name;
      const finalSignature = signature.trim() || 'https://7878.store';
      
      // Determine Final Prompt
      let effectiveStylePrompt = "";
      
      if (useCustomOnly) {
          // Mode: Overwrite Style with User Input
          effectiveStylePrompt = customPrompt.trim();
          if (!effectiveStylePrompt) throw new Error("请在输入框填写您的提示词，或关闭'完全接管'模式。");
      } else {
          // Mode: Append User Input to Selected Style
          const baseStyle = selectedStyle?.prompt || "";
          if (customPrompt.trim()) {
              effectiveStylePrompt = `${baseStyle}, ${customPrompt.trim()}`;
          } else {
              effectiveStylePrompt = baseStyle;
          }
      }

      // Snapshot the prompt used for display
      setGeneratedPrompt(`Subject: ${cardNameForPrompt}\nStyle: ${effectiveStylePrompt}\nSignature: ${finalSignature}`);

      const imageBase64 = await generateSpiritImage(
          cardNameForPrompt, 
          effectiveStylePrompt, 
          finalSignature, 
          provider, 
          (newChunk) => { appendThoughtChunk(newChunk); },
          controller.signal
      );

      flushThoughtsNow();
      
      setGeneratedImage(imageBase64);
      refreshProfile(); 
      
      // Auto Save to Cloud if logged in
      if (user) {
          setSaving(true);
          setThoughts(prev => prev + "\n💾 正在保存到云端画廊 (Saving to Gallery)...");
          await saveGeneratedImage(selectedCard.name, useCustomOnly ? 'Custom Prompt' : selectedStyle?.name || 'Mixed', imageBase64);
          setThoughts(prev => prev + " Done.");
          setSaving(false);
      }

    } catch (e: any) {
      if (e.name === 'AbortError') {
          setError("已取消生成");
          setThoughts(prev => prev + "\n[已取消]");
          // Don't show fallback for manual cancel
      } else {
          console.error(e);
          setError(e.message || "生成失败");
          
          const duration = (Date.now() - startTime) / 1000;
          if ((e.message && (e.message.includes("退款") || e.message.includes("超时"))) || duration > 50) {
               refreshProfile();
          }
          setShowFallback(true);
      }
    } finally { 
        flushThoughtsNow();
        if (elapsedTimerRef.current !== null) {
            window.clearInterval(elapsedTimerRef.current);
            elapsedTimerRef.current = null;
        }
        abortControllerRef.current = null;
        setLoading(false); 
    }
  };

  const handleCancel = () => {
      if (abortControllerRef.current) {
          abortControllerRef.current.abort();
          setThoughts(prev => prev + "\n正在取消任务...");
      }
  };

  const handleDownload = () => { if (!generatedImage) return; const link = document.createElement('a'); link.href = generatedImage; link.download = `TarotSpirit-${selectedCard?.name}-${Date.now()}.png`; document.body.appendChild(link); link.click(); document.body.removeChild(link); };
  
  const getManualPrompt = () => { 
      if (!selectedCard) return ""; 
      const sigText = signature.trim() || "https://7878.store"; 
      const cardNameForPrompt = selectedCard.nameEn || selectedCard.name; 
      
      let styleText = "";
      if (useCustomOnly) styleText = customPrompt;
      else styleText = selectedStyle ? `${selectedStyle.prompt}, ${customPrompt}` : customPrompt;

      return `Masterpiece Tarot Card Design: ${cardNameForPrompt}. \nStyle: ${styleText}. \nVisuals: High quality, detailed, mystical atmosphere, cinematic lighting. \nAspect Ratio: 3:4. \nRequired Element: The signature "${sigText}" must be artistically integrated into the composition.`; 
  };
  
  const copyPrompt = () => { const text = getManualPrompt(); navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); };

  const goToGallery = () => {
      navigate('/user/gallery');
  };

  const handleViewPlaza = useCallback((src: string, title: string) => {
      setPlazaViewingImage({ src, title });
  }, []);

  const handleGoToGenerate = useCallback(() => {
      setSubTab('generate');
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
  }, []);

  return (
    <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in min-h-[80vh]">
      <Helmet>
        <title>AI 塔罗牌灵绘制 | 专属艺术画作生成 | ADAM TAROT</title>
        <meta name="description" content="使用前沿AI技术为您绘制专属的塔罗牌灵。" />
      </Helmet>

      <div className="mb-8 border-b border-stone-100 pb-4">
        <h2 className="font-serif text-2xl md:text-3xl font-bold text-purple-900 mb-2 border-l-4 border-yellow-600 pl-4">专属牌灵 (Exclusive Card Spirit)</h2>
        <p className="text-stone-600">先逛灵感广场，再生成你的专属牌灵。</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
                onClick={() => setSubTab('plaza')}
                className={`px-4 py-2 rounded-full text-sm font-bold border transition-all ${subTab === 'plaza' ? 'bg-stone-800 text-yellow-500 border-stone-800 shadow-sm' : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'}`}
            >
                灵感广场
            </button>
            <button
                onClick={() => setSubTab('generate')}
                className={`px-4 py-2 rounded-full text-sm font-bold border transition-all ${subTab === 'generate' ? 'bg-purple-900 text-white border-purple-900 shadow-sm' : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'}`}
            >
                专属牌灵绘制
            </button>
        </div>
      </div>

      {subTab === 'plaza' ? (
        <div className="animate-fade-in">
            <div className="mb-6 bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <div className="text-sm font-bold text-purple-900">你也可以拥有自己的专属牌灵</div>
                    <div className="text-xs text-stone-600 mt-1">看完灵感，立即生成并自动保存到你的画廊。</div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleGoToGenerate}
                        className="px-5 py-2 bg-gradient-to-r from-purple-800 to-indigo-900 text-white rounded-full font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
                    >
                        ✨ 我也要生成
                    </button>
                    <button
                        onClick={fetchSpiritPlaza}
                        disabled={plazaLoading}
                        className="px-4 py-2 bg-white text-stone-600 rounded-full font-bold border border-stone-200 hover:bg-stone-50 transition-all disabled:opacity-50"
                    >
                        {plazaLoading ? '刷新中...' : '换一批'}
                    </button>
                </div>
            </div>

            {plazaError && (
                <div className="mb-6 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100">
                    {plazaError}
                </div>
            )}

            {plazaLoading && plazaItems.length === 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {Array.from({ length: 12 }).map((_, i) => (
                        <div key={i} className="rounded-xl overflow-hidden shadow-md border border-stone-200 bg-stone-50 h-0 pb-[133%] relative animate-pulse">
                            <div className="absolute inset-0 bg-stone-200"></div>
                            <div className="absolute bottom-0 inset-x-0 h-16 bg-stone-300"></div>
                        </div>
                    ))}
                </div>
            ) : plazaItems.length === 0 ? (
                <div className="text-center py-20 text-stone-400 bg-stone-50 rounded-xl border border-stone-100 border-dashed">
                    <div className="text-4xl mb-2">🎨</div>
                    <p>暂无作品，快来生成第一张专属牌灵吧</p>
                    <div className="mt-4">
                        <button
                            onClick={handleGoToGenerate}
                            className="px-6 py-2 bg-purple-900 text-white rounded-full font-bold hover:bg-purple-800 transition-colors"
                        >
                            立即生成
                        </button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {plazaItems.map((item, idx) => (
                        <SpiritPlazaImage key={item.id} item={item} eager={idx < 8} onView={handleViewPlaza} getImageSrc={getPlazaImageSrc} />
                    ))}
                </div>
            )}

            {plazaViewingImage && createPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md animate-fade-in p-4" onClick={() => setPlazaViewingImage(null)}>
                    <div className="relative max-w-5xl max-h-[90vh] w-full flex flex-col items-center" onClick={e => e.stopPropagation()}>
                        <button
                            onClick={() => setPlazaViewingImage(null)}
                            className="absolute -top-12 right-0 text-white/70 hover:text-white p-2"
                        >
                            ✕ 关闭
                        </button>
                        <img
                            src={plazaViewingImage.src}
                            alt={plazaViewingImage.title}
                            className="max-h-[80vh] w-auto object-contain rounded-lg shadow-2xl border border-white/10"
                        />
                        <div className="mt-4 text-white font-serif font-bold text-xl">{plazaViewingImage.title}</div>
                    </div>
                </div>,
                document.body
            )}
        </div>
      ) : (
      <>
      {!isVip && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800 flex items-center gap-2">
              <span>🔒</span>
              <span>当前为免费会员，无法使用生图功能。请 <button onClick={handleNavigateToRecharge} className="underline font-bold hover:text-yellow-600">升级 VIP</button> 解锁无限创意。</span>
          </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className={`space-y-8 ${!isVip ? 'opacity-60 pointer-events-none filter grayscale-[0.5]' : ''}`}>
          <section>
             <h3 className="flex items-center gap-2 font-bold text-stone-800 mb-4"><span className="bg-stone-200 w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>选择牌面 (Select Card)</h3>
             
             {/* Category Filters */}
             <div className="flex gap-2 mb-3 overflow-x-auto pb-1 no-scrollbar">
                 {[{id: 'major', label: '大阿卡纳'}, {id: 'wands', label: '权杖'}, {id: 'cups', label: '圣杯'}, {id: 'swords', label: '宝剑'}, {id: 'pentacles', label: '星币'}].map(cat => (
                     <button 
                        key={cat.id} 
                        onClick={() => setCardCategory(cat.id)}
                        className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${cardCategory === cat.id ? 'bg-stone-800 text-white border-stone-800' : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'}`}
                     >
                         {cat.label}
                     </button>
                 ))}
             </div>

             <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-[200px] overflow-y-auto p-2 bg-stone-50 rounded-xl border border-stone-200">
               {FULL_DECK.filter(c => c.type === cardCategory).map(card => (
                   <button 
                       key={card.id} 
                       onClick={() => setSelectedCardId(card.id)} 
                       className={`flex flex-col items-center p-2 rounded-lg border transition-all ${selectedCardId === card.id ? 'bg-purple-900 text-white border-purple-900 ring-2 ring-purple-200' : 'bg-white text-stone-600 border-stone-200 hover:border-purple-300'}`}
                   >
                       <div className="text-xl mb-1">{card.icon}</div>
                       <div className="text-[10px] font-bold text-center leading-tight">{card.name}</div>
                   </button>
               ))}
             </div>
          </section>
          
          <section className={useCustomOnly ? 'opacity-50 pointer-events-none filter grayscale transition-all' : 'transition-all'}>
             <h3 className="flex items-center gap-2 font-bold text-stone-800 mb-4"><span className="bg-stone-200 w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>选择艺术风格 (Art Style)</h3>
             <div className="flex flex-wrap gap-2 max-h-[300px] overflow-y-auto p-1">
                 {ART_STYLES.map(style => (
                     <button 
                        key={style.id} 
                        onClick={() => setSelectedStyleId(style.id)} 
                        className={`px-4 py-2 rounded-full text-xs font-bold border transition-all whitespace-nowrap ${selectedStyleId === style.id ? 'bg-stone-800 text-yellow-500 border-stone-800 shadow-lg scale-105' : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'}`}
                     >
                         {style.name}
                     </button>
                 ))}
             </div>
          </section>

          <section>
             <h3 className="flex items-center gap-2 font-bold text-stone-800 mb-4"><span className="bg-stone-200 w-6 h-6 rounded-full flex items-center justify-center text-xs">3</span>自定义咒语 (Custom Prompt)</h3>
             <div className="space-y-3">
                 <textarea 
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="在此输入您的描述（如：一只在雨中哭泣的猫，蓝色色调...）"
                    className="w-full h-24 p-4 rounded-xl border border-stone-300 focus:ring-2 focus:ring-purple-500 outline-none resize-none bg-stone-50 text-sm"
                 />
                 <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                     <label className="flex items-center gap-2 text-sm text-stone-600 cursor-pointer select-none bg-stone-100 px-3 py-2 rounded-lg border border-stone-200 hover:border-purple-300">
                         <input type="checkbox" checked={useCustomOnly} onChange={e => setUseCustomOnly(e.target.checked)} className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500" />
                         <span>忽略预设风格，完全使用我的咒语</span>
                     </label>
                     <button 
                        onClick={handleRefinePrompt}
                        disabled={isRefining}
                        className="text-xs bg-indigo-100 text-indigo-700 px-3 py-2 rounded-lg font-bold hover:bg-indigo-200 transition-colors flex items-center gap-1 border border-indigo-200"
                     >
                        {isRefining ? 'AI 思考中...' : '✨ AI 润色 (-1 积分)'}
                     </button>
                 </div>
             </div>
          </section>

          <section>
             <h3 className="flex items-center gap-2 font-bold text-stone-800 mb-4"><span className="bg-stone-200 w-6 h-6 rounded-full flex items-center justify-center text-xs">4</span>署名与设置 (Signature & Settings)</h3>
             <div className="space-y-4">
                <div><label className="block text-xs font-bold text-stone-500 mb-1 ml-1">专属署名 (Signature)</label><input type="text" value={signature} onChange={(e) => setSignature(e.target.value)} placeholder="留空默认: https://7878.store" maxLength={30} className="w-full px-4 py-3 rounded-xl border border-stone-300 focus:ring-2 focus:ring-purple-500 outline-none bg-stone-50 transition-colors" /></div>
                <div><label className="block text-xs font-bold text-stone-500 mb-1 ml-1">生成引擎 (Engine)</label><div className="flex bg-stone-100 p-1 rounded-xl">
                        <button onClick={() => setProvider('gemini')} className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${provider === 'gemini' ? 'bg-white text-purple-900 shadow-sm ring-1 ring-black/5' : 'text-stone-400 hover:text-stone-600'}`}>
                            <span>⚡</span> Gemini 
                            {provider === 'gemini' && (
                                <span className={`text-[10px] ml-1 px-1.5 py-0.5 rounded-full ${cost === null ? 'bg-gray-100 text-gray-400' : 'bg-purple-100 text-purple-700'}`}>
                                    {cost === null ? '...' : `-${cost}`}
                                </span>
                            )}
                        </button>
                        <button onClick={() => setProvider('pollinations')} className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${provider === 'pollinations' ? 'bg-white text-pink-600 shadow-sm ring-1 ring-black/5' : 'text-stone-400 hover:text-stone-600'}`}><span>🌸</span> Pollinations (免费)</button>
                </div></div>
             </div>
          </section>
          
          <div className="pt-4">
             <button 
                onClick={handleGenerate} 
                disabled={!selectedCard || loading || (provider === 'gemini' && cost === null)} 
                className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-3 transition-all ${(!selectedCard || loading || (provider === 'gemini' && cost === null)) ? 'bg-stone-200 text-stone-400 cursor-not-allowed' : provider === 'pollinations' ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white hover:shadow-xl hover:-translate-y-1' : 'bg-gradient-to-r from-purple-800 to-indigo-900 text-white hover:shadow-xl hover:-translate-y-1'}`}
             >
                {loading ? (
                    <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div><span className="text-sm">灵界链接中 ({elapsedTime}s)...</span></>
                ) : (
                    <>
                        <span>✨</span> 
                        开始召唤牌灵 
                        ({provider === 'pollinations' ? '免费' : (cost === null ? '加载价格...' : `-${cost} 积分`)})
                    </>
                )}
             </button>
             {error && !showFallback && (<div className="mt-4 p-4 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 text-center animate-fade-in">⚠️ {error}</div>)}
          </div>
        </div>
        <div ref={resultRef} className="bg-stone-900 rounded-3xl p-6 md:p-10 flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden border-4 border-double border-stone-700 shadow-inner">
           <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] pointer-events-none"></div>
           <div className={`absolute -top-20 -right-20 w-60 h-60 rounded-full mix-blend-screen filter blur-[80px] opacity-20 animate-pulse-slow ${provider === 'pollinations' ? 'bg-pink-600' : 'bg-purple-600'}`}></div>
           
           {!isVip ? (
               <div className="z-20 text-center p-6 bg-black/40 backdrop-blur-md rounded-2xl border border-yellow-500/30">
                   <div className="text-4xl mb-4">🔒</div>
                   <h3 className="text-xl font-bold text-yellow-500 mb-2">VIP 专属功能</h3>
                   <p className="text-stone-300 text-sm mb-4">成为 VIP 会员，解锁无限创意 AI 绘图。</p>
                   <button 
                       onClick={handleNavigateToRecharge}
                       className="px-6 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-full font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all"
                   >
                       立即升级
                   </button>
               </div>
           ) : (
               <>
                   {loading && (
                     <>
                        <div className="absolute inset-x-6 top-6 bottom-24 z-20 flex flex-col">
                            <div className="bg-black/80 backdrop-blur-md rounded-xl p-4 font-mono text-xs md:text-sm text-green-400 border border-green-500/30 shadow-2xl h-full overflow-hidden flex flex-col">
                                <div className="flex items-center gap-2 border-b border-green-500/30 pb-2 mb-2">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                <span className="uppercase tracking-widest text-green-600">{provider === 'pollinations' ? 'Pollinations Matrix' : 'Gemini 2.5 Image'}</span>
                                <span className="ml-auto text-green-300 font-bold">{elapsedTime}s</span>
                                </div>
                                <div ref={thoughtsRef} className="overflow-y-auto flex-grow space-y-2 scroll-smooth">
                                <p className="text-stone-500 italic">Initializing connection...</p>
                                {thoughts && <p className="whitespace-pre-wrap">{thoughts}</p>}
                                
                                {/* Progress Warnings */}
                                {provider === 'gemini' && elapsedTime > 3 && (
                                    <p className="text-green-500/50 text-[10px] animate-pulse">
                                        Network: Sending 4KB Buffer Buster...
                                    </p>
                                )}
                                {provider === 'gemini' && elapsedTime > 5 && (
                                    <p className="text-yellow-400 border-l-2 border-yellow-500 pl-2 mt-4 animate-fade-in">
                                        📡 正在请求 Google Gemini 绘图模型...
                                    </p>
                                )}
                                {provider === 'gemini' && elapsedTime > 36 && (
                                    <p className="text-orange-400 border-l-2 border-orange-500 pl-2 mt-2 animate-pulse">
                                        🔥 正在维持长连接 (Anti-Buffering Active)... <br/>
                                        请勿关闭页面，图像即将传输。
                                    </p>
                                )}
                                
                                <span className="inline-block w-2 h-4 bg-green-500 animate-pulse ml-1"></span>
                                </div>
                            </div>
                        </div>
                        <div className="absolute bottom-8 left-0 right-0 z-30 flex justify-center">
                            <button 
                                onClick={handleCancel}
                                className="bg-red-500/80 hover:bg-red-600 text-white px-6 py-2 rounded-full backdrop-blur-md shadow-lg font-bold text-sm transition-all flex items-center gap-2 border border-red-400/50"
                            >
                                <span className="animate-pulse">🚫</span> 取消生成 (Cancel)
                            </button>
                        </div>
                     </>
                   )}
                   {generatedImage ? (
                       <div className="relative z-10 w-full flex flex-col items-center animate-fade-in">
                           <div 
                               className="bg-white/5 p-4 rounded-2xl backdrop-blur-sm border border-white/10 shadow-2xl mb-6 cursor-zoom-in"
                               onClick={() => setViewingBigImage(true)}
                           >
                               <img src={generatedImage} alt="Generated Spirit" className="w-full max-w-md rounded-lg shadow-lg"/>
                               <div className="text-center text-white/50 text-xs mt-2 pointer-events-none">👆 点击查看大图</div>
                           </div>
                           <div className="text-center space-y-4 w-full max-w-lg">
                               <h3 className="text-2xl font-serif font-bold text-yellow-500">{selectedCard?.name} · 牌灵显化</h3>
                               <p className="text-stone-400 text-xs uppercase tracking-widest">{useCustomOnly ? 'Custom Spell' : selectedStyle?.name.split(' ')[0]} Edition ({provider === 'pollinations' ? 'Flux' : 'Gemini'})</p>
                               
                               {generatedPrompt && (
                                   <div className="bg-black/40 border border-white/10 rounded-xl p-4 text-left relative group w-full mx-auto">
                                       <p className="text-[10px] text-stone-500 uppercase font-bold mb-1">Generated Prompt:</p>
                                       <div className="text-xs text-stone-300 font-mono break-words whitespace-pre-wrap pr-6 max-h-32 overflow-y-auto custom-scrollbar">
                                           {generatedPrompt}
                                       </div>
                                       <button
                                           onClick={() => {
                                               navigator.clipboard.writeText(generatedPrompt);
                                               setCopied(true);
                                               setTimeout(() => setCopied(false), 2000);
                                           }}
                                           className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/5 text-stone-400 hover:text-white hover:bg-white/10 transition-colors"
                                           title="复制"
                                       >
                                           {copied ? '✓' : '📋'}
                                       </button>
                                   </div>
                               )}

                               <div className="flex flex-col items-center gap-3">
                                   <div className="flex gap-2 justify-center">
                                       <button onClick={handleDownload} className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full font-bold border border-white/20 transition-all flex items-center gap-2"><span>⬇️</span> 保存高清原图</button>
                                   </div>
                                   
                                   {/* Success Message & Gallery Shortcut */}
                                   {user && (
                                       <div className="mt-4 p-4 bg-green-500/10 border border-green-500/20 rounded-xl max-w-md mx-auto">
                                           <div className="flex items-center gap-2 text-green-400 text-sm mb-2 justify-center">
                                               <span>✅</span>
                                               <span>已为您保存至云端画廊</span>
                                           </div>
                                           <button 
                                               onClick={goToGallery}
                                               className="text-xs text-white/80 hover:text-white underline hover:no-underline bg-white/5 px-3 py-1.5 rounded-full transition-all"
                                           >
                                               📂 前往【灵感画廊】查看历史记录 →
                                           </button>
                                       </div>
                                   )}
                               </div>
                           </div>
                       </div>
                   ) : showFallback ? (
                        <div className="relative z-30 w-full flex flex-col items-center animate-fade-in text-center p-2">
                            <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center text-3xl mb-4 border border-white/10">🎨</div>
                            <h3 className="text-xl font-serif font-bold text-white mb-2">生成超时或失败</h3>
                            <p className="text-stone-400 text-sm mb-6 max-w-sm">如已扣除积分，系统已尝试自动返还。</p>
                            
                            <div className="mb-6">
                                <button 
                                    onClick={handleGenerate} 
                                    className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all flex items-center gap-2"
                                >
                                    <span>🔄</span> 重试 (Retry)
                                </button>
                            </div>

                            <p className="text-stone-500 text-xs mb-4">或者复制下方提示词，尝试使用其他工具生成：</p>
                            <div className="w-full max-w-lg bg-black/60 border border-stone-600 rounded-lg p-4 text-left relative group mb-6 shadow-xl"><p className="font-mono text-yellow-500 text-xs md:text-sm break-words pr-8 leading-relaxed">{getManualPrompt()}</p><button onClick={copyPrompt} className="absolute top-2 right-2 p-2 rounded hover:bg-white/10 text-stone-400 hover:text-white transition-colors" title="复制提示词">{copied ? '✓' : '📋'}</button></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg"><div className="bg-white/5 p-4 rounded-lg border border-white/10 text-left hover:bg-white/10 transition-colors"><span className="block text-stone-500 text-[10px] uppercase tracking-wider mb-1">🇨🇳 中国大陆用户推荐</span><div className="font-bold text-stone-200 text-sm">即梦 AI , 豆包</div></div><div className="bg-white/5 p-4 rounded-lg border border-white/10 text-left hover:bg-white/10 transition-colors"><span className="block text-stone-500 text-[10px] uppercase tracking-wider mb-1">🌍 海外用户推荐</span><div className="font-bold text-stone-200 text-sm">ChatGPT, Midjourney, Nano Banana</div></div></div>
                        </div>
                    ) : (!loading && (
                        <div className="text-center z-10 opacity-40">
                            <div className="text-8xl mb-4 text-stone-700 animate-float">🃏</div>
                            <h3 className="text-stone-500 font-serif text-xl font-bold mb-2">等待召唤...</h3>
                            <p className="text-stone-600 text-sm max-w-xs mx-auto">请在左侧选择牌面与风格，为你绘制独一无二的牌灵化身。</p>
                        </div>
                    ))}
               </>
           )}
        </div>
      </div>

      {viewingBigImage && generatedImage && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setViewingBigImage(false)}>
            <div className="relative max-w-full max-h-full flex flex-col items-center">
                <img src={generatedImage} alt="Full Size" className="max-h-[90vh] max-w-full rounded-lg shadow-2xl" onClick={e => e.stopPropagation()} />
                <button className="absolute -top-12 right-0 bg-white/20 text-white rounded-full p-2 hover:bg-white/40 transition-colors" onClick={() => setViewingBigImage(false)}>✕ 关闭</button>
                <div className="mt-4 text-white/70 text-sm pointer-events-none bg-black/50 px-4 py-1 rounded-full">长按图片可保存到相册</div>
            </div>
        </div>,
        document.body
      )}
      </>
      )}
    </div>
  );
};

export default TabCardSpirit;
