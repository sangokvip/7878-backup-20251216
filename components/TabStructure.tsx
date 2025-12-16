
import React, { useState, lazy, Suspense } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate, useParams } from 'react-router-dom';

// Lazy Load Components
const ElementsView = lazy(() => import('./structure/ElementsView'));
const NumerologyView = lazy(() => import('./structure/NumerologyView'));
const DeckArchitectureView = lazy(() => import('./structure/DeckArchitectureView'));
const LearningPlan = lazy(() => import('./LearningPlan'));

const LoadingFallback = () => (
    <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
    </div>
);

interface TabStructureProps {
    onRequestLogin?: () => void;
}

const TabStructure: React.FC<TabStructureProps> = ({ onRequestLogin }) => {
    const navigate = useNavigate();
    const { subtab } = useParams();
    const [subTab, setSubTab] = useState<'architecture' | 'elements' | 'numerology' | 'skill'>('architecture');

    React.useEffect(() => {
        const valid = ['architecture', 'elements', 'numerology', 'skill'];
        const next = typeof subtab === 'string' ? subtab : null;
        if (!next) {
            if (subTab !== 'architecture') setSubTab('architecture');
            return;
        }
        if (!valid.includes(next)) {
            if (subTab !== 'architecture') setSubTab('architecture');
            navigate('/structure', { replace: true });
            return;
        }
        if (valid.includes(next) && next !== subTab) {
            setSubTab(next as any);
        }
    }, [navigate, subtab, subTab]);

    const setSubTabAndUrl = (next: 'architecture' | 'elements' | 'numerology' | 'skill') => {
        setSubTab(next);
        if (next === 'architecture') {
            navigate('/structure', { replace: true });
            return;
        }
        navigate(`/structure/${encodeURIComponent(next)}`, { replace: true });
    };

    return (
        <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in min-h-[80vh]">
            <Helmet>
                <title>塔罗系统架构 | 元素与灵数 | ADAM TAROT</title>
                <meta name="description" content="深入了解塔罗牌的78张牌架构、四大元素体系以及灵数流变哲学。" />
            </Helmet>
            
            {/* Top Sub-Navigation */}
            <div className="flex justify-center mb-10 overflow-x-auto pb-2 no-scrollbar">
                <div className="flex bg-stone-100 p-1.5 rounded-xl border border-stone-200 whitespace-nowrap">
                    <button 
                        onClick={() => setSubTabAndUrl('architecture')}
                        className={`px-4 md:px-6 py-2 rounded-lg text-sm font-bold transition-all ${subTab === 'architecture' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                    >
                        系统概览
                    </button>
                    <button 
                        onClick={() => setSubTabAndUrl('elements')}
                        className={`px-4 md:px-6 py-2 rounded-lg text-sm font-bold transition-all ${subTab === 'elements' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                    >
                        四大元素
                    </button>
                    <button 
                        onClick={() => setSubTabAndUrl('numerology')}
                        className={`px-4 md:px-6 py-2 rounded-lg text-sm font-bold transition-all ${subTab === 'numerology' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                    >
                        灵数流变
                    </button>
                    <button 
                        onClick={() => setSubTabAndUrl('skill')}
                        className={`px-4 md:px-6 py-2 rounded-lg text-sm font-bold transition-all ${subTab === 'skill' ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                    >
                        进阶测试
                    </button>
                </div>
            </div>

            <Suspense fallback={<LoadingFallback />}>
                {subTab === 'architecture' && <DeckArchitectureView />}
                {subTab === 'elements' && <ElementsView />}
                {subTab === 'numerology' && <NumerologyView />}
                {subTab === 'skill' && <LearningPlan onRequestLogin={onRequestLogin} />}
            </Suspense>
        </div>
    );
};

export default TabStructure;
