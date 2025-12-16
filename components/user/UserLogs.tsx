
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

interface UserLogsProps {
    userId: string;
}

const UserLogs: React.FC<UserLogsProps> = ({ userId }) => {
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (!session) return;
            fetch('/api/tarot', { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` }, 
                body: JSON.stringify({ mode: 'get_credit_logs' }) 
            })
            .then(res => res.json())
            .then(data => { 
                if (data.logs) setLogs(data.logs); 
                setLoading(false); 
            })
            .catch(() => setLoading(false));
        });
    }, [userId]);

    return (
        <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in min-h-[500px]">
            <h3 className="font-serif text-2xl font-bold text-stone-800 mb-6 border-l-4 border-green-500 pl-4">账单记录 (Logs)</h3>
            {loading ? (
                <div className="text-center py-20 text-stone-400">加载中...</div>
            ) : logs.length === 0 ? (
                <div className="text-center py-20 text-stone-400 bg-stone-50 rounded-xl border border-stone-100 border-dashed">暂无账单数据</div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-stone-100 font-bold text-stone-500 uppercase text-xs">
                            <tr>
                                <th className="p-3">时间</th>
                                <th className="p-3">类型</th>
                                <th className="p-3">变动</th>
                                <th className="p-3">说明</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-50">
                            {logs.map((log: any) => (
                                <tr key={log.id} className="hover:bg-stone-50">
                                    <td className="p-3 text-stone-500 text-xs">{new Date(log.created_at).toLocaleString()}</td>
                                    <td className="p-3">
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${log.type === 'spend' ? 'bg-orange-50 text-orange-600' : log.type === 'refund' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'}`}>
                                            {log.type === 'spend' ? '消费' :
                                             log.type === 'refund' ? '退款' :
                                             log.type === 'checkin' ? '签到' :
                                             log.type === 'quiz_pass' ? '测试' :
                                             log.type === 'cash_exchange' ? '现金兑换' :
                                             log.type === 'cash_withdraw_request' ? '提现申请' :
                                             log.type === 'cash_withdraw_cancel' ? '取消提现' :
                                             log.type === 'cash_withdraw_paid' ? '提现已打款' :
                                             log.type === 'cash_withdraw_rejected' ? '提现被拒绝' :
                                             '充值/赠送'}
                                        </span>
                                    </td>
                                    <td className={`p-3 font-mono font-bold ${log.amount > 0 ? 'text-green-600' : log.amount < 0 ? 'text-red-600' : 'text-stone-400'}`}>
                                        {log.amount > 0 ? '+' : ''}{log.amount}
                                    </td>
                                    <td className="p-3 text-stone-700 text-xs">{log.description}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default UserLogs;
