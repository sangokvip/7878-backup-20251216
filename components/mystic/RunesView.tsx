
import React from 'react';
import { RUNES_DATA } from '../../data/mystic-west';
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

const RunesView: React.FC<Props> = ({ cols, selectedId, onSelect, onAskAI, loading, aiOutput, outputRef }) => {
    const renderDetailPanel = (selectedItem: any) => {
        return (
            <div key="detail-panel" className="col-span-full my-4 animate-fade-in w-full">
                <div className="bg-stone-100 p-6 rounded-xl border border-stone-300 shadow-md relative">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-stone-100 border-t border-l border-stone-300 transform rotate-45"></div>
                    <div className="flex flex-col md:flex-row gap-6">
                        <div className="w-24 h-24 bg-stone-200 rounded-full flex items-center justify-center text-6xl font-mono text-stone-700 border-4 border-stone-300 flex-shrink-0 shadow-inner">
                            {selectedItem.symbol}
                        </div>
                        <div className="flex-grow">
                            <h4 className="text-2xl font-bold text-stone-800 mb-2">{selectedItem.nameCn} <span className="text-sm font-normal text-stone-500">({selectedItem.name})</span></h4>
                            <p className="text-stone-600 mb-4 font-medium">{selectedItem.meaning}</p>
                            <button 
                                onClick={() => onAskAI('rune_reading', `Explain rune in depth: ${selectedItem.nameCn} (${selectedItem.name})`, selectedItem)}
                                disabled={loading}
                                className="px-6 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold hover:bg-stone-700 transition-colors shadow-md"
                            >
                                {loading ? '思考中...' : '🏛️ 询问导师 历史与魔法用途'}
                            </button>
                        </div>
                    </div>
                    
                    {(aiOutput || loading) && (
                        <div ref={outputRef} className="mt-6 pt-6 border-t border-stone-200">
                            <h5 className="font-bold text-stone-700 mb-2 flex items-center gap-2">
                                <span>📜</span> 维京智慧 (Viking Lore)
                            </h5>
                            <div className="prose prose-stone prose-sm max-w-none text-stone-700 leading-relaxed font-serif" 
                                 dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiOutput).replace(/\n/g, '<br>') }} />
                            {loading && <div className="text-center py-2 text-stone-400 animate-pulse">正在解读古老符文...</div>}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderGrid = () => {
        const items = [];
        const selectedIndex = RUNES_DATA.findIndex(c => c.name === selectedId);
        const selectedRow = selectedIndex !== -1 ? Math.floor(selectedIndex / cols) : -1;

        for (let i = 0; i < RUNES_DATA.length; i++) {
            const rune = RUNES_DATA[i];
            const isSelected = selectedId === rune.name;
            items.push(
                <button 
                    key={rune.name}
                    onClick={() => onSelect(rune, rune.name)}
                    className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all 
                        ${isSelected 
                            ? 'bg-stone-800 text-white border-stone-800 shadow-lg scale-105 z-10' 
                            : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400 hover:bg-stone-50'
                        }`}
                >
                    <span className="text-4xl font-mono filter drop-shadow-sm">{rune.symbol}</span>
                    <span className="text-xs font-bold uppercase tracking-wider">{rune.nameCn}</span>
                </button>
            );

            const currentRow = Math.floor(i / cols);
            const isEndOfRow = (i + 1) % cols === 0;
            const isLastCard = i === RUNES_DATA.length - 1;

            if (selectedId && currentRow === selectedRow && (isEndOfRow || isLastCard)) {
                items.push(renderDetailPanel(RUNES_DATA[selectedIndex]));
            }
        }
        return items;
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
                <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">卢恩符文 (Runes) 研究</h3>
                <p className="text-sm text-stone-600">
                    源自古北欧的神秘符号系统。每一个符文 (Rune) 意为“秘密”或“低语”，它们不仅是文字，更是蕴含自然魔力的能量载体。
                </p>
            </div>
            <div className={`grid gap-4`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                {renderGrid()}
            </div>
        </div>
    );
};

export default RunesView;
