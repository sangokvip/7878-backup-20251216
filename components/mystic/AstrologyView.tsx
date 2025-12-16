
import React, { useState } from 'react';
import { ASTROLOGY_DATA } from '../../data/mystic-west';
import { sanitizeHtml } from '../../services/geminiService';

interface Props {
    selectedId: string | number | null;
    onSelect: (item: any, id: string | number) => void;
    onAskAI: (promptType: string, question: string, contextData: any) => void;
    loading: boolean;
    aiOutput: string;
    outputRef: React.RefObject<HTMLDivElement>;
}

const AstrologyView: React.FC<Props> = ({ selectedId, onSelect, onAskAI, loading, aiOutput, outputRef }) => {
    const [astroTab, setAstroTab] = useState<'planets' | 'signs'>('signs');
    // We need to access the currently selected item object to display details, 
    // since 'selectedId' is just the ID.
    const selectedItem = (astroTab === 'signs' ? ASTROLOGY_DATA.signs : ASTROLOGY_DATA.planets).find(i => i.name === selectedId);

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
                <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">占星术 (Astrology) 基础</h3>
                <p className="text-sm text-stone-600">
                    占星学研究天体运行对地上事物的影响。学习占星的核心在于理解“十大行星”（能量来源）、“十二星座”（能量模式）以及“十二宫位”（生活领域）的相互作用。
                </p>
                <div className="flex gap-2 mt-4">
                    <button onClick={() => setAstroTab('signs')} className={`px-3 py-1 rounded text-xs font-bold ${astroTab === 'signs' ? 'bg-purple-600 text-white' : 'bg-white border border-stone-300'}`}>十二星座</button>
                    <button onClick={() => setAstroTab('planets')} className={`px-3 py-1 rounded text-xs font-bold ${astroTab === 'planets' ? 'bg-purple-600 text-white' : 'bg-white border border-stone-300'}`}>十大行星</button>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {astroTab === 'signs' ? ASTROLOGY_DATA.signs.map(sign => (
                    <button key={sign.name} onClick={() => onSelect(sign, sign.name)} className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${selectedId === sign.name ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-200' : 'bg-white hover:border-purple-300'}`}>
                        <div className="text-4xl text-purple-800">{sign.symbol}</div>
                        <div className="text-sm font-bold text-stone-700">{sign.name}</div>
                        <div className="text-[10px] text-stone-500">{sign.element} | {sign.quality}</div>
                    </button>
                )) : ASTROLOGY_DATA.planets.map(planet => (
                    <button key={planet.name} onClick={() => onSelect(planet, planet.name)} className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${selectedId === planet.name ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-200' : 'bg-white hover:border-blue-300'}`}>
                        <div className="text-4xl text-blue-800">{planet.symbol}</div>
                        <div className="text-sm font-bold text-stone-700">{planet.name}</div>
                        <div className="text-[10px] text-stone-500 text-center">{planet.keyword}</div>
                    </button>
                ))}
            </div>

            {selectedItem && (
                <div className="bg-white p-6 rounded-xl border-l-4 border-purple-600 shadow-md animate-slide-up mt-4 scroll-mt-20" ref={outputRef}>
                    <h4 className="text-xl font-bold text-stone-800 mb-2">{selectedItem.name} {selectedItem.symbol}</h4>
                    <button 
                        onClick={() => onAskAI('astrology_reading', `Deep dive into astrology concept: ${selectedItem.name}`, selectedItem)}
                        disabled={loading}
                        className="px-6 py-2 bg-purple-600 text-white rounded-lg text-sm font-bold hover:bg-purple-700 transition-colors shadow-md"
                    >
                        {loading ? '解读中...大约需要20秒' : '🪐 深度解析原型'}
                    </button>
                    
                    {(aiOutput || loading) && (
                        <div className="mt-6 pt-4 border-t border-stone-100">
                            <div className="prose prose-stone prose-sm max-w-none text-stone-700 leading-relaxed font-serif" 
                                 dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiOutput).replace(/\n/g, '<br>') }} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AstrologyView;
