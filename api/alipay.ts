import { createClient } from '@supabase/supabase-js';

export const config = {
  runtime: 'edge',
};

const normalizeUrl = (url?: string) => (url ? url.replace(/\/$/, '') : '');

const supabaseUrl = normalizeUrl(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
);
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

const ALIPAY_APP_ID = (process.env.ALIPAY_APP_ID || '').trim();
const ALIPAY_PRIVATE_KEY = (process.env.ALIPAY_PRIVATE_KEY || '').trim();
const ALIPAY_PUBLIC_KEY = (process.env.ALIPAY_PUBLIC_KEY || '').trim();
const ALIPAY_GATEWAY = (process.env.ALIPAY_GATEWAY || 'https://openapi.alipay.com/gateway.do').trim();
const ALIPAY_NOTIFY_URL = (process.env.ALIPAY_NOTIFY_URL || '').trim();
const ALIPAY_RETURN_URL = (process.env.ALIPAY_RETURN_URL || '').trim();

type RechargePackage = {
  id: string;
  title: string;
  credits: number;
  amount: string;
};

type FlexDiscountTier = {
  threshold_amount: number;
  multiplier: number;
};

type RechargeFlexConfig = {
  enabled: boolean;
  title: string;
  unit_price: number;
  discount_tiers: FlexDiscountTier[];
};

type RechargeConfig = {
  packages: Array<RechargePackage & { enabled?: boolean }>;
  flex?: RechargeFlexConfig;
};

const DEFAULT_RECHARGE_CONFIG: RechargeConfig = {
  packages: [
    { id: 'trial', title: '体验包', credits: 10, amount: '10.00', enabled: true },
    { id: 'vip', title: '尊享包', credits: 78, amount: '50.00', enabled: true },
  ],
  flex: {
    enabled: true,
    title: '随心包',
    unit_price: 1,
    discount_tiers: [
      { threshold_amount: 500, multiplier: 0.6 },
      { threshold_amount: 100, multiplier: 0.7 },
    ],
  },
};

const getSupabaseAdmin = () => {
  if (!supabaseUrl || !supabaseServiceKey) return null;
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) as any;
};

const safeNumber = (v: any, fallback: number) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const roundMoney = (n: number) => (Math.round(n * 100) / 100).toFixed(2);

const getRechargeConfigFromSettings = (settings: any): RechargeConfig => {
  const incoming = settings?.recharge_config && typeof settings.recharge_config === 'object' ? settings.recharge_config : null;
  const merged: RechargeConfig = {
    ...DEFAULT_RECHARGE_CONFIG,
    ...(incoming || {}),
    packages: Array.isArray(incoming?.packages) ? incoming.packages : DEFAULT_RECHARGE_CONFIG.packages,
    flex: incoming?.flex && typeof incoming.flex === 'object' ? { ...DEFAULT_RECHARGE_CONFIG.flex, ...incoming.flex } : DEFAULT_RECHARGE_CONFIG.flex,
  };

  merged.packages = (merged.packages || [])
    .filter((p: any) => p && typeof p.id === 'string' && typeof p.title === 'string')
    .map((p: any) => ({
      id: String(p.id),
      title: String(p.title),
      credits: Math.max(0, Math.floor(safeNumber(p.credits, 0))),
      amount: roundMoney(Math.max(0, safeNumber(p.amount, 0))),
      enabled: p.enabled === undefined ? true : !!p.enabled,
    }));

  if (merged.flex) {
    merged.flex = {
      enabled: merged.flex.enabled === undefined ? true : !!merged.flex.enabled,
      title: String(merged.flex.title || '随心包'),
      unit_price: Math.max(0, safeNumber(merged.flex.unit_price, 1)),
      discount_tiers: Array.isArray(merged.flex.discount_tiers) ? merged.flex.discount_tiers : [],
    };
    merged.flex.discount_tiers = merged.flex.discount_tiers
      .filter((t: any) => t && Number.isFinite(Number(t.threshold_amount)) && Number.isFinite(Number(t.multiplier)))
      .map((t: any) => ({
        threshold_amount: Math.max(0, safeNumber(t.threshold_amount, 0)),
        multiplier: Math.max(0, Math.min(1, safeNumber(t.multiplier, 1))),
      }))
      .sort((a, b) => b.threshold_amount - a.threshold_amount);
  }

  return merged;
};

const computeFlexAmount = (credits: number, flex: RechargeFlexConfig) => {
  const safeCredits = Math.max(1, Math.floor(credits));
  const base = safeCredits * Math.max(0, flex.unit_price || 0);
  const tier = (flex.discount_tiers || []).find((t) => base >= t.threshold_amount);
  const multiplier = tier ? tier.multiplier : 1;
  const finalAmount = base * multiplier;
  return {
    credits: safeCredits,
    baseAmount: roundMoney(base),
    amount: roundMoney(finalAmount),
    multiplier,
  };
};

const getSystemSettings = async (supabaseAdmin: any) => {
  const { data: cfgRows } = await supabaseAdmin
    .from('profiles')
    .select('avatar')
    .eq('username', 'SYSTEM_CONFIG')
    .order('created_at', { ascending: false })
    .limit(1);
  const avatar = cfgRows?.[0]?.avatar;
  const base = { cashback_percentage: 30, recharge_config: DEFAULT_RECHARGE_CONFIG };
  if (!avatar) return base;
  try {
    const parsed = JSON.parse(avatar);
    return parsed && typeof parsed === 'object' ? { ...base, ...parsed } : base;
  } catch {
    return base;
  }
};

const parseAvatarMeta = (avatarRaw?: string): { meta: any; emoji: string } => {
  if (!avatarRaw) return { meta: {}, emoji: '🔮' };
  try {
    const parsed = JSON.parse(avatarRaw);
    if (parsed && typeof parsed === 'object') {
      const emoji = typeof parsed.emoji === 'string' ? parsed.emoji : '🔮';
      return { meta: parsed, emoji };
    }
  } catch {
  }
  return { meta: { emoji: avatarRaw }, emoji: avatarRaw };
};

const toInt = (v: any, fallback: number) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
};

const applyCashbackIfEligible = async (opts: {
  supabaseAdmin: any;
  settings: any;
  orderUserId: string;
  orderUserAvatar?: string | null;
  outTradeNo: string;
  tradeNo: string;
  rmbAmount: number;
}) => {
  const { supabaseAdmin, settings, orderUserId, orderUserAvatar, outTradeNo, tradeNo, rmbAmount } = opts;
  if (!orderUserId) return;
  if (!Number.isFinite(rmbAmount) || rmbAmount <= 0) return;

  const { meta: invitedMeta } = parseAvatarMeta(orderUserAvatar || '');
  const inviterId = String(invitedMeta?.invited_by || '').trim();
  if (!inviterId) return;
  if (inviterId === orderUserId) return;

  const percentageRaw = settings?.cashback_percentage;
  const percentage = Math.max(0, Math.min(100, safeNumber(percentageRaw, 30)));
  const cashback = Math.round(rmbAmount * (percentage / 100));
  if (!cashback || cashback <= 0) return;

  const desc = `邀请返现(支付宝) from_user:${orderUserId} out_trade_no:${outTradeNo} trade_no:${tradeNo}`;
  const { data: existing } = await supabaseAdmin
    .from('credit_logs')
    .select('id')
    .eq('user_id', inviterId)
    .eq('type', 'cashback')
    .eq('description', desc)
    .limit(1);
  if (existing && existing.length > 0) return;

  const { data: inviterRows } = await supabaseAdmin
    .from('profiles')
    .select('membership_tier, avatar')
    .eq('id', inviterId)
    .order('created_at', { ascending: false })
    .limit(1);

  const inviter = inviterRows?.[0] ?? null;
  if (!inviter || inviter.membership_tier !== 'vip') return;

  const { meta: inviterMeta, emoji: inviterEmoji } = parseAvatarMeta(inviter.avatar || '');
  const currentBalance = Math.max(0, toInt(inviterMeta?.cash_balance, 0));
  const nextBalance = currentBalance + cashback;
  const nextMeta = { ...(inviterMeta || {}), emoji: inviterEmoji || '🔮', cash_balance: nextBalance };

  const { error: upErr } = await supabaseAdmin
    .from('profiles')
    .update({ avatar: JSON.stringify(nextMeta) })
    .eq('id', inviterId);
  if (upErr) throw upErr;

  const { error: logErr } = await supabaseAdmin.from('credit_logs').insert({
    user_id: inviterId,
    amount: cashback,
    type: 'cashback',
    description: desc,
  });
  if (logErr) throw logErr;
};

const normalizePemBody = (pem: string): string => {
  return String(pem || '')
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '')
    .trim();
};

const getKeyDebugInfo = (pem: string) => {
  const body = normalizePemBody(pem);
  const info: any = {
    body_len: body.length,
    body_mod4: body.length % 4,
    has_padding: body.endsWith('=') || body.endsWith('=='),
    has_plus: body.includes('+'),
    has_slash: body.includes('/'),
  };
  try {
    const bin = atob(body);
    info.decoded_len = bin.length;
  } catch {
    info.decoded_len = null;
  }
  return info;
};

const pemToArrayBuffer = (pem: string): ArrayBuffer => {
  const body = normalizePemBody(pem);
  if (!body || !/^[A-Za-z0-9+/=]+$/.test(body)) {
    throw new Error('Invalid key format');
  }
  let binary = '';
  try {
    binary = atob(body);
  } catch {
    throw new Error('Invalid key format');
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
};

const concatBytes = (...parts: Uint8Array[]): Uint8Array => {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
};

const encodeLen = (len: number): Uint8Array => {
  if (len < 0x80) return new Uint8Array([len]);
  const bytes: number[] = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return new Uint8Array([0x80 | bytes.length, ...bytes]);
};

const tlv = (tag: number, value: Uint8Array): Uint8Array => {
  return concatBytes(new Uint8Array([tag]), encodeLen(value.length), value);
};

const derInteger0 = (): Uint8Array => new Uint8Array([0x02, 0x01, 0x00]);

const derNull = (): Uint8Array => new Uint8Array([0x05, 0x00]);

const derOidRsaEncryption = (): Uint8Array =>
  new Uint8Array([0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01]);

const wrapPkcs1DerToPkcs8 = (pkcs1: ArrayBuffer): ArrayBuffer => {
  const pkcs1Bytes = new Uint8Array(pkcs1);
  const algId = tlv(0x30, concatBytes(derOidRsaEncryption(), derNull()));
  const privateKey = tlv(0x04, pkcs1Bytes);
  const seq = tlv(0x30, concatBytes(derInteger0(), algId, privateKey));
  return (seq.buffer as ArrayBuffer).slice(seq.byteOffset, seq.byteOffset + seq.byteLength);
};

const importPrivateKey = async (pem: string): Promise<CryptoKey> => {
  const buf = pemToArrayBuffer(pem);
  try {
    return await crypto.subtle.importKey(
      'pkcs8',
      buf,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign']
    );
  } catch (e: any) {
    const wrapped = wrapPkcs1DerToPkcs8(buf);
    return crypto.subtle.importKey(
      'pkcs8',
      wrapped,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign']
    );
  }
};

const importPublicKey = async (pem: string): Promise<CryptoKey> => {
  const buf = pemToArrayBuffer(pem);
  return crypto.subtle.importKey(
    'spki',
    buf,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
};

const base64FromBytes = (bytes: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
  return btoa(s);
};

const signContent = async (content: string, privateKeyPem: string): Promise<string> => {
  const key = await importPrivateKey(privateKeyPem);
  const data = new TextEncoder().encode(content);
  const sig = await crypto.subtle.sign({ name: 'RSASSA-PKCS1-v1_5' }, key, data);
  return base64FromBytes(new Uint8Array(sig));
};

const verifySignature = async (content: string, signatureBase64: string, publicKeyPem: string): Promise<boolean> => {
  const key = await importPublicKey(publicKeyPem);
  const data = new TextEncoder().encode(content);
  const sigBinary = atob(signatureBase64);
  const sigBytes = new Uint8Array(sigBinary.length);
  for (let i = 0; i < sigBinary.length; i += 1) sigBytes[i] = sigBinary.charCodeAt(i);
  return crypto.subtle.verify({ name: 'RSASSA-PKCS1-v1_5' }, key, sigBytes, data);
};

const buildSignContent = (params: Record<string, string>): string => {
  const keys = Object.keys(params)
    .filter((k) => k !== 'sign')
    .filter((k) => params[k] !== undefined && params[k] !== null && String(params[k]).length > 0)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return keys.map((k) => `${k}=${params[k]}`).join('&');
};

const escapeHtmlAttr = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

const buildAutoSubmitForm = (action: string, params: Record<string, string>) => {
  const charset = String(params.charset || '').trim();
  const actionUrl = charset
    ? `${action}${action.includes('?') ? '&' : '?'}charset=${encodeURIComponent(charset)}`
    : action;

  const inputs = Object.entries(params)
    .filter(([k]) => k !== 'charset')
    .map(([k, v]) => `<input type="hidden" name="${escapeHtmlAttr(k)}" value="${escapeHtmlAttr(v)}" />`)
    .join('');

  return `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body><form id="alipaysubmit" name="alipaysubmit" action="${escapeHtmlAttr(
    actionUrl
  )}" method="POST">${inputs}</form><script>document.getElementById('alipaysubmit').submit();</script></body></html>`;
};

const randomId = (len: number) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i += 1) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

const nowTimestamp = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(
    d.getSeconds()
  )}`;
};

const buildReturnUrl = () => {
  const raw = String(ALIPAY_RETURN_URL || '').trim();
  if (!raw) return raw;
  try {
    const u = new URL(raw);
    const isPayReturnPage = u.pathname.startsWith('/pay/');
    if (!isPayReturnPage) {
      if (!u.searchParams.get('tab')) u.searchParams.set('tab', 'user');
    }
    if (!u.searchParams.get('pay')) u.searchParams.set('pay', 'alipay');
    return u.toString();
  } catch {
    return raw;
  }
};

const getPackageById = (config: RechargeConfig, id: string | undefined | null) => {
  if (!id) return null;
  return (config.packages || []).find((p: any) => p.id === id && (p.enabled === undefined || !!p.enabled)) || null;
};

const ensureOrderRow = async (supabaseAdmin: any, outTradeNo: string, userId: string, credits: number, amount?: number) => {
  const safeAmount = typeof amount === 'number' && Number.isFinite(amount) ? amount : null;
  const { error } = await supabaseAdmin
    .from('recharge_codes')
    .upsert(
      {
        code: outTradeNo,
        credits: -Math.abs(credits),
        is_used: false,
        created_by: userId,
        ...(safeAmount !== null ? { amount: safeAmount } : {}),
      },
      { onConflict: 'code' }
    );
  if (error) throw error;
};

const acquireOrderLock = async (supabaseAdmin: any, outTradeNo: string, userId: string) => {
  const { data, error } = await supabaseAdmin
    .from('recharge_codes')
    .update({ is_used: true, used_by: userId })
    .eq('code', outTradeNo)
    .eq('is_used', false)
    .select('id')

  if (error) throw error;
  return Array.isArray(data) && data.length > 0;
};

const releaseOrderLock = async (supabaseAdmin: any, outTradeNo: string) => {
  await supabaseAdmin
    .from('recharge_codes')
    .update({ is_used: false, used_by: null })
    .eq('code', outTradeNo);
};

const parseOutTradeNo = (
  outTradeNo: string
): { userId?: string; packageId: string } | null => {
  const raw = String(outTradeNo || '').trim();
  if (!raw) return null;

  // Legacy format: uid|<userId>|<packageId>|...
  if (raw.includes('|')) {
    const parts = raw.split('|');
    if (parts.length < 3) return null;
    if (parts[0] !== 'uid') return null;
    const userId = parts[1];
    const packageId = parts[2];
    if (!packageId) return null;
    return { userId, packageId };
  }

  // New format: o_<packageId>_<tsBase36>_<rand>
  const m = raw.match(/^o_([a-z0-9]+)_[a-z0-9]+_[a-z0-9]+$/i);
  if (!m) return null;
  const packageId = String(m[1] || '').trim();
  if (!packageId) return null;
  return { packageId };
};

const isMobileRequest = (req: Request) => {
  const ua = String(req.headers.get('user-agent') || '').toLowerCase();
  return /android|iphone|ipad|ipod|mobile|micromessenger|weibo|alipayclient/.test(ua);
};

export default async function handler(req: Request) {
  const headers = {
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: '请求方法不支持' }), {
      status: 405,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return new Response(JSON.stringify({ error: '系统配置错误：缺少 Supabase 凭据' }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  const missingAlipay =
    !ALIPAY_APP_ID || !ALIPAY_PRIVATE_KEY || !ALIPAY_PUBLIC_KEY || !ALIPAY_NOTIFY_URL || !ALIPAY_RETURN_URL;

  const contentType = (req.headers.get('content-type') || '').toLowerCase();

  if (contentType.includes('application/x-www-form-urlencoded')) {
    if (missingAlipay) return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });

    const fd = await req.formData();
    const payload: Record<string, string> = {};
    for (const [k, v] of fd.entries()) payload[k] = typeof v === 'string' ? v : '';

    try {
      console.log(
        '[alipay.notify] recv',
        JSON.stringify({
          out_trade_no: payload.out_trade_no,
          trade_status: payload.trade_status,
          total_amount: payload.total_amount,
          sign_type: payload.sign_type,
        })
      );
    } catch {
    }

    const rawSign = payload.sign;
    const signType = payload.sign_type;
    // Some servers/frameworks decode application/x-www-form-urlencoded and turn '+' into space.
    // Alipay's sign is base64 which may contain '+', so normalize before verify.
    const sign = String(rawSign || '').trim().replace(/ /g, '+');
    if (!sign || signType !== 'RSA2') {
      try {
        console.log('[alipay.notify] reject: missing sign or sign_type mismatch');
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }

    try {
      if (rawSign && rawSign.includes(' ')) console.log('[alipay.notify] sign normalized: spaces->+');
    } catch {
    }

    const signContentStr = buildSignContent(payload);
    let ok = await verifySignature(signContentStr, sign, ALIPAY_PUBLIC_KEY);
    if (!ok) {
      // Alipay notify verify commonly excludes sign_type from the sign content.
      const payloadNoSignType: Record<string, string> = { ...payload };
      delete payloadNoSignType.sign_type;
      const signContentStr2 = buildSignContent(payloadNoSignType);
      ok = await verifySignature(signContentStr2, sign, ALIPAY_PUBLIC_KEY);
      if (ok) {
        try {
          console.log('[alipay.notify] verify ok with sign_type excluded');
        } catch {
        }
      }
    }
    if (!ok) {
      try {
        console.log(
          '[alipay.notify] reject: verifySignature failed',
          JSON.stringify({
            public_key: getKeyDebugInfo(ALIPAY_PUBLIC_KEY),
            sign_len: sign.length,
            sign_has_space: String(rawSign || '').includes(' '),
            sign_has_plus: sign.includes('+'),
            sign_has_slash: sign.includes('/'),
            sign_has_eq: sign.includes('='),
            sign_content_len: signContentStr.length,
            sign_content_preview: signContentStr.slice(0, 200),
          })
        );
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }

    const tradeStatus = payload.trade_status;
    if (tradeStatus !== 'TRADE_SUCCESS' && tradeStatus !== 'TRADE_FINISHED') {
      try {
        console.log('[alipay.notify] ignore: trade_status not success');
      } catch {
      }
      return new Response('success', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }

    const outTradeNo = String(payload.out_trade_no || '').trim();
    const tradeNo = String(payload.trade_no || '').trim();
    const totalAmount = String(payload.total_amount || '').trim();

    const payAmount = safeNumber(totalAmount, 0);
    const shouldVip = payAmount >= 30;

    const parsed = parseOutTradeNo(outTradeNo);
    if (!parsed) {
      try {
        console.log('[alipay.notify] reject: invalid out_trade_no', outTradeNo);
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }

    const { data: orderRows } = await supabaseAdmin
      .from('recharge_codes')
      .select('credits, created_by, amount')
      .eq('code', outTradeNo)
      ;

    const order = orderRows?.[0] ?? null;
    if (!order) {
      try {
        console.log('[alipay.notify] reject: order not found', outTradeNo);
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }
    const orderUserId = String(order.created_by || '').trim();
    if (!orderUserId) {
      try {
        console.log('[alipay.notify] reject: order has empty created_by', outTradeNo);
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }
    if (parsed.userId && String(parsed.userId) !== orderUserId) {
      try {
        console.log('[alipay.notify] reject: user mismatch', JSON.stringify({ parsedUserId: parsed.userId, orderUserId }));
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }

    const settings = await getSystemSettings(supabaseAdmin);
    const rechargeConfig = getRechargeConfigFromSettings(settings);

    const orderCredits = Math.abs(Math.floor(safeNumber(order.credits, 0)));
    if (!orderCredits) return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });

    let expectedAmount = '0.00';
    let expectedCredits = 0;
    if (parsed.packageId === 'flex') {
      if (!rechargeConfig.flex?.enabled) return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
      const calc = computeFlexAmount(orderCredits, rechargeConfig.flex);
      expectedAmount = calc.amount;
      expectedCredits = calc.credits;
    } else {
      const pkg = getPackageById(rechargeConfig, parsed.packageId);
      if (!pkg) return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
      expectedAmount = roundMoney(Number(pkg.amount));
      expectedCredits = pkg.credits;
    }

    if (orderCredits !== expectedCredits) {
      try {
        console.log('[alipay.notify] reject: credits mismatch', JSON.stringify({ orderCredits, expectedCredits }));
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }

    const orderAmount = typeof (order as any)?.amount === 'number' ? (order as any).amount : Number((order as any)?.amount);
    if (Number.isFinite(orderAmount) && Number(orderAmount) !== Number(expectedAmount)) {
      try {
        console.log('[alipay.notify] reject: order amount mismatch', JSON.stringify({ orderAmount, expectedAmount }));
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }

    if (Number(totalAmount) !== Number(expectedAmount)) {
      try {
        console.log('[alipay.notify] reject: amount mismatch', JSON.stringify({ totalAmount, expectedAmount }));
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }

    try {
      console.log(
        '[alipay.notify] order ok',
        JSON.stringify({ outTradeNo, orderUserId, packageId: parsed.packageId, credits: expectedCredits, amount: expectedAmount, vip: shouldVip })
      );
    } catch {
    }

    let locked = false;
    let creditsUpdated = false;
    try {
      locked = await acquireOrderLock(supabaseAdmin, outTradeNo, orderUserId);
      if (!locked) {
        try {
          await ensureOrderRow(supabaseAdmin, outTradeNo, orderUserId, expectedCredits, Number(expectedAmount));
        } catch {
          // best-effort; still proceed to try lock
        }
        locked = await acquireOrderLock(supabaseAdmin, outTradeNo, orderUserId);
      }
      try {
        console.log('[alipay.notify] lock', JSON.stringify({ outTradeNo, locked }));
      } catch {
      }
      if (!locked) {
        return new Response('success', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
      }

      const { data: existingLogs } = await supabaseAdmin
        .from('credit_logs')
        .select('id')
        .eq('user_id', orderUserId)
        .eq('type', 'recharge')
        .eq('description', `支付宝充值 out_trade_no:${outTradeNo} trade_no:${tradeNo}`)
        ;

      if (existingLogs && existingLogs.length > 0) {
        if (shouldVip) {
          const { error: vipErr } = await supabaseAdmin
            .from('profiles')
            .update({ membership_tier: 'vip' })
            .eq('id', orderUserId);
          if (vipErr) {
            try {
              console.log('[alipay.notify] vip update failed (existing log)', String(vipErr?.message || vipErr));
            } catch {
            }
          }
        }
        return new Response('success', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
      }

      const { data: rows, error: profileErr } = await supabaseAdmin
        .from('profiles')
        .select('credits, avatar')
        .eq('id', orderUserId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (profileErr) {
        await releaseOrderLock(supabaseAdmin, outTradeNo);
        return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
      }

      const currentCredits = rows?.[0]?.credits ?? 0;
      const orderUserAvatar = rows?.[0]?.avatar ?? null;
      const nextCredits = currentCredits + expectedCredits;

      try {
        console.log('[alipay.notify] profile loaded', JSON.stringify({ outTradeNo, orderUserId, currentCredits }));
      } catch {
      }

      const profileUpdates: any = { credits: nextCredits };
      if (shouldVip) profileUpdates.membership_tier = 'vip';

      const { error: upErr } = await supabaseAdmin.from('profiles').update(profileUpdates).eq('id', orderUserId);
      if (upErr) {
        try {
          console.log('[alipay.notify] profile update failed', String(upErr?.message || upErr));
        } catch {
        }
        await releaseOrderLock(supabaseAdmin, outTradeNo);
        return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
      }

      try {
        console.log('[alipay.notify] profile updated', JSON.stringify({ outTradeNo, orderUserId, nextCredits, vip: shouldVip }));
      } catch {
      }

      creditsUpdated = true;

      const { error: logErr } = await supabaseAdmin.from('credit_logs').insert({
        user_id: orderUserId,
        amount: expectedCredits,
        type: 'recharge',
        description: `支付宝充值 out_trade_no:${outTradeNo} trade_no:${tradeNo}`,
      });

      if (logErr) {
        try {
          console.log('[alipay.notify] credit_logs insert failed', String(logErr?.message || logErr));
        } catch {
        }
        // Credits already updated; do NOT release lock to avoid double-credit on retry.
        return new Response('success', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
      }

      try {
        console.log('[alipay.notify] credit_log inserted', JSON.stringify({ outTradeNo, orderUserId }));
      } catch {
      }

      try {
        console.log(
          '[alipay.notify] success',
          JSON.stringify({ outTradeNo, orderUserId, expectedCredits, totalAmount, vip: shouldVip })
        );
      } catch {
      }

      try {
        await applyCashbackIfEligible({
          supabaseAdmin,
          settings,
          orderUserId,
          orderUserAvatar,
          outTradeNo,
          tradeNo,
          rmbAmount: payAmount,
        });
      } catch (e: any) {
        try {
          console.log('[alipay.notify] cashback failed', String(e?.message || e));
        } catch {
        }
      }

      return new Response('success', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    } catch (e: any) {
      if (locked && !creditsUpdated) {
        try {
          await releaseOrderLock(supabaseAdmin, outTradeNo);
        } catch (unlockErr: any) {
          try {
            console.log('[alipay.notify] releaseOrderLock failed', String(unlockErr?.message || unlockErr));
          } catch {
          }
        }
      }
      try {
        console.log(
          '[alipay.notify] exception',
          JSON.stringify({
            message: String(e?.message || e),
            name: String(e?.name || ''),
            stack: typeof e?.stack === 'string' ? e.stack.slice(0, 800) : null,
          })
        );
      } catch {
      }
      return new Response('fail', { status: 200, headers: { ...headers, 'Content-Type': 'text/plain' } });
    }
  }

  if (missingAlipay) {
    return new Response(JSON.stringify({
      error: 'Alipay not configured',
      details: 'Missing env vars: ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY / ALIPAY_PUBLIC_KEY / ALIPAY_NOTIFY_URL / ALIPAY_RETURN_URL',
    }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    body = null;
  }

  const mode = body?.mode;

  if (mode === 'get_recharge_config') {
    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return new Response(JSON.stringify({ error: '未登录或登录已过期，请重新登录' }), {
        status: 401,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }
    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !authData?.user) {
      return new Response(JSON.stringify({ error: '登录状态无效或已过期，请重新登录' }), {
        status: 401,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }
    const settings = await getSystemSettings(supabaseAdmin);
    const rechargeConfig = getRechargeConfigFromSettings(settings);
    return new Response(JSON.stringify({ success: true, recharge_config: rechargeConfig }), {
      status: 200,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  if (mode !== 'create_order') {
    return new Response(JSON.stringify({ error: '未知操作' }), {
      status: 400,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  const authHeader = req.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return new Response(JSON.stringify({ error: '未登录或登录已过期，请重新登录' }), {
      status: 401,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
  if (authErr || !authData?.user) {
    return new Response(JSON.stringify({ error: '登录状态无效或已过期，请重新登录' }), {
      status: 401,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  const userId = authData.user.id;

  const settings = await getSystemSettings(supabaseAdmin);
  const rechargeConfig = getRechargeConfigFromSettings(settings);

  const packageId = String(body?.packageId || '').trim();
  if (!packageId) {
    return new Response(JSON.stringify({ error: '请选择充值套餐' }), {
      status: 400,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  let pkgTitle = '';
  let creditsToBuy = 0;
  let amountToPay = '0.00';
  if (packageId === 'flex') {
    if (!rechargeConfig.flex?.enabled) {
      return new Response(JSON.stringify({ error: 'Flex package disabled' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }
    const inputCredits = safeNumber(body?.credits, 0);
    if (!Number.isFinite(inputCredits) || inputCredits <= 0) {
      return new Response(JSON.stringify({ error: 'Invalid credits' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }
    const calc = computeFlexAmount(inputCredits, rechargeConfig.flex);
    pkgTitle = rechargeConfig.flex.title;
    creditsToBuy = calc.credits;
    amountToPay = calc.amount;
  } else {
    const pkg = getPackageById(rechargeConfig, packageId);
    if (!pkg) {
      return new Response(JSON.stringify({ error: 'Invalid packageId' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }
    pkgTitle = pkg.title;
    creditsToBuy = pkg.credits;
    amountToPay = roundMoney(Number(pkg.amount));
  }

  const ts = Date.now().toString(36);
  const outTradeNo = `o_${packageId}_${ts}_${randomId(6)}`;

  try {
    await ensureOrderRow(supabaseAdmin, outTradeNo, userId, creditsToBuy, Number(amountToPay));
  } catch (e: any) {
    return new Response(JSON.stringify({ error: 'Order init failed', details: String(e?.message || e) }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }

  const useWap = isMobileRequest(req);
  const method = useWap ? 'alipay.trade.wap.pay' : 'alipay.trade.page.pay';
  const productCode = useWap ? 'QUICK_WAP_WAY' : 'FAST_INSTANT_TRADE_PAY';

  const params: Record<string, string> = {
    app_id: ALIPAY_APP_ID,
    method,
    format: 'JSON',
    charset: 'utf-8',
    sign_type: 'RSA2',
    timestamp: nowTimestamp(),
    version: '1.0',
    notify_url: ALIPAY_NOTIFY_URL,
    return_url: buildReturnUrl(),
    biz_content: JSON.stringify({
      out_trade_no: outTradeNo,
      product_code: productCode,
      total_amount: amountToPay,
      subject: `积分充值 - ${pkgTitle}`,
    }),
  };

  let sign = '';
  try {
    const signContentStr = buildSignContent(params);
    sign = await signContent(signContentStr, ALIPAY_PRIVATE_KEY);
  } catch (e: any) {
    const hint =
      'Please ensure ALIPAY_PRIVATE_KEY is pure Base64 or PEM (-----BEGIN PRIVATE KEY----- ...), without extra text.';
    const debug = getKeyDebugInfo(ALIPAY_PRIVATE_KEY);
    return new Response(JSON.stringify({ error: 'Sign failed', details: String(e?.message || e), hint, debug }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
  params.sign = sign;

  const formHtml = buildAutoSubmitForm(ALIPAY_GATEWAY, params);

  return new Response(JSON.stringify({ success: true, formHtml }), {
    status: 200,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });
}
