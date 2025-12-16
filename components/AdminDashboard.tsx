
import React, { Suspense, lazy } from 'react';
import { useAuth } from '../contexts/AuthContext';

// Lazy Load Admin Sub-Components
const AdminUsers = lazy(() => import('./admin/AdminUsers'));
const AdminCodes = lazy(() => import('./admin/AdminCodes'));
const AdminSettings = lazy(() => import('./admin/AdminSettings'));
const AdminReadings = lazy(() => import('./admin/AdminReadings'));
const AdminPrompts = lazy(() => import('./admin/AdminPrompts'));
const AdminQuiz = lazy(() => import('./admin/AdminQuiz'));
const AdminWorkshop = lazy(() => import('./admin/AdminWorkshop'));
const AdminWithdrawals = lazy(() => import('./admin/AdminWithdrawals'));

interface AdminDashboardProps {
    activeView: 'users' | 'codes' | 'settings' | 'readings' | 'prompts' | 'quiz' | 'workshop' | 'withdrawals';
}

const LoadingComponent = () => (
    <div className="flex flex-col items-center justify-center h-64 text-stone-400 gap-3">
        <div className="w-8 h-8 border-4 border-stone-200 border-t-purple-600 rounded-full animate-spin"></div>
        <p className="text-sm">Loading Module...</p>
    </div>
);

const AdminDashboard: React.FC<AdminDashboardProps> = ({ activeView }) => {
  const { profile } = useAuth();

  if (profile?.role !== 'admin') return null;

  return (
    <div className="flex-grow p-6 md:p-8 bg-stone-50/30 overflow-y-auto animate-fade-in min-h-[500px]">
          <div className="flex justify-between items-center mb-6 border-b border-stone-200 pb-4">
              <h3 className="text-2xl font-serif font-bold text-stone-700 capitalize flex items-center gap-2">
                  {activeView === 'users' ? '👥 用户管理' : 
                   activeView === 'readings' ? '📜 全局占卜记录' : 
                   activeView === 'prompts' ? '🔮 提示词工程' : 
                   activeView === 'quiz' ? '🧠 题库管理' :
                   activeView === 'workshop' ? '🎨 牌面工坊' :
                   activeView === 'withdrawals' ? '💸 提现管理' :
                   activeView === 'codes' ? '💎 充值与邀请' : '⚙️ 系统设置'}
              </h3>
          </div>

          <Suspense fallback={<LoadingComponent />}>
              {activeView === 'users' && <AdminUsers />}
              {activeView === 'codes' && <AdminCodes />}
              {activeView === 'settings' && <AdminSettings />}
              {activeView === 'readings' && <AdminReadings />}
              {activeView === 'prompts' && <AdminPrompts />}
              {activeView === 'quiz' && <AdminQuiz />}
              {activeView === 'workshop' && <AdminWorkshop />}
              {activeView === 'withdrawals' && <AdminWithdrawals />}
          </Suspense>
    </div>
  );
};

export default AdminDashboard;
