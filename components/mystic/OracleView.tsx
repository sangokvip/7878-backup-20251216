
import React from 'react';
import { sanitizeHtml } from '../../services/geminiService';

interface Props {
    onAskAI: (promptType: string, question: string, contextData: any) => void;
    loading: boolean;
    aiOutput: string;
    outputRef: React.RefObject<HTMLDivElement>;
}

const OracleView: React.FC<Props> = ({ onAskAI, loading, aiOutput, outputRef }) => {
    return (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-stone-50 p-6 rounded-xl border border-stone-200">
                <h3 className="font-serif text-xl font-bold text-stone-800 mb-2">神谕卡 (Oracle Cards) 指南</h3>
                <p className="text-sm text-stone-600 mb-4">
                    不同于塔罗严谨的78张牌架构，神谕卡没有固定的张数或系统。它们更自由、更注重当下直觉与正向指引。
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="bg-white p-4 rounded-lg border border-stone-100">
                        <h4 className="font-bold text-purple-700 mb-2">🔮 塔罗 vs 神谕</h4>
                        <ul className="space-y-2 text-stone-600">
                            <li>• <strong>塔罗：</strong> 有固定结构（大/小阿卡纳），侧重心理分析与事件预测。</li>
                            <li>• <strong>神谕：</strong> 无固定结构，侧重宇宙指引、疗愈与肯定语。</li>
                        </ul>
                    </div>
                    <div className="bg-white p-4 rounded-lg border border-stone-100">
                        <h4 className="font-bold text-purple-700 mb-2">✨ 如何使用</h4>
                        <p className="text-stone-600">
                            神谕卡通常用于每日“一卡抽” (One Card Pull)，设定一个意图，然后请求宇宙给出当下的建议。
                        </p>
                    </div>
                </div>
            </div>

            <div className="text-center py-8">
                <button 
                    onClick={() => onAskAI('oracle_generation', 'Teach me how to develop intuition with Oracle Cards', { type: 'Oracle' })}
                    disabled={loading}
                    className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-full font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50"
                >
                    {loading ? '连接导师中...' : '直觉训练课程'}
                </button>
            </div>
            
            {(aiOutput || loading) && (
                <div ref={outputRef} className="mt-8 animate-fade-in border-t-2 border-purple-100 pt-8">
                    <div className="bg-white p-6 md:p-8 rounded-xl border border-purple-100 shadow-lg relative">
                        <div className="absolute top-0 right-0 p-4 opacity-5 text-8xl">🔮</div>
                        <div 
                            className="prose prose-stone max-w-none font-serif leading-loose text-stone-700"
                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(aiOutput).replace(/\n/g, '<br>') }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default OracleView;
