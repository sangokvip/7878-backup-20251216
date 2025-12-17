// ... existing imports ...
import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './ui/ToastContext';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialInviteCode?: string;
    onAuthSuccess?: (scene: 'login' | 'register', userId?: string) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialInviteCode, onAuthSuccess }) => {
    const { createProfile, refreshProfile } = useAuth();
    const { showToast } = useToast();

    const isValidUsername = (name: string) => {
        const v = (name || '').trim();
        if (!v) return false;
        return /^[a-z0-9]+$/i.test(v);
    };

    const toFriendlyAuthError = (raw: any, scene: 'login' | 'register') => {
        const msg = (raw?.message || raw?.error_description || raw?.error || '').toString();
        const lower = msg.toLowerCase();

        if (lower.includes('load failed') || lower.includes('failed to fetch') || lower.includes('networkerror')) {
            return '网络连接异常，请检查网络后重试';
        }

        if (/[\u4e00-\u9fff]/.test(msg)) {
            return msg;
        }

        if (msg.includes('账号解析失败') || msg.includes('未找到该用户名')) {
            return msg;
        }

        if (lower.includes('invalid login credentials')) {
            return '账号或密码错误';
        }

        if (
            lower.includes('already registered') ||
            lower.includes('already taken') ||
            lower.includes('user already registered') ||
            lower.includes('email address has already been taken')
        ) {
            return scene === 'register' ? '该邮箱已被注册，请直接登录或更换邮箱' : '该账号已存在，请直接登录';
        }

        if (lower.includes('email not confirmed')) {
            return '该账号尚未完成邮箱验证，请先验证邮箱或联系客服';
        }

        if (lower.includes('missing fields')) {
            return '信息不完整，请填写必填项';
        }

        if (!msg) {
            return '操作失败，请稍后重试';
        }

        return scene === 'login' ? '登录失败，请稍后重试' : '注册失败，请稍后重试';
    };

    const getSupabaseClient = async () => {
        const mod = await import('../lib/supabase');
        return mod.supabase as any;
    };

    const formatEmail = (input: string) => {
        if (input.includes('@')) return input;
        const cleanName = input.toLowerCase().replace(/[^a-z0-9._-]/g, '');
        const emailLocalPart = cleanName.length > 0 ? cleanName : 'user';
        return `${emailLocalPart}@adamtarot.com`;
    };
    
    const [isLogin, setIsLogin] = useState(true);
    const [loginIdentifier, setLoginIdentifier] = useState('');
    const [registerEmail, setRegisterEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [username, setUsername] = useState('');
    const [inviteCode, setInviteCode] = useState(initialInviteCode || '');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
    const [usernameCheckLoading, setUsernameCheckLoading] = useState(false);
    const [usernameCheckError, setUsernameCheckError] = useState<string | null>(null);
    const usernameCheckSeqRef = useRef(0);

    useEffect(() => {
        if (!isOpen) return;
        const next = String(initialInviteCode || '').trim();
        if (!next) return;
        setInviteCode((cur) => {
            const curTrim = String(cur || '').trim();
            return curTrim ? curTrim : next;
        });
        if (isLogin && !loginIdentifier.trim() && !username.trim()) {
            setIsLogin(false);
        }
    }, [isOpen, initialInviteCode]);

    useEffect(() => {
        if (!isOpen) return;
        if (isLogin) {
            setUsernameAvailable(null);
            setUsernameCheckLoading(false);
            setUsernameCheckError(null);
            return;
        }

        const clean = (username || '').trim();
        if (!clean) {
            setUsernameAvailable(null);
            setUsernameCheckLoading(false);
            setUsernameCheckError(null);
            return;
        }

        if (!isValidUsername(clean)) {
            setUsernameAvailable(null);
            setUsernameCheckLoading(false);
            setUsernameCheckError('用户名仅支持英文和数字，请勿输入中文或特殊符号');
            return;
        }

        setUsernameCheckError(null);
        setUsernameCheckLoading(true);
        const mySeq = ++usernameCheckSeqRef.current;

        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch('/api/tarot', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ mode: 'check_username', username: clean })
                });

                const data = await res.json().catch(() => ({}));
                if (usernameCheckSeqRef.current !== mySeq) return;

                if (!res.ok || data?.error) {
                    setUsernameAvailable(null);
                    setUsernameCheckError((data?.error || '用户名检查失败，请稍后重试').toString());
                } else {
                    setUsernameAvailable(Boolean(data?.available));
                }
            } catch (e: any) {
                if (usernameCheckSeqRef.current !== mySeq) return;
                setUsernameAvailable(null);
                setUsernameCheckError('网络连接异常，无法检查用户名');
            } finally {
                if (usernameCheckSeqRef.current === mySeq) {
                    setUsernameCheckLoading(false);
                }
            }
        }, 450);

        return () => {
            window.clearTimeout(timer);
        };
    }, [isOpen, isLogin, username]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const supabase = await getSupabaseClient();
            if (isLogin) {
                // LOGIN LOGIC
                const cleanIdentifier = loginIdentifier.trim();
                let finalEmail = cleanIdentifier;

                // If user typed a username (no @), resolve it to the real auth email.
                // This fixes legacy users who registered with a real email but login by username.
                if (!finalEmail.includes('@')) {
                    try {
                        const res = await fetch('/api/tarot', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ mode: 'resolve_login', identifier: cleanIdentifier })
                        });
                        const data = await res.json().catch(() => ({}));
                        if (res.ok && data?.email) {
                            finalEmail = String(data.email);
                        } else {
                            // Fallback for very old accounts created with auto-generated email pattern.
                            // If username doesn't exist, we can still try the previous behavior.
                            if (res.status === 404) {
                                finalEmail = formatEmail(cleanIdentifier);
                            } else {
                                throw new Error((data?.error || '账号解析失败，请稍后重试').toString());
                            }
                        }
                    } catch (resolveErr: any) {
                        const msg = (resolveErr?.message || '').toString();
                        // Network errors should be surfaced as network issues.
                        if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('load failed') || msg.toLowerCase().includes('networkerror')) {
                            throw resolveErr;
                        }
                        // If resolve fails for non-network reasons, show its message.
                        throw new Error(msg || '账号解析失败，请稍后重试');
                    }
                }

                const { data, error } = await supabase.auth.signInWithPassword({
                    email: finalEmail,
                    password: password
                });

                if (error) {
                    const errMsg = (error.message || '').toLowerCase();
                    if (errMsg.includes('invalid login credentials')) {
                        throw new Error('用户名或密码错误');
                    }
                    throw error;
                }
                if (!data.session) throw new Error("登录失败，请检查账号密码");

                await refreshProfile();
                showToast("登录成功！", "success");
                onAuthSuccess?.('login', data.session?.user?.id);
                onClose();

            } else {
                // REGISTER LOGIC
                const cleanUsername = username.trim();
                if (!cleanUsername) throw new Error("请输入用户名");
                if (!isValidUsername(cleanUsername)) throw new Error("用户名仅支持英文和数字，请勿输入中文或特殊符号");
                if (password !== confirmPassword) throw new Error("两次输入的密码不一致");
                
                // Use formatEmail to generate a consistent email from username if email field is empty (optional feature)
                let finalEmail = registerEmail.trim();
                if (!finalEmail) finalEmail = formatEmail(cleanUsername);

                let useFallback = false;

                // 1. Try Server-Side Registration (Preferred: Invite Codes + Auto Confirm)
                try {
                    const regRes = await fetch('/api/tarot', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                            mode: 'register_user',
                            email: finalEmail,
                            password: password,
                            username: cleanUsername,
                            invite_code: inviteCode
                        })
                    });
                    
                    const regData = await regRes.json();
                    
                    if (!regRes.ok || regData.error) {
                        const errMsg = regData.error || "";
                        // Fallback triggers if server is misconfigured or down
                        if (
                            errMsg.toLowerCase().includes("invalid authentication credentials") ||
                            errMsg.includes("System Configuration Error") ||
                            errMsg.includes("服务端密钥") ||
                            regRes.status === 500
                        ) {
                            if (import.meta.env.DEV) console.warn("Backend registration unavailable (Config Error). Falling back to client-side.");
                            useFallback = true;
                        } else {
                            throw new Error(errMsg || "注册失败");
                        }
                    }
                } catch (e: any) {
                    // If network fails (e.g. API down or blocked), use fallback
                    const em = (e?.message || '').toString();
                    if ((em && (em.includes('Failed to fetch') || em.includes('NetworkError') || em.toLowerCase().includes('load failed'))) || useFallback) {
                        useFallback = true;
                    } else {
                        throw e; // Rethrow business logic errors (e.g. "Username taken")
                    }
                }

                if (useFallback) {
                    // Fallback: Client-side SignUp (Uses Anon Key)
                    const { data, error: signUpError } = await supabase.auth.signUp({
                        email: finalEmail,
                        password: password,
                        options: {
                            data: { username: cleanUsername }
                        }
                    });
                    
                    if (signUpError) throw signUpError;
                    
                    if (data.user && !data.session) {
                        // Email confirmation required by Supabase project settings
                        showToast("注册申请已提交！如开启了邮箱验证，请查收邮件。", "info", 6000);
                        onClose();
                        return;
                    }
                } else {
                    // Server side success -> Auto Login
                    const { error: loginError } = await supabase.auth.signInWithPassword({
                      email: finalEmail,
                      password,
                    });
                    if (loginError) {
                         // Even if auto-login fails, account is created. User can try logging in manually.
                         if (import.meta.env.DEV) console.warn("Auto-login failed after registration:", loginError);
                    }
                }

                // 3. Initialize Profile
                await createProfile(inviteCode);
                showToast("注册成功！欢迎来到 Adam Tarot。", "success");
                let uid: string | undefined;
                try {
                    const { data: { user: u } } = await supabase.auth.getUser();
                    uid = u?.id;
                } catch {}
                onAuthSuccess?.('register', uid);
                onClose();
            }
        } catch (e: any) {
            if (import.meta.env.DEV) console.error("Auth Error:", e);
            setError(toFriendlyAuthError(e, isLogin ? 'login' : 'register'));
        } finally {
            setLoading(false);
        }
    };

    const passwordMismatch = !isLogin && confirmPassword.length > 0 && password !== confirmPassword;
    const usernameTaken = !isLogin && usernameAvailable === false;
    const usernameInvalid = !isLogin && username.length > 0 && !isValidUsername(username);
    const disableSubmit = loading || passwordMismatch || usernameTaken || usernameCheckLoading;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4">
            <div className="w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col relative border border-white/10 bg-gradient-to-br from-slate-950/85 via-indigo-950/60 to-purple-950/70 backdrop-blur-xl">
                <button 
                    onClick={onClose}
                    className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition-colors z-10"
                >
                    ✕
                </button>

                {/* Header Graphic */}
                <div className="h-36 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-900/90 via-indigo-900/80 to-slate-950/90" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,0.25),transparent_40%),radial-gradient(circle_at_80%_20%,rgba(168,85,247,0.25),transparent_45%),radial-gradient(circle_at_40%_90%,rgba(99,102,241,0.18),transparent_50%)]" />
                    <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.4)_1px,transparent_0)] bg-[length:14px_14px]" />
                    <div className="text-center relative z-10">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white/10 border border-white/15 shadow-[0_0_45px_rgba(168,85,247,0.25)]">
                            <Sparkles className="w-6 h-6 text-white" />
                        </div>
                        <h2 className="mt-3 text-white font-serif font-bold text-xl tracking-[0.18em]">ADAM TAROT</h2>
                        <p className="mt-1 text-[11px] text-white/75 tracking-wider">Mystic Portal</p>
                    </div>
                </div>

                <div className="p-7">
                    {/* Tabs */}
                    <div className="flex bg-white/10 p-1 rounded-2xl mb-6 border border-white/10">
                        <button 
                            onClick={() => { setIsLogin(true); setError(null); }}
                            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${isLogin ? 'bg-white/90 text-slate-950 shadow-sm' : 'text-white/70 hover:text-white'}`}
                        >
                            登录
                        </button>
                        <button 
                            onClick={() => { setIsLogin(false); setError(null); }}
                            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${!isLogin ? 'bg-white/90 text-slate-950 shadow-sm' : 'text-white/70 hover:text-white'}`}
                        >
                            注册
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!isLogin && (
                            <div>
                                <label className="block text-xs font-bold text-white/70 mb-1 ml-1">用户名 (Username)</label>
                                <input 
                                    type="text" 
                                    value={username} 
                                    onChange={(e) => setUsername(e.target.value)} 
                                    className="w-full px-4 py-3 rounded-2xl border border-white/10 focus:ring-2 focus:ring-purple-400/60 outline-none transition-all bg-white/5 text-white placeholder:text-white/35 focus:bg-white/10"
                                    placeholder="仅支持英文/数字（例如: adam123）"
                                />
                                {usernameInvalid && (
                                    <div className="mt-2 text-[11px] text-red-300/90 ml-1">用户名仅支持英文和数字，请勿输入中文或特殊符号</div>
                                )}
                                {!usernameInvalid && !usernameTaken && usernameCheckLoading && (
                                    <div className="mt-2 text-[11px] text-white/60 ml-1">正在检查用户名...</div>
                                )}
                                {!usernameInvalid && usernameTaken && (
                                    <div className="mt-2 text-[11px] text-red-300/90 ml-1">该用户名已被占用，请更换</div>
                                )}
                                {!usernameInvalid && !usernameTaken && usernameAvailable === true && (
                                    <div className="mt-2 text-[11px] text-emerald-200/90 ml-1">用户名可用</div>
                                )}
                                {!usernameInvalid && !usernameTaken && usernameCheckError && (
                                    <div className="mt-2 text-[11px] text-red-300/90 ml-1">{usernameCheckError}</div>
                                )}
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-bold text-white/70 mb-1 ml-1">{isLogin ? '账号 / 邮箱' : '邮箱 (选填)'}</label>
                            <input 
                                type="text" 
                                value={isLogin ? loginIdentifier : registerEmail} 
                                onChange={(e) => (isLogin ? setLoginIdentifier(e.target.value) : setRegisterEmail(e.target.value))} 
                                className="w-full px-4 py-3 rounded-2xl border border-white/10 focus:ring-2 focus:ring-purple-400/60 outline-none transition-all bg-white/5 text-white placeholder:text-white/35 focus:bg-white/10"
                                placeholder={isLogin ? "输入用户名或邮箱" : "user@example.com (留空则自动生成)"}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-white/70 mb-1 ml-1">密码</label>
                            <div className="relative">
                                <input 
                                    type={showPassword ? 'text' : 'password'} 
                                    value={password} 
                                    onChange={(e) => setPassword(e.target.value)} 
                                    className="w-full px-4 py-3 pr-12 rounded-2xl border border-white/10 focus:ring-2 focus:ring-purple-400/60 outline-none transition-all bg-white/5 text-white placeholder:text-white/35 focus:bg-white/10"
                                    placeholder="******"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition-colors"
                                    aria-label={showPassword ? '隐藏密码' : '显示密码'}
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {!isLogin && (
                            <div>
                                <label className="block text-xs font-bold text-white/70 mb-1 ml-1">确认密码</label>
                                <div className="relative">
                                    <input 
                                        type={showConfirmPassword ? 'text' : 'password'} 
                                        value={confirmPassword} 
                                        onChange={(e) => setConfirmPassword(e.target.value)} 
                                        className={`w-full px-4 py-3 pr-12 rounded-2xl border focus:ring-2 outline-none transition-all bg-white/5 text-white placeholder:text-white/35 focus:bg-white/10 ${passwordMismatch ? 'border-red-400/60 focus:ring-red-400/50' : 'border-white/10 focus:ring-purple-400/60'}`}
                                        placeholder="******"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword((v) => !v)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition-colors"
                                        aria-label={showConfirmPassword ? '隐藏确认密码' : '显示确认密码'}
                                    >
                                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                {passwordMismatch && (
                                    <div className="mt-2 text-[11px] text-red-300/90 ml-1">两次输入的密码不一致</div>
                                )}
                            </div>
                        )}

                        {!isLogin && (
                            <div>
                                <label className="block text-xs font-bold text-white/70 mb-1 ml-1">邀请码 (选填)</label>
                                <input 
                                    type="text" 
                                    value={inviteCode} 
                                    onChange={(e) => setInviteCode(e.target.value)} 
                                    className="w-full px-4 py-3 rounded-2xl border border-white/10 focus:ring-2 focus:ring-purple-400/60 outline-none transition-all bg-white/5 text-white placeholder:text-white/35 focus:bg-white/10 uppercase"
                                    placeholder="如有邀请码请填写"
                                />
                            </div>
                        )}

                        {error && (
                            <div className="bg-red-500/10 text-red-200 text-xs p-3 rounded-2xl border border-red-400/20 text-center">
                                {error}
                            </div>
                        )}

                        <button 
                            type="submit" 
                            disabled={disableSubmit}
                            className="w-full py-3 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-indigo-500 text-white rounded-2xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <span>{isLogin ? '立即登录' : '创建账号'}</span>
                            )}
                        </button>
                    </form>
                    
                    <div className="mt-6">
                        <div className="text-center text-xs text-white/70">
                            {isLogin ? (
                                <button
                                    type="button"
                                    onClick={() => { setIsLogin(false); setError(null); }}
                                    className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                                >
                                    <span className="font-semibold text-white">还没有账号？</span>
                                    <span className="text-purple-200 font-bold underline underline-offset-4">点击切换到注册</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => { setIsLogin(true); setError(null); }}
                                    className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                                >
                                    <span className="font-semibold text-white">已有账号？</span>
                                    <span className="text-purple-200 font-bold underline underline-offset-4">点击切换到登录</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthModal;