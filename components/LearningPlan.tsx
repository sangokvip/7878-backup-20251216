import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../contexts/AuthContext';
import TarotQuiz from './TarotQuiz';
import { useToast } from './ui/ToastContext';

let supabaseClientPromise: Promise<any> | null = null;
const getSupabaseClient = async () => {
  if (!supabaseClientPromise) {
    supabaseClientPromise = import('../lib/supabase').then((m) => m.supabase as any);
  }
  return supabaseClientPromise;
};

interface PlanItem {
  id: string;
  task: string;
  completed: boolean;
}

interface PlanModule {
  id: number;
  title: string;
  items: PlanItem[];
}

interface LearningPlanData {
  level: string;
  summary: string;
  modules: PlanModule[];
}

interface LearningPlanProps {
    onRequestLogin?: () => void;
}

const LearningPlan: React.FC<LearningPlanProps> = ({ onRequestLogin }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [plan, setPlan] = useState<LearningPlanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [quizHistory, setQuizHistory] = useState<any[]>([]);
  const [showQuiz, setShowQuiz] = useState(false);

  useEffect(() => {
    if (user) {
        fetchPlan();
        fetchQuizHistory();
    } else {
        setLoading(false);
    }
  }, [user]);

  const fetchPlan = async () => {
    try {
        const supabase = await getSupabaseClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const res = await fetch('/api/tarot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
            body: JSON.stringify({ mode: 'get_learning_plan' })
        });
        const data = await res.json();
        if (data.success && data.plan) {
            setPlan(data.plan);
        }
    } catch (e) {
        console.error(e);
    } finally {
        setLoading(false);
    }
  };

  const fetchQuizHistory = async () => {
      try {
          const supabase = await getSupabaseClient();
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
          const res = await fetch('/api/tarot', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
              body: JSON.stringify({ mode: 'get_quiz_history' })
          });
          const data = await res.json();
          if (data.success && data.history) {
              setQuizHistory(data.history);
          }
      } catch (e) { console.error(e); }
  };

  const generatePlan = async () => {
      if (!user) {
          if (onRequestLogin) onRequestLogin();
          return;
      }
      setGenerating(true);
      try {
          const supabase = await getSupabaseClient();
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
          
          const res = await fetch('/api/tarot', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
              body: JSON.stringify({ mode: 'generate_learning_plan', score: 80 })
          });
          const data = await res.json();
          if (data.success && data.plan_json) {
              const parsed = JSON.parse(data.plan_json);
              setPlan(parsed);
              savePlan(parsed);
          }
      } catch (e) {
          showToast("生成计划失败，请稍后重试", "error");
      } finally {
          setGenerating(false);
      }
  };

  const handleRegenerate = () => {
      if (window.confirm("确定要重新生成学习计划吗？当前的进度将会丢失，系统将为您规划新的路径。")) {
          generatePlan();
      }
  };

  const savePlan = async (newPlan: LearningPlanData) => {
      try {
          const supabase = await getSupabaseClient();
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
          await fetch('/api/tarot', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
              body: JSON.stringify({ mode: 'save_learning_plan', plan_data: newPlan })
          });
      } catch(e) { console.error("Save failed", e); }
  };

  const toggleTask = (moduleId: number, itemId: string) => {
      if (!plan) return;
      const newModules = plan.modules.map(m => {
          if (m.id !== moduleId) return m;
          return {
              ...m,
              items: m.items.map(i => i.id === itemId ? { ...i, completed: !i.completed } : i)
          };
      });
      const newPlan = { ...plan, modules: newModules };
      setPlan(newPlan);
      savePlan(newPlan);
  };

  if (loading) return <div className="text-center py-12 text-stone-400">加载学习进度中...</div>;

  // Guest Mode View
  if (!user) {
      return (
          <div className="bg-white rounded-2xl p-6 md:p-10 border border-stone-200 shadow-sm animate-fade-in relative text-center">
              <div className="mb-8">
                  <div className="text-6xl mb-4">🎓</div>
                  <h3 className="text-2xl font-serif font-bold text-stone-800 mb-2">塔罗进阶测试</h3>
                  <p className="text-stone-500 mb-6 max-w-lg mx-auto">
                      即使是游客，您也可以体验我们专业的塔罗水平测试。
                      <br/>
                      <span className="text-sm text-stone-400 mt-2 block">
                          （注册登录后，将根据您的测试结果，为您生成专属的四周学习计划，并记录您的成长轨迹。）
                      </span>
                  </p>
                  <button 
                      onClick={() => setShowQuiz(true)} 
                      className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all"
                  >
                      ✨ 开始水平测试 (游客模式)
                  </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-4xl mx-auto mt-12 border-t border-stone-100 pt-8">
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-100">
                      <div className="text-xl mb-2">🧠</div>
                      <h4 className="font-bold text-stone-800 mb-1">智能题库</h4>
                      <p className="text-xs text-stone-500">动态生成题目，涵盖象征、元素与牌阵知识。</p>
                  </div>
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-100">
                      <div className="text-xl mb-2">🤖</div>
                      <h4 className="font-bold text-stone-800 mb-1">错题解析</h4>
                      <p className="text-xs text-stone-500">登录后，导师将为您详细拆解每一个知识盲点。</p>
                  </div>
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-100">
                      <div className="text-xl mb-2">📈</div>
                      <h4 className="font-bold text-stone-800 mb-1">定制成长路径</h4>
                      <p className="text-xs text-stone-500">根据测试分数，自动规划从入门到精通的学习日程。</p>
                  </div>
              </div>

              {showQuiz && createPortal(
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4 text-left">
                    <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
                        <button onClick={() => setShowQuiz(false)} className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center bg-stone-100 rounded-full text-stone-500 hover:bg-stone-200">✕</button>
                        <div className="p-2">
                            <TarotQuiz 
                                isGuest={true} 
                                onRequestLogin={onRequestLogin}
                                onComplete={() => { setShowQuiz(false); }} 
                            />
                        </div>
                    </div>
                </div>,
                document.body
              )}
          </div>
      );
  }

  const totalTasks = plan ? plan.modules.reduce((acc, m) => acc + m.items.length, 0) : 0;
  const completedTasks = plan ? plan.modules.reduce((acc, m) => acc + m.items.filter(i => i.completed).length, 0) : 0;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="bg-white rounded-2xl p-6 md:p-10 border border-stone-200 shadow-sm animate-fade-in relative">
        
        {/* SKILL CHECK HISTORY (MOVED TO TOP) */}
        <div className="mb-12 border-b border-stone-100 pb-8">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-serif text-lg font-bold text-stone-700 flex items-center gap-2">
                    <span>📊</span> 技能测试记录 (Skill Checks)
                </h3>
                <button onClick={() => setShowQuiz(true)} className="px-4 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-stone-700 transition-colors">
                    📝 开始新测试
                </button>
            </div>
            
            <div className="bg-stone-50 rounded-xl border border-stone-200 p-4 max-h-[200px] overflow-y-auto">
                {quizHistory.length === 0 ? (
                    <div className="text-center text-stone-400 text-sm py-4">暂无测试记录</div>
                ) : (
                    <div className="space-y-2">
                        {quizHistory.map((h, i) => (
                            <div key={i} className="flex justify-between items-center bg-white p-3 rounded-lg border border-stone-100">
                                <span className="text-xs text-stone-500">{new Date(h.created_at).toLocaleString()}</span>
                                <span className={`font-mono font-bold ${h.amount >= 60 ? 'text-green-600' : 'text-stone-400'}`}>
                                    {h.amount} / 100
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>

        {/* LEARNING PLAN CONTENT */}
        {!plan ? (
            <div className="text-center py-8">
                <div className="text-6xl mb-4">🎓</div>
                <h3 className="text-2xl font-serif font-bold text-stone-800 mb-2">制定您的专属学习计划</h3>
                <p className="text-stone-500 mb-8 max-w-md mx-auto">
                    恭喜通过测试！导师将根据您的水平，为您量身定制未来几周的塔罗研习路径。
                    <span className="block mt-2 text-green-600 font-bold text-xs bg-green-50 py-1 rounded">✨ 免费生成 (Free AI Feature)</span>
                </p>
                <button 
                    onClick={generatePlan} 
                    disabled={generating}
                    className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50"
                >
                    {generating ? '正在规划课程...' : '立即生成计划'}
                </button>
            </div>
        ) : (
            <>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 border-b border-stone-100 pb-6">
                    <div className="flex-grow">
                        <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-serif text-2xl font-bold text-stone-800">学习计划 (Learning Plan)</h3>
                            <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-xs font-bold">{plan.level}</span>
                        </div>
                        <p className="text-stone-500 text-sm mb-2">{plan.summary}</p>
                        <button 
                            onClick={handleRegenerate}
                            disabled={generating}
                            className="text-xs text-stone-400 underline hover:text-purple-600"
                        >
                            {generating ? '生成中...' : '⟳ 重新生成计划'}
                        </button>
                    </div>
                    <div className="w-full md:w-48 flex-shrink-0">
                        <div className="flex justify-between text-xs font-bold text-stone-500 mb-1">
                            <span>进度</span>
                            <span>{progress}%</span>
                        </div>
                        <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden">
                            <div className="bg-green-500 h-full rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    {plan.modules.map((module) => (
                        <div key={module.id} className="border border-stone-200 rounded-xl overflow-hidden">
                            <div className="bg-stone-50 p-4 font-bold text-stone-700 border-b border-stone-200">
                                {module.title}
                            </div>
                            <div className="divide-y divide-stone-100">
                                {module.items.map((item) => (
                                    <label key={item.id} className="flex items-start gap-3 p-4 hover:bg-stone-50 transition-colors cursor-pointer group">
                                        <div className="relative flex items-center mt-0.5">
                                            <input 
                                                type="checkbox" 
                                                checked={item.completed}
                                                onChange={() => toggleTask(module.id, item.id)}
                                                className="peer w-5 h-5 border-2 border-stone-300 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                                            />
                                        </div>
                                        <span className={`text-sm leading-relaxed transition-colors ${item.completed ? 'text-stone-400 line-through decoration-stone-300' : 'text-stone-700 group-hover:text-purple-900'}`}>
                                            {item.task}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
                
                {progress === 100 && (
                    <div className="mt-8 p-6 bg-yellow-50 border border-yellow-200 rounded-xl text-center animate-bounce-slow">
                        <div className="text-4xl mb-2">🏆</div>
                        <h4 className="font-bold text-yellow-800 text-lg">恭喜完成所有课程！</h4>
                        <p className="text-yellow-700 text-sm">您已完成本阶段的学习计划。继续保持探索之心！</p>
                        <button onClick={generatePlan} className="mt-4 px-4 py-2 bg-white border border-yellow-300 text-yellow-800 rounded-lg text-sm font-bold hover:bg-yellow-100">
                            生成新的进阶计划
                        </button>
                    </div>
                )}
            </>
        )}

        {showQuiz && createPortal(
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
                <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
                    <button onClick={() => setShowQuiz(false)} className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center bg-stone-100 rounded-full text-stone-500 hover:bg-stone-200">✕</button>
                    <div className="p-2">
                        <TarotQuiz onComplete={() => { setShowQuiz(false); fetchQuizHistory(); }} onRequestLogin={onRequestLogin} />
                    </div>
                </div>
            </div>,
            document.body
        )}
    </div>
  );
};

export default LearningPlan;