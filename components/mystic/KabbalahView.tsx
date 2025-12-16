
import React from 'react';
import { KABBALAH_SEPHIROT } from '../../data/mystic-west';
import { sanitizeHtml } from '../../services/geminiService';

interface Props {
    selectedId: string | number | null;
    onSelect: (item: any, id: string | number) => void;
    onAskAI: (promptType: string, question: string, contextData: any) => void;
    loading: boolean;
    aiOutput: string;
    outputRef: React.RefObject<HTMLDivElement>;
}

const KabbalahView: React.FC<Props> = ({ selectedId, onSelect, onAskAI, loading, aiOutput, outputRef }) => {
    const selectedItem = KABBALAH_SEPHIROT.find(s => s.id === selectedId);

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
                <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">卡巴拉生命之树 (Kabbalah)</h3>
                <p className="text-sm text-stone-600">
                    西方神秘学的核心模型。由10个质点 (Sephira) 和22条路径组成，象征着宇宙从神性源头到物质世界的显化过程。
                </p>
            </div>

            <div className="relative h-[500px] w-full max-w-md mx-auto border border-stone-200 rounded-xl bg-white flex items-center justify-center overflow-hidden shadow-inner">
                {/* Connectors (Simplified) */}
                <div className="absolute inset-0 pointer-events-none opacity-20">
                    <svg width="100%" height="100%">
                        <line x1="50%" y1="10%" x2="50%" y2="90%" stroke="black" strokeWidth="2" />
                        <line x1="30%" y1="25%" x2="30%" y2="65%" stroke="black" strokeWidth="2" />
                        <line x1="70%" y1="25%" x2="70%" y2="65%" stroke="black" strokeWidth="2" />
                        <line x1="50%" y1="10%" x2="30%" y2="25%" stroke="black" strokeWidth="1" />
                        <line x1="50%" y1="10%" x2="70%" y2="25%" stroke="black" strokeWidth="1" />
                    </svg>
                </div>
                
                {/* Nodes */}
                <div className="relative w-full h-full">
                    {KABBALAH_SEPHIROT.map((s, i) => {
                        // Simple layout logic for Tree of Life positions
                        const yPositions = [10, 25, 25, 40, 40, 55, 70, 70, 85, 95];
                        const xPositions = [50, 70, 30, 70, 30, 50, 70, 30, 50, 50]; // Right is expansive (Chokmah), Left is restrictive (Binah)
                        return (
                            <button 
                                key={s.id}
                                onClick={() => onSelect(s, s.id)}
                                className={`absolute w-12 h-12 md:w-14 md:h-14 rounded-full border-2 flex flex-col items-center justify-center shadow-lg transition-all z-10 
                                    ${selectedId === s.id ? 'bg-pink-600 text-white border-pink-800 scale-125 z-20' : 'bg-white text-stone-800 border-stone-400 hover:border-pink-400'}`}
                                style={{ top: `${yPositions[i]}%`, left: `${xPositions[i]}%`, transform: 'translate(-50%, -50%)' }}
                            >
                                <span className="text-[10px] md:text-xs font-bold">{i+1}</span>
                                <span className="text-[8px] tracking-tighter leading-none font-bold">{s.nameCn}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {selectedItem && (
                <div className="bg-white p-6 rounded-xl border-l-4 border-pink-600 shadow-md animate-slide-up text-center scroll-mt-20" ref={outputRef}>
                    <h4 className="text-xl font-bold text-stone-800 mb-1">{selectedItem.nameCn} ({selectedItem.name})</h4>
                    <p className="text-sm text-stone-500 mb-4">{selectedItem.desc}</p>
                    <button 
                        onClick={() => onAskAI('kabbalah_analysis', `Explain Sephira: ${selectedItem.nameCn} (${selectedItem.name})`, selectedItem)}
                        disabled={loading}
                        className="px-6 py-2 bg-pink-600 text-white rounded-lg text-sm font-bold hover:bg-pink-700 transition-colors shadow-md"
                    >
                        {loading ? '冥想中...' : '🌳 解析灵性含义'}
                    </button>
                    {(aiOutput || loading) && (
                        <div className="mt-6 text-left border-t border-stone-100 pt-4">
                            <div className="prose prose-stone prose-sm max-w-none text-stone-700 leading-relaxed font-serif" 
                                 dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiOutput).replace(/\n/g, '<br>') }} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default KabbalahView;
