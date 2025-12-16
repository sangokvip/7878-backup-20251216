import React, { useState, Suspense, lazy, useEffect, useRef } from 'react';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Home from './components/Home';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './components/ui/ToastContext';
import ErrorBoundary from './components/ui/ErrorBoundary';
import AuthModal from './components/AuthModal';
import MagicLoader from './components/ui/MagicLoader';

// --- Robust Lazy Load Helper ---
// Automatically reloads the page if a chunk fails to load (likely due to a new deployment)
const isChunkLoadError = (error: any) => {
  const msg = typeof error === 'string' ? error : String(error?.message || error || '');
  const name = typeof error === 'object' && error ? String((error as any).name || '') : '';
  return (
    name === 'ChunkLoadError' ||
    msg.includes('dynamically imported module') ||
    msg.includes('Loading chunk') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('not a valid JavaScript MIME type') ||
    msg.includes('JavaScript MIME type')
  );
};

const reloadOnce = () => {
  const storageKey = 'app_reload_lock';
  const now = Date.now();
  const lastReload = parseInt(sessionStorage.getItem(storageKey) || '0');
  if (now - lastReload > 10000) {
    sessionStorage.setItem(storageKey, now.toString());
    window.location.reload();
    return true;
  }
  return false;
};

const lazyRetry = (importFn: () => Promise<any>) => {
  return lazy(async () => {
    try {
      return await importFn();
    } catch (error: any) {
      if (isChunkLoadError(error) && reloadOnce()) {
        return new Promise(() => {});
      }
      throw error;
    }
  });
};

const TabStructure = lazyRetry(() => import('./components/TabStructure'));
const TabSimulation = lazyRetry(() => import('./components/TabSimulation'));
const TabCardSpirit = lazyRetry(() => import('./components/TabCardSpirit'));
const TabMysticWest = lazyRetry(() => import('./components/TabMysticWest'));
const UserDashboard = lazyRetry(() => import('./components/UserDashboard'));
const About = lazyRetry(() => import('./components/About'));
const DebugPage = lazyRetry(() => import('./components/DebugPage')); // Added DebugPage
const AlipayReturn = lazyRetry(() => import('./components/pay/AlipayReturn'));

type Tab = 'home' | 'structure' | 'simulation' | 'mystic' | 'spirit' | 'user' | 'about' | 'debug';

// KeepAlive Wrapper Component
// Renders the component if it's active OR if it has been visited before (cached).
// Uses CSS to hide inactive components instead of unmounting them.
const KeepAliveTab: React.FC<{
  activeTab: string;
  targetTab: string;
  component: React.LazyExoticComponent<any> | React.FC<any>;
  componentProps?: any;
  forceMount?: boolean; // If true, mounts immediately (not used here but good for pre-loading)
}> = ({ activeTab, targetTab, component: Component, componentProps = {} }) => {
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (activeTab === targetTab && !hasLoaded) {
      setHasLoaded(true);
    }
  }, [activeTab, targetTab, hasLoaded]);

  // If never visited and not currently active, don't render anything (Lazy Load logic preserved)
  if (!hasLoaded && activeTab !== targetTab) return null;

  const isActive = activeTab === targetTab;

  return (
    <div 
      style={{ display: isActive ? 'block' : 'none' }} 
      className="animate-fade-in w-full"
    >
      <ErrorBoundary>
        <Component {...componentProps} isActive={isActive} />
      </ErrorBoundary>
    </div>
  );
};

const AppContent: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const getTabFromPathname = (pathname: string): Tab => {
    const seg = pathname.split('/').filter(Boolean)[0] || '';
    const validTabs: Tab[] = ['home', 'structure', 'simulation', 'mystic', 'spirit', 'user', 'about', 'debug'];
    if (!seg) return 'home';
    if (validTabs.includes(seg as Tab)) return seg as Tab;
    return 'home';
  };

  const getSubtabFromPathname = (pathname: string): string | null => {
    const parts = pathname.split('/').filter(Boolean);
    return parts[1] || null;
  };

  const activeTab = getTabFromPathname(location.pathname);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [initialInviteCode, setInitialInviteCode] = useState('');
  const { user, profile, loading, systemConfig, signOut } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const userMenuCloseTimerRef = useRef<number | null>(null);
  const authJustSucceededRef = useRef(false);
  const hamburgerBtnRef = useRef<HTMLButtonElement | null>(null);
  const [hamburgerSpotlightOpen, setHamburgerSpotlightOpen] = useState(false);
  const [hamburgerSpotlightRect, setHamburgerSpotlightRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [hamburgerSpotlightStorageKey, setHamburgerSpotlightStorageKey] = useState<string | null>(null);

  useEffect(() => {
      const onMessage = (e: MessageEvent) => {
          if (e.origin !== window.location.origin) return;
          const data: any = (e as any)?.data;
          if (!data || typeof data !== 'object') return;
          if (data.type !== 'ALIPAY_RETURN') return;
          try {
              sessionStorage.setItem('alipay_return_pending_v1', JSON.stringify({ ...data, received_at: Date.now() }));
          } catch {
          }
          const target = '/user/recharge';
          if (location.pathname !== target) {
              navigate(target);
          }
      };
      window.addEventListener('message', onMessage);
      return () => window.removeEventListener('message', onMessage);
  }, [navigate, location.pathname]);

  useEffect(() => {
      const onUnhandledRejection = (e: PromiseRejectionEvent) => {
          if (isChunkLoadError((e as any)?.reason)) {
              reloadOnce();
          }
      };

      const onError = (e: ErrorEvent) => {
          if (isChunkLoadError((e as any)?.error || (e as any)?.message)) {
              reloadOnce();
          }
      };

      window.addEventListener('unhandledrejection', onUnhandledRejection);
      window.addEventListener('error', onError);
      return () => {
          window.removeEventListener('unhandledrejection', onUnhandledRejection);
          window.removeEventListener('error', onError);
      };
  }, []);

  const parseAvatar = (avatarRaw?: string): { emoji: string; url: string } => {
      if (!avatarRaw) return { emoji: '', url: '' };
      const raw = String(avatarRaw);
      if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
          return { emoji: '', url: raw };
      }
      try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
              const emoji = typeof (parsed as any).emoji === 'string' ? (parsed as any).emoji : '';
              const url = typeof (parsed as any).url === 'string' ? (parsed as any).url : '';
              return { emoji, url };
          }
      } catch (e) {}
      return { emoji: raw, url: '' };
  };

  const isTouchLike = () => {
      try {
          return window.matchMedia('(hover: none), (pointer: coarse)').matches;
      } catch {
          return false;
      }
  };

  const isMobileLike = () => {
      try {
          return window.matchMedia('(max-width: 767px)').matches || isTouchLike();
      } catch {
          return isTouchLike();
      }
  };

  const closeHamburgerSpotlight = () => {
      if (hamburgerSpotlightStorageKey) {
          try {
              localStorage.setItem(hamburgerSpotlightStorageKey, '1');
          } catch {}
      }
      setHamburgerSpotlightOpen(false);
      setHamburgerSpotlightRect(null);
      setHamburgerSpotlightStorageKey(null);
  };

  const clearUserMenuCloseTimer = () => {
      if (userMenuCloseTimerRef.current !== null) {
          window.clearTimeout(userMenuCloseTimerRef.current);
          userMenuCloseTimerRef.current = null;
      }
  };

  const openUserMenu = () => {
      clearUserMenuCloseTimer();
      setUserMenuOpen(true);
  };

  const scheduleCloseUserMenu = () => {
      clearUserMenuCloseTimer();
      userMenuCloseTimerRef.current = window.setTimeout(() => {
          setUserMenuOpen(false);
      }, 260);
  };

  const handleUserMenuMouseEnter = () => {
      if (isTouchLike()) return;
      openUserMenu();
  };

  const handleUserMenuMouseLeave = (e: React.MouseEvent) => {
      if (isTouchLike()) return;
      const el = userMenuRef.current;
      const next = e.relatedTarget as Node | null;
      if (el && next && el.contains(next)) return;
      scheduleCloseUserMenu();
  };

  useEffect(() => {
      return () => {
          clearUserMenuCloseTimer();
      };
  }, []);

  useEffect(() => {
      if (!userMenuOpen) return;
      const onDocPointerDown = (e: any) => {
          const el = userMenuRef.current;
          if (!el) return;
          if (el.contains(e.target)) return;
          setUserMenuOpen(false);
      };
      document.addEventListener('pointerdown', onDocPointerDown, { capture: true });
      return () => document.removeEventListener('pointerdown', onDocPointerDown, { capture: true } as any);
  }, [userMenuOpen]);

  useEffect(() => {
      if (!hamburgerSpotlightOpen) return;
      const update = () => {
          const el = hamburgerBtnRef.current;
          if (!el) return;
          const r = el.getBoundingClientRect();
          setHamburgerSpotlightRect({ left: r.left, top: r.top, width: r.width, height: r.height });
      };
      update();
      window.addEventListener('resize', update);
      window.addEventListener('scroll', update, true);
      return () => {
          window.removeEventListener('resize', update);
          window.removeEventListener('scroll', update, true as any);
      };
  }, [hamburgerSpotlightOpen]);

  // Handle Invite Code
  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const legacyTab = params.get('tab');
    const legacySubtab = params.get('subtab');
    if (legacyTab) {
      const map: Record<string, string> = {
        home: '/',
        structure: '/structure',
        simulation: '/simulation',
        mystic: '/mystic',
        spirit: '/spirit',
        user: '/user',
        about: '/about',
        debug: '/debug'
      };

      let nextPath = map[legacyTab] || '/';
      if (legacyTab === 'user' && legacySubtab) {
        nextPath = `/user/${encodeURIComponent(legacySubtab)}`;
      }
      if (legacyTab === 'structure' && legacySubtab) {
        nextPath = `/structure/${encodeURIComponent(legacySubtab)}`;
      }
      params.delete('tab');

      params.delete('subtab');

      const search = params.toString();
      navigate({ pathname: nextPath, search: search ? `?${search}` : '' }, { replace: true });
      return;
    }

    const legacySubtabOnly = params.get('subtab');
    if (legacySubtabOnly) {
      const seg = location.pathname.split('/').filter(Boolean)[0] || '';
      if (seg === 'user') {
        params.delete('subtab');
        const search = params.toString();
        navigate({ pathname: `/user/${encodeURIComponent(legacySubtabOnly)}`, search: search ? `?${search}` : '' }, { replace: true });
        return;
      }
      if (seg === 'structure') {
        params.delete('subtab');
        const search = params.toString();
        navigate({ pathname: `/structure/${encodeURIComponent(legacySubtabOnly)}`, search: search ? `?${search}` : '' }, { replace: true });
        return;
      }
    }

    const invite = params.get('invite');
    if (invite) {
      setInitialInviteCode(invite);
      setAuthModalOpen(true);
      params.delete('invite');
      const search = params.toString();
      navigate({ pathname: location.pathname, search: search ? `?${search}` : '' }, { replace: true });
    }
  }, [location.pathname, location.search, navigate]);

  // Don't block first paint on auth initialization.

  const navItems = [
    { id: 'home', label: '首页', icon: '🏠' },
    { id: 'structure', label: '系统架构', icon: '🏛' },
    { id: 'simulation', label: '全牌实战', icon: '✨' },
    { id: 'spirit', label: '专属牌灵', icon: '🎨' },
    { id: 'mystic', label: '神秘西玄', icon: '🧿' },
    { id: 'about', label: '关于', icon: 'ℹ️' },
  ] as const;

  type NavItemId = (typeof navItems)[number]['id'];

  const navItemStyles: Record<NavItemId, { desktopActive: string; desktopInactive: string; mobileActive: string; mobileInactive: string }> = {
    home: {
      desktopActive: 'bg-gradient-to-r from-emerald-900 to-teal-800 text-white shadow-md',
      desktopInactive: 'text-stone-400 hover:text-white hover:bg-emerald-500/10',
      mobileActive: 'bg-emerald-900/40 text-emerald-200 border border-emerald-500/30',
      mobileInactive: 'text-stone-400 hover:bg-emerald-500/10',
    },
    structure: {
      desktopActive: 'bg-gradient-to-r from-indigo-950 to-purple-800 text-white shadow-md',
      desktopInactive: 'text-stone-400 hover:text-white hover:bg-indigo-500/10',
      mobileActive: 'bg-indigo-950/40 text-indigo-200 border border-indigo-500/30',
      mobileInactive: 'text-stone-400 hover:bg-indigo-500/10',
    },
    simulation: {
      desktopActive: 'bg-gradient-to-r from-amber-800 to-orange-700 text-white shadow-md',
      desktopInactive: 'text-stone-400 hover:text-white hover:bg-amber-500/10',
      mobileActive: 'bg-amber-900/35 text-amber-200 border border-amber-500/30',
      mobileInactive: 'text-stone-400 hover:bg-amber-500/10',
    },
    spirit: {
      desktopActive: 'bg-gradient-to-r from-fuchsia-950 to-rose-800 text-white shadow-md',
      desktopInactive: 'text-stone-400 hover:text-white hover:bg-rose-500/10',
      mobileActive: 'bg-rose-950/40 text-rose-200 border border-rose-500/30',
      mobileInactive: 'text-stone-400 hover:bg-rose-500/10',
    },
    mystic: {
      desktopActive: 'bg-gradient-to-r from-cyan-950 to-sky-800 text-white shadow-md',
      desktopInactive: 'text-stone-400 hover:text-white hover:bg-cyan-500/10',
      mobileActive: 'bg-cyan-950/40 text-cyan-200 border border-cyan-500/30',
      mobileInactive: 'text-stone-400 hover:bg-cyan-500/10',
    },
    about: {
      desktopActive: 'bg-gradient-to-r from-slate-800 to-stone-700 text-white shadow-md',
      desktopInactive: 'text-stone-400 hover:text-white hover:bg-slate-500/10',
      mobileActive: 'bg-slate-800/45 text-slate-200 border border-slate-500/30',
      mobileInactive: 'text-stone-400 hover:bg-slate-500/10',
    },
  };

  const formatDate = (dateStr?: string) => {
      if (!dateStr) return '未知';
      const d = new Date(dateStr);
      return `${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}时${d.getMinutes()}分`;
  };

  const navigateByTab = (tab: any) => {
      const id = String(tab);
      if (id === 'elements') {
          navigate('/structure/elements');
          return;
      }
      const map: Record<string, string> = {
          home: '/',
          structure: '/structure',
          simulation: '/simulation',
          spirit: '/spirit',
          mystic: '/mystic',
          about: '/about',
          user: '/user',
          debug: '/debug'
      };
      navigate(map[id] || '/');
  };

  const handleAuthSuccess = (scene: 'login' | 'register', userId?: string) => {
      authJustSucceededRef.current = true;
      navigate('/user');
      setMobileMenuOpen(false);
      setUserMenuOpen(false);

      if (scene === 'register' && isMobileLike()) {
          const stableUserId = userId || user?.id;
          const key = stableUserId ? `hamburger_spotlight_shown_v1:${stableUserId}` : 'hamburger_spotlight_shown_v1';
          let alreadyShown = false;
          try {
              alreadyShown = localStorage.getItem(key) === '1';
          } catch {
              alreadyShown = false;
          }
          if (!alreadyShown) {
              setHamburgerSpotlightStorageKey(key);
              setHamburgerSpotlightOpen(true);
          }
      }
  };

  return (
    <div className="font-sans antialiased flex flex-col min-h-screen text-stone-900 bg-[#fafaf9]">
      <Helmet>
        <title>ADAM TAROT | 塔罗占卜实战解牌技巧 | 互动指南</title>
        <meta name="description" content="融合古老的塔罗智慧与现代科技。不仅仅是占卜，更是探索潜意识、理解宇宙法则的系统性指南。" />
      </Helmet>
      
      {systemConfig?.maintenance_mode && (
        <div className="bg-yellow-500 text-stone-900 px-4 py-2 text-center text-sm font-bold border-b border-yellow-600 sticky top-0 z-[100] animate-slide-in-top">
          {systemConfig.maintenance_message || `⚠️ 网站维护中：各项功能不稳定，预计维护结束时间: ${formatDate(systemConfig.maintenance_end_time)}`}
        </div>
      )}

      <header className="sticky top-0 z-50 bg-[#1c1917]/95 backdrop-blur-md border-b border-white/10 shadow-lg text-white" style={systemConfig?.maintenance_mode ? {top: 'auto'} : {}}>
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-20 flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => navigate('/')}
          >
            <div className="relative w-10 h-10 md:w-12 md:h-12 flex items-center justify-center bg-gradient-to-br from-purple-900 to-stone-800 rounded-lg border border-yellow-600/50 shadow-[0_0_15px_rgba(202,138,4,0.2)] group-hover:shadow-[0_0_20px_rgba(202,138,4,0.4)] transition-all">
              <span className="text-2xl transform group-hover:rotate-180 transition-transform duration-700">☸</span>
            </div>
            <div>
              <h1 className="font-serif text-xl md:text-2xl font-bold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-yellow-200 to-yellow-500">
                ADAM TAROT
              </h1>
              <p className="text-[10px] md:text-xs text-stone-400 uppercase tracking-[0.2em] hidden sm:block">
                Interactive Guide
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 bg-stone-800/50 p-1 rounded-full border border-white/5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigateByTab(item.id)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 flex items-center gap-2
                  ${activeTab === item.id 
                    ? navItemStyles[item.id].desktopActive
                    : navItemStyles[item.id].desktopInactive
                  }`}
              >
                <span>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
                <div
                    ref={userMenuRef}
                    className="relative"
                    onMouseEnter={handleUserMenuMouseEnter}
                    onMouseLeave={handleUserMenuMouseLeave}
                >
                    <button
                        onClick={() => {
                            if (isTouchLike()) {
                                setUserMenuOpen((v) => !v);
                            } else {
                                openUserMenu();
                            }
                        }}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all
                            ${activeTab === 'user'
                                ? 'bg-purple-900 border-purple-500 text-white'
                                : 'bg-white/5 border-white/10 hover:bg-white/10 text-stone-300'}`}
                    >
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center text-xs font-bold text-white overflow-hidden">
                            {(() => {
                                const { emoji, url } = parseAvatar(profile?.avatar);
                                if (url) {
                                    return <img src={url} alt="avatar" className="w-full h-full object-cover" />;
                                }
                                if (emoji) {
                                    return <span className="text-sm leading-none">{emoji}</span>;
                                }
                                return <span>{profile?.username?.[0]?.toUpperCase() || 'U'}</span>;
                            })()}
                        </div>
                        <span className="text-xs font-bold">
                            {profile?.credits !== undefined ? profile.credits : '...'} Pts
                        </span>
                        <span className="text-xs opacity-80">▾</span>
                    </button>

                    {userMenuOpen && (
                        <div
                            className="absolute right-0 mt-3 w-64 max-w-[85vw] rounded-2xl border border-white/10 bg-gradient-to-b from-stone-900/95 to-black/95 shadow-[0_25px_60px_rgba(0,0,0,0.55)] ring-1 ring-white/10 backdrop-blur-xl overflow-hidden z-50 origin-top-right animate-fade-in before:content-[''] before:absolute before:-top-2 before:right-6 before:w-3 before:h-3 before:rotate-45 before:bg-stone-900/95 before:border-l before:border-t before:border-white/10"
                            onMouseEnter={handleUserMenuMouseEnter}
                            onMouseLeave={handleUserMenuMouseLeave}
                        >
                            <div className="px-4 py-3 border-b border-white/10">
                                <div className="text-sm font-bold text-white truncate">{profile?.username || 'User'}</div>
                                <div className="text-xs text-stone-400 truncate">{profile?.membership_tier === 'vip' ? 'VIP' : 'Free'}</div>
                            </div>
                            <div className="p-2">
                                <button
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white/10 focus-visible:bg-white/10 outline-none text-stone-100 text-sm font-semibold transition-colors flex items-center gap-2"
                                    onClick={() => {
                                        navigate('/user');
                                        setUserMenuOpen(false);
                                    }}
                                >
                                    <span className="text-base">👤</span>
                                    进入个人中心
                                </button>
                                <div className="my-1 h-px bg-white/10"></div>
                                <button
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-red-500/10 focus-visible:bg-red-500/10 outline-none text-red-200 text-sm font-semibold transition-colors flex items-center gap-2"
                                    onClick={async () => {
                                        setUserMenuOpen(false);
                                        await signOut();
                                        navigate('/');
                                    }}
                                >
                                    <span className="text-base">🚪</span>
                                    退出账号
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <button 
                    onClick={() => setAuthModalOpen(true)}
                    className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-bold transition-all border border-white/20"
                >
                    登录
                </button>
            )}

            <button 
              className="md:hidden text-stone-300 hover:text-white p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              ref={hamburgerBtnRef}
            >
              <span className="text-2xl">☰</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#1c1917] animate-fade-in">
            <div className="flex flex-col p-4 gap-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    navigateByTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-4 py-3 rounded-lg text-left text-sm font-semibold transition-all flex items-center gap-3
                    ${activeTab === item.id 
                      ? navItemStyles[item.id].mobileActive
                      : navItemStyles[item.id].mobileInactive
                    }`}
                >
                   <span>{item.icon}</span>
                   {item.label}
                </button>
              ))}
              <button
                  onClick={() => {
                    navigate('/user');
                    setMobileMenuOpen(false);
                  }}
                  className={`px-4 py-3 rounded-lg text-left text-sm font-semibold transition-all flex items-center gap-3
                    ${activeTab === 'user' 
                      ? 'bg-purple-900/50 text-yellow-500 border border-purple-500/30' 
                      : 'text-stone-400 hover:bg-white/5'
                    }`}
                >
                   <span>👤</span>
                   {user ? '个人中心 / 充值' : '登录 / 注册'}
                </button>
            </div>
          </div>
        )}
      </header>

      {hamburgerSpotlightOpen && hamburgerSpotlightRect && (
          <div className="fixed inset-0 z-[200]">
              <button
                  className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                  onClick={closeHamburgerSpotlight}
                  aria-label="关闭引导"
              />
              {(() => {
                  const cx = hamburgerSpotlightRect.left + hamburgerSpotlightRect.width / 2;
                  const cy = hamburgerSpotlightRect.top + hamburgerSpotlightRect.height / 2;
                  const radius = Math.max(hamburgerSpotlightRect.width, hamburgerSpotlightRect.height) * 1.2 + 18;
                  const size = radius * 2;
                  const left = cx - radius;
                  const top = cy - radius;

                  const tipTop = Math.min(Math.max(top + size + 12, 12), window.innerHeight - 110);
                  const tipLeft = Math.min(Math.max(cx - 150, 12), window.innerWidth - 312);

                  return (
                      <>
                          <div className="absolute" style={{ left, top, width: size, height: size }}>
                              <div className="absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgba(0,0,0,0.62)] pointer-events-none" />
                              <div className="absolute inset-0 rounded-full border-2 border-yellow-300/90 animate-pulse pointer-events-none" />
                              <div className="absolute inset-0 rounded-full border-2 border-yellow-400/60 animate-ping pointer-events-none" />
                              <button
                                  className="absolute inset-0 rounded-full"
                                  onClick={(e) => {
                                      e.stopPropagation();
                                      setMobileMenuOpen(true);
                                      closeHamburgerSpotlight();
                                  }}
                                  aria-label="打开菜单"
                              />
                          </div>
                          <div
                              className="absolute max-w-[300px] bg-white text-stone-900 rounded-2xl px-4 py-3 shadow-2xl border border-white/30"
                              style={{ left: tipLeft, top: tipTop }}
                              onClick={(e) => e.stopPropagation()}
                          >
                              <div className="text-sm font-bold">提示</div>
                              <div className="mt-1 text-xs text-stone-600 leading-relaxed">你可以随时点击页面右上角三条横线，进入其他板块。</div>
                              <div className="mt-3 flex items-center justify-end gap-2">
                                  <button
                                      className="px-3 py-1.5 text-xs font-bold rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50"
                                      onClick={closeHamburgerSpotlight}
                                  >
                                      知道了
                                  </button>
                                  <button
                                      className="px-3 py-1.5 text-xs font-bold rounded-lg bg-stone-900 text-white hover:bg-stone-800"
                                      onClick={() => {
                                          setMobileMenuOpen(true);
                                          closeHamburgerSpotlight();
                                      }}
                                  >
                                      打开菜单
                                  </button>
                              </div>
                          </div>
                      </>
                  );
              })()}
          </div>
      )}

      <main className="flex-grow w-full max-w-7xl mx-auto p-4 md:p-8 relative z-0">
        <Suspense fallback={<MagicLoader />}>
          <Routes>
            <Route path="/" element={<Home onNavigate={navigateByTab} />} />
            <Route path="/pay/alipay-return" element={<AlipayReturn />} />
            <Route path="/structure" element={<TabStructure onRequestLogin={() => setAuthModalOpen(true)} />} />
            <Route path="/structure/:subtab" element={<TabStructure onRequestLogin={() => setAuthModalOpen(true)} />} />

            <Route path="/mystic" element={<TabMysticWest onRequestLogin={() => setAuthModalOpen(true)} />} />
            <Route path="/about" element={<About />} />
            <Route path="/debug" element={<DebugPage />} />

            {/* Keep-alive pages are mounted outside Routes; Routes only handles matching/404. */}
            <Route path="/simulation/*" element={null} />
            <Route path="/spirit/*" element={null} />
            <Route path="/user" element={null} />
            <Route path="/user/:subtab" element={null} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          {/* Keep-alive pages */}
          <KeepAliveTab activeTab={activeTab} targetTab="simulation" component={TabSimulation} />
          <KeepAliveTab activeTab={activeTab} targetTab="spirit" component={TabCardSpirit} />
          {user ? (
            <KeepAliveTab
              activeTab={activeTab}
              targetTab="user"
              component={UserDashboard}
              componentProps={{
                onNavigate: navigateByTab,
                routeSubtab: activeTab === 'user' ? getSubtabFromPathname(location.pathname) : null
              }}
            />
          ) : (
            activeTab === 'user' && <div className="text-center py-20 text-stone-500 bg-white rounded-xl border border-stone-200">请先登录以访问个人中心</div>
          )}
          
        </Suspense>
      </main>

      <AuthModal 
        isOpen={authModalOpen || (!loading && activeTab === 'user' && !user)} 
        onClose={() => {
          setAuthModalOpen(false);
          if (!authJustSucceededRef.current && activeTab === 'user' && !user) navigate('/');
          authJustSucceededRef.current = false;
        }} 
        initialInviteCode={initialInviteCode}
        onAuthSuccess={handleAuthSuccess}
      />

      <footer className="bg-white border-t border-stone-200 mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row justify-between items-center gap-4">
           <p className="text-stone-500 text-sm font-medium">
            © 2025 ADAM TAROT 塔罗实战研究
          </p>
          <div className="flex items-center gap-2 text-xs text-stone-400 bg-stone-100 px-3 py-1 rounded-full">
            <span>Powered by</span> 
            <span className="font-bold text-stone-600">ADAMWORKS</span>
            <span>✨</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

const App: React.FC = () => {
    return (
        <HelmetProvider>
            <ToastProvider>
              <AuthProvider>
                  <AppContent />
              </AuthProvider>
            </ToastProvider>
        </HelmetProvider>
    );
};

export default App;
