
import React, { useState, useRef, useEffect, lazy, Suspense, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '../contexts/AuthContext';

// Lazy Load Sub-Components
const LenormandView = lazy(() => import('./mystic/LenormandView'));
const RunesView = lazy(() => import('./mystic/RunesView'));
const OracleView = lazy(() => import('./mystic/OracleView'));
const AstrologyView = lazy(() => import('./mystic/AstrologyView'));
const KabbalahView = lazy(() => import('./mystic/KabbalahView'));
const NumerologyView = lazy(() => import('./mystic/NumerologyView'));

type SubTab = 'lenormand' | 'runes' | 'oracle' | 'astrology' | 'kabbalah' | 'numerology';

interface TabMysticWestProps {
    onRequestLogin?: () => void;
    isActive?: boolean;
}

// Hook to calculate columns for responsive grid logic
const useGridColumns = () => {
    const [cols, setCols] = useState(4); // Default to mobile 4
    useEffect(() => {
        const updateCols = () => {
            const w = window.innerWidth;
            if (w >= 1024) setCols(9);
            else if (w >= 768) setCols(6);
            else setCols(4);
        };
        updateCols();
        window.addEventListener('resize', updateCols);
        return () => window.removeEventListener('resize', updateCols);
    }, []);
    return cols;
};

const LoadingFallback = () => (
    <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-stone-200 border-t-stone-600 rounded-full animate-spin"></div>
    </div>
);

const TabMysticWest: React.FC<TabMysticWestProps> = ({ onRequestLogin, isActive = true }) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('lenormand');
  const [aiOutput, setAiOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Specific Item Selection State for AI tutoring
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [selectedId, setSelectedId] = useState<string | number | null>(null);
  
  const cols = useGridColumns();
  const outputRef = useRef<HTMLDivElement>(null);
  const { user, refreshProfile } = useAuth();

  const tutorAbortRef = useRef<AbortController | null>(null);
  const streamBufferRef = useRef<string>('');
  const flushTimerRef = useRef<number | null>(null);

  const clearFlushTimer = () => {
      if (flushTimerRef.current !== null) {
          window.clearTimeout(flushTimerRef.current);
          flushTimerRef.current = null;
      }
  };

  const flushNow = useCallback(() => {
      clearFlushTimer();
      const buf = streamBufferRef.current;
      if (!buf) return;
      streamBufferRef.current = '';
      setAiOutput(prev => prev + buf);
  }, []);

  const appendChunk = useCallback((chunk: string) => {
      streamBufferRef.current += chunk;
      if (flushTimerRef.current !== null) return;
      flushTimerRef.current = window.setTimeout(() => {
          flushTimerRef.current = null;
          flushNow();
      }, 60);
  }, [flushNow]);

  useEffect(() => {
      setSelectedItem(null);
      setSelectedId(null);
      setAiOutput('');
      setError(null);
      if (tutorAbortRef.current) tutorAbortRef.current.abort();
      tutorAbortRef.current = null;
      streamBufferRef.current = '';
      clearFlushTimer();
  }, [activeSubTab]);

  useEffect(() => {
      if (isActive) return;
      if (tutorAbortRef.current) tutorAbortRef.current.abort();
      tutorAbortRef.current = null;
      setLoading(false);
      streamBufferRef.current = '';
      clearFlushTimer();
  }, [isActive]);

  useEffect(() => {
      return () => {
          if (tutorAbortRef.current) tutorAbortRef.current.abort();
          tutorAbortRef.current = null;
          clearFlushTimer();
      };
  }, []);

  useEffect(() => {
      if (loading && outputRef.current) {
          outputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
  }, [loading, aiOutput]);

  const handleAITutor = useCallback(async (promptType: string, question: string, contextData: any) => {
      if (!user) {
          if (onRequestLogin) onRequestLogin();
          return;
      }
      if (!confirm("请求导师进行深度解析将消耗 1 积分。确定继续吗？")) return;

      setLoading(true);
      setError(null);
      setAiOutput('');
      streamBufferRef.current = '';
      clearFlushTimer();
      
      try {
          const { getTarotReading } = await import('../services/geminiService');
          const contextStr = typeof contextData === 'string' ? contextData : JSON.stringify(contextData);
          if (tutorAbortRef.current) tutorAbortRef.current.abort();
          const controller = new AbortController();
          tutorAbortRef.current = controller;
          await getTarotReading(question, contextStr as any, promptType, 'Mystic Lesson', undefined, (chunk) => appendChunk(chunk), controller.signal);
          flushNow();
          refreshProfile();
      } catch (e: any) {
          if (e?.name !== 'AbortError') setError(e.message);
      } finally {
          flushNow();
          tutorAbortRef.current = null;
          setLoading(false);
      }
  }, [user, onRequestLogin, refreshProfile, appendChunk, flushNow]);

  const toggleItem = useCallback((item: any, id: string | number) => {
      if (selectedId === id) {
          setSelectedId(null);
          setSelectedItem(null);
      } else {
          setSelectedId(id);
          setSelectedItem(item);
          setAiOutput(''); // Reset previous AI output
      }
  }, [selectedId]);

  // Shared props for sub-components
  const viewProps = useMemo(() => ({
      cols,
      selectedId,
      onSelect: toggleItem,
      onAskAI: handleAITutor,
      loading,
      aiOutput,
      outputRef
  }), [cols, selectedId, toggleItem, handleAITutor, loading, aiOutput]);

  return (
    <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in min-h-[80vh]">
      <Helmet>
        <title>神秘西玄学院 | Mystic West Academy | ADAM TAROT</title>
        <meta name="description" content="深入学习西方神秘学系统：雷诺曼、卢恩符文、占星、卡巴拉、灵数与神谕卡。AI 导师辅助深度理论研究。" />
      </Helmet>

      {/* Header */}
      <div className="mb-8 pb-4 border-b border-stone-100 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
              <h2 className="font-serif text-2xl md:text-3xl font-bold text-indigo-900 mb-2 border-l-4 border-purple-500 pl-4">
                  神秘西玄学院 (Arcane Academy)
              </h2>
              <p className="text-stone-500 text-sm">
                  超越占卜，探索西方神秘学传统的理论基石与智慧体系。
              </p>
          </div>
      </div>

      {/* Sub-Nav */}
      <div className="flex overflow-x-auto pb-4 gap-2 mb-6 no-scrollbar">
          {[
              {id: 'lenormand', icon: '🎴', label: '雷诺曼'},
              {id: 'runes', icon: 'ᚠ', label: '卢恩符文'},
              {id: 'astrology', icon: '🪐', label: '占星术'},
              {id: 'kabbalah', icon: '🌳', label: '卡巴拉'},
              {id: 'numerology', icon: '🔢', label: '灵数'},
              {id: 'oracle', icon: '🔮', label: '神谕卡'},
          ].map(tab => (
              <button 
                  key={tab.id}
                  onClick={() => { setActiveSubTab(tab.id as SubTab); }}
                  className={`flex-shrink-0 px-4 py-2 rounded-full border text-sm font-bold transition-all flex items-center gap-2
                      ${activeSubTab === tab.id 
                          ? 'bg-stone-800 text-white border-stone-800 shadow-md' 
                          : 'bg-white text-stone-500 border-stone-200 hover:bg-stone-50'}`}
              >
                  <span>{tab.icon}</span>
                  {tab.label}
              </button>
          ))}
      </div>

      {/* Content Area */}
      <div className="min-h-[300px]">
          <Suspense fallback={<LoadingFallback />}>
              {activeSubTab === 'lenormand' && <LenormandView {...viewProps} />}
              {activeSubTab === 'runes' && <RunesView {...viewProps} />}
              {activeSubTab === 'oracle' && <OracleView {...viewProps} />}
              {activeSubTab === 'astrology' && <AstrologyView {...viewProps} />}
              {activeSubTab === 'kabbalah' && <KabbalahView {...viewProps} />}
              {activeSubTab === 'numerology' && <NumerologyView {...viewProps} />}
          </Suspense>
      </div>
      
      {/* Error Display */}
      {error && (
          <div className="mt-8 bg-red-50 text-red-600 p-4 rounded-xl border border-red-200 text-center animate-fade-in">
              ⚠️ {error}
          </div>
      )}
    </div>
  );
};

export default TabMysticWest;
