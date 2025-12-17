import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../ui/ToastContext';

const AdminUsers: React.FC = () => {
    const { profile } = useAuth();
    const { showToast } = useToast();
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [vipCount, setVipCount] = useState(0);
    const [freeCount, setFreeCount] = useState(0);
    
    // Pagination & Filter States
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchInput, setSearchInput] = useState(''); // Buffer for input
    const [sortField, setSortField] = useState<'created_at' | 'credits'>('created_at');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    
    // Modal States
    const [pwdModalOpen, setPwdModalOpen] = useState(false);
    const [pwdTargetUser, setPwdTargetUser] = useState<any>(null);
    const [newPasswordInput, setNewPasswordInput] = useState('');
    
    const [creditModalOpen, setCreditModalOpen] = useState(false);
    const [creditTargetUser, setCreditTargetUser] = useState<any>(null);
    const [creditInput, setCreditInput] = useState<string>('');

    const [inviterModalOpen, setInviterModalOpen] = useState(false);
    const [inviterTargetUser, setInviterTargetUser] = useState<any>(null);
    const [inviterInput, setInviterInput] = useState('');

    const [invitedModalOpen, setInvitedModalOpen] = useState(false);
    const [invitedTargetUser, setInvitedTargetUser] = useState<any>(null);
    const [invitedUsers, setInvitedUsers] = useState<any[]>([]);
    const [invitedLoading, setInvitedLoading] = useState(false);

    const parseAvatar = (avatarRaw?: string): { emoji: string; meta: any } => {
        if (!avatarRaw) return { emoji: '🔮', meta: {} };
        try {
            const parsed = JSON.parse(avatarRaw);
            if (parsed && typeof parsed === 'object') {
                const emoji = typeof (parsed as any).emoji === 'string' ? (parsed as any).emoji : '🔮';
                return { emoji, meta: parsed };
            }
        } catch (e) {}
        return { emoji: avatarRaw, meta: {} };
    };

    const renderPortal = (node: React.ReactNode) => {
        if (typeof document === 'undefined') return null;
        return createPortal(node, document.body);
    };

    useEffect(() => {
        const anyModalOpen = pwdModalOpen || creditModalOpen || inviterModalOpen || invitedModalOpen;
        if (!anyModalOpen) return;
        if (typeof document === 'undefined') return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [pwdModalOpen, creditModalOpen, inviterModalOpen, invitedModalOpen]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const response = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ 
                    mode: 'admin_fetch_users',
                    page: page,
                    pageSize: 20,
                    search: searchQuery,
                    sortField: sortField,
                    sortOrder: sortOrder
                })
            });
            const data = await response.json();
            if (data.success) {
                setUsers(data.users || []);
                setTotalPages(Math.max(1, Math.ceil((data.totalCount || 0) / 20)));
                setVipCount(typeof data.vipCount === 'number' ? data.vipCount : 0);
                setFreeCount(typeof data.freeCount === 'number' ? data.freeCount : 0);
            }
        } catch (e) {
            if (import.meta.env.DEV) console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [page, searchQuery, sortField, sortOrder]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setSearchQuery(searchInput);
        setPage(1); // Reset to page 1 on search
    };

    const handleSort = (field: 'created_at' | 'credits') => {
        if (sortField === field) {
            setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
        } else {
            setSortField(field);
            setSortOrder('desc');
        }
        setPage(1);
    };

    const handleUserAction = async (action: string, userId: string, payload: any = {}) => {
        if (userId === profile?.id && (action === 'delete' || action === 'ban')) {
            showToast("无法对自己执行此操作。", "warning");
            return;
        }
  
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
          if (action === 'delete' && !confirm("确定永久删除此用户？")) return;
          if (action === 'ban' && !confirm("确定修改封禁状态？")) return;
          
          const body = { mode: `admin_${action}_user`, target_user_id: userId, ...payload };
          const res = await fetch('/api/admin', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
               body: JSON.stringify(body)
          });
          
          if (!res.ok) {
              const err = await res.json();
              throw new Error(err.error || "Action failed");
          }
          
          fetchData();
          if (action === 'reset_password') { setPwdModalOpen(false); showToast("密码已重置", "success"); }
        } catch(e: any) { showToast(e.message, "error"); }
    };

    const openCreditModal = (u: any) => {
        setCreditTargetUser(u);
        setCreditInput(String(u.credits));
        setCreditModalOpen(true);
    };
  
    const submitCreditUpdate = async () => {
        if (!creditTargetUser) return;
        const val = parseInt(creditInput, 10);
        if (isNaN(val)) return showToast("请输入有效数字", "warning");
        
        await handleUserAction('update_credits', creditTargetUser.id, { credits: val });
        setCreditModalOpen(false);
    };

    const toggleMembership = async (u: any) => {
        const newTier = u.membership_tier === 'vip' ? 'free' : 'vip';
        if (!confirm(`确定将用户 ${u.username} 设为 ${newTier.toUpperCase()} 吗？`)) return;
        await handleUserAction('update_tier', u.id, { tier: newTier });
    };

    const openInviterModal = (u: any) => {
        const meta = parseAvatar(u.avatar).meta || {};
        const current = String(meta.invited_by || '').trim();
        setInviterTargetUser(u);
        setInviterInput(current);
        setInviterModalOpen(true);
    };

    const openInvitedModal = async (u: any) => {
        setInvitedTargetUser(u);
        setInvitedUsers([]);
        setInvitedModalOpen(true);

        try {
            setInvitedLoading(true);
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_fetch_invited_users', target_user_id: u.id })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '加载失败');
            setInvitedUsers(Array.isArray(data.users) ? data.users : []);
        } catch (e: any) {
            showToast(e.message || '系统错误', "error");
        } finally {
            setInvitedLoading(false);
        }
    };

    const submitInviterUpdate = async () => {
        if (!inviterTargetUser) return;
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_rebind_inviter', target_user_id: inviterTargetUser.id, inviter: inviterInput.trim() })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '操作失败');
            setInviterModalOpen(false);
            fetchData();
            showToast('已更新 invited_by', "success");
        } catch (e: any) {
            showToast(e.message || '系统错误', "error");
        }
    };

    const fmt = (d: string) => d ? new Date(d).toLocaleString('zh-CN', {month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'}) : '-';

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
                <div>
                    <h4 className="font-bold text-stone-700">用户管理</h4>
                    <div className="mt-1 text-xs text-stone-500">
                        当前会员数量：<span className="font-bold text-yellow-700">VIP {vipCount}</span> 人，<span className="font-bold text-stone-600">免费 {freeCount}</span> 人
                    </div>
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                    <form onSubmit={handleSearch} className="flex gap-2 flex-grow md:flex-grow-0">
                        <input 
                            type="text" 
                            value={searchInput} 
                            onChange={(e) => setSearchInput(e.target.value)} 
                            placeholder="搜索用户名或 ID..." 
                            className="px-3 py-2 border rounded-lg text-sm flex-grow md:w-64 focus:ring-2 focus:ring-purple-500 outline-none"
                        />
                        <button type="submit" className="px-3 py-2 bg-stone-100 text-stone-600 rounded-lg text-sm font-bold hover:bg-stone-200">
                            🔍
                        </button>
                    </form>
                    <button onClick={fetchData} className="text-sm text-purple-600 hover:underline bg-white px-3 py-2 rounded border border-purple-100 whitespace-nowrap">
                        {loading ? '...' : '⟳'}
                    </button>
                </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
                <div className="md:hidden">
                    {loading && users.length === 0 ? (
                        <div className="p-8 text-center text-stone-400">加载中...</div>
                    ) : users.length === 0 ? (
                        <div className="p-8 text-center text-stone-400">暂无用户</div>
                    ) : (
                        <div className="divide-y divide-stone-100">
                            {users.map((u) => (
                                <div key={u.id} className={`p-4 ${u.role === 'banned' ? 'bg-red-50/40' : ''}`}>
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <div className="font-bold text-stone-800 truncate">{u.username}</div>
                                                {u.membership_tier === 'vip' && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded font-bold border border-yellow-200">VIP</span>}
                                                {(!u.membership_tier || u.membership_tier === 'free') && <span className="text-[10px] bg-stone-100 text-stone-500 px-1.5 py-0.5 rounded font-bold border border-stone-200">Free</span>}
                                                {u.role === 'banned' && <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold border border-red-200">BANNED</span>}
                                            </div>
                                            <div className="text-xs text-stone-400 font-mono break-all mt-1">{u.id}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-mono font-bold text-purple-700 text-lg leading-none">{u.credits}</div>
                                            <div className="text-[10px] text-stone-400 mt-1">积分</div>
                                            <div className="font-mono font-bold text-emerald-700 text-base leading-none mt-2">{Number(u.cash_balance || 0)}</div>
                                            <div className="text-[10px] text-stone-400 mt-1">现金积分</div>
                                        </div>
                                    </div>

                                    <div className="mt-3 grid grid-cols-1 gap-2 text-xs">
                                        <div className="flex items-center justify-between gap-2 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
                                            <span className="text-stone-500 font-bold">注册</span>
                                            <span className="text-stone-700">{fmt(u.created_at)}</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
                                            <span className="text-stone-500 font-bold">邀请人</span>
                                            <span className="text-stone-700 truncate max-w-[65%]">
                                                {u.inviter_username ? u.inviter_username : (u.inviter_id ? String(u.inviter_id).slice(0, 8) + '…' : '-')}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
                                            <span className="text-yellow-700 font-bold">已邀请</span>
                                            <button
                                                onClick={() => openInvitedModal(u)}
                                                className="text-yellow-800 font-mono font-bold hover:underline"
                                            >
                                                {Number(u.invited_count || 0)} 人
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-2">
                                        <button
                                            onClick={() => openCreditModal(u)}
                                            className="px-3 py-2 bg-white border border-stone-200 text-stone-600 rounded-lg font-bold text-xs"
                                        >
                                            修改积分
                                        </button>

                                        <button
                                            onClick={() => toggleMembership(u)}
                                            className={`px-3 py-2 rounded-lg font-bold text-xs border ${u.membership_tier === 'vip' ? 'bg-stone-50 border-stone-200 text-stone-600' : 'bg-yellow-50 border-yellow-200 text-yellow-800'}`}
                                        >
                                            {u.membership_tier === 'vip' ? '降级' : '设为VIP'}
                                        </button>

                                        <button
                                            onClick={() => { setPwdTargetUser(u); setPwdModalOpen(true); }}
                                            className="px-3 py-2 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg font-bold text-xs"
                                        >
                                            重置密码
                                        </button>

                                        <button
                                            onClick={() => openInviterModal(u)}
                                            className="px-3 py-2 bg-purple-50 text-purple-700 border border-purple-100 rounded-lg font-bold text-xs"
                                        >
                                            改绑邀请
                                        </button>

                                        {u.id !== profile?.id ? (
                                            <>
                                                {u.role === 'banned' ? (
                                                    <button
                                                        onClick={() => handleUserAction('ban', u.id, { is_banned: false })}
                                                        className="px-3 py-2 bg-green-50 text-green-700 border border-green-100 rounded-lg font-bold text-xs"
                                                    >
                                                        解封
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() => handleUserAction('ban', u.id, { is_banned: true })}
                                                        className="px-3 py-2 bg-stone-200 text-stone-700 border border-stone-300 rounded-lg font-bold text-xs"
                                                    >
                                                        封禁
                                                    </button>
                                                )}

                                                <button
                                                    onClick={() => handleUserAction('delete', u.id)}
                                                    className="px-3 py-2 bg-red-50 text-red-700 border border-red-100 rounded-lg font-bold text-xs"
                                                >
                                                    删除
                                                </button>
                                            </>
                                        ) : (
                                            <span className="px-3 py-2 bg-stone-100 text-stone-400 rounded-lg font-bold text-xs border border-stone-200">
                                                当前账号
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm text-left min-w-[700px]">
                      <thead className="bg-stone-100 text-stone-500 font-bold uppercase tracking-wider text-xs">
                          <tr>
                              <th className="p-4">用户 ID / 账号</th>
                              <th 
                                  className="p-4 cursor-pointer hover:bg-stone-200 transition-colors"
                                  onClick={() => handleSort('created_at')}
                              >
                                  注册时间 {sortField === 'created_at' && (sortOrder === 'asc' ? '↑' : '↓')}
                              </th>
                              <th 
                                  className="p-4 cursor-pointer hover:bg-stone-200 transition-colors"
                                  onClick={() => handleSort('credits')}
                              >
                                  余额 {sortField === 'credits' && (sortOrder === 'asc' ? '↑' : '↓')} & 状态
                              </th>
                              <th className="p-4 text-right">操作</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-50">
                          {loading && users.length === 0 ? (
                              <tr><td colSpan={4} className="p-8 text-center text-stone-400">加载中...</td></tr>
                          ) : users.map(u => (
                              <tr key={u.id} className={`hover:bg-stone-50 transition-colors ${u.role === 'banned' ? 'bg-red-50/50' : ''}`}>
                                  <td className="p-4">
                                      <div className="flex items-center gap-2">
                                          <div className="font-bold text-stone-800">{u.username}</div>
                                          {u.membership_tier === 'vip' && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded font-bold border border-yellow-200">VIP</span>}
                                          {(!u.membership_tier || u.membership_tier === 'free') && <span className="text-[10px] bg-stone-100 text-stone-500 px-1.5 py-0.5 rounded font-bold border border-stone-200">Free</span>}
                                      </div>
                                      <div className="text-xs text-stone-400 font-mono">{u.id}</div>
                                  </td>
                                  <td className="p-4"><div className="text-stone-700">{fmt(u.created_at)}</div></td>
                                  <td className="p-4">
                                      <div className="flex items-center gap-2">
                                          <span className="font-mono font-bold text-purple-700 min-w-[30px]">{u.credits}</span>
                                          <button onClick={() => openCreditModal(u)} className="p-1 text-stone-400 hover:text-purple-600 hover:bg-purple-50 rounded" title="修改积分">✏️</button>
                                          {u.role === 'banned' && <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold">BANNED</span>}
                                      </div>
                                      <div className="text-[10px] text-emerald-700 mt-1 font-bold font-mono">
                                          现金积分：{Number(u.cash_balance || 0)}
                                      </div>
                                      <div className="text-[10px] text-stone-400 mt-1">
                                          邀请人：{u.inviter_username ? u.inviter_username : (u.inviter_id ? String(u.inviter_id).slice(0, 8) + '…' : '-')}
                                      </div>
                                      <div className="text-[10px] text-yellow-700 mt-1 font-bold">
                                          已邀请：
                                          <button onClick={() => openInvitedModal(u)} className="hover:underline">
                                              {Number(u.invited_count || 0)} 人
                                          </button>
                                      </div>
                                  </td>
                                  <td className="p-4 text-right flex justify-end gap-2">
                                      <button 
                                          onClick={() => toggleMembership(u)}
                                          className={`px-3 py-1 rounded-lg font-bold text-xs border ${u.membership_tier === 'vip' ? 'bg-stone-50 border-stone-200 text-stone-500 hover:bg-stone-100' : 'bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100'}`}
                                      >
                                          {u.membership_tier === 'vip' ? '降级' : '设为VIP'}
                                      </button>
                                      <button onClick={() => {setPwdTargetUser(u); setPwdModalOpen(true);}} className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 font-bold text-xs">密码</button>
                                      <button onClick={() => openInviterModal(u)} className="px-3 py-1 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 font-bold text-xs">改绑邀请</button>
                                      {u.id !== profile?.id ? (
                                          <>
                                              {u.role === 'banned' ? 
                                                  <button onClick={() => handleUserAction('ban', u.id, {is_banned: false})} className="px-3 py-1 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 font-bold text-xs">解封</button> 
                                                  : 
                                                  <button onClick={() => handleUserAction('ban', u.id, {is_banned: true})} className="px-3 py-1 bg-stone-200 text-stone-600 rounded-lg hover:bg-stone-300 font-bold text-xs">封禁</button>
                                              }
                                              <button onClick={() => handleUserAction('delete', u.id)} className="px-3 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-bold text-xs">删除</button>
                                          </>
                                      ) : (
                                          <span className="px-3 py-1 bg-stone-100 text-stone-400 rounded-lg font-bold text-xs cursor-not-allowed border border-stone-200" title="管理员不能删除自己">当前账号</span>
                                      )}
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
                </div>
                
                {/* Pagination Controls */}
                <div className="p-4 border-t border-stone-100 flex justify-between items-center bg-stone-50">
                    <button 
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 bg-white border border-stone-300 rounded text-sm disabled:opacity-50"
                    >
                        上一页
                    </button>
                    <span className="text-sm text-stone-500">
                        第 {page} 页 / 共 {totalPages} 页
                    </span>
                    <button 
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="px-4 py-2 bg-white border border-stone-300 rounded text-sm disabled:opacity-50"
                    >
                        下一页
                    </button>
                </div>
            </div>

            {/* Modals */}
            {pwdModalOpen && renderPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl">
                        <h3 className="font-bold text-lg mb-4 text-stone-800">重置密码: {pwdTargetUser?.username}</h3>
                        <input type="text" value={newPasswordInput} onChange={e => setNewPasswordInput(e.target.value)} placeholder="新密码" className="w-full px-4 py-2 border rounded-lg mb-4" />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setPwdModalOpen(false)} className="px-4 py-2 text-stone-500 hover:bg-stone-100 rounded">取消</button>
                            <button onClick={() => handleUserAction('reset_password', pwdTargetUser.id, {new_password: newPasswordInput})} className="px-4 py-2 bg-blue-600 text-white rounded font-bold">确认</button>
                        </div>
                    </div>
                </div>
            )}
            {creditModalOpen && renderPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-xl p-6 w-full max-w-xs shadow-2xl">
                        <h3 className="font-bold text-lg mb-4 text-stone-800">修改积分: {creditTargetUser?.username}</h3>
                        <input type="number" value={creditInput} onChange={e => setCreditInput(e.target.value)} className="w-full px-4 py-2 border rounded-lg mb-4 focus:ring-2 focus:ring-purple-500 outline-none" placeholder="输入新积分值" />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setCreditModalOpen(false)} className="px-4 py-2 text-stone-500 hover:bg-stone-100 rounded">取消</button>
                            <button onClick={submitCreditUpdate} className="px-4 py-2 bg-purple-600 text-white rounded font-bold hover:bg-purple-700">确认修改</button>
                        </div>
                    </div>
                </div>
            )}

            {inviterModalOpen && renderPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
                        <h3 className="font-bold text-lg mb-2 text-stone-800">改绑邀请人: {inviterTargetUser?.username}</h3>
                        <div className="text-xs text-stone-400 mb-3">支持输入：邀请人用户名 / 邀请人ID(UUID) / 邀请码(INV-XXXXXX)。留空表示清除绑定。</div>
                        <input
                            type="text"
                            value={inviterInput}
                            onChange={e => setInviterInput(e.target.value)}
                            className="w-full px-4 py-2 border rounded-lg mb-4 focus:ring-2 focus:ring-purple-500 outline-none"
                            placeholder="inviter"
                        />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setInviterModalOpen(false)} className="px-4 py-2 text-stone-500 hover:bg-stone-100 rounded">取消</button>
                            <button onClick={submitInviterUpdate} className="px-4 py-2 bg-purple-600 text-white rounded font-bold hover:bg-purple-700">确认</button>
                        </div>
                    </div>
                </div>
            )}

            {invitedModalOpen && renderPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-xl p-6 w-full max-w-2xl shadow-2xl max-h-[80vh] overflow-hidden flex flex-col">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h3 className="font-bold text-lg text-stone-800">受邀用户列表: {invitedTargetUser?.username}</h3>
                                <div className="text-xs text-stone-400 mt-1">共 {invitedUsers.length} 人</div>
                            </div>
                            <button onClick={() => setInvitedModalOpen(false)} className="px-3 py-2 text-stone-500 hover:bg-stone-100 rounded">关闭</button>
                        </div>

                        <div className="mt-4 border border-stone-200 rounded-lg overflow-hidden flex-1 overflow-y-auto">
                            {invitedLoading ? (
                                <div className="p-6 text-center text-stone-400">加载中...</div>
                            ) : invitedUsers.length === 0 ? (
                                <div className="p-6 text-center text-stone-400">暂无受邀用户</div>
                            ) : (
                                <table className="w-full text-xs">
                                    <thead className="bg-stone-50 text-stone-500 font-bold">
                                        <tr>
                                            <th className="p-3 text-left">用户名</th>
                                            <th className="p-3 text-left">用户ID</th>
                                            <th className="p-3 text-left">注册时间</th>
                                            <th className="p-3 text-right">积分</th>
                                            <th className="p-3 text-right">现金积分</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-100">
                                        {invitedUsers.map((r: any) => (
                                            <tr key={r.id} className="hover:bg-stone-50">
                                                <td className="p-3 font-bold text-stone-800">{r.username || '-'}</td>
                                                <td className="p-3 font-mono text-stone-400">{r.id}</td>
                                                <td className="p-3 text-stone-600">{fmt(r.created_at)}</td>
                                                <td className="p-3 text-right font-mono font-bold text-purple-700">{Number(r.credits || 0)}</td>
                                                <td className="p-3 text-right font-mono font-bold text-emerald-700">{Number(r.cash_balance || 0)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminUsers;
