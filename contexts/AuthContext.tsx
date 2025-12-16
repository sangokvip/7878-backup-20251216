import React, { createContext, useContext, useState, useEffect } from 'react';

// Define loose types to satisfy TS without importing from library to avoid version mismatch errors
type Session = any;
type User = any;

interface Profile {
  id: string;
  username: string;
  credits: number;
  role: string;
  membership_tier: string;
  avatar: string;
}

interface SystemConfig {
  maintenance_mode: boolean;
  maintenance_message: string;
  maintenance_end_time: string;
  regular_credits: number;
  invite_credits?: number;
  daily_checkin_credits?: number;
  cashback_percentage?: number;
  cost_config: any;
  recharge_config?: any;
  public_content?: any;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  systemConfig: SystemConfig | null;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  createProfile: (inviteCode?: string) => Promise<void>;
  profileError: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Lazy-load Supabase to avoid pulling @supabase/supabase-js into the initial bundle.
let supabaseClientPromise: Promise<any> | null = null;
const getSupabaseClient = async () => {
  if (!supabaseClientPromise) {
    supabaseClientPromise = import('../lib/supabase').then((m) => m.supabase);
  }
  return supabaseClientPromise;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [systemConfig, setSystemConfig] = useState<SystemConfig | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const toFriendlyProfileError = (raw: any) => {
      const msg = (raw?.message || raw?.error_description || raw?.error || '').toString();
      const lower = msg.toLowerCase();
      const code = (raw?.code || '').toString();

      if (lower.includes('load failed') || lower.includes('failed to fetch') || lower.includes('networkerror')) {
          return '网络连接异常，账户数据同步失败，请检查网络后重试';
      }

      if (code === '42501') {
          return '权限不足，无法读取账户数据，请联系管理员';
      }

      if (code === '42P01') {
          return '系统数据表未初始化，请联系管理员';
      }

      if (lower.includes('jwt') || lower.includes('token')) {
          return '登录状态已过期，请重新登录';
      }

      return '账户数据同步失败，请稍后重试';
  };

  // Helper: Client-side direct DB creation fallback (Robust Upsert)
  // This saves the user if the backend registration hook failed or timed out
  const clientSideCreateProfile = async (userId: string, email?: string) => {
      console.log("Attempting client-side profile creation/recovery...");
      try {
          const supabase = await getSupabaseClient();
          const { data: existingRows, error: existingError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', userId)
              .order('created_at', { ascending: false })
              .limit(1);

          if (existingError) {
              console.error("Client-side pre-check failed:", existingError);
              throw existingError;
          }

          if (existingRows && existingRows.length > 0) {
              setProfile(existingRows[0] as any);
              setProfileError(null);
              return;
          }

          const insertData = {
              id: userId,
              username: email ? email.split('@')[0] : 'User',
              credits: 5,
              membership_tier: 'free',
              avatar: '🔮'
          };
          const { data, error } = await supabase.from('profiles').insert(insertData).select().single();
          
          if (error) {
              console.error("Client-side create failed details:", error);
              throw error;
          }
          if (data) {
              console.log("Profile recovered successfully.");
              setProfile(data);
              setProfileError(null);
          }
      } catch (err: any) {
          console.error("Client-side create failed:", err);
          // Don't show specific SQL errors to user, just a general guide
          setProfileError("无法初始化用户数据。请确保已在 Supabase 的 SQL 编辑器中运行了建表语句。");
      }
  };

  // ROBUST PROFILE FETCHING: Two-Layer Strategy
  const fetchProfile = async (userId: string) => {
    setProfileError(null);
    let apiSuccess = false;

    // Layer 1: Try API (Server-Side) first for security/consistency
    try {
        const supabase = await getSupabaseClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("未检测到有效的登录状态");

        const response = await fetch('/api/tarot', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({ mode: 'get_profile' })
        });

        if (response.ok) {
            const data = await response.json();
            if (data.profile) {
                setProfile(data.profile);
                apiSuccess = true;
                return;
            } else {
                console.warn("API returned success but no profile data (Table might be empty).");
            }
        } else {
            console.warn(`API Profile Fetch Failed (${response.status}).`);
        }
    } catch (e) {
        console.warn("API Profile Fetch Exception:", e);
    }

    // Layer 2: Client SDK (Direct DB Access) Fallback
    // If API fails (e.g., Vercel timeout), try connecting directly to Supabase from browser
    if (!apiSuccess) {
        try {
            const supabase = await getSupabaseClient();
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) {
                // PGRST116: JSON object requested, multiple (or no) rows returned => Profile missing
                if (error.code === 'PGRST116') {
                    const { data: rows, error: rowsErr } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', userId)
                        .order('created_at', { ascending: false })
                        .limit(1);

                    if (!rowsErr && rows && rows.length > 0) {
                        setProfile(rows[0] as any);
                        setProfileError(null);
                        return;
                    }

                    console.log("Profile not found in DB, attempting auto-creation...");
                    const { data: { user } } = await supabase.auth.getUser();
                    if (user) {
                        await clientSideCreateProfile(userId, user.email);
                    }
                    return;
                }
                // Permission denied (RLS issue)
                if (error.code === '42501') {
                     throw new Error("权限不足。请检查 Supabase 的 RLS 权限策略设置。");
                }
                // Relation does not exist (Table missing)
                if (error.code === '42P01') {
                     throw new Error("数据库表缺失。请在 Supabase 的 SQL 编辑器中运行建表语句。");
                }
                throw error;
            }

            if (data) {
                setProfile(data);
            }
        } catch (clientErr: any) {
            console.error("Critical: Client SDK Profile Fetch Failed:", clientErr);
            setProfileError(toFriendlyProfileError(clientErr));
        }
    }
  };

  useEffect(() => {
    let mounted = true;
    let unsubscribe = () => {};
    let idleIds: any[] = [];
    let authInitStarted = false;

    const scheduleIdle = (fn: () => void, timeoutMs: number) => {
      const w: any = window;
      if (typeof w.requestIdleCallback === 'function') {
        return w.requestIdleCallback(fn, { timeout: timeoutMs });
      }
      return window.setTimeout(fn, timeoutMs);
    };

    const cancelIdle = (id: any) => {
      const w: any = window;
      if (typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(id);
      } else {
        clearTimeout(id);
      }
    };

    const loadSystemConfigFromCache = () => {
        try {
            const cacheKey = 'system_config_cache_v1';
            const raw = localStorage.getItem(cacheKey);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            const ts = parsed?.ts;
            const value = parsed?.value;
            const ttlMs = 10 * 60 * 1000;
            if (typeof ts === 'number' && value && Date.now() - ts < ttlMs) {
                setSystemConfig(value);
            }
        } catch (e) {
            // ignore cache read errors
        }
    };

    const refreshSystemConfig = async () => {
        try {
            const res = await fetch('/api/tarot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode: 'get_system_config' })
            });
            const data = await res.json();
            if (!mounted) return;
            if (data?.config) {
                setSystemConfig(data.config);
                try {
                    localStorage.setItem('system_config_cache_v1', JSON.stringify({ ts: Date.now(), value: data.config }));
                } catch (e) {
                    // ignore cache write errors
                }
            }
        } catch (e) {
            // ignore
        }
    };

    const initAuth = async () => {
        try {
            const supabase = await getSupabaseClient();

            const { data: { session } } = await supabase.auth.getSession();
            if (!mounted) return;
            setSession(session);
            setUser(session?.user ?? null);
            if (session?.user) {
                fetchProfile(session.user.id);
            }
            setLoading(false);

            const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: any, nextSession: any) => {
                setSession(nextSession);
                setUser(nextSession?.user ?? null);
                if (nextSession?.user) {
                    fetchProfile(nextSession.user.id);
                } else {
                    setProfile(null);
                }
                setLoading(false);
            });
            unsubscribe = () => subscription.unsubscribe();
        } catch (e) {
            if (!mounted) return;
            setLoading(false);
        }
    };

    loadSystemConfigFromCache();
    idleIds.push(scheduleIdle(refreshSystemConfig, 1200));
 
    const startAuthInit = () => {
        if (authInitStarted) return;
        authInitStarted = true;
        initAuth();
    };
 
    const interactionEvents: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart'];
    interactionEvents.forEach((evt) => window.addEventListener(evt, startAuthInit, { passive: true, capture: true } as any));
 
    idleIds.push(scheduleIdle(startAuthInit, 2000));

    return () => {
        mounted = false;
        unsubscribe();
        idleIds.forEach(cancelIdle);
        interactionEvents.forEach((evt) => window.removeEventListener(evt, startAuthInit, { capture: true } as any));
    };
  }, []);

  const signOut = async () => {
    const supabase = await getSupabaseClient();
    await supabase.auth.signOut();
    setProfile(null);
    setUser(null);
    setSession(null);
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
      if (!user) return;
      const supabase = await getSupabaseClient();
      const safeUpdates: any = { ...updates };
      delete safeUpdates.id;
      delete safeUpdates.role;
      delete safeUpdates.credits;
      const { error } = await supabase.from('profiles').update(safeUpdates).eq('id', user.id);
      if (error) throw error;
      await refreshProfile();
  };

  const createProfile = async (inviteCode?: string) => {
      if (!user) return;
      await clientSideCreateProfile(user.id, user.email);

      const rawInvite = String(inviteCode || '').trim();
      if (rawInvite) {
          try {
              const supabase = await getSupabaseClient();
              const { data: { session } } = await supabase.auth.getSession();
              if (session?.access_token) {
                  await fetch('/api/tarot', {
                      method: 'POST',
                      headers: {
                          'Content-Type': 'application/json',
                          'Authorization': `Bearer ${session.access_token}`
                      },
                      body: JSON.stringify({ mode: 'bind_invite_code', invite_code: rawInvite })
                  });
              }
          } catch (e) {
          }
      }

      await refreshProfile();
  };

  return (
    <AuthContext.Provider value={{ 
        session, user, profile, loading, systemConfig, 
        signOut, refreshProfile, updateProfile, createProfile, profileError 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};