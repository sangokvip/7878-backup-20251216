
import React from 'react';
import { NUMEROLOGY_DATA } from '../../data/tarot-encyclopedia';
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

const NumerologyView: React.FC<Props> = ({ cols, selectedId, onSelect, onAskAI, loading, aiOutput, outputRef }) => {
    const renderDetailPanel = (selectedItem: any) => {
        return (
            <div key="detail-panel" className="col-span-full my-4 animate-fade-in w-full">
                <div className="bg-green-50 p-6 rounded-xl border border-green-200 shadow-md relative">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 bg-green-50 border-t border-l border-green-200 transform rotate-45"></div>
                    <div>
                        <h4 className="text-xl font-bold text-stone-800 mb-2">Number {selectedItem.num}: {selectedItem.mean}</h4>
                        <p className="text-stone-600 mb-4 text-sm">{selectedItem.philosophy}</p>
                        <button 
                            onClick={() => onAskAI('numerology_report', `Explain philosophy of number: ${selectedItem.num}`, selectedItem)}
                            disabled={loading}
                            className="px-6 py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700 transition-colors shadow-md"
                        >
                            {loading ? '解读中...大约需要20秒' : '🔢 详解数字哲学'}
                        </button>
                    </div>
                    
                    {(aiOutput || loading) && (
                        <div ref={outputRef} className="mt-6 border-t border-green-200/50 pt-4">
                            <div className="prose prose-stone prose-sm max-w-none text-stone-700 leading-relaxed font-serif" 
                                 dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiOutput).replace(/\n/g, '<br>') }} />
                            {loading && <div className="text-center py-2 text-stone-400 animate-pulse">正在解析数字振动...</div>}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderGrid = () => {
        const items = [];
        const nums = NUMEROLOGY_DATA.slice(0, 9);
        const selectedIndex = nums.findIndex(n => n.num === selectedId);
        const selectedRow = selectedIndex !== -1 ? Math.floor(selectedIndex / cols) : -1;

        for (let i = 0; i < nums.length; i++) {
            const num = nums[i];
            const isSelected = selectedId === num.num;
            items.push(
                <button 
                    key={num.num}
                    onClick={() => onSelect(num, num.num)}
                    className={`p-6 rounded-xl border flex flex-col items-center justify-center transition-all aspect-square 
                        ${isSelected 
                            ? 'bg-green-50 border-green-500 shadow-inner ring-2 ring-green-200 z-10 scale-105' 
                            : 'bg-white border-stone-200 hover:border-green-300 hover:bg-stone-50'
                        }`}
                >
                    <span className="text-4xl font-serif font-bold text-stone-800">{num.num}</span>
                    <span className="text-xs text-stone-400 mt-2 uppercase">{num.label.split(' ')[0]}</span>
                </button>
            );

            const currentRow = Math.floor(i / cols);
            const isEndOfRow = (i + 1) % cols === 0;
            const isLastCard = i === nums.length - 1;

            if (selectedId && currentRow === selectedRow && (isEndOfRow || isLastCard)) {
                items.push(renderDetailPanel(nums[selectedIndex]));
            }
        }
        return items;
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
                <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">生命灵数 (Numerology) 哲学</h3>
                <p className="text-sm text-stone-600">
                    基于毕达哥拉斯学派的数字哲学。每个数字（1-9）都有独特的频率和振动。通过了解数字的原型，我们可以洞悉万物的内在秩序。
                </p>
            </div>

            <div className={`grid gap-4`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                {renderGrid()}
            </div>
        </div>
    );
};

export default NumerologyView;
