
import React from 'react';
import { LENORMAND_CARDS } from '../../data/mystic-west';
import { sanitizeHtml } from '../../services/geminiService';

interface Props {
    cols: number;
    selectedId: string | number | null;
    onSelect: (item: any, id: string | number) => void;
    onAskAI: (promptType: string, question: string, contextData: any) => void;
    loading: boolean;
    aiOutput: string;
    outputRef: React.RefObject<HTMLDivElement>;
}

const LenormandView: React.FC<Props> = ({ cols, selectedId, onSelect, onAskAI, loading, aiOutput, outputRef }) => {
    const renderDetailPanel = (selectedItem: any) => {
        return (
            <div key="detail-panel" className="col-span-full my-4 animate-fade-in w-full">
                <div className="bg-amber-50 p-6 rounded-xl border border-amber-200 shadow-md relative">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-amber-50 border-t border-l border-amber-200 transform rotate-45"></div>
                    <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div>
                            <h4 className="text-2xl font-bold text-stone-800 flex items-center gap-2">
                                <span className="bg-amber-200 text-amber-900 text-sm px-2 py-1 rounded font-mono">No.{selectedItem.id}</span>
                                {selectedItem.nameCn} <span className="text-sm font-serif text-stone-500 font-normal">{selectedItem.name}</span>
                            </h4>
                            <p className="text-stone-600 mt-2 font-bold text-lg bg-white/50 inline-block px-3 py-1 rounded border border-amber-100">
                                关键词：{selectedItem.keyword}
                            </p>
                        </div>
                        <button 
                            onClick={() => onAskAI('lenormand_reading', `Explain Lenormand card: ${selectedItem.nameCn} (${selectedItem.name})`, selectedItem)}
                            disabled={loading}
                            className="px-6 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold hover:bg-stone-700 transition-colors shadow-sm whitespace-nowrap"
                        >
                            {loading ? '思考中...' : '🧙‍♂️ 询问导师牌义详解'}
                        </button>
                    </div>
                    
                    {(aiOutput || loading) && (
                        <div ref={outputRef} className="mt-6 pt-6 border-t border-amber-200/50">
                            <h5 className="font-bold text-stone-700 mb-2 flex items-center gap-2">
                                <span>🔮</span> 导师笔记 (GUIDE Note)
                            </h5>
                            <div className="prose prose-stone prose-sm max-w-none text-stone-700 leading-relaxed font-serif" 
                                 dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiOutput).replace(/\n/g, '<br>') }} />
                            {loading && <div className="text-center py-2 text-stone-400 animate-pulse">正在翻阅神秘学典籍...</div>}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderGrid = () => {
        const items = [];
        const selectedIndex = LENORMAND_CARDS.findIndex(c => c.id === selectedId);
        const selectedRow = selectedIndex !== -1 ? Math.floor(selectedIndex / cols) : -1;

        for (let i = 0; i < LENORMAND_CARDS.length; i++) {
            const card = LENORMAND_CARDS[i];
            const isSelected = selectedId === card.id;
            
            items.push(
                <button 
                    key={card.id} 
                    onClick={() => onSelect(card, card.id)}
                    className={`relative flex flex-col items-center justify-between p-3 rounded-xl border-2 transition-all aspect-[2/3] overflow-hidden group
                        ${isSelected 
                            ? 'bg-amber-100 border-amber-500 shadow-xl scale-105 z-10' 
                            : 'bg-amber-50 border-amber-200/60 hover:border-amber-400 hover:-translate-y-1 hover:shadow-md'
                        }`}
                >
                    <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/parchment.png')] pointer-events-none"></div>
                    <div className="w-full text-left">
                        <span className={`text-xs font-bold font-mono ${isSelected ? 'text-amber-800' : 'text-amber-800/40'}`}>{card.id}</span>
                    </div>
                    <div className="text-4xl filter drop-shadow-sm group-hover:scale-110 transition-transform duration-300">🎴</div>
                    <div className="w-full text-center z-10">
                        <div className="text-sm font-bold text-stone-800 leading-tight">{card.nameCn}</div>
                        <div className="text-[9px] font-serif text-stone-500 uppercase tracking-wider mt-0.5">{card.name}</div>
                    </div>
                </button>
            );

            const currentRow = Math.floor(i / cols);
            const isEndOfRow = (i + 1) % cols === 0;
            const isLastCard = i === LENORMAND_CARDS.length - 1;

            if (selectedId && currentRow === selectedRow && (isEndOfRow || isLastCard)) {
                items.push(renderDetailPanel(LENORMAND_CARDS[selectedIndex]));
            }
        }
        return items;
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
                <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">雷诺曼 (Lenormand) 知识库</h3>
                <p className="text-sm text-stone-600 mb-4">
                    相比塔罗的心理映射，雷诺曼是一套更直观、更具预测性的36张牌系统。它的核心在于“组合解读”——单张牌通常是中性的，只有两张或更多牌组合在一起时，才会产生具体含义。
                </p>
            </div>
            <div className={`grid gap-4`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                {renderGrid()}
            </div>
        </div>
    );
};

export default LenormandView;
