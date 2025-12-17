
import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { FULL_DECK } from '../../data/tarot-base';
import { ART_STYLES } from '../../data/styles';
import { generateSpiritImage, saveGeneratedImage } from '../../services/geminiService';
import { useToast } from '../ui/ToastContext';

const AdminWorkshop: React.FC = () => {
    const [cardId, setCardId] = useState<string>('major-0');
    const [styleId, setStyleId] = useState<string>('mystic_watercolor');
    const [prompt, setPrompt] = useState('');
    const [image, setImage] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isOptimizing, setIsOptimizing] = useState(false);
    const [logs, setLogs] = useState('');
    const logRef = useRef<HTMLDivElement>(null);
    const { showToast } = useToast();

    useEffect(() => {
        if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
    }, [logs]);

    const handleOptimize = async () => {
        if (!prompt.trim()) return;
        setIsOptimizing(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_optimize_prompt', raw_prompt: prompt })
            });
            const data = await res.json();
            if (data.success) setPrompt(data.optimized_prompt);
        } catch (e) { showToast("优化失败", "error"); } finally { setIsOptimizing(false); }
    };

    const handleGenerate = async () => {
        setIsGenerating(true);
        setImage(null);
        setLogs('Initializing generation...\n');
        
        const targetCard = FULL_DECK.find(c => c.id === cardId);
        const targetStyle = ART_STYLES.find(s => s.id === styleId);
        
        if (!targetCard) return;

        try {
            const finalPrompt = prompt ? `${targetStyle?.prompt}, ${prompt}` : targetStyle?.prompt || '';
            
            const imageBase64 = await generateSpiritImage(
                targetCard.nameEn || targetCard.name,
                finalPrompt,
                'Adam Tarot Official',
                'gemini',
                (log) => setLogs(prev => prev + log)
            );
            
            setImage(imageBase64);
            setLogs(prev => prev + '\n✅ Generation Complete.');
            
            // Auto save to gallery logic is handled inside generateSpiritImage wrapper in real user flow,
            // but here we might want to save it explicitly or just preview.
            // For admin, we usually want to save it as a "Card Face" or just test.
            
        } catch (e: any) {
            setLogs(prev => prev + `\n❌ Error: ${e.message}`);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSetCardFace = async () => {
        if (!image || !cardId) return;
        if (!confirm("确定将此图片设为全站该牌的默认牌面吗？所有用户将看到这张图。")) return;
        
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ 
                    mode: 'admin_set_card_face',
                    card_id: cardId,
                    image_base64: image
                })
            });
            
            if (res.ok) {
                showToast("设置成功！请刷新页面查看效果。", "success");
            } else {
                showToast("设置失败", "error");
            }
        } catch (e) { showToast("API Error", "error"); }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-6">
                <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">1. 目标卡牌 (Target)</label>
                    <select 
                        value={cardId} 
                        onChange={(e) => setCardId(e.target.value)}
                        className="w-full p-3 rounded-lg border border-stone-300 focus:ring-2 focus:ring-purple-500 outline-none"
                    >
                        <optgroup label="Major Arcana">
                            {FULL_DECK.filter(c => c.type === 'major').map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </optgroup>
                        <optgroup label="Minor Arcana">
                            {FULL_DECK.filter(c => c.type !== 'major').map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </optgroup>
                    </select>
                </div>

                <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                    <label className="block text-xs font-bold text-stone-500 uppercase mb-2">2. 艺术风格 (Style)</label>
                    <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto pr-1">
                        {ART_STYLES.map(style => (
                            <button
                                key={style.id}
                                onClick={() => setStyleId(style.id)}
                                className={`text-left px-3 py-2 rounded-lg text-xs font-bold border transition-all ${styleId === style.id ? 'bg-purple-100 border-purple-500 text-purple-900' : 'bg-stone-50 border-stone-100 text-stone-500 hover:bg-stone-100'}`}
                            >
                                {style.name}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                    <div className="flex justify-between items-center mb-2">
                        <label className="block text-xs font-bold text-stone-500 uppercase">3. 自定义提示词 (Optional)</label>
                        <button 
                            onClick={handleOptimize}
                            disabled={isOptimizing || !prompt}
                            className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-1 rounded hover:bg-indigo-100 disabled:opacity-50"
                        >
                            {isOptimizing ? '优化中...' : '✨ AI 润色'}
                        </button>
                    </div>
                    <textarea 
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="额外描述，如：dark mood, glowing eyes..."
                        className="w-full h-24 p-3 rounded-lg border border-stone-300 focus:ring-2 focus:ring-purple-500 outline-none text-sm resize-none bg-stone-50"
                    />
                </div>

                <button 
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className="w-full py-4 bg-gradient-to-r from-purple-700 to-indigo-800 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {isGenerating ? '正在绘制中 (Generating)...' : '🎨 开始生成 (Generate)'}
                </button>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-6">
                <div className="bg-stone-900 rounded-3xl p-8 flex flex-col items-center justify-center min-h-[500px] relative shadow-inner overflow-hidden border-4 border-stone-800">
                    {image ? (
                        <div className="relative group">
                            <img src={image} alt="Generated" className="max-h-[500px] rounded-lg shadow-2xl" />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                <button onClick={() => window.open(image)} className="bg-white text-stone-900 px-4 py-2 rounded-full font-bold hover:bg-stone-200">🔍 查看大图</button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-stone-600 flex flex-col items-center">
                            <span className="text-6xl mb-4 opacity-30">🖼️</span>
                            <p>等待生成...</p>
                        </div>
                    )}
                    
                    {isGenerating && (
                        <div className="absolute inset-x-0 bottom-0 bg-black/80 backdrop-blur text-green-400 font-mono text-xs p-4 border-t border-green-900 h-[150px] overflow-y-auto" ref={logRef}>
                            <pre className="whitespace-pre-wrap">{logs}</pre>
                        </div>
                    )}
                </div>

                {image && (
                    <div className="flex gap-4 justify-end">
                        <button onClick={() => setImage(null)} className="px-6 py-3 bg-stone-200 text-stone-600 rounded-xl font-bold hover:bg-stone-300">
                            🗑️ 丢弃
                        </button>
                        <button onClick={handleSetCardFace} className="px-6 py-3 bg-green-600 text-white rounded-xl font-bold shadow-md hover:bg-green-700 flex items-center gap-2">
                            <span>✅</span> 应用为全站牌面 (Set Global)
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminWorkshop;
