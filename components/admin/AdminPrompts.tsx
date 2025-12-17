
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/ToastContext';

const AdminPrompts: React.FC = () => {
    const [promptConfig, setPromptConfig] = useState<any>({}); 
    const [defaultPrompts, setDefaultPrompts] = useState<any>({}); 
    const [editingPromptKey, setEditingPromptKey] = useState<string>('default');
    const [editingPromptText, setEditingPromptText] = useState('');
    const [optimizing, setOptimizing] = useState(false);
    
    // We need to fetch full settings to save them back safely
    const [fullSettings, setFullSettings] = useState<any>({});

    const { showToast } = useToast();

    const fetchData = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const response = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_fetch_data' })
            });
            const data = await response.json();
            if (data.settings) {
                setFullSettings(data.settings);
                setPromptConfig(data.settings.prompt_config || {});
            }
            if (data.defaultPrompts) setDefaultPrompts(data.defaultPrompts);
        } catch (e) {
            if (import.meta.env.DEV) console.error(e);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => { 
        setEditingPromptText(promptConfig[editingPromptKey] || ''); 
    }, [editingPromptKey, promptConfig]);

    const handleSavePrompt = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            
            const newConfig = { ...promptConfig, [editingPromptKey]: editingPromptText };
            const newSettings = { ...fullSettings, prompt_config: newConfig };
            
            await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_update_settings', settings: newSettings })
            });
            
            setPromptConfig(newConfig);
            setFullSettings(newSettings);
            showToast("提示词设置已保存", "success");
        } catch(e) {
            showToast("保存失败", "error");
        }
    };
  
    const handleOptimizePrompt = async () => {
        if (!editingPromptText.trim()) return;
        setOptimizing(true);
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
          const res = await fetch('/api/admin', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
               body: JSON.stringify({ mode: 'admin_optimize_prompt', raw_prompt: editingPromptText })
          });
          const data = await res.json();
          if (data.success) setEditingPromptText(data.optimized_prompt);
        } catch (e) { showToast("优化失败", "error"); } finally { setOptimizing(false); }
    };
    
    const handleLoadDefault = () => {
        const def = defaultPrompts[editingPromptKey];
        if (def) setEditingPromptText(def);
        else showToast("此场景暂无默认参考提示词", "info");
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-1 space-y-2">
                 <h4 className="font-bold text-stone-600 text-sm mb-2 uppercase tracking-wide">场景选择</h4>
                 {[{id: 'default', name: '📖 通用解读'}, {id: 'followup_chat', name: '💬 追问聊天'}, {id: 'analysis', name: '🃏 单牌解析'},
                   {id: 'soccer', name: '⚽ 足球预测'}, {id: 'stock', name: '📈 金融分析'}, {id: 'object_search', name: '🧭 寻物定位'},
                   {id: 'image_generation', name: '🎨 AI 生图'}, {id: 'prompt_optimization', name: '🧼 提示词润色'},
                   {id: 'quiz_generation', name: '🧠 题库生成'}, {id: 'explain_quiz_mistakes', name: '📝 错题解析'}, {id: 'learning_plan', name: '🗺️ 学习计划'},
                   {id: 'lenormand_reading', name: '🎴 雷诺曼'}, {id: 'rune_reading', name: 'ᚠ 卢恩符文'}, {id: 'oracle_generation', name: '🔮 神谕卡'},
                   {id: 'geomancy_reading', name: '⁝ 土占术'}, {id: 'astrology_reading', name: '🪐 占星'}, {id: 'kabbalah_analysis', name: '🌳 卡巴拉'}, {id: 'numerology_report', name: '🔢 灵数'}
                 ].map(cat => (
                     <button key={cat.id} onClick={() => setEditingPromptKey(cat.id)} className={`w-full text-left px-3 py-2 rounded text-sm font-bold transition-all border ${editingPromptKey === cat.id ? 'bg-purple-100 border-purple-300 text-purple-700' : 'bg-white border-stone-200 text-stone-500 hover:bg-stone-50'}`}>{cat.name}</button>
                 ))}
            </div>
            <div className="md:col-span-3 flex flex-col gap-4">
                <div className="flex flex-col h-[400px]">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-stone-400">正在编辑: {editingPromptKey}</span>
                        <div className="flex gap-2">
                            <button onClick={handleOptimizePrompt} disabled={optimizing} className="px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-bold rounded hover:bg-indigo-200 transition-colors">{optimizing ? 'AI 思考中...' : '✨ AI 智能优化'}</button>
                            <button onClick={handleSavePrompt} className="px-4 py-1 bg-purple-600 text-white text-xs font-bold rounded hover:bg-purple-700 transition-colors shadow-sm">💾 保存设置</button>
                        </div>
                    </div>
                    <textarea value={editingPromptText} onChange={(e) => setEditingPromptText(e.target.value)} placeholder="在此输入系统提示词... (留空则使用默认配置)" className="w-full h-full p-4 rounded-xl border border-stone-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none font-mono text-sm resize-none bg-stone-50" />
                </div>
                <div className="bg-stone-100 p-4 rounded-xl border border-stone-200">
                     <div className="flex justify-between items-center mb-2">
                         <h5 className="text-xs font-bold text-stone-500 uppercase tracking-wider">系统默认 (System Default)</h5>
                         <button onClick={handleLoadDefault} className="text-xs text-stone-500 hover:text-purple-600 underline font-bold">📋 载入默认值</button>
                     </div>
                     <pre className="text-[10px] text-stone-500 whitespace-pre-wrap font-mono h-[150px] overflow-y-auto bg-stone-50 p-2 rounded border border-stone-200 select-all">{defaultPrompts[editingPromptKey] || "(No default prompt available)"}</pre>
                </div>
            </div>
        </div>
    );
};

export default AdminPrompts;
