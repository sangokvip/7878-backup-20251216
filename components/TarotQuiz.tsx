
import React, { useState, useEffect } from 'react';

let supabaseClientPromise: Promise<any> | null = null;
const getSupabaseClient = async () => {
  if (!supabaseClientPromise) {
    supabaseClientPromise = import('../lib/supabase').then((m) => m.supabase as any);
  }
  return supabaseClientPromise;
};

interface Question {
    text: string;
    options: string[];
    answer: number;
}

interface TarotQuizProps {
  onPass?: (score: number) => void;
  onComplete?: () => void;
  isGuest?: boolean;
  onRequestLogin?: () => void;
}

const TarotQuiz: React.FC<TarotQuizProps> = ({ onPass, onComplete, isGuest, onRequestLogin }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [selections, setSelections] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  
  // AI Explanation State per Question Index
  const [explanationData, setExplanationData] = useState<Record<number, { text?: string, loading?: boolean, error?: boolean }>>({});

  useEffect(() => {
      fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
      setInitLoading(true);
      try {
          // Allow public fetch without session if isGuest
          let token = '';
          if (!isGuest) {
              const supabase = await getSupabaseClient();
              const { data: { session } } = await supabase.auth.getSession();
              if (session) token = session.access_token;
          }

          const headers: any = { 'Content-Type': 'application/json' };
          if (token) headers['Authorization'] = `Bearer ${token}`;

          const res = await fetch('/api/tarot', {
              method: 'POST',
              headers: headers,
              body: JSON.stringify({ mode: 'get_quiz_questions' })
          });
          const data = await res.json();
          if (data.success && data.questions && data.questions.length > 0) {
              setQuestions(data.questions);
              setSelections(new Array(data.questions.length).fill(-1));
          }
      } catch (e) {
          console.error("Fetch questions failed", e);
      } finally {
          setInitLoading(false);
      }
  };

  const handleSelect = (idx: number) => {
    const newS = [...selections];
    newS[currentQ] = idx;
    setSelections(newS);
  };

  const handleNext = () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      calculateScore();
    }
  };

  const calculateScore = async () => {
    let s = 0;
    questions.forEach((q, i) => {
      if (selections[i] === q.answer) s += 10;
    });
    setScore(s);
    setFinished(true);
    setExplanationData({}); // Reset explanations
    
    // Passing score is 60% of total
    const passingScore = (questions.length * 10) * 0.6;
    const passed = s >= passingScore;
    
    if (isGuest) {
        // Guests skip result recording
        if (passed && onPass) onPass(s);
        return;
    }

    setLoading(true);
    try {
        const supabase = await getSupabaseClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            // Always record the result, regardless of pass/fail
            await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'record_quiz_result', score: s })
            });
            
            if (passed && onPass) onPass(s);
        }
    } catch (e) {
        console.error("Failed to record result", e);
    } finally {
        setLoading(false);
    }
  };

  const handleExplainSingle = async (idx: number, questionText: string, userOpt: string, correctOpt: string) => {
      if (isGuest) {
          if (onRequestLogin) onRequestLogin();
          return;
      }

      setExplanationData(prev => ({ ...prev, [idx]: { loading: true, error: false } }));
      
      try {
          const supabase = await getSupabaseClient();
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) throw new Error("No session");
          
          const mistakeObj = { question: questionText, userOption: userOpt, correctOption: correctOpt };
          
          const res = await fetch('/api/tarot', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
              body: JSON.stringify({ mode: 'explain_quiz_mistakes', mistakes: [mistakeObj] })
          });
          const data = await res.json();
          if (data.success && data.explanation) {
              setExplanationData(prev => ({ ...prev, [idx]: { loading: false, text: data.explanation } }));
          } else {
              throw new Error(data.error || "解释失败");
          }
      } catch (e) {
          setExplanationData(prev => ({ ...prev, [idx]: { loading: false, error: true } }));
      }
  };

  if (initLoading) return <div className="text-center py-12 text-stone-400">正在生成测试题...</div>;

  if (questions.length === 0) return <div className="text-center py-12 text-stone-400">暂无测试题目，请联系管理员。</div>;

  if (finished) {
      const passingScore = (questions.length * 10) * 0.6;
      const isPass = score >= passingScore;
      
      const reviewList = questions.map((q, i) => ({
          question: q.text,
          options: q.options,
          userIndex: selections[i],
          correctIndex: q.answer,
          isCorrect: selections[i] === q.answer
      }));

      return (
          <div className="bg-white rounded-2xl p-6 md:p-8 border border-stone-200 shadow-sm text-center animate-fade-in max-w-2xl mx-auto">
              <div className="text-6xl mb-4">{isPass ? '🎉' : '📚'}</div>
              <h3 className="text-2xl font-bold text-stone-800 mb-2">测试结果</h3>
              <div className={`text-4xl font-bold mb-4 ${isPass ? 'text-green-600' : 'text-stone-500'}`}>
                  {score} / {questions.length * 10}
              </div>
              <p className="text-stone-600 mb-6 leading-relaxed">
                  {isPass 
                    ? "恭喜！您已通过塔罗水平测试。" 
                    : "很遗憾，您未达到及格线。"}
              </p>
              
              {isGuest && (
                  <div className="mb-6 p-4 bg-purple-50 border border-purple-100 rounded-xl text-left flex items-center justify-between gap-4">
                      <div>
                          <div className="font-bold text-purple-900 text-sm mb-1">🎁 注册会员福利</div>
                          <div className="text-xs text-purple-700">登录后可保存成绩、生成专属学习计划，并使用 AI 导师错题解析。</div>
                      </div>
                      <button onClick={onRequestLogin} className="px-4 py-2 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 shadow-sm whitespace-nowrap">
                          立即登录/注册
                      </button>
                  </div>
              )}
              
              {/* Review Section */}
              <div className="text-left bg-stone-50 rounded-xl p-4 mb-6 border border-stone-200 max-h-[60vh] overflow-y-auto shadow-inner">
                   <h4 className="font-bold text-stone-700 mb-3 sticky top-0 bg-stone-50 pb-2 border-b border-stone-200 z-10 flex justify-between items-center">
                       <span>答题解析</span>
                       <span className="text-xs font-normal text-stone-400">红色为错选，绿色为正解</span>
                   </h4>
                   <div className="space-y-6">
                       {reviewList.map((item, idx) => (
                           <div key={idx} className="text-sm border-b border-stone-100 last:border-0 pb-4 last:pb-0">
                               <div className="font-bold text-stone-800 mb-2 leading-relaxed">
                                   <span className={`inline-block w-5 h-5 rounded text-center leading-5 mr-2 text-white text-xs ${item.isCorrect ? 'bg-green-500' : 'bg-red-500'}`}>{idx + 1}</span>
                                   {item.question}
                               </div>
                               <div className="pl-7 space-y-1 text-xs mb-2">
                                   {item.options.map((opt, oIdx) => {
                                       let style = "text-stone-500";
                                       let icon = "";
                                       if (oIdx === item.correctIndex) { style = "text-green-700 font-bold bg-green-50 px-2 py-0.5 rounded inline-block border border-green-200"; icon = "✓"; }
                                       else if (oIdx === item.userIndex && !item.isCorrect) { style = "text-red-700 font-bold bg-red-50 px-2 py-0.5 rounded inline-block border border-red-200"; icon = "✗"; }
                                       
                                       return (
                                          <div key={oIdx} className="flex gap-2 items-start py-0.5">
                                              <span className="w-4 mt-0.5 text-stone-400">{['A','B','C','D'][oIdx]}.</span>
                                              <span className={style}>
                                                  {opt} {icon && <span className="ml-1">{icon}</span>}
                                              </span>
                                          </div>
                                       )
                                   })}
                               </div>
                               
                               {/* Per-Question AI Explain */}
                               {!item.isCorrect && (
                                   <div className="pl-7 mt-2">
                                       {explanationData[idx]?.text ? (
                                           <div className="bg-purple-50 p-3 rounded-lg border border-purple-100 text-xs text-purple-900 leading-relaxed animate-fade-in relative">
                                               <div className="font-bold mb-1 flex items-center gap-1 opacity-70"><span>🧙‍♂️</span> 导师点评:</div>
                                               <div className="whitespace-pre-wrap">{explanationData[idx].text}</div>
                                           </div>
                                       ) : (
                                           <button 
                                               onClick={() => handleExplainSingle(idx, item.question, item.options[item.userIndex], item.options[item.correctIndex])}
                                               disabled={explanationData[idx]?.loading}
                                               className={`text-xs px-3 py-1.5 rounded-lg border transition-all flex items-center gap-2 font-medium ${
                                                   explanationData[idx]?.error 
                                                   ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' 
                                                   : 'bg-white text-purple-600 border-purple-200 hover:bg-purple-50 shadow-sm'
                                               }`}
                                           >
                                               {explanationData[idx]?.loading ? (
                                                   <>
                                                      <span className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin"></span>
                                                      <span>分析中...</span>
                                                   </>
                                               ) : explanationData[idx]?.error ? (
                                                   <span>⚠️ 加载失败，点击重试</span>
                                               ) : (
                                                   <>
                                                      <span>{isGuest ? '🔒' : '🔮'}</span>
                                                      <span>{isGuest ? '登录解锁 AI 解析' : 'AI 解析此题 (免费)'}</span>
                                                   </>
                                               )}
                                           </button>
                                       )}
                                   </div>
                               )}
                           </div>
                       ))}
                   </div>
               </div>

              <div className="flex gap-3 justify-center">
                  {(onComplete || isGuest) ? (
                      <button onClick={() => { if(isGuest && onRequestLogin) onRequestLogin(); else if(onComplete) onComplete(); }} disabled={loading} className="px-6 py-2 bg-stone-800 text-white rounded-lg font-bold shadow-md hover:bg-stone-700">
                          {isGuest ? '登录查看学习计划' : '返回计划'}
                      </button>
                  ) : (
                      <button onClick={() => window.location.reload()} className="px-6 py-2 bg-stone-800 text-white rounded-lg font-bold shadow-md hover:bg-stone-700">
                          结束测试
                      </button>
                  )}
                  
                  {!isPass && (
                      <button onClick={() => { setFinished(false); setCurrentQ(0); setSelections(new Array(questions.length).fill(-1)); }} className="px-6 py-2 bg-stone-100 text-stone-600 rounded-lg font-bold hover:bg-stone-200 border border-stone-300">
                          重新测试
                      </button>
                  )}
              </div>
          </div>
      );
  }

  const q = questions[currentQ];

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 md:p-10 border border-stone-200 shadow-sm animate-fade-in">
        <div className="flex justify-between items-center mb-6">
            <h3 className="font-serif text-xl font-bold text-stone-800">塔罗水平测试 (Advanced)</h3>
            <span className="text-sm font-mono text-stone-400">Q{currentQ + 1} / {questions.length}</span>
        </div>
        
        <div className="w-full bg-stone-100 h-2 rounded-full mb-8">
            <div className="bg-purple-600 h-2 rounded-full transition-all duration-300" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }}></div>
        </div>

        <h4 className="text-lg md:text-xl font-bold text-stone-800 mb-8 leading-relaxed">
            {q.text}
        </h4>

        <div className="space-y-3 mb-8">
            {q.options.map((opt, idx) => (
                <button
                    key={idx}
                    onClick={() => handleSelect(idx)}
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center gap-3
                        ${selections[currentQ] === idx 
                            ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm' 
                            : 'bg-white border-stone-200 text-stone-600 hover:border-purple-300 hover:bg-stone-50'
                        }`}
                >
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center
                        ${selections[currentQ] === idx ? 'border-purple-600' : 'border-stone-300'}`}>
                        {selections[currentQ] === idx && <div className="w-2.5 h-2.5 bg-purple-600 rounded-full"></div>}
                    </div>
                    {opt}
                </button>
            ))}
        </div>

        <div className="flex justify-end">
            <button 
                onClick={handleNext}
                disabled={selections[currentQ] === -1}
                className="px-8 py-3 bg-stone-800 text-white rounded-xl font-bold hover:bg-stone-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md"
            >
                {currentQ === questions.length - 1 ? '提交试卷' : '下一题'}
            </button>
        </div>
    </div>
  );
};

export default TarotQuiz;
