
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/ToastContext';

const AdminQuiz: React.FC = () => {
    const [quizQuestions, setQuizQuestions] = useState<any[]>([]);
    const [quizConfig, setQuizConfig] = useState({ total: 10, distribution: { easy: 3, medium: 4, hard: 3 } });
    
    // UI State
    const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
    const [newQuestion, setNewQuestion] = useState({ text: '', options: ['', '', '', ''], answer: 0, difficulty: 'medium' });
    const [showAddQuestion, setShowAddQuestion] = useState(false);
    
    // Quiz Gen Settings
    const [genDifficulty, setGenDifficulty] = useState<'easy'|'medium'|'hard'>('medium');
    const [genCount, setGenCount] = useState<number>(5);
    // Quiz Sorting
    const [sortMode, setSortMode] = useState<'manual' | 'easy_first' | 'hard_first'>('manual');
    
    // We need full settings to save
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
                if (data.settings.quiz_questions) setQuizQuestions(data.settings.quiz_questions);
                if (data.settings.quiz_config) setQuizConfig(data.settings.quiz_config);
            }
        } catch (e) {
            if (import.meta.env.DEV) console.error(e);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const handleUpdateSettings = async (updates: any) => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const newSettings = { ...fullSettings, ...updates };
            await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_update_settings', settings: newSettings })
            });
            setFullSettings(newSettings);
            return true;
        } catch (e) { 
            showToast("保存失败", "error");
            return false;
        }
    };

    const handleSaveQuizConfig = async () => {
        const sum = quizConfig.distribution.easy + quizConfig.distribution.medium + quizConfig.distribution.hard;
        if (sum !== quizConfig.total) {
            showToast(`Warning: Breakdown sum (${sum}) does not match Total (${quizConfig.total}). Saved anyway.`, "warning");
        }
        const success = await handleUpdateSettings({ quiz_config: quizConfig });
        if (success) showToast("测试策略已保存", "success");
    };

    const handleSaveQuizQuestions = async (updatedQuestions: any[]) => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            
            await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_update_quiz_bank', quiz_questions: updatedQuestions })
            });
            setQuizQuestions(updatedQuestions);
            // Update local fullSettings too to keep sync
            setFullSettings({...fullSettings, quiz_questions: updatedQuestions});
        } catch (e) { showToast("保存失败", "error"); }
    };

    const handleGenerateQuiz = async () => {
        setIsGeneratingQuiz(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ 
                    mode: 'admin_generate_quiz_questions',
                    difficulty: genDifficulty,
                    count: genCount
                })
            });
            const data = await res.json();
            if (data.success && data.generated) {
                const newQuestions = JSON.parse(data.generated);
                const updated = [...quizQuestions, ...newQuestions];
                setQuizQuestions(updated);
                // Auto save
                await handleSaveQuizQuestions(updated);
                showToast(`成功添加 ${newQuestions.length} 道题目`, "success");
            }
        } catch (e) {
            showToast("生成失败，请重试", "error");
            if (import.meta.env.DEV) console.error(e);
        } finally { setIsGeneratingQuiz(false); }
    };
  
    const handleAddQuestion = () => {
        if (!newQuestion.text || newQuestion.options.some(o => !o)) return showToast("请完整填写题目和选项", "warning");
        const updated = [...quizQuestions, newQuestion];
        setQuizQuestions(updated);
        handleSaveQuizQuestions(updated);
        setNewQuestion({ text: '', options: ['', '', '', ''], answer: 0, difficulty: 'medium' });
        setShowAddQuestion(false);
    };
  
    const handleDeleteQuestion = (index: number) => {
        if (!confirm("确定删除此题？")) return;
        const updated = quizQuestions.filter((_, i) => i !== index);
        setQuizQuestions(updated);
        handleSaveQuizQuestions(updated);
    };
  
    const handleSortQuestions = (mode: 'manual' | 'easy_first' | 'hard_first') => {
        setSortMode(mode);
        if (mode === 'manual') return; 
  
        const difficultyMap: Record<string, number> = { 'easy': 1, 'medium': 2, 'hard': 3 };
        
        const sorted = [...quizQuestions].sort((a, b) => {
            const valA = difficultyMap[a.difficulty || 'medium'] || 2;
            const valB = difficultyMap[b.difficulty || 'medium'] || 2;
            return mode === 'easy_first' ? valA - valB : valB - valA;
        });
        
        setQuizQuestions(sorted);
        handleSaveQuizQuestions(sorted);
    };
  
    const handleMoveQuestion = (index: number, direction: 'up' | 'down' | 'top' | 'bottom') => {
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === quizQuestions.length - 1) return;
        
        const newQuestions = [...quizQuestions];
        const item = newQuestions.splice(index, 1)[0];
        
        if (direction === 'up') newQuestions.splice(index - 1, 0, item);
        else if (direction === 'down') newQuestions.splice(index + 1, 0, item);
        else if (direction === 'top') newQuestions.unshift(item);
        else if (direction === 'bottom') newQuestions.push(item);
        
        setQuizQuestions(newQuestions);
        handleSaveQuizQuestions(newQuestions);
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                <div className="flex justify-between items-center mb-4">
                    <h4 className="font-bold text-stone-800">测试策略配置 (Strategy)</h4>
                    <span className="text-xs text-stone-400">控制每次水平测试的题目构成</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-end">
                    <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Easy Count</label>
                        <input type="number" min="0" value={quizConfig.distribution.easy} onChange={e => setQuizConfig({...quizConfig, distribution: {...quizConfig.distribution, easy: parseInt(e.target.value)||0}})} className="w-full p-2 border rounded-lg text-center" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Medium Count</label>
                        <input type="number" min="0" value={quizConfig.distribution.medium} onChange={e => setQuizConfig({...quizConfig, distribution: {...quizConfig.distribution, medium: parseInt(e.target.value)||0}})} className="w-full p-2 border rounded-lg text-center" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Hard Count</label>
                        <input type="number" min="0" value={quizConfig.distribution.hard} onChange={e => setQuizConfig({...quizConfig, distribution: {...quizConfig.distribution, hard: parseInt(e.target.value)||0}})} className="w-full p-2 border rounded-lg text-center" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-purple-600 mb-1">Total (Auto-sum)</label>
                        <div className="w-full p-2 border-2 border-purple-100 bg-purple-50 text-purple-800 font-bold rounded-lg text-center">
                            {quizConfig.distribution.easy + quizConfig.distribution.medium + quizConfig.distribution.hard}
                        </div>
                    </div>
                    <div>
                        <button onClick={() => {
                            const total = quizConfig.distribution.easy + quizConfig.distribution.medium + quizConfig.distribution.hard;
                            setQuizConfig(prev => ({ ...prev, total }));
                            setTimeout(handleSaveQuizConfig, 100);
                        }} className="w-full py-2 bg-stone-800 text-white rounded-lg text-sm font-bold shadow-md hover:bg-stone-700">
                            Save Strategy
                        </button>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:justify-between">
                <div>
                    <h4 className="font-bold text-stone-800">当前题库: {quizQuestions.length} 题</h4>
                    <p className="text-xs text-stone-500">智能扩充与管理。</p>
                </div>
                
                <div className="flex flex-col md:flex-row gap-3 items-end md:items-center">
                     <div className="flex gap-2 items-center bg-stone-50 p-2 rounded-lg border border-stone-100">
                         <select value={genDifficulty} onChange={e => setGenDifficulty(e.target.value as any)} className="bg-white text-xs border rounded p-1 outline-none">
                             <option value="easy">简单 (Novice)</option>
                             <option value="medium">中等 (Interm)</option>
                             <option value="hard">困难 (Adv)</option>
                         </select>
                         <input type="number" min="1" max="10" value={genCount} onChange={e => setGenCount(parseInt(e.target.value))} className="w-12 text-xs border rounded p-1 text-center" />
                         <span className="text-xs text-stone-400">题</span>
                         <button onClick={handleGenerateQuiz} disabled={isGeneratingQuiz} className="px-3 py-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded shadow-sm text-xs font-bold disabled:opacity-70 flex items-center gap-1">
                             {isGeneratingQuiz ? <span className="animate-spin">⏳</span> : <span>🤖</span>}
                             {isGeneratingQuiz ? '生成中...' : 'AI 扩充'}
                         </button>
                     </div>
                     <button onClick={() => setShowAddQuestion(!showAddQuestion)} className="px-3 py-2 bg-stone-100 text-stone-700 rounded-lg text-xs font-bold hover:bg-stone-200 border border-stone-200 transition-colors">➕ 手动添加</button>
                </div>
            </div>

            {/* Manual Add Form */}
            {showAddQuestion && (
                <div className="bg-white p-6 rounded-xl border-2 border-purple-100 shadow-lg animate-fade-in">
                    <h5 className="font-bold text-stone-700 mb-4">添加新题目</h5>
                    <div className="space-y-4">
                        <div className="flex gap-2">
                          <input type="text" value={newQuestion.text} onChange={e => setNewQuestion({...newQuestion, text: e.target.value})} placeholder="题目内容..." className="flex-grow p-3 border rounded-lg text-sm" />
                          <select value={newQuestion.difficulty} onChange={e => setNewQuestion({...newQuestion, difficulty: e.target.value})} className="p-2 border rounded-lg text-sm bg-stone-50">
                              <option value="easy">Easy</option>
                              <option value="medium">Medium</option>
                              <option value="hard">Hard</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {newQuestion.options.map((opt, i) => (
                                <div key={i} className="flex gap-2 items-center">
                                    <span className="text-xs font-bold text-stone-400">选项 {i+1}</span>
                                    <input type="text" value={opt} onChange={e => { const newOpts = [...newQuestion.options]; newOpts[i] = e.target.value; setNewQuestion({...newQuestion, options: newOpts}); }} className="flex-grow p-2 border rounded text-sm" placeholder={`选项 ${i+1}`} />
                                    <input type="radio" name="correct" checked={newQuestion.answer === i} onChange={() => setNewQuestion({...newQuestion, answer: i})} />
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button onClick={() => setShowAddQuestion(false)} className="px-4 py-2 text-stone-500 text-sm">取消</button>
                            <button onClick={handleAddQuestion} className="px-6 py-2 bg-stone-800 text-white rounded-lg font-bold text-sm">确认添加</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Sorting Toolbar */}
            <div className="flex gap-2 text-xs overflow-x-auto pb-2">
                <button onClick={() => handleSortQuestions('manual')} className={`px-3 py-1 rounded-full border transition-colors ${sortMode === 'manual' ? 'bg-stone-800 text-white border-stone-800' : 'bg-white text-stone-500 border-stone-200'}`}>↕️ 手动排序</button>
                <button onClick={() => handleSortQuestions('easy_first')} className={`px-3 py-1 rounded-full border transition-colors ${sortMode === 'easy_first' ? 'bg-green-600 text-white border-green-600' : 'bg-white text-stone-500 border-stone-200'}`}>🟢 简单优先</button>
                <button onClick={() => handleSortQuestions('hard_first')} className={`px-3 py-1 rounded-full border transition-colors ${sortMode === 'hard_first' ? 'bg-red-600 text-white border-red-600' : 'bg-white text-stone-500 border-stone-200'}`}>🔴 困难优先</button>
            </div>

            {/* Question List */}
            <div className="grid grid-cols-1 gap-3">
                {quizQuestions.map((q, idx) => {
                    const diffColor = q.difficulty === 'hard' ? 'bg-red-100 text-red-700 border-red-200' : q.difficulty === 'easy' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-yellow-50 text-yellow-700 border-yellow-200';
                    return (
                    <div key={idx} className="bg-white p-4 rounded-xl border border-stone-200 hover:border-purple-300 transition-all relative group flex flex-col md:flex-row gap-4 items-start">
                        {sortMode === 'manual' && (
                            <div className="flex flex-row md:flex-col gap-1 items-center justify-center bg-stone-50 p-1 rounded border border-stone-100 shrink-0">
                                <button onClick={() => handleMoveQuestion(idx, 'top')} className="text-[10px] text-stone-400 hover:text-stone-800" title="Top">⤒</button>
                                <button onClick={() => handleMoveQuestion(idx, 'up')} className="text-xs text-stone-500 hover:text-stone-800" title="Up">▲</button>
                                <span className="text-[10px] font-mono text-stone-300">{idx+1}</span>
                                <button onClick={() => handleMoveQuestion(idx, 'down')} className="text-xs text-stone-500 hover:text-stone-800" title="Down">▼</button>
                                <button onClick={() => handleMoveQuestion(idx, 'bottom')} className="text-[10px] text-stone-400 hover:text-stone-800" title="Bottom">⤓</button>
                            </div>
                        )}
                        <div className="flex-grow">
                            <div className="flex flex-wrap gap-2 mb-2 items-center">
                                {sortMode !== 'manual' && <span className="bg-stone-100 text-stone-500 text-xs font-bold px-2 py-0.5 rounded h-fit">#{idx + 1}</span>}
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${diffColor}`}>{q.difficulty || 'Medium'}</span>
                                <h5 className="font-bold text-stone-800 text-sm leading-snug">{q.text}</h5>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-2 md:pl-4">
                                {q.options.map((opt: string, i: number) => (
                                    <div key={i} className={`text-xs px-2 py-1 rounded border ${i === q.answer ? 'bg-green-50 border-green-200 text-green-700 font-bold' : 'bg-stone-50 border-stone-100 text-stone-500'}`}>
                                        {opt} {i === q.answer && '✓'}
                                    </div>
                                ))}
                            </div>
                        </div>
                        <button onClick={() => handleDeleteQuestion(idx)} className="text-red-300 hover:text-red-500 p-2 md:self-center transition-colors absolute top-2 right-2 md:static" title="Delete">🗑️</button>
                    </div>
                )})}
                {quizQuestions.length === 0 && <div className="text-center py-10 text-stone-400">暂无题目，请添加或使用 AI 生成。</div>}
            </div>
        </div>
    );
};

export default AdminQuiz;
