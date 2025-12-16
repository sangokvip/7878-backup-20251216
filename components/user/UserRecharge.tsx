import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/ToastContext';
import CelebrationOverlay from '../ui/CelebrationOverlay';

interface UserRechargeProps {
    credits: number;
    avatar: string;
    membershipTier: string;
    onSuccess: () => void;
}

const UserRecharge: React.FC<UserRechargeProps> = ({ credits, avatar, membershipTier, onSuccess }) => {
    const [rechargeCode, setRechargeCode] = useState('');
    const [rechargeLoading, setRechargeLoading] = useState(false);
    const [payLoadingId, setPayLoadingId] = useState<string | null>(null);
    const { showToast } = useToast();
    const [packages, setPackages] = useState<Array<{ id: string; title: string; credits: number; amount: string; enabled?: boolean }>>([]);
    const [flexConfig, setFlexConfig] = useState<any>(null);
    const [flexCredits, setFlexCredits] = useState(100);
    const [exchangeAmount, setExchangeAmount] = useState(0);
    const [exchangeLoading, setExchangeLoading] = useState(false);

    const [activePanel, setActivePanel] = useState<'alipay' | 'cashback' | 'invite' | 'code'>('alipay');

    const [withdrawAmount, setWithdrawAmount] = useState(0);
    const [withdrawMethod, setWithdrawMethod] = useState('alipay');
    const [withdrawAccount, setWithdrawAccount] = useState('');
    const [withdrawAccountName, setWithdrawAccountName] = useState('');
    const [withdrawNote, setWithdrawNote] = useState('');
    const [withdrawLoading, setWithdrawLoading] = useState(false);
    const [myWithdrawals, setMyWithdrawals] = useState<any[]>([]);
    const [myWithdrawalsLoading, setMyWithdrawalsLoading] = useState(false);

    const [celebrateOpen, setCelebrateOpen] = useState(false);
    const [celebrateVariant, setCelebrateVariant] = useState<'recharge' | 'vip'>('recharge');
    const [celebrateTitle, setCelebrateTitle] = useState('充值成功');
    const [celebrateSubtitle, setCelebrateSubtitle] = useState<string | undefined>(undefined);
    const [celebrateBusy, setCelebrateBusy] = useState(false);

    const [inviteCodes, setInviteCodes] = useState<any[]>([]);
    const [inviteLoading, setInviteLoading] = useState(false);
    const [inviterInfo, setInviterInfo] = useState<{ id?: string; username?: string } | null>(null);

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

    const cashBalance = Math.max(0, Number(parseAvatar(avatar).meta?.cash_balance || 0) || 0);
    const cashFrozen = Math.max(0, Number(parseAvatar(avatar).meta?.cash_frozen || 0) || 0);
    const invitedBy = String(parseAvatar(avatar).meta?.invited_by || '').trim();

    const fetchInviterInfo = async () => {
        if (!invitedBy) {
            setInviterInfo(null);
            return;
        }
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'get_inviter_info' })
            });
            const data = await res.json();
            if (data?.success) {
                setInviterInfo({ id: data.inviter_id || undefined, username: data.inviter_username || undefined });
            }
        } catch {
        }
    };

    const fetchMyInviteCodes = async () => {
        if (membershipTier !== 'vip') {
            setInviteCodes([]);
            return;
        }
        setInviteLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'get_my_invite_codes', limit: 50 })
            });
            const data = await res.json();
            if (data?.success) {
                setInviteCodes(data.invite_codes || []);
            }
        } catch {
        } finally {
            setInviteLoading(false);
        }
    };

    const handleCreateInviteCode = async () => {
        if (membershipTier !== 'vip') {
            showToast('仅 VIP 可生成邀请链接', 'error');
            return;
        }
        setInviteLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error('No Session');
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'create_invite_code' })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '生成失败');
            showToast(`邀请码已生成：${data.code}`, 'success');
            fetchMyInviteCodes();
        } catch (e: any) {
            showToast(e.message || '系统错误', 'error');
        } finally {
            setInviteLoading(false);
        }
    };

    const copyInviteLink = async (code: string) => {
        const url = `${window.location.origin}/?invite=${code}`;
        const legacyCopy = (text: string) => {
            const el = document.createElement('textarea');
            el.value = text;
            el.setAttribute('readonly', '');
            el.style.position = 'fixed';
            el.style.top = '0';
            el.style.left = '0';
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            document.body.appendChild(el);
            el.focus();
            el.select();
            el.setSelectionRange(0, el.value.length);
            const ok = document.execCommand('copy');
            document.body.removeChild(el);
            return ok;
        };

        let ok = false;
        try {
            if (navigator.clipboard?.writeText && (window as any).isSecureContext) {
                await navigator.clipboard.writeText(url);
                ok = true;
            }
        } catch {
            ok = false;
        }

        if (!ok) {
            try {
                ok = legacyCopy(url);
            } catch {
                ok = false;
            }
        }

        showToast(ok ? '邀请链接已复制' : '复制失败，请手动复制', ok ? 'success' : 'error');
    };

    const handleRefreshCashBalance = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'recalculate_cash_balance' })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '刷新失败');
            showToast('现金余额已同步', 'success');
            onSuccess();
        } catch (e: any) {
            showToast(e.message || '系统错误', 'error');
        }
    };

    const fetchMyWithdrawals = async () => {
        setMyWithdrawalsLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'get_withdrawals', limit: 30 })
            });
            const data = await res.json();
            if (data.success) {
                setMyWithdrawals(data.withdrawals || []);
            }
        } catch {
        } finally {
            setMyWithdrawalsLoading(false);
        }
    };

    const handleExchangeCash = async () => {
        const amt = Math.floor(Number(exchangeAmount || 0));
        if (!Number.isFinite(amt) || amt <= 0) {
            showToast('请输入要兑换的现金积分数量', 'error');
            return;
        }
        if (amt > cashBalance) {
            showToast('现金积分不足', 'error');
            return;
        }
        setExchangeLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error('No Session');
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'exchange_cash', amount: amt })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '兑换失败');
            showToast(`兑换成功：+${amt} 积分`, 'success');
            setExchangeAmount(0);
            onSuccess();
        } catch (e: any) {
            showToast(e.message || '系统错误', 'error');
        } finally {
            setExchangeLoading(false);
        }
    };

    useEffect(() => {
        const fetchRechargeConfig = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) return;
                const res = await fetch('/api/alipay', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                    body: JSON.stringify({ mode: 'get_recharge_config' })
                });
                const data = await res.json();
                if (data?.success && data?.recharge_config) {
                    setPackages((data.recharge_config.packages || []).filter((p: any) => p && (p.enabled === undefined || !!p.enabled)));
                    setFlexConfig(data.recharge_config.flex || null);
                }
            } catch {
            }
        };
        fetchRechargeConfig();
        fetchMyWithdrawals();
        fetchMyInviteCodes();
        fetchInviterInfo();
        onSuccess();
    }, []);

    useEffect(() => {
        const maybeConsumePending = async () => {
            let pendingRaw: string | null = null;
            try {
                pendingRaw = sessionStorage.getItem('alipay_return_pending_v1');
            } catch {
                pendingRaw = null;
            }
            if (!pendingRaw) return;

            let pending: any = null;
            try {
                pending = JSON.parse(pendingRaw);
            } catch {
                pending = null;
            }

            try {
                sessionStorage.removeItem('alipay_return_pending_v1');
            } catch {
            }

            const beforeTier = membershipTier;

            const payAmount = Number(pending?.total_amount);
            const shouldVipByPay = Number.isFinite(payAmount) && payAmount >= 30;
            const shouldVip = beforeTier === 'vip' || shouldVipByPay;

            setCelebrateVariant('recharge');
            setCelebrateTitle('充值成功');
            setCelebrateSubtitle('正在同步到账信息，请稍候…');
            setCelebrateBusy(true);
            setCelebrateOpen(true);

            try {
                await onSuccess();
                setCelebrateBusy(false);
                if (shouldVip) {
                    setCelebrateVariant('vip');
                    setCelebrateTitle('恭喜你成为 VIP');
                    setCelebrateSubtitle('VIP 权益已激活，欢迎加入尊享会员。');

                    try {
                        const { data } = await supabase.auth.getUser();
                        const uid = data?.user?.id;
                        if (uid) localStorage.setItem(`vip_welcome_shown_v1:${uid}`, '1');
                    } catch {
                    }
                } else {
                    setCelebrateVariant('recharge');
                    setCelebrateTitle('充值成功');
                    setCelebrateSubtitle('积分余额已更新，祝你玩的开心！');
                }
            } catch {
                setCelebrateBusy(false);
                setCelebrateVariant('recharge');
                setCelebrateTitle('充值已完成');
                setCelebrateSubtitle('已返回充值中心，请点击右上方“刷新余额”。');
            }
        };

        maybeConsumePending();
    }, [membershipTier, onSuccess]);

    const handleRequestWithdrawal = async () => {
        const amt = Math.floor(Number(withdrawAmount || 0));
        if (!Number.isFinite(amt) || amt <= 0) {
            showToast('请输入提现金额', 'error');
            return;
        }
        if (amt > cashBalance) {
            showToast('现金积分不足', 'error');
            return;
        }
        if (!withdrawAccount.trim()) {
            showToast('请输入收款账号', 'error');
            return;
        }

        setWithdrawLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error('No Session');
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({
                    mode: 'request_withdrawal',
                    amount: amt,
                    method: withdrawMethod,
                    account: withdrawAccount,
                    account_name: withdrawAccountName,
                    note: withdrawNote
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '提交失败');
            showToast('提现申请已提交', 'success');
            setWithdrawAmount(0);
            setWithdrawAccount('');
            setWithdrawAccountName('');
            setWithdrawNote('');
            onSuccess();
            fetchMyWithdrawals();
        } catch (e: any) {
            showToast(e.message || '系统错误', 'error');
        } finally {
            setWithdrawLoading(false);
        }
    };

    const handleCancelWithdrawal = async (id: string) => {
        if (!window.confirm('确认取消提现吗？')) return;
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error('No Session');
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'cancel_withdrawal', id })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '取消失败');
            showToast('已取消提现', 'success');
            onSuccess();
            fetchMyWithdrawals();
        } catch (e: any) {
            showToast(e.message || '系统错误', 'error');
        }
    };

    const flexPreview = useMemo(() => {
        if (!flexConfig?.enabled) return null;
        const unitPrice = Number(flexConfig.unit_price || 0);
        const safeCredits = Math.max(1, Math.floor(Number(flexCredits || 0)));
        const base = safeCredits * Math.max(0, unitPrice);
        const tiers = Array.isArray(flexConfig.discount_tiers) ? flexConfig.discount_tiers : [];
        const sorted = [...tiers]
            .filter((t: any) => t && Number.isFinite(Number(t.threshold_amount)) && Number.isFinite(Number(t.multiplier)))
            .sort((a: any, b: any) => Number(b.threshold_amount) - Number(a.threshold_amount));
        const tier = sorted.find((t: any) => base >= Number(t.threshold_amount));
        const multiplier = tier ? Number(tier.multiplier) : 1;
        const amount = base * multiplier;
        const round = (n: number) => (Math.round(n * 100) / 100).toFixed(2);
        return {
            credits: safeCredits,
            baseAmount: round(base),
            amount: round(amount),
            multiplier,
            threshold: tier ? Number(tier.threshold_amount) : null,
        };
    }, [flexConfig, flexCredits]);

    const handleRecharge = async () => {
        if (!rechargeCode.trim()) return; 
        setRechargeLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession(); 
            if (!session) throw new Error("No Session");
            const response = await fetch('/api/tarot', { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` }, 
                body: JSON.stringify({ mode: 'redeem_code', input_code: rechargeCode.trim() }) 
            });
            const data = await response.json(); 
            if (!response.ok) throw new Error(data.error || "充值失败");
            showToast(`充值成功！获得 ${data.credits} 积分。`, 'success'); 
            setRechargeCode(''); 
            onSuccess();
        } catch (e: any) { 
            showToast(e.message || "系统错误", 'error'); 
        } finally { 
            setRechargeLoading(false); 
        }
    };

    const handleAlipayPurchase = async (packageId: string, opts?: { credits?: number }) => {
        setPayLoadingId(packageId);
        const ua = String(navigator.userAgent || '').toLowerCase();
        const isMobile = /android|iphone|ipad|ipod|mobile|micromessenger|weibo|alipayclient/.test(ua);
        const payWindow = window.open('about:blank', '_blank');
        const canPopup = !!payWindow && !payWindow.closed;
        if (!canPopup && !isMobile) {
            showToast('浏览器拦截了弹窗，请允许此网站弹窗后重试。', 'error');
            setPayLoadingId(null);
            return;
        }

        if (canPopup && payWindow) {
            try {
                payWindow.document.open();
                payWindow.document.write('<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial; padding: 24px;">正在打开支付宝收银台...</body></html>');
                payWindow.document.close();
            } catch {
            }
        }
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) throw new Error('No Session');

            const res = await fetch('/api/alipay', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'create_order', packageId, ...(opts?.credits ? { credits: opts.credits } : {}) })
            });
            const raw = await res.text();
            let data: any = null;
            try {
                data = raw ? JSON.parse(raw) : null;
            } catch {
                data = null;
            }
            if (!res.ok) {
                const details = (data && (data.details || data.error)) ? ` ${String(data.details || data.error)}` : '';
                const snippet = raw ? String(raw).slice(0, 200) : '';
                throw new Error((data?.error || '下单失败') + details + (snippet ? ` (${snippet})` : ''));
            }
            if (!data?.formHtml) throw new Error('支付信息生成失败');

            if (canPopup && payWindow && !payWindow.closed) {
                payWindow.document.open();
                payWindow.document.write(String(data.formHtml));
                payWindow.document.close();
            } else {
                document.open();
                document.write(String(data.formHtml));
                document.close();
                return;
            }

            showToast('已打开支付宝收银台，请在新窗口完成支付。', 'success');
        } catch (e: any) {
            if (payWindow && !payWindow.closed) {
                try {
                    payWindow.close();
                } catch {
                }
            }
            showToast(e.message || '系统错误', 'error');
        } finally {
            setPayLoadingId(null);
        }
    };

    return (
        <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in">
            <CelebrationOverlay
                open={celebrateOpen}
                variant={celebrateVariant}
                title={celebrateTitle}
                subtitle={celebrateSubtitle}
                busy={celebrateBusy}
                onClose={() => setCelebrateOpen(false)}
                showClose={!celebrateBusy}
            />
            <h3 className="font-serif text-2xl font-bold text-stone-800 mb-6 border-l-4 border-yellow-500 pl-4">充值中心</h3>
            <div className="bg-gradient-to-br from-stone-900 to-stone-800 text-white p-8 rounded-2xl shadow-lg mb-8 relative overflow-hidden">
                <div className="relative z-10">
                    <p className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-2">当前余额</p>
                    <div className="text-5xl font-mono font-bold text-yellow-500 mb-1">
                        {credits} <span className="text-lg text-white">积分</span>
                    </div>
                    <p className="text-stone-500 text-sm">每次 AI 占卜或绘图消耗相应积分。</p>
                </div>
                <div className="absolute right-0 bottom-0 opacity-10 text-9xl">💎</div>
            </div>

            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-stone-50 p-1 border border-stone-200 w-full sm:w-fit">
                    <button
                        type="button"
                        onClick={() => setActivePanel('alipay')}
                        className={`basis-full w-full sm:basis-auto sm:w-auto sm:flex-none px-4 py-2 rounded-2xl text-sm font-bold transition-all whitespace-nowrap ${activePanel === 'alipay' ? 'bg-yellow-600 text-white shadow' : 'text-stone-600 hover:bg-white'}`}
                    >
                        支付宝购买积分
                    </button>
                    <div className="flex-1 sm:flex-none inline-flex items-stretch overflow-hidden rounded-2xl border border-stone-200 bg-white">
                        <button
                            type="button"
                            onClick={() => setActivePanel('cashback')}
                            className={`min-w-0 flex-1 px-2 sm:px-3 py-2 rounded-none rounded-l-2xl text-sm font-bold transition-all whitespace-nowrap ${activePanel === 'cashback' ? 'bg-emerald-600 text-white shadow' : 'text-stone-600 hover:bg-stone-50'}`}
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <span>返现</span>
                                <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${activePanel === 'cashback' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'}`}
                                >
                                    {cashBalance}
                                </span>
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActivePanel('invite')}
                            className={`min-w-0 flex-1 px-2 sm:px-3 py-2 rounded-none rounded-r-2xl text-sm font-bold transition-all whitespace-nowrap ${activePanel === 'invite' ? 'bg-purple-700 text-white shadow' : 'text-stone-600 hover:bg-stone-50'}`}
                        >
                            邀请
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={() => setActivePanel('code')}
                        className={`flex-1 sm:flex-none px-4 py-2 rounded-2xl text-sm font-bold transition-all whitespace-nowrap ${activePanel === 'code' ? 'bg-stone-800 text-white shadow' : 'text-stone-600 hover:bg-white'}`}
                    >
                        兑换充值码
                    </button>
                </div>

                {activePanel === 'alipay' && (
                    <button
                        onClick={onSuccess}
                        className="text-xs font-bold text-purple-700 hover:text-purple-900 underline"
                    >
                        支付完成后点此刷新余额
                    </button>
                )}
            </div>

            <div className={activePanel === 'code' ? 'hidden' : 'mb-10'}>
                <div className={`${activePanel === 'cashback' ? 'mb-4' : 'hidden'} rounded-xl border border-stone-200 bg-stone-50 px-4 py-4`}>
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <div className="text-xs font-bold text-stone-700">现金积分</div>
                            <div className="mt-1 text-sm text-stone-500">来自邀请返现，可兑换为灵视积分</div>
                        </div>
                        <div className="text-right">
                            <div className="text-2xl font-mono font-bold text-emerald-600">{cashBalance}</div>
                            <div className="text-xs text-stone-400">cash</div>
                            <button
                                onClick={handleRefreshCashBalance}
                                className="mt-2 text-[11px] font-bold text-purple-700 hover:text-purple-900 underline"
                            >
                                刷新现金余额
                            </button>
                        </div>
                    </div>
                    <div className="mt-1 text-xs text-stone-400">冻结中：{cashFrozen}</div>
                    <div className="mt-3 flex flex-col md:flex-row gap-2 md:items-center">
                        <input
                            type="number"
                            value={exchangeAmount}
                            min={0}
                            onChange={(e) => setExchangeAmount(Number(e.target.value))}
                            className="w-full md:w-40 px-3 py-2 border rounded-lg text-sm"
                            placeholder="兑换数量"
                        />
                        <button
                            onClick={handleExchangeCash}
                            disabled={exchangeLoading}
                            className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold disabled:opacity-50"
                        >
                            {exchangeLoading ? '兑换中...' : '兑换为积分'}
                        </button>
                        <div className="text-xs text-stone-400">兑换比例：1 RMB = 1 积分</div>
                    </div>

                    <div className="mt-4 border-t border-stone-200 pt-4">
                        <div className="text-xs font-bold text-stone-700">提现申请</div>
                        <div className="mt-2 grid grid-cols-1 md:grid-cols-4 gap-2">
                            <input
                                type="number"
                                value={withdrawAmount}
                                onChange={(e) => setWithdrawAmount(Number(e.target.value))}
                                className="px-3 py-2 border rounded-lg text-sm"
                                placeholder="金额"
                            />
                            <select
                                value={withdrawMethod}
                                onChange={(e) => setWithdrawMethod(e.target.value)}
                                className="px-3 py-2 border rounded-lg text-sm"
                            >
                                <option value="alipay">支付宝</option>
                                <option value="wechat">微信</option>
                            </select>
                            <input
                                type="text"
                                value={withdrawAccount}
                                onChange={(e) => setWithdrawAccount(e.target.value)}
                                className="px-3 py-2 border rounded-lg text-sm"
                                placeholder="收款账号"
                            />
                            <input
                                type="text"
                                value={withdrawAccountName}
                                onChange={(e) => setWithdrawAccountName(e.target.value)}
                                className="px-3 py-2 border rounded-lg text-sm"
                                placeholder="收款姓名(可选)"
                            />
                        </div>
                        <textarea
                            value={withdrawNote}
                            onChange={(e) => setWithdrawNote(e.target.value)}
                            className="mt-2 w-full px-3 py-2 border rounded-lg text-sm"
                            placeholder="备注(可选)"
                        />
                        <div className="mt-2 flex gap-2 items-center">
                            <button
                                onClick={handleRequestWithdrawal}
                                disabled={withdrawLoading}
                                className="px-4 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold disabled:opacity-50"
                            >
                                {withdrawLoading ? '提交中...' : '提交提现'}
                            </button>
                            <button
                                onClick={fetchMyWithdrawals}
                                className="px-3 py-2 bg-white border border-stone-200 text-stone-400 hover:text-stone-600 rounded-lg font-bold"
                            >
                                ⟳
                            </button>
                        </div>

                        <div className="mt-3 text-xs font-bold text-stone-700">我的提现记录</div>
                        <div className="mt-2 overflow-x-auto">
                            <table className="w-full text-xs min-w-[700px]">
                                <thead className="bg-stone-100 font-bold text-stone-500">
                                    <tr>
                                        <th className="p-2">时间</th>
                                        <th className="p-2">金额</th>
                                        <th className="p-2">方式</th>
                                        <th className="p-2">账号</th>
                                        <th className="p-2">状态</th>
                                        <th className="p-2">操作</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-50">
                                    {myWithdrawalsLoading && myWithdrawals.length === 0 ? (
                                        <tr><td colSpan={6} className="p-3 text-center text-stone-400">加载中...</td></tr>
                                    ) : myWithdrawals.length === 0 ? (
                                        <tr><td colSpan={6} className="p-3 text-center text-stone-400">暂无记录</td></tr>
                                    ) : myWithdrawals.map((w: any) => (
                                        <tr key={w.id} className="hover:bg-stone-50">
                                            <td className="p-2 text-stone-500">{w.created_at ? new Date(w.created_at).toLocaleString() : '-'}</td>
                                            <td className="p-2 font-mono font-bold text-emerald-600">{w.amount}</td>
                                            <td className="p-2">{w.method}</td>
                                            <td className="p-2">{w.account}</td>
                                            <td className="p-2">
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${w.status === 'pending' ? 'bg-yellow-50 text-yellow-700' : w.status === 'paid' ? 'bg-green-50 text-green-700' : w.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-stone-100 text-stone-500'}`}>
                                                    {w.status}
                                                </span>
                                            </td>
                                            <td className="p-2">
                                                {w.status === 'pending' ? (
                                                    <button onClick={() => handleCancelWithdrawal(w.id)} className="px-3 py-1 bg-stone-200 text-stone-700 rounded font-bold">取消</button>
                                                ) : (
                                                    <span className="text-stone-400">-</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>

                <div className={`${activePanel === 'invite' ? 'mb-4' : 'hidden'} rounded-xl border border-stone-200 bg-stone-50 px-4 py-4`}>
                    {invitedBy && (
                        <div className="mb-4 rounded-xl border border-stone-200 bg-white px-4 py-3">
                            <div className="text-xs font-bold text-stone-700">我的邀请人</div>
                            <div className="mt-1 text-sm text-stone-500">
                                {inviterInfo?.username ? `${inviterInfo.username} (${invitedBy.slice(0, 8)}...)` : `${invitedBy.slice(0, 8)}...`}
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <div className="text-xs font-bold text-stone-700">VIP 邀请链接</div>
                            <div className="mt-1 text-sm text-stone-500">邀请朋友注册并充值后，可获得返现现金积分</div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={fetchMyInviteCodes}
                                disabled={inviteLoading || membershipTier !== 'vip'}
                                className="px-3 py-2 bg-white border border-stone-200 text-stone-600 rounded-lg text-sm font-bold disabled:opacity-50"
                            >
                                刷新
                            </button>
                            <button
                                onClick={handleCreateInviteCode}
                                disabled={inviteLoading || membershipTier !== 'vip'}
                                className="px-4 py-2 bg-purple-700 text-white rounded-lg text-sm font-bold disabled:opacity-50"
                            >
                                {inviteLoading ? '处理中...' : '生成邀请码'}
                            </button>
                        </div>
                    </div>
                    {membershipTier !== 'vip' && (
                        <div className="mt-2 text-xs text-stone-400">你当前不是 VIP，无法生成邀请链接。</div>
                    )}

                    <div className="mt-3">
                        <div className="md:hidden space-y-2">
                            {inviteLoading && inviteCodes.length === 0 ? (
                                <div className="p-3 text-center text-xs text-stone-400">加载中...</div>
                            ) : inviteCodes.length === 0 ? (
                                <div className="p-3 text-center text-xs text-stone-400">暂无邀请码</div>
                            ) : inviteCodes.map((c: any) => (
                                <div key={c.id} className="rounded-xl border border-stone-200 bg-white p-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="font-mono font-bold text-purple-700 text-sm break-all">{c.code}</div>
                                        <button
                                            onClick={() => copyInviteLink(c.code)}
                                            className="shrink-0 px-3 py-1.5 rounded-lg bg-purple-700 text-white text-xs font-bold"
                                        >
                                            复制链接
                                        </button>
                                    </div>
                                    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                                        <div className="text-stone-500">状态</div>
                                        <div>
                                            {c.is_used ? (
                                                <span className="text-stone-600 font-bold">已使用</span>
                                            ) : (
                                                <span className="text-green-600 font-bold">可用</span>
                                            )}
                                        </div>
                                        <div className="text-stone-500">被邀请人</div>
                                        <div className="text-stone-700 break-all">{c.used_by_username || '-'}</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-xs min-w-[700px]">
                                <thead className="bg-stone-100 font-bold text-stone-500">
                                    <tr>
                                        <th className="p-2">邀请码</th>
                                        <th className="p-2">状态</th>
                                        <th className="p-2">被邀请人</th>
                                        <th className="p-2">操作</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-50">
                                    {inviteLoading && inviteCodes.length === 0 ? (
                                        <tr><td colSpan={4} className="p-3 text-center text-stone-400">加载中...</td></tr>
                                    ) : inviteCodes.length === 0 ? (
                                        <tr><td colSpan={4} className="p-3 text-center text-stone-400">暂无邀请码</td></tr>
                                    ) : inviteCodes.map((c: any) => (
                                        <tr key={c.id} className="hover:bg-stone-50">
                                            <td className="p-2 font-mono font-bold text-purple-700">{c.code}</td>
                                            <td className="p-2">
                                                {c.is_used ? (
                                                    <span className="text-stone-600 font-bold">已使用</span>
                                                ) : (
                                                    <span className="text-green-600 font-bold">可用</span>
                                                )}
                                            </td>
                                            <td className="p-2 text-stone-700">{c.used_by_username || '-'}</td>
                                            <td className="p-2">
                                                <button onClick={() => copyInviteLink(c.code)} className="text-purple-700 hover:underline font-bold">复制链接</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {activePanel === 'alipay' && (
                    <div className="mb-2">
                        <div className="rounded-2xl border border-yellow-200 bg-gradient-to-br from-yellow-50 via-amber-50 to-white p-5 md:p-6 shadow-sm relative overflow-hidden">
                            <div className="relative z-10 flex items-start justify-between gap-6">
                                <div>
                                    <div className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-yellow-600 text-white">推荐</div>
                                    <div className="mt-3 font-serif text-xl md:text-2xl font-bold text-stone-900">支付宝购买积分</div>
                                    <div className="mt-2 text-sm text-stone-600">更快到账，支持套餐与随心包。</div>
                                </div>
                                <div className="hidden md:block text-7xl opacity-10">💰</div>
                            </div>
                            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-yellow-300/30 blur-2xl" />
                        </div>

                        <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-4">
                            <div className="md:col-span-2 space-y-4">
                                <div className="rounded-2xl border border-yellow-200 bg-white p-4 shadow-sm">
                                    <div className="text-xs font-bold text-stone-700">充值规则</div>
                                    <div className="mt-1 text-xs text-stone-600 leading-relaxed">
                                        单笔付款满 <span className="font-bold text-stone-800">¥30</span> 自动升级 <span className="font-bold text-stone-800">VIP</span>。
                                    </div>
                                    {flexConfig?.enabled && Array.isArray(flexConfig?.discount_tiers) && flexConfig.discount_tiers.length > 0 && (
                                        <div className="mt-3 rounded-xl bg-yellow-50 border border-yellow-100 p-3">
                                            {(() => {
                                                const tiers = (flexConfig.discount_tiers || [])
                                                    .filter((t: any) => t && Number.isFinite(Number(t.threshold_amount)) && Number.isFinite(Number(t.multiplier)))
                                                    .slice()
                                                    .sort((a: any, b: any) => Number(b.threshold_amount) - Number(a.threshold_amount));
                                                if (tiers.length === 0) return null;
                                                return (
                                                    <div>
                                                        <div className="text-xs font-bold text-stone-700">随心包折扣</div>
                                                        <div className="mt-1 space-y-1">
                                                            {tiers.map((t: any, idx: number) => (
                                                                <div key={`${String(t.threshold_amount)}_${idx}`} className="text-xs text-stone-600">
                                                                    满 <span className="font-bold text-stone-800">¥{Number(t.threshold_amount)}</span>
                                                                    {' '}按 <span className="font-bold text-stone-800">{(Number(t.multiplier) * 10).toFixed(1)} 折</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    )}
                                </div>

                                {flexConfig?.enabled && (
                                    <div className="p-4 rounded-2xl border border-yellow-200 bg-white shadow-sm">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="text-sm font-bold text-stone-800">{flexConfig.title || '随心包'}</div>
                                            <div className="text-xs text-stone-500">自定义积分数量</div>
                                        </div>
                                        <div className="flex flex-col sm:flex-row md:flex-col gap-3">
                                            <div>
                                                <label className="block text-xs font-bold text-stone-500 mb-1">购买积分</label>
                                                <input
                                                    type="number"
                                                    value={flexCredits}
                                                    min={1}
                                                    onChange={(e) => setFlexCredits(Number(e.target.value))}
                                                    className="w-full px-3 py-2 border rounded-lg"
                                                />
                                            </div>
                                            <button
                                                onClick={() => handleAlipayPurchase('flex', { credits: flexPreview?.credits || 1 })}
                                                disabled={!!payLoadingId}
                                                className="w-full px-5 py-2 rounded-xl bg-gradient-to-r from-yellow-600 to-amber-600 text-white font-bold hover:from-yellow-700 hover:to-amber-700 disabled:opacity-50"
                                            >
                                                {payLoadingId === 'flex' ? '处理中...' : '支付宝支付'}
                                            </button>
                                        </div>
                                        {flexPreview && (
                                            <div className="mt-3 text-xs text-stone-600">
                                                应付：<span className="font-bold text-stone-800">¥ {flexPreview.amount}</span>
                                                {flexPreview.multiplier !== 1 && (
                                                    <span className="text-stone-400">（原价 ¥ {flexPreview.baseAmount}，折扣 {String(flexPreview.multiplier * 10)} 折）</span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="md:col-span-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                                    {packages.map((p) => (
                                        <button
                                            key={p.id}
                                            onClick={() => handleAlipayPurchase(p.id)}
                                            disabled={!!payLoadingId}
                                            className="p-4 rounded-2xl border border-yellow-200 bg-gradient-to-b from-white to-yellow-50 hover:shadow-lg hover:-translate-y-0.5 transition-all text-left disabled:opacity-50"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="text-sm font-bold text-stone-900">{p.title}</div>
                                                <div className="text-right">
                                                    <div className="text-sm font-mono font-bold text-amber-700">¥ {p.amount}</div>
                                                </div>
                                            </div>
                                            <div className="mt-2 text-xs text-stone-600">获得 <span className="font-bold text-stone-900">{p.credits}</span> 积分</div>
                                            <div className="mt-4">
                                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-yellow-600 to-amber-600 text-white">
                                                    {payLoadingId === p.id ? '处理中...' : '支付宝支付'}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
            
            <div className={activePanel === 'code' ? 'max-w-md' : 'hidden'}>
                <label className="block text-sm font-bold text-stone-500 mb-3">兑换充值码</label>
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={rechargeCode} 
                        onChange={(e) => setRechargeCode(e.target.value)} 
                        placeholder="XXXX-XXXX" 
                        className="flex-1 px-4 py-3 border border-stone-300 rounded-xl focus:ring-2 focus:ring-yellow-500 outline-none uppercase font-mono" 
                    />
                    <button 
                        onClick={handleRecharge} 
                        disabled={rechargeLoading} 
                        className="px-6 py-3 bg-yellow-600 text-white rounded-xl font-bold hover:bg-yellow-700 shadow-md disabled:opacity-50"
                    >
                        {rechargeLoading ? '...' : '兑换'}
                    </button>
                </div>
                <div className="bg-stone-50 p-4 rounded-lg mt-6 border border-stone-200">
                    <p className="text-sm text-stone-600 mb-2">💡 充值说明：</p>
                    <p className="text-xs text-stone-500 leading-relaxed">
                        如需获取充值码，请联系网站管理员微信：<strong className="text-stone-800 select-all">adamworks78</strong><br/>
                        (添加好友时请说明意图)
                    </p>
                </div>
            </div>
        </div>
    );
};

export default UserRecharge;
