import React, { useState, useEffect, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './ui/ToastContext';
import { useLocation, useNavigate } from 'react-router-dom';
import CelebrationOverlay from './ui/CelebrationOverlay';

let supabaseClientPromise: Promise<any> | null = null;
const getSupabaseClient = async () => {
  if (!supabaseClientPromise) {
    supabaseClientPromise = import('../lib/supabase').then((m) => m.supabase as any);
  }
  return supabaseClientPromise;
};

const lazyRetry = (importFn: () => Promise<any>) => {
  return lazy(async () => {
    try {
      return await importFn();
    } catch (error: any) {
      if (error?.message?.includes('dynamically imported module') || error?.message?.includes('Loading chunk')) {
        const storageKey = 'app_reload_lock';
        const now = Date.now();
        const lastReload = parseInt(sessionStorage.getItem(storageKey) || '0');
        if (now - lastReload > 10000) {
          sessionStorage.setItem(storageKey, now.toString());
          window.location.reload();
          return new Promise(() => {});
        }
      }
      throw error;
    }
  });
};

const AdminDashboard = lazyRetry(() => import('./AdminDashboard'));
const UserRecharge = lazyRetry(() => import('./user/UserRecharge'));
const UserGallery = lazyRetry(() => import('./user/UserGallery'));
const UserLogs = lazyRetry(() => import('./user/UserLogs'));
const LearningPlan = lazyRetry(() => import('./LearningPlan'));
const TarotQuiz = lazyRetry(() => import('./TarotQuiz'));

const AVATARS = ['🔮', '🌙', '⭐', '☀️', '🦁', '🧙‍♂️', '👑', '⚔️', '🌊', '🐉', '🐈‍⬛', '🦉'];

type UserTab = 'recharge' | 'profile' | 'logs' | 'history' | 'learning' | 'gallery';
type AdminTab = 'users' | 'codes' | 'settings' | 'readings' | 'prompts' | 'quiz' | 'workshop' | 'withdrawals';
type CombinedTab = UserTab | AdminTab;

const UserDashboard: React.FC<{ onNavigate?: (tab: any) => void; routeSubtab?: string | null; isActive?: boolean }> = ({ onNavigate, routeSubtab, isActive = true }) => {
  const { user, profile, signOut, refreshProfile, updateProfile, createProfile, profileError } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [vipWelcomeOpen, setVipWelcomeOpen] = useState(false);
  const [pendingWithdrawalCount, setPendingWithdrawalCount] = useState(0);

  const parseAvatar = (avatarRaw?: string): { emoji: string; meta: any } => {
      if (!avatarRaw) return { emoji: '🔮', meta: {} };
      try {
          const parsed = JSON.parse(avatarRaw);
          if (parsed && typeof parsed === 'object') {
              const emoji = typeof parsed.emoji === 'string' ? parsed.emoji : '🔮';
              return { emoji, meta: parsed };
          }
      } catch (e) {}
      return { emoji: avatarRaw, meta: {} };
  };
  
  // Determine default tab based on role and URL params
  const isAdmin = profile?.role === 'admin';
  const isVip = profile?.membership_tier === 'vip';

  const fetchPendingWithdrawalCount = async () => {
      try {
          const supabase = await getSupabaseClient();
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
          const res = await fetch('/api/admin', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
              body: JSON.stringify({ mode: 'admin_get_withdrawal_pending_count' })
          });
          const data = await res.json();
          if (res.ok && data?.success) {
              setPendingWithdrawalCount(typeof data.pendingCount === 'number' ? data.pendingCount : 0);
          }
      } catch (e) {}
  };
  
  const [activeTab, setActiveTab] = useState<CombinedTab>(() => {
      const sub = typeof routeSubtab === 'string' ? routeSubtab : null;
      // Validate subtab exists in allowed types
      const validTabs = ['recharge', 'profile', 'logs', 'history', 'learning', 'gallery', 'users', 'codes', 'settings', 'readings', 'prompts', 'quiz', 'workshop', 'withdrawals'];
      if (sub && validTabs.includes(sub)) {
          return sub as CombinedTab;
      }
      return isAdmin ? 'users' : 'recharge';
  });

  const setActiveTabAndUrl = (next: CombinedTab) => {
      setActiveTab(next);
      navigate(`/user/${encodeURIComponent(String(next))}`, { replace: true });
  };

  useEffect(() => {
      const validTabs = ['recharge', 'profile', 'logs', 'history', 'learning', 'gallery', 'users', 'codes', 'settings', 'readings', 'prompts', 'quiz', 'workshop', 'withdrawals'];
      const sub = typeof routeSubtab === 'string' ? routeSubtab : null;
      if (sub && !validTabs.includes(sub)) {
          const fallback = isAdmin ? 'users' : 'recharge';
          if (location.pathname !== `/user/${fallback}`) {
              setActiveTab(fallback as CombinedTab);
              navigate(`/user/${encodeURIComponent(fallback)}`, { replace: true });
          }
          return;
      }
      if (sub && validTabs.includes(sub) && sub !== activeTab) {
          setActiveTab(sub as CombinedTab);
      }
  }, [routeSubtab, activeTab, isAdmin, location.pathname, navigate]);

  useEffect(() => {
      if (!isAdmin) return;
      if (!isActive) return;
      fetchPendingWithdrawalCount();
      const t = window.setInterval(() => {
          fetchPendingWithdrawalCount();
      }, 30000);
      const onChanged = () => {
          fetchPendingWithdrawalCount();
      };
      window.addEventListener('admin_withdrawals_pending_changed', onChanged);
      return () => {
          window.clearInterval(t);
          window.removeEventListener('admin_withdrawals_pending_changed', onChanged);
      };
  }, [isAdmin, isActive]);
  
  const [editName, setEditName] = useState('');
  const [editPass, setEditPass] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyLoadedFor, setHistoryLoadedFor] = useState<string | null>(null);
  
  // Learning State
  const [hasPassedQuiz, setHasPassedQuiz] = useState(false);
  const [loadingQuizStatus, setLoadingQuizStatus] = useState(false);

  const [isLongLoading, setIsLongLoading] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false); 

  const [readingDetailOpen, setReadingDetailOpen] = useState(false);
  const [selectedReading, setSelectedReading] = useState<any>(null);

  const renderPortal = (node: React.ReactNode) => {
      if (typeof document === 'undefined') return null;
      return createPortal(node, document.body);
  };

  useEffect(() => {
      if (!readingDetailOpen) return;
      if (typeof document === 'undefined') return;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
          document.body.style.overflow = prevOverflow;
      };
  }, [readingDetailOpen]);

  // Check-in State
  const [checkInfo, setCheckInfo] = useState({ checkedIn: false, amount: 3, loading: true });

  useEffect(() => {
    let timer: any;
    if (user && !profile) {
      // If loading takes more than 3s, show manual retry controls
      timer = setTimeout(() => setIsLongLoading(true), 3000);
    } else {
      setIsLongLoading(false);
    }
    return () => clearTimeout(timer);
  }, [user, profile]);

  useEffect(() => {
    if (profile) setEditName(profile.username);
  }, [profile]);

  useEffect(() => {
      if (!user || !profile) return;
      if (profile.membership_tier !== 'vip') return;
      const key = `vip_welcome_shown_v1:${user.id}`;
      let alreadyShown = false;
      try {
          alreadyShown = localStorage.getItem(key) === '1';
      } catch {
          alreadyShown = false;
      }
      if (alreadyShown) return;
      setVipWelcomeOpen(true);
      try {
          localStorage.setItem(key, '1');
      } catch {
      }
  }, [user, profile]);

  useEffect(() => {
    // Force switch to admin view if role is admin and currently on a user tab that isn't explicitly opened
    if (profile?.role === 'admin' && ['recharge', 'profile', 'logs', 'history', 'learning', 'gallery'].includes(activeTab) && !isUserMenuOpen) {
        // We generally allow staying on the tab
    }
    // If newly detected admin, ensure default tab is users if we are on recharge
    if (profile?.role === 'admin' && activeTab === 'recharge' && !isUserMenuOpen) {
        if (!routeSubtab && location.pathname === '/user') {
            setActiveTab('users');
        }
    }
  }, [profile, activeTab, isUserMenuOpen, routeSubtab, location.pathname]);

  useEffect(() => {
      // Fetch check-in status
      if (user) {
          (async () => {
              try {
                  const supabase = await getSupabaseClient();
                  const { data: { session } } = await supabase.auth.getSession();
                  if (!session) return;
                  const res = await fetch('/api/tarot', { 
                      method: 'POST', 
                      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` }, 
                      body: JSON.stringify({ mode: 'get_checkin_status' }) 
                  });
                  const data = await res.json();
                  if (data.success) {
                      setCheckInfo({ checkedIn: data.checked_in, amount: data.amount, loading: false });
                  }
              } catch {
                  setCheckInfo(prev => ({ ...prev, loading: false }));
              }
          })();
      }
  }, [user]);

  // Fetch Quiz Status when Learning Tab is active
  useEffect(() => {
      if (activeTab === 'learning' && user) {
          setLoadingQuizStatus(true);
          (async () => {
              try {
                  const supabase = await getSupabaseClient();
                  const { data: { session } } = await supabase.auth.getSession();
                  if (!session) return;
                  const res = await fetch('/api/tarot', { 
                      method: 'POST', 
                      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` }, 
                      body: JSON.stringify({ mode: 'check_quiz_status' }) 
                  });
                  const data = await res.json();
                  if (data.success) setHasPassedQuiz(data.passed);
              } finally {
                  setLoadingQuizStatus(false);
              }
          })();
      }
  }, [activeTab, user]);

  useEffect(() => {
    if (activeTab === 'history' && user) {
        if (historyLoadedFor === user.id) return;
        setLoadingHistory(true);
        // Filter out system plans and images (SPIRIT_CARD_ART)
        (async () => {
            try {
                const supabase = await getSupabaseClient();
                const { data } = await supabase
                    .from('readings')
                    .select('*')
                    .eq('user_id', user.id)
                    .neq('spread_name', 'SYSTEM_LEARNING_PLAN')
                    .neq('spread_name', 'SPIRIT_CARD_ART')
                    .order('created_at', { ascending: false });
                if (data) setHistory(data);
                setHistoryLoadedFor(user.id);
            } finally {
                setLoadingHistory(false);
            }
        })();
    }
  }, [activeTab, user, historyLoadedFor]);

  useEffect(() => {
      if (!user) {
          setHistory([]);
          setHistoryLoadedFor(null);
          return;
      }
      if (historyLoadedFor && historyLoadedFor !== user.id) {
          setHistory([]);
          setHistoryLoadedFor(null);
      }
  }, [user]);

  const openReadingDetail = (item: any) => {
      setSelectedReading(item);
      setReadingDetailOpen(true);
  };

  const handleProfileUpdate = async () => { 
      setIsSaving(true); 
      try { 
          if (editName !== profile?.username) await updateProfile({ username: editName }); 
          if (editPass) { 
              const supabase = await getSupabaseClient();
              const { error } = await supabase.auth.updateUser({ password: editPass }); 
              if (error) throw error; 
              setEditPass(''); 
              showToast("密码已更新", 'success');
          } 
          showToast("资料已保存", 'success');
      } catch (e: any) { 
          showToast("更新失败: " + e.message, 'error'); 
      } finally { 
          setIsSaving(false); 
      } 
  };
  const handleAvatarSelect = async (emoji: string) => {
      const { meta } = parseAvatar(profile?.avatar);
      const nextMeta: any = { ...(meta || {}), emoji };
      const nextAvatar = Object.keys(nextMeta).length > 1 ? JSON.stringify(nextMeta) : emoji;
      await updateProfile({ avatar: nextAvatar });
      showToast("头像已更新", 'success');
  };

  const handleCheckIn = async () => {
      setCheckInfo(prev => ({ ...prev, loading: true }));
      try {
          const supabase = await getSupabaseClient();
          const { data: { session } } = await supabase.auth.getSession(); 
          if (!session) throw new Error("No Session");
          const response = await fetch('/api/tarot', { 
              method: 'POST', 
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` }, 
              body: JSON.stringify({ mode: 'daily_checkin' }) 
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "签到失败");
          showToast(`签到成功！获得 ${data.credits} 积分。`, 'success');
          setCheckInfo({ checkedIn: true, amount: data.credits, loading: false });
          await refreshProfile();
      } catch (e: any) { 
          showToast(e.message || "系统错误", 'error');
          setCheckInfo(prev => ({ ...prev, loading: false }));
      }
  };

  // Loading State
  if (user && !profile) return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in space-y-6 px-4 text-center">
        <div className="relative w-16 h-16">
          <div className="absolute top-0 left-0 w-full h-full border-4 border-stone-200 rounded-full"></div>
          <div className="absolute top-0 left-0 w-full h-full border-4 border-purple-600 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <div>
           <p className="text-stone-400 text-sm mb-2">正在同步账户数据...</p>
           {profileError && (
               <div className="bg-red-50 p-3 rounded-lg border border-red-100 max-w-sm mx-auto mb-2">
                   <p className="text-red-500 text-xs font-bold mb-1">同步失败</p>
                   <p className="text-red-400 text-xs">{profileError}</p>
               </div>
           )}
           {isLongLoading && !profileError && (
               <p className="text-stone-400 text-xs animate-pulse">首次初始化可能需要较长时间...</p>
           )}
        </div>
        
        {/* Force Logout Option for stuck states */}
        {(isLongLoading || profileError) && (
            <div className="flex flex-col gap-3 animate-fade-in">
                {!profileError && (
                    <button 
                        onClick={() => createProfile()} 
                        className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 shadow-md font-bold transition-all"
                    >
                        🔄 尝试重新初始化
                    </button>
                )}
                <div className="flex gap-4 text-xs text-stone-400 justify-center">
                    <button onClick={() => window.location.reload()} className="underline hover:text-stone-600">刷新页面</button>
                    <span>|</span>
                    <button onClick={() => signOut()} className="underline hover:text-red-500 font-bold">强制退出 (Fix Stuck)</button>
                </div>
            </div>
        )}
      </div>
  );
  
  if (!profile) return null;

  const renderTabContent = () => {
      if (activeTab === 'recharge') {
          return (
              <Suspense fallback={<div className="bg-white rounded-2xl p-12 text-center text-stone-400">加载中...</div>}>
                  <UserRecharge credits={profile.credits} avatar={profile.avatar} membershipTier={profile.membership_tier} onSuccess={refreshProfile} />
              </Suspense>
          );
      }

      if (activeTab === 'learning') {
          return (
              <div className="animate-fade-in">
                  {loadingQuizStatus ? (
                      <div className="bg-white rounded-2xl p-12 text-center text-stone-400">检查学习进度...</div>
                  ) : hasPassedQuiz ? (
                      <Suspense fallback={<div className="bg-white rounded-2xl p-12 text-center text-stone-400">加载中...</div>}>
                          <LearningPlan />
                      </Suspense>
                  ) : (
                      <Suspense fallback={<div className="bg-white rounded-2xl p-12 text-center text-stone-400">加载中...</div>}>
                          <TarotQuiz onPass={(score) => { setHasPassedQuiz(true); }} />
                      </Suspense>
                  )}
              </div>
          );
      }

      if (activeTab === 'gallery' && user) {
          return (
              <Suspense fallback={<div className="bg-white rounded-2xl p-12 text-center text-stone-400">加载中...</div>}>
                  <UserGallery userId={user.id} />
              </Suspense>
          );
      }

      if (activeTab === 'logs' && user) {
          return (
              <Suspense fallback={<div className="bg-white rounded-2xl p-12 text-center text-stone-400">加载中...</div>}>
                  <UserLogs userId={user.id} />
              </Suspense>
          );
      }

      return null;
  };

  return (
    <div className={`grid grid-cols-1 md:grid-cols-4 gap-8 animate-fade-in min-h-[70vh] ${isAdmin ? 'md:grid-cols-5' : ''}`}>

      <CelebrationOverlay
        open={vipWelcomeOpen}
        variant="vip"
        title="欢迎回来，尊贵的 VIP"
        subtitle="你的 VIP 身份已生效，祝你占卜之旅一路开挂。"
        onClose={() => setVipWelcomeOpen(false)}
        showClose
      />
      
      {/* Sidebar */}
      <div className={`md:col-span-1 space-y-6 ${isAdmin ? 'md:col-span-1' : ''}`}>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200 text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-purple-500 to-indigo-600"></div>
              {/* Avatar + Tier Badge */}
              <div className="relative w-20 h-20 mx-auto mb-4">
                  <div className="w-full h-full bg-stone-100 rounded-full flex items-center justify-center text-4xl shadow-inner border border-stone-100">
                      {parseAvatar(profile.avatar).emoji}
                  </div>
                  <div className={`absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 shadow-sm ${isVip ? 'bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 border-yellow-300' : 'bg-stone-100 text-stone-500 border-stone-200'}`}>
                      {isVip ? <span>👑 VIP</span> : <span>Free</span>}
                  </div>
              </div>
              
              <h2 className="font-bold text-stone-800 text-lg truncate">{profile.username}</h2>
              <div className="text-xs text-stone-400 mb-4">{isAdmin ? '管理员 (Admin)' : (isVip ? '尊贵会员 (VIP)' : '普通会员 (Free)')}</div>
              
              <div className="bg-stone-50 rounded-xl p-3 border border-stone-100 mb-4"><div className="text-xs text-stone-400 uppercase tracking-widest font-bold mb-1">灵视积分 (Points)</div><div className="text-2xl font-mono font-bold text-purple-600">{profile.credits}</div></div>
              
              <button 
                  onClick={handleCheckIn} 
                  disabled={checkInfo.checkedIn || checkInfo.loading}
                  className={`w-full py-2 mb-4 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 ${checkInfo.checkedIn ? 'bg-green-100 text-green-700 cursor-default' : 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-md hover:shadow-lg transform active:scale-95'}`}
              >
                  {checkInfo.loading ? (
                       <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : checkInfo.checkedIn ? (
                       <span>✅ 今日已签到</span>
                  ) : (
                       <span>📅 每日签到 (+{checkInfo.amount})</span>
                  )}
              </button>

              <button onClick={() => signOut()} className="w-full py-2 border border-stone-200 rounded-lg text-sm text-stone-500 hover:bg-stone-50 hover:text-red-500 transition-colors">退出登录</button>
          </div>

          <nav className="bg-white rounded-2xl p-2 shadow-sm border border-stone-200">
             {isAdmin && (
                 <div className="mb-2">
                    <div className="px-4 py-2 text-xs font-bold text-stone-400 uppercase tracking-wider mb-1">管理后台 (System)</div>
                    <div className="grid grid-cols-3 gap-1 md:block md:space-y-1 md:gap-0">
                        {[
                            { id: 'users', icon: '👥', text: '用户管理' },
                            { id: 'workshop', icon: '🎨', text: '牌面工坊' },
                            { id: 'readings', icon: '📜', text: '全局记录' },
                            { id: 'quiz', icon: '🧠', text: '题库管理' },
                            { id: 'prompts', icon: '🔮', text: '提示词工程' },
                            { id: 'codes', icon: '💎', text: '充值与邀请' },
                            { id: 'withdrawals', icon: '💸', text: '提现管理' },
                            { id: 'settings', icon: '⚙️', text: '系统设置' }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTabAndUrl(tab.id as AdminTab)}
                                className={`relative w-full rounded-xl font-bold transition-all flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 px-2 py-2 md:px-4 md:py-2.5 text-center md:text-left text-[11px] md:text-sm ${activeTab === tab.id ? 'bg-purple-900 text-white shadow-md' : 'text-stone-600 hover:bg-stone-50'}`}
                            >
                                <span className="text-xl leading-none md:text-base">{tab.icon}</span>
                                <span className="leading-tight">{tab.text}</span>
                                {tab.id === 'withdrawals' && pendingWithdrawalCount > 0 && (
                                    <span className="absolute top-1 right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] leading-5 text-center font-extrabold shadow md:static md:ml-auto">
                                        {pendingWithdrawalCount > 99 ? '99+' : pendingWithdrawalCount}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                 </div>
             )}
             
             {isAdmin && <div className="border-t border-stone-100 my-2 mx-2"></div>}

             {/* User Center Header / Toggle */}
             {isAdmin ? (
                 <button 
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className={`w-full flex items-center justify-between px-4 py-2 text-xs font-bold text-stone-500 uppercase tracking-wider hover:bg-stone-50 rounded-lg transition-colors cursor-pointer ${isUserMenuOpen ? 'bg-stone-50' : ''}`}
                 >
                    <span>个人中心 (Personal)</span>
                    <span className="text-[10px] transform transition-transform duration-200">{isUserMenuOpen ? '▼' : '▶'}</span>
                 </button>
             ) : (
                <div className="px-4 py-2 text-xs font-bold text-stone-400 uppercase tracking-wider mb-1">个人中心</div>
             )}

             {/* User Links Group */}
             <div className={`grid grid-cols-3 gap-1 md:block md:space-y-1 md:gap-0 overflow-hidden transition-all duration-300 ease-in-out ${isAdmin && !isUserMenuOpen ? 'max-h-0 opacity-0' : 'max-h-[350px] opacity-100 mt-1'}`}>
                 <button onClick={() => setActiveTabAndUrl('recharge')} className={`w-full rounded-xl font-bold transition-all flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 px-2 py-2.5 md:px-4 md:py-3 text-center md:text-left text-[11px] md:text-sm ${activeTab === 'recharge' ? 'bg-purple-50 text-purple-700' : 'text-stone-500 hover:bg-stone-50'}`}><span className="text-xl leading-none md:text-base">💎</span><span className="leading-tight">充值中心</span></button>
                 <button onClick={() => setActiveTabAndUrl('learning')} className={`w-full rounded-xl font-bold transition-all flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 px-2 py-2.5 md:px-4 md:py-3 text-center md:text-left text-[11px] md:text-sm ${activeTab === 'learning' ? 'bg-purple-50 text-purple-700' : 'text-stone-500 hover:bg-stone-50'}`}><span className="text-xl leading-none md:text-base">📚</span><span className="leading-tight">学习计划</span></button>
                 <button onClick={() => setActiveTabAndUrl('gallery')} className={`w-full rounded-xl font-bold transition-all flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 px-2 py-2.5 md:px-4 md:py-3 text-center md:text-left text-[11px] md:text-sm ${activeTab === 'gallery' ? 'bg-purple-50 text-purple-700' : 'text-stone-500 hover:bg-stone-50'}`}><span className="text-xl leading-none md:text-base">🎨</span><span className="leading-tight">灵感画廊</span></button>
                 <button onClick={() => setActiveTabAndUrl('profile')} className={`w-full rounded-xl font-bold transition-all flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 px-2 py-2.5 md:px-4 md:py-3 text-center md:text-left text-[11px] md:text-sm ${activeTab === 'profile' ? 'bg-purple-50 text-purple-700' : 'text-stone-500 hover:bg-stone-50'}`}><span className="text-xl leading-none md:text-base">🧙‍♂️</span><span className="leading-tight">个人资料</span></button>
                 <button onClick={() => setActiveTabAndUrl('logs')} className={`w-full rounded-xl font-bold transition-all flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 px-2 py-2.5 md:px-4 md:py-3 text-center md:text-left text-[11px] md:text-sm ${activeTab === 'logs' ? 'bg-purple-50 text-purple-700' : 'text-stone-500 hover:bg-stone-50'}`}><span className="text-xl leading-none md:text-base">🧾</span><span className="leading-tight">账单记录</span></button>
                 <button onClick={() => setActiveTabAndUrl('history')} className={`w-full rounded-xl font-bold transition-all flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-3 px-2 py-2.5 md:px-4 md:py-3 text-center md:text-left text-[11px] md:text-sm ${activeTab === 'history' ? 'bg-purple-50 text-purple-700' : 'text-stone-500 hover:bg-stone-50'}`}><span className="text-xl leading-none md:text-base">📜</span><span className="leading-tight">占卜记录</span></button>
             </div>
          </nav>
      </div>

      <div className={`space-y-6 ${isAdmin ? 'md:col-span-4' : 'md:col-span-3'}`}>
          <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-stone-200 animate-fade-in">
              <div className="flex items-center justify-between gap-4">
                  <div>
                      <div className="text-xs font-bold text-stone-400 uppercase tracking-wider">快捷入口</div>
                      <div className="mt-1 font-serif text-xl md:text-2xl font-bold text-stone-800">快速跳转到网站板块</div>
                  </div>
              </div>
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3">
                  {[
                      { id: 'home', label: '🏠 首页', className: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500' },
                      { id: 'structure', label: '🏛 系统架构', className: 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500' },
                      { id: 'simulation', label: '✨ 全牌实战', className: 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500' },
                      { id: 'spirit', label: '🎨 专属牌灵', className: 'bg-gradient-to-r from-fuchsia-600 to-rose-600 hover:from-fuchsia-500 hover:to-rose-500' },
                      { id: 'mystic', label: '🧿 神秘西玄', className: 'bg-gradient-to-r from-cyan-600 to-sky-600 hover:from-cyan-500 hover:to-sky-500' },
                      { id: 'about', label: 'ℹ️ 关于', className: 'bg-gradient-to-r from-slate-700 to-stone-700 hover:from-slate-600 hover:to-stone-600' }
                  ].map((item) => (
                      <button
                          key={item.id}
                          onClick={() => onNavigate?.(item.id)}
                          className={`px-4 py-3 rounded-xl border border-white/10 text-white shadow-sm transition-all text-sm font-bold text-left
                              ${item.className}
                              hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:ring-stone-900/20`}
                      >
                          {item.label}
                      </button>
                  ))}
              </div>
          </div>
          {/* USER TABS */}
          {renderTabContent()}
          
          {activeTab === 'profile' && (
              <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in">
                  <h3 className="font-serif text-2xl font-bold text-stone-800 mb-6 border-l-4 border-purple-500 pl-4">编辑资料</h3>
                  <div className="space-y-8 max-w-lg">
                      <div><label className="block text-sm font-bold text-stone-500 mb-3">选择头像</label><div className="flex flex-wrap gap-3">{AVATARS.map(av => (<button key={av} onClick={() => handleAvatarSelect(av)} className={`w-10 h-10 rounded-full flex items-center justify-center text-xl border transition-all ${parseAvatar(profile.avatar).emoji === av ? 'bg-purple-100 border-purple-500 scale-110 shadow-sm' : 'bg-stone-50 border-stone-200 hover:bg-white hover:border-purple-300'}`}>{av}</button>))}</div></div>
                      <div className="space-y-4"><div><label className="block text-sm font-bold text-stone-500 mb-2">昵称</label><input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-purple-500 outline-none" /></div><div><label className="block text-sm font-bold text-stone-500 mb-2">新密码 (留空则不修改)</label><input type="password" value={editPass} onChange={(e) => setEditPass(e.target.value)} placeholder="********" className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-purple-500 outline-none" /></div><button onClick={handleProfileUpdate} disabled={isSaving} className="px-8 py-3 bg-stone-800 text-white rounded-xl font-bold hover:bg-stone-700 transition-colors shadow-lg disabled:opacity-50">{isSaving ? '保存中...' : '保存修改'}</button></div>
                  </div>
              </div>
          )}
          
          {/* HISTORY TAB */}
          {activeTab === 'history' && (
               <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in min-h-[500px]">
                  <h3 className="font-serif text-2xl font-bold text-stone-800 mb-6 border-l-4 border-purple-500 pl-4">占卜记录 (Readings)</h3>
                  {loadingHistory ? <div className="text-center py-20 text-stone-400">加载中...</div> : history.length === 0 ? <div className="text-center py-20 text-stone-400 bg-stone-50 rounded-xl border border-stone-100 border-dashed">暂无占卜记录</div> : (
                      <div className="space-y-4">
                          {history.map((item) => (
                              <button
                                  key={item.id}
                                  onClick={() => openReadingDetail(item)}
                                  className="w-full text-left p-4 rounded-xl border border-stone-100 bg-stone-50 hover:bg-white hover:shadow-md transition-all"
                              >
                                  <div className="flex justify-between items-start mb-2">
                                      <span className="text-xs text-stone-400 font-mono">{new Date(item.created_at).toLocaleString()}</span>
                                      <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded">{item.spread_name}</span>
                                  </div>
                                  <h4 className="font-bold text-stone-800 mb-2">{item.question || '无提问 (General)'}</h4>
                                  <p className="text-xs text-stone-500 line-clamp-2">{item.interpretation ? item.interpretation.replace(/<[^>]+>/g, '') : '点击查看详情...'}</p>
                                  <div className="mt-2 text-right text-[10px] text-stone-400">点击查看详情</div>
                              </button>
                          ))}
                      </div>
                  )}
               </div>
          )}

          {readingDetailOpen && selectedReading && renderPortal(
              <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
                  <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl border border-stone-200 overflow-hidden">
                      <div className="p-5 border-b border-stone-100 bg-stone-50 flex items-start justify-between gap-4">
                          <div className="min-w-0">
                              <div className="text-xs text-stone-400 font-mono">{new Date(selectedReading.created_at).toLocaleString()}</div>
                              <div className="mt-1 font-bold text-stone-800 truncate">{selectedReading.question || '无提问 (General)'}</div>
                              <div className="mt-1 inline-flex items-center gap-2">
                                  <span className="text-xs font-bold text-purple-700 bg-purple-50 border border-purple-100 px-2 py-0.5 rounded">{selectedReading.spread_name}</span>
                              </div>
                          </div>
                          <button
                              onClick={() => { setReadingDetailOpen(false); setSelectedReading(null); }}
                              className="px-3 py-2 text-stone-500 hover:bg-white rounded-lg border border-stone-200 font-bold text-sm"
                          >
                              关闭
                          </button>
                      </div>

                      <div className="p-5 md:p-6 max-h-[70vh] overflow-y-auto">
                          <div
                              className="prose prose-stone max-w-none prose-headings:font-serif prose-a:text-purple-700"
                              dangerouslySetInnerHTML={{ __html: selectedReading.interpretation || '<p class="text-stone-400">暂无解读内容</p>' }}
                          />
                      </div>
                  </div>
              </div>
          )}

          {/* ADMIN TABS RENDERED VIA ADMIN COMPONENT (LAZY LOADED) */}
          {isAdmin && ['users', 'codes', 'settings', 'readings', 'prompts', 'quiz', 'workshop', 'withdrawals'].includes(activeTab) && (
              <Suspense fallback={<div className="p-10 text-center text-stone-400">Loading Admin Module...</div>}>
                  <AdminDashboard activeView={activeTab as AdminTab} />
              </Suspense>
          )}
      </div>
    </div>
  );
};

export default UserDashboard;
