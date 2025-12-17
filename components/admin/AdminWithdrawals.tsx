import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/ToastContext';

const AdminWithdrawals: React.FC = () => {
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const { showToast } = useToast();

    const pageSize = 20;

    const fetchWithdrawals = async () => {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_fetch_withdrawals', page, pageSize })
            });
            const data = await res.json();
            if (data.success) {
                setRows(data.withdrawals || []);
                setTotalPages(Math.max(1, Math.ceil((data.totalCount || 0) / pageSize)));
            }
        } catch (e) {
            if (import.meta.env.DEV) console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWithdrawals();
    }, [page]);

    const fmt = (d: string) => d ? new Date(d).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-';

    const markPaid = async (id: string) => {
        const note = window.prompt('管理员备注（可留空）', '') || '';
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_mark_withdrawal_paid', withdrawal_id: id, admin_note: note })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                showToast('✅ 已标记为已打款', "success");
                fetchWithdrawals();
                if (typeof window !== 'undefined') window.dispatchEvent(new Event('admin_withdrawals_pending_changed'));
            } else {
                showToast(data.error || '操作失败', "error");
            }
        } catch (e: any) {
            showToast(e.message || '系统错误', "error");
        }
    };

    const markRejected = async (id: string) => {
        const note = window.prompt('拒绝原因/管理员备注（可留空）', '') || '';
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_mark_withdrawal_rejected', withdrawal_id: id, admin_note: note })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                showToast('✅ 已拒绝并退回', "success");
                fetchWithdrawals();
                if (typeof window !== 'undefined') window.dispatchEvent(new Event('admin_withdrawals_pending_changed'));
            } else {
                showToast(data.error || '操作失败', "error");
            }
        } catch (e: any) {
            showToast(e.message || '系统错误', "error");
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                <h4 className="font-bold text-stone-700">提现管理</h4>
                <div className="flex gap-2">
                    <button onClick={fetchWithdrawals} className="px-3 py-2 bg-white border border-stone-200 text-stone-400 hover:text-stone-600 rounded-lg font-bold">⟳</button>
                </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left min-w-[900px]">
                        <thead className="bg-stone-100 font-bold text-stone-500">
                            <tr>
                                <th className="p-3">时间</th>
                                <th className="p-3">用户</th>
                                <th className="p-3">用户ID</th>
                                <th className="p-3">金额</th>
                                <th className="p-3">方式</th>
                                <th className="p-3">账号</th>
                                <th className="p-3">状态</th>
                                <th className="p-3">操作</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-50">
                            {loading && rows.length === 0 ? (
                                <tr><td colSpan={8} className="p-6 text-center text-stone-400">加载中...</td></tr>
                            ) : rows.length === 0 ? (
                                <tr><td colSpan={8} className="p-6 text-center text-stone-400">暂无提现申请</td></tr>
                            ) : rows.map((r: any) => (
                                <tr key={r.id} className="hover:bg-stone-50">
                                    <td className="p-3 text-stone-500">{fmt(r.created_at)}</td>
                                    <td className="p-3 font-bold text-stone-800">{r.username || 'Unknown'}</td>
                                    <td className="p-3 font-mono text-stone-400">{r.user_id}</td>
                                    <td className="p-3 font-mono font-bold text-emerald-600">{r.amount}</td>
                                    <td className="p-3 text-stone-700">{r.method}</td>
                                    <td className="p-3 text-stone-700">{r.account}</td>
                                    <td className="p-3">
                                        <span className={`px-2 py-1 rounded text-[10px] font-bold ${r.status === 'pending' ? 'bg-yellow-50 text-yellow-700' : r.status === 'paid' ? 'bg-green-50 text-green-700' : r.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-stone-100 text-stone-500'}`}>
                                            {r.status}
                                        </span>
                                    </td>
                                    <td className="p-3">
                                        {r.status === 'pending' ? (
                                            <div className="flex gap-2">
                                                <button onClick={() => markPaid(r.id)} className="px-3 py-1 bg-green-600 text-white rounded font-bold">已打款</button>
                                                <button onClick={() => markRejected(r.id)} className="px-3 py-1 bg-red-600 text-white rounded font-bold">拒绝</button>
                                            </div>
                                        ) : (
                                            <span className="text-stone-400">-</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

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
        </div>
    );
};

export default AdminWithdrawals;
