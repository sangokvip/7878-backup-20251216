import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

type CelebrationVariant = 'recharge' | 'vip' | 'info';

const makePieces = () => {
  const lefts = [6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96];
  const colors = [
    'bg-yellow-400',
    'bg-purple-500',
    'bg-rose-500',
    'bg-emerald-500',
    'bg-blue-500',
    'bg-amber-500',
  ];
  const pieces: Array<{ left: number; delay: number; duration: number; color: string; rotate: number; size: number }> = [];
  for (let i = 0; i < 24; i += 1) {
    const left = lefts[i % lefts.length];
    const color = colors[i % colors.length];
    const delay = (i % 12) * 0.08;
    const duration = 2.4 + (i % 7) * 0.22;
    const rotate = (i % 2 === 0 ? 1 : -1) * (180 + (i % 9) * 40);
    const size = 6 + (i % 5) * 2;
    pieces.push({ left, delay, duration, color, rotate, size });
  }
  return pieces;
};

const makeStars = () => {
  const stars: Array<{ left: number; top: number; size: number; delay: number; opacity: number }> = [];
  for (let i = 0; i < 26; i += 1) {
    const left = (i * 37) % 100;
    const top = (i * 23 + 11) % 100;
    const size = 1 + (i % 3);
    const delay = (i % 10) * 0.18;
    const opacity = 0.35 + (i % 5) * 0.12;
    stars.push({ left, top, size, delay, opacity });
  }
  return stars;
};

const overlayRoot = () => {
  if (typeof document === 'undefined') return null;
  return document.body;
};

const CelebrationOverlay: React.FC<{
  open: boolean;
  variant?: CelebrationVariant;
  title: string;
  subtitle?: string;
  onClose?: () => void;
  showClose?: boolean;
  busy?: boolean;
}> = ({ open, variant = 'info', title, subtitle, onClose, showClose = true, busy = false }) => {
  const root = overlayRoot();

  const pieces = useMemo(() => makePieces(), []);
  const stars = useMemo(() => makeStars(), []);

  useEffect(() => {
    if (!open) return;
    if (typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open || !root) return null;

  const badge =
    variant === 'vip'
      ? { emoji: '👑', label: 'VIP', grad: 'from-yellow-300 via-yellow-500 to-amber-600' }
      : variant === 'recharge'
        ? { emoji: '💎', label: '充值成功', grad: 'from-emerald-300 via-emerald-500 to-teal-600' }
        : { emoji: '✨', label: '提示', grad: 'from-purple-300 via-purple-500 to-indigo-600' };

  const isVip = variant === 'vip';

  return createPortal(
    <div className="fixed inset-0 z-[9999]">
      <button
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => {
          if (showClose && onClose) onClose();
        }}
        aria-label="关闭"
      />

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {pieces.map((p, idx) => (
          <div
            key={idx}
            className={`absolute -top-10 ${p.color} opacity-90 rounded-sm animate-confetti-fall`}
            style={{
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${Math.round(p.size * 1.6)}px`,
              transform: `rotate(${p.rotate}deg)`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
            }}
          />
        ))}

        {isVip && (
          <>
            {stars.map((s, idx) => (
              <div
                key={idx}
                className="absolute rounded-full bg-white blur-[0.6px] animate-pulse"
                style={{
                  left: `${s.left}%`,
                  top: `${s.top}%`,
                  width: `${s.size}px`,
                  height: `${s.size}px`,
                  opacity: s.opacity,
                  animationDelay: `${s.delay}s`,
                }}
              />
            ))}
            <div className="absolute inset-0 flex items-center justify-center opacity-30">
              <svg
                viewBox="0 0 200 200"
                width="520"
                height="520"
                className="max-w-none"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="vipSigil" cx="50%" cy="50%" r="60%">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
                    <stop offset="45%" stopColor="rgba(253,224,71,0.35)" />
                    <stop offset="100%" stopColor="rgba(168,85,247,0.0)" />
                  </radialGradient>
                  <linearGradient id="vipStroke" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="rgba(253,224,71,0.65)" />
                    <stop offset="55%" stopColor="rgba(168,85,247,0.55)" />
                    <stop offset="100%" stopColor="rgba(59,130,246,0.55)" />
                  </linearGradient>
                </defs>
                <circle cx="100" cy="100" r="86" fill="none" stroke="url(#vipStroke)" strokeWidth="1.5" />
                <circle cx="100" cy="100" r="64" fill="none" stroke="url(#vipStroke)" strokeWidth="1" strokeDasharray="2 6" />
                <circle cx="100" cy="100" r="44" fill="none" stroke="url(#vipStroke)" strokeWidth="0.9" strokeDasharray="1 5" />
                <polygon
                  points="100,30 121,78 174,78 132,108 148,160 100,130 52,160 68,108 26,78 79,78"
                  fill="url(#vipSigil)"
                  stroke="url(#vipStroke)"
                  strokeWidth="0.9"
                />
              </svg>
            </div>
          </>
        )}

        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[620px] h-[620px] rounded-full bg-gradient-to-r from-purple-600/30 via-yellow-500/25 to-emerald-500/25 blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 left-1/2 -translate-x-1/2 w-[720px] h-[720px] rounded-full bg-gradient-to-r from-amber-500/25 via-rose-500/25 to-indigo-500/25 blur-3xl animate-pulse" />
      </div>

      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className={`relative w-full max-w-lg rounded-3xl ${isVip ? 'p-[1px] bg-gradient-to-br from-yellow-300/70 via-purple-500/60 to-indigo-500/60 shadow-[0_40px_110px_rgba(0,0,0,0.75)]' : 'border border-white/15 bg-gradient-to-b from-stone-950/95 to-black/95 shadow-[0_30px_90px_rgba(0,0,0,0.65)]'} backdrop-blur-xl overflow-hidden`}>
          <div className={`relative rounded-3xl ${isVip ? 'bg-gradient-to-b from-stone-950/92 to-black/96' : ''} overflow-hidden`}>
            <div className={`absolute inset-x-0 top-0 ${isVip ? 'h-1.5' : 'h-1'} bg-gradient-to-r ${badge.grad}`} />
            {isVip && (
              <>
                <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-yellow-400/20 blur-3xl" />
                <div className="absolute -bottom-28 -right-28 w-80 h-80 rounded-full bg-purple-500/25 blur-3xl" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(253,224,71,0.18),transparent_55%),radial-gradient(circle_at_80%_70%,rgba(168,85,247,0.18),transparent_60%)]" />
              </>
            )}

            <div className="relative px-6 py-7 sm:px-8 sm:py-8">
            {showClose && onClose && (
              <button
                onClick={onClose}
                className="absolute right-4 top-4 text-white/70 hover:text-white p-2 rounded-xl hover:bg-white/10"
                aria-label="关闭"
              >
                <X size={18} />
              </button>
            )}

            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${badge.grad} flex items-center justify-center shadow-[0_0_30px_rgba(202,138,4,0.25)] animate-pop-in`}>
                <span className="text-2xl">{badge.emoji}</span>
              </div>
              <div>
                <div className="text-xs font-bold tracking-[0.25em] text-white/70">{badge.label}</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">{title}</div>
              </div>
            </div>

            {subtitle && <div className="mt-3 text-sm text-stone-200/90 leading-relaxed">{subtitle}</div>}

            {busy && (
              <div className="mt-6 flex items-center gap-3 text-sm text-stone-200/90">
                <div className="w-5 h-5 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                正在同步到账信息...
              </div>
            )}

            <div className="mt-7 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />

            <div className="mt-6 flex items-center justify-end gap-2">
              {showClose && onClose && (
                <button
                  className={`px-4 py-2 rounded-xl text-white font-bold border ${isVip ? 'bg-white/10 hover:bg-white/15 border-white/20 shadow-[0_0_0_1px_rgba(253,224,71,0.08)]' : 'bg-white/10 hover:bg-white/15 border-white/15'}`}
                  onClick={onClose}
                >
                  好的
                </button>
              )}
            </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    root
  );
};

export default CelebrationOverlay;
