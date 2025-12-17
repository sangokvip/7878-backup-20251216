
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/ToastContext';

const AdminCodes: React.FC = () => {
    const [rechargeCodes, setRechargeCodes] = useState<any[]>([]);
    const [inviteCodes, setInviteCodes] = useState<any[]>([]);
    const [newRechargeAmount, setNewRechargeAmount] = useState(5);
    const [newRechargeRmb, setNewRechargeRmb] = useState(0);
    const [loading, setLoading] = useState(false);

    const [rechargeLogs, setRechargeLogs] = useState<any[]>([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [logsPage, setLogsPage] = useState(1);
    const [logsTotalPages, setLogsTotalPages] = useState(1);
    const [logsSearchInput, setLogsSearchInput] = useState('');
    const [logsSearchQuery, setLogsSearchQuery] = useState('');
    const { showToast } = useToast();

    const fetchData = async () => {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const response = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_fetch_data' })
            });
            const data = await response.json();
            if (data.success) {
                setRechargeCodes(data.codes || []);
                setInviteCodes(data.inviteCodes || []);
            }
        } catch (e) {
            if (import.meta.env.DEV) console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const fetchRechargeLogs = async () => {
        setLogsLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const response = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({
                    mode: 'admin_fetch_recharge_logs',
                    page: logsPage,
                    pageSize: 20,
                    search: logsSearchQuery
                })
            });
            const data = await response.json();
            if (data.success) {
                setRechargeLogs(data.logs || []);
                setLogsTotalPages(Math.max(1, Math.ceil((data.totalCount || 0) / 20)));
            }
        } catch (e) {
            if (import.meta.env.DEV) console.error(e);
        } finally {
            setLogsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        fetchRechargeLogs();
    }, [logsPage, logsSearchQuery]);

    const handleLogsSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setLogsSearchQuery(logsSearchInput);
        setLogsPage(1);
    };

    const fmt = (d: string) => d ? new Date(d).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-';

    const handleCreateCode = async (type: 'recharge' | 'invite') => {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
          const mode = type === 'recharge' ? 'admin_create_code' : 'admin_create_invite';
          const body = type === 'recharge'
              ? { mode, credits: newRechargeAmount, amount: newRechargeRmb }
              : { mode };
          const response = await fetch('/api/admin', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
              body: JSON.stringify(body)
          });
          const data = await response.json();
          if (data.success) {
              showToast(type === 'invite' ? `邀请码生成: ${data.code}` : `充值码生成: ${data.code}`, "success");
              fetchData();
          }
        } catch (e: any) { showToast("Error: " + e.message, "error"); }
    };

    const copyInviteLink = async (code: string) => {
        const url = `${window.location.origin}/?invite=${code}`;
        try {
          await navigator.clipboard.writeText(url);
          showToast('邀请链接已复制', "success");
        } catch (err) {
          showToast('复制失败，请手动复制', "error");
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
                <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                    <h4 className="font-bold text-stone-700">生成充值码</h4>
                    <div className="flex gap-2 items-center">
                        <input
                            type="number"
                            value={newRechargeAmount}
                            onChange={e => setNewRechargeAmount(Number(e.target.value))}
                            className="w-16 px-2 py-1 border rounded text-center"
                        />
                        <input
                            type="number"
                            value={newRechargeRmb}
                            onChange={e => setNewRechargeRmb(Number(e.target.value))}
                            placeholder="RMB"
                            className="w-20 px-2 py-1 border rounded text-center"
                        />
                        <button onClick={() => handleCreateCode('recharge')} className="bg-green-600 text-white px-3 py-1 rounded text-sm font-bold shadow-sm hover:bg-green-700">生成</button>
                    </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl overflow-hidden max-h-[400px] overflow-y-auto">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left min-w-[300px]">
                      <thead className="bg-stone-100 font-bold text-stone-500"><tr><th className="p-3">代码</th><th className="p-3">积分</th><th className="p-3">状态</th></tr></thead>
                      <tbody>{loading ? <tr><td colSpan={3} className="p-4 text-center">Loading...</td></tr> : rechargeCodes.map(c => (<tr key={c.id} className="border-t border-stone-50"><td className="p-3 font-mono font-bold">{c.code}</td><td className="p-3">{c.credits}</td><td className="p-3">{c.is_used ? (<div><span className="text-stone-400 text-[10px] block">已用</span><span className="font-bold text-stone-600 text-xs">{c.used_by_username || 'Unknown'}</span></div>) : <span className="text-green-600 font-bold">有效</span>}</td></tr>))}</tbody>
                    </table>
                  </div>
                </div>
            </div>
            <div className="space-y-4">
                <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-stone-200 shadow-sm"><h4 className="font-bold text-stone-700">生成邀请码</h4><button onClick={() => handleCreateCode('invite')} className="bg-blue-600 text-white px-3 py-1 rounded text-sm font-bold shadow-sm hover:bg-blue-700">生成邀请码</button></div>
                <div className="bg-white border border-stone-200 rounded-xl overflow-hidden max-h-[400px] overflow-y-auto">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left min-w-[300px]">
                       <thead className="bg-stone-100 font-bold text-stone-500"><tr><th className="p-3">邀请码 (INV)</th><th className="p-3">状态</th><th className="p-3">操作</th></tr></thead>
                       <tbody>{loading ? <tr><td colSpan={3} className="p-4 text-center">Loading...</td></tr> : inviteCodes.map(c => (<tr key={c.id} className="border-t border-stone-50"><td className="p-3 font-mono font-bold text-blue-700">{c.code}</td><td className="p-3">{c.is_used ? (<div><span className="text-stone-400 text-[10px] block">已核销</span><span className="text-stone-700 font-bold text-xs">{c.used_by_username || 'Unknown'}</span></div>) : (<span className="text-green-600 font-bold">待邀请</span>)}</td><td className="p-3"><button onClick={() => copyInviteLink(c.code)} className="text-blue-600 hover:underline font-bold">🔗 复制链接</button></td></tr>))}</tbody>
                    </table>
                  </div>
                </div>
            </div>

            <div className="lg:col-span-2 space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 bg-white p-4 rounded-xl border border-stone-200 shadow-sm">
                    <h4 className="font-bold text-stone-700">所有用户充值记录</h4>
                    <div className="flex gap-2 w-full md:w-auto">
                        <form onSubmit={handleLogsSearch} className="flex gap-2 flex-grow">
                            <input
                                type="text"
                                value={logsSearchInput}
                                onChange={(e) => setLogsSearchInput(e.target.value)}
                                placeholder="筛选用户名或用户ID..."
                                className="px-3 py-2 border rounded-lg text-sm flex-grow md:w-72 focus:ring-2 focus:ring-purple-500 outline-none"
                            />
                            <button type="submit" className="px-3 py-2 bg-stone-100 text-stone-600 rounded-lg text-sm font-bold hover:bg-stone-200">🔍</button>
                        </form>
                        <button onClick={fetchRechargeLogs} className="px-3 py-2 bg-white border border-stone-200 text-stone-400 hover:text-stone-600 rounded-lg font-bold">⟳</button>
                    </div>
                </div>

                <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left min-w-[700px]">
                            <thead className="bg-stone-100 font-bold text-stone-500">
                                <tr>
                                    <th className="p-3">时间</th>
                                    <th className="p-3">用户</th>
                                    <th className="p-3">用户ID</th>
                                    <th className="p-3">变动</th>
                                    <th className="p-3">说明</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-50">
                                {logsLoading && rechargeLogs.length === 0 ? (
                                    <tr><td colSpan={5} className="p-6 text-center text-stone-400">加载中...</td></tr>
                                ) : rechargeLogs.length === 0 ? (
                                    <tr><td colSpan={5} className="p-6 text-center text-stone-400">暂无充值记录</td></tr>
                                ) : rechargeLogs.map((l: any) => (
                                    <tr key={l.id} className="hover:bg-stone-50">
                                        <td className="p-3 text-stone-500">{fmt(l.created_at)}</td>
                                        <td className="p-3 font-bold text-stone-800">{l.username || 'Unknown'}</td>
                                        <td className="p-3 font-mono text-stone-400">{l.user_id}</td>
                                        <td className="p-3 font-mono font-bold text-green-600">+{l.amount}</td>
                                        <td className="p-3 text-stone-700">{l.description}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="p-4 border-t border-stone-100 flex justify-between items-center bg-stone-50">
                        <button
                            onClick={() => setLogsPage(p => Math.max(1, p - 1))}
                            disabled={logsPage === 1}
                            className="px-4 py-2 bg-white border border-stone-300 rounded text-sm disabled:opacity-50"
                        >
                            上一页
                        </button>
                        <span className="text-sm text-stone-500">
                            第 {logsPage} 页 / 共 {logsTotalPages} 页
                        </span>
                        <button
                            onClick={() => setLogsPage(p => Math.min(logsTotalPages, p + 1))}
                            disabled={logsPage === logsTotalPages}
                            className="px-4 py-2 bg-white border border-stone-300 rounded text-sm disabled:opacity-50"
                        >
                            下一页
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminCodes;
