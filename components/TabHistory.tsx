import React, { useEffect, useState } from 'react';
import { HistoryItem, DrawnCard } from '../types';
import { sanitizeHtml } from '../services/geminiService';

const TabHistory: React.FC = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('tarot_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const clearHistory = () => {
    if (window.confirm("确定要删除所有历史记录吗？此操作无法撤销。")) {
      localStorage.removeItem('tarot_history');
      setHistory([]);
    }
  };

  const deleteItem = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const newHistory = history.filter(item => item.id !== id);
    setHistory(newHistory);
    localStorage.setItem('tarot_history', JSON.stringify(newHistory));
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleString('zh-CN', {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in min-h-[50vh]">
      <div className="flex justify-between items-center mb-8 border-b border-stone-100 pb-4">
        <h2 className="font-serif text-2xl md:text-3xl font-bold text-stone-800 border-l-4 border-stone-400 pl-4">
          历史记录 (History)
        </h2>
        {history.length > 0 && (
          <button 
            onClick={clearHistory}
            className="text-sm text-red-500 hover:text-red-700 font-bold border border-red-200 px-3 py-1 rounded hover:bg-red-50 transition-colors"
          >
            清空记录
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-stone-400">
          <div className="text-6xl mb-4">📜</div>
          <p className="text-lg">暂无历史记录</p>
          <p className="text-sm mt-2">完成一次占卜后，记录将自动保存在这里。</p>
        </div>
      ) : (
        <div className="space-y-6">
          {history.map((item) => (
            <div 
              key={item.id} 
              className={`border rounded-xl transition-all duration-300 overflow-hidden ${expandedId === item.id ? 'border-purple-300 shadow-md bg-white' : 'border-stone-200 hover:border-purple-200 bg-stone-50'}`}
            >
              {/* Header / Summary */}
              <div 
                className="p-4 cursor-pointer flex flex-col md:flex-row gap-4 justify-between items-start md:items-center"
                onClick={() => toggleExpand(item.id)}
              >
                <div className="flex-grow">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-xs font-bold text-stone-400 bg-stone-200 px-2 py-0.5 rounded">{formatDate(item.timestamp)}</span>
                    <h3 className="font-bold text-stone-800 text-lg line-clamp-1">{item.question || "无提问 (General)"}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {/* Dynamically render cards based on saved data */}
                    {Object.entries(item.cards)
                        .sort((a, b) => Number(a[0]) - Number(b[0])) // Sort by position ID
                        .map(([pos, cardData]) => {
                           const card = cardData as DrawnCard;
                           if (!card) return null;
                           return (
                            <div key={pos} className="flex items-center gap-1 text-xs bg-white border border-stone-200 px-2 py-1 rounded-full shadow-sm">
                              <span>{card.icon}</span>
                              <span className={`${card.isReversed ? 'text-rose-600' : 'text-stone-700'}`}>{card.name}</span>
                              {card.isReversed && <span className="text-[10px] text-rose-500 transform rotate-180">↓</span>}
                            </div>
                          )
                        })}
                  </div>
                </div>
                
                <div className="flex items-center gap-4 min-w-max self-end md:self-auto">
                   <button 
                      onClick={(e) => deleteItem(e, item.id)}
                      className="text-stone-400 hover:text-red-500 p-2 transition-colors"
                      title="删除此条"
                   >
                     ✕
                   </button>
                   <span className={`transform transition-transform duration-300 text-stone-400 ${expandedId === item.id ? 'rotate-180' : ''}`}>
                     ▼
                   </span>
                </div>
              </div>

              {/* Expanded Content */}
              {expandedId === item.id && (
                <div className="p-6 border-t border-purple-100 bg-white animate-fade-in">
                  <h4 className="font-serif text-purple-900 font-bold mb-4 flex items-center gap-2">
                    <span>🔮</span> Adam Tarot 深度解读
                  </h4>
                  <div 
                    className="text-stone-700 leading-loose text-base font-serif"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.interpretation).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>') }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TabHistory;