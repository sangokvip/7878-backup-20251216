import { createClient } from '@supabase/supabase-js';
import { DEFAULT_HARD_QUESTIONS, DEFAULT_PROMPTS } from '../lib/server-constants';

const getGoogleGenAI = async () => {
    const mod: any = await import('@google/genai');
    return mod.GoogleGenAI as any;
};

 const formatEmailFromUsername = (input: string) => {
     const raw = String(input || '');
     if (raw.includes('@')) return raw;
     const cleanName = raw.toLowerCase().replace(/[^a-z0-9._-]/g, '');
     const emailLocalPart = cleanName.length > 0 ? cleanName : 'user';
     return `${emailLocalPart}@adamtarot.com`;
 };

 const findAuthUserIdByEmail = async (supabaseAdmin: any, email: string): Promise<string | null> => {
     const normalized = String(email || '').trim().toLowerCase();
     if (!normalized) return null;

     const perPage = 1000;
     for (let page = 1; page <= 10; page++) {
         const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
         if (error) throw error;
         const users = data?.users || [];
         const found = users.find((u: any) => String(u?.email || '').trim().toLowerCase() === normalized);
         if (found?.id) return String(found.id);
         if (users.length < perPage) break;
     }
     return null;
 };

export const config = {
  runtime: 'edge',
};

// OPTIMIZATION: Check all common naming conventions for Supabase URL
// Remove trailing slashes to ensure consistency
const normalizeUrl = (url?: string) => url ? url.replace(/\/$/, "") : "";

const supabaseUrl = normalizeUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
// CRITICAL: Trim the key to remove accidental newlines or spaces from copy-paste
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

 let systemSettingsCache: { value: any; expiresAt: number } | null = null;
 const SYSTEM_SETTINGS_TTL_MS = 30_000;
 let lastGoodFreeTextKey = '';

 

// Initialize Supabase Admin Client
const getSupabaseAdmin = () => {
    if (!supabaseUrl || !supabaseServiceKey) return null;
    
    // Debug log for Vercel Runtime Logs (helps verify where we are pointing)
    try {
        const host = supabaseUrl.split('://')[1]?.split('/')[0] || 'Invalid URL';
        console.log(`[TarotAPI] Initializing Supabase Client. Target Host: ${host}`);
    } catch(e) {}

    return createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }) as any;
};

export default async function handler(req: Request) {
    const headers = {
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST,OPTIONS,GET',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, If-None-Match',
    };

    if (req.method === 'OPTIONS') {
        return new Response("ok", { headers });
    }

    const supabaseAdmin = getSupabaseAdmin();
    
    // CRITICAL DIAGNOSTIC: If config is missing, return specific 500
    if (!supabaseAdmin) {
        return new Response(JSON.stringify({ 
            error: "系统配置错误", 
            details: "缺少环境变量配置，请检查部署平台的环境变量设置。",
            debug_info: {
                has_url: !!supabaseUrl,
                has_key: !!supabaseServiceKey,
                url_source: process.env.SUPABASE_URL ? 'SUPABASE_URL' : (process.env.VITE_SUPABASE_URL ? 'VITE_SUPABASE_URL' : 'None')
            }
        }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (req.method === 'GET') {
        const url = new URL(req.url);
        const mode = url.searchParams.get('mode');

        if (mode === 'spirit_plaza_image') {
            const id = url.searchParams.get('id');
            if (!id || typeof id !== 'string') {
                return new Response(JSON.stringify({ success: false, error: '缺少图片参数' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const etag = `W/"spirit-${id}"`;
            const ifNoneMatch = req.headers.get('if-none-match');
            if (ifNoneMatch && ifNoneMatch === etag) {
                return new Response(null, { status: 304, headers: { ...headers, 'ETag': etag, 'Cache-Control': 'public, max-age=31536000, immutable' } });
            }

            const { data, error } = await supabaseAdmin
                .from('readings')
                .select('interpretation')
                .eq('id', id)
                .eq('spread_name', 'SPIRIT_CARD_ART')
                .single();

            const interpretation = data?.interpretation;
            if (error || !interpretation || typeof interpretation !== 'string') {
                return new Response('未找到资源', { status: 404, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
            }

            if (!interpretation.startsWith('data:')) {
                return new Response(null, {
                    status: 302,
                    headers: { ...headers, Location: interpretation, 'Cache-Control': 'public, max-age=31536000, immutable', 'ETag': etag }
                });
            }

            const match = interpretation.match(/^data:([^;]+);base64,(.*)$/);
            const contentType = match?.[1] || 'image/png';
            const base64 = match?.[2] || '';
            if (!base64) {
                return new Response('图片数据无效', { status: 400, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
            }

            const binary = atob(base64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

            return new Response(bytes, {
                status: 200,
                headers: {
                    ...headers,
                    'Content-Type': contentType,
                    'Cache-Control': 'public, max-age=31536000, immutable',
                    'ETag': etag,
                }
            });
        }

        return new Response('未找到资源', { status: 404, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
    }

    if (req.method !== 'POST') {
        return new Response(JSON.stringify({ error: '请求方法不支持' }), { status: 405, headers: { ...headers, "Content-Type": "application/json" } });
    }

    try {
        const body = await req.json();
        const { mode, email, password, username, invite_code, input_code } = body;

        const getToday = () => new Date().toISOString().split('T')[0];
        const normalizeKeyLines = (raw: string): string[] => {
            return (raw || '')
                .split(/\r?\n/g)
                .map(s => s.trim())
                .filter(Boolean);
        };

        const isLikelyQuotaOrRateLimitError = (e: any) => {
            const msg = String(e?.message || '').toLowerCase();
            return (
                msg.includes('resource_exhausted') ||
                msg.includes('quota') ||
                msg.includes('rate') ||
                msg.includes('too many requests') ||
                msg.includes('429')
            );
        };

        const isLikelyModelOverloadedError = (e: any) => {
            const msg = String(e?.message || '').toLowerCase();
            const code = (e as any)?.code;
            const status = String((e as any)?.status || '').toLowerCase();
            return (
                code === 503 ||
                status === 'unavailable' ||
                msg.includes('"code": 503') ||
                msg.includes('service unavailable') ||
                msg.includes('status":"unavailable') ||
                msg.includes('the model is overloaded') ||
                (msg.includes('overloaded') && (msg.includes('unavailable') || msg.includes('503')))
            );
        };

        const isLikelyInvalidKeyError = (e: any) => {
            const msg = String(e?.message || '').toLowerCase();
            return (
                msg.includes('api key') && (msg.includes('invalid') || msg.includes('not valid') || msg.includes('expired'))
            ) || msg.includes('permission_denied');
        };

        const shouldDisableFreeKeyForToday = (e: any) => {
            return isLikelyQuotaOrRateLimitError(e) || isLikelyInvalidKeyError(e) || isLikelyModelOverloadedError(e);
        };

        const getFreeKeyStatusMap = (settings?: any): Record<string, any> => {
            const raw = settings?.api_keys?.free_status || settings?.api_keys?.freeStatus || {};
            return raw && typeof raw === 'object' ? raw : {};
        };

        const isFreeKeyDisabledToday = (key: string, settings?: any) => {
            const today = getToday();
            const status = getFreeKeyStatusMap(settings);
            const entry = status?.[key];
            return entry?.disabled_on === today;
        };

        const getFreeKeys = (settings?: any): string[] => {
            const fromDbRaw = settings?.api_keys?.free;
            const fromDb = typeof fromDbRaw === 'string' ? normalizeKeyLines(fromDbRaw) : [];

            const legacyDb = [settings?.api_keys?.free1, settings?.api_keys?.free2].filter(Boolean);
            const envDb = [process.env.FREE_API_KEY_1, process.env.FREE_API_KEY_2].filter(Boolean) as string[];

            const merged = [...fromDb, ...legacyDb, ...envDb].map(s => String(s).trim()).filter(Boolean);
            // Deduplicate while keeping order
            return Array.from(new Set(merged));
        };

        const markFreeKeyDisabledToday = async (key: string, e: any) => {
            try {
                const today = getToday();
                const reason = isLikelyInvalidKeyError(e)
                    ? 'invalid_or_permission'
                    : (isLikelyQuotaOrRateLimitError(e)
                        ? 'quota_or_rate_limit'
                        : (isLikelyModelOverloadedError(e) ? 'model_overloaded' : 'unknown'));
                const msg = String(e?.message || '');

                const { data } = await supabaseAdmin
                    .from('profiles')
                    .select('avatar')
                    .eq('username', 'SYSTEM_CONFIG')
                    .order('created_at', { ascending: false })
                    .limit(1);

                const avatar = data?.[0]?.avatar;
                let current: any = {};
                if (avatar) {
                    try { current = JSON.parse(avatar); } catch(e) {}
                }

                const api_keys = current.api_keys && typeof current.api_keys === 'object' ? current.api_keys : {};
                const free_status = getFreeKeyStatusMap({ api_keys });
                free_status[key] = {
                    ...(free_status[key] || {}),
                    disabled_on: today,
                    reason,
                    last_error: msg.slice(0, 500),
                    updated_at: new Date().toISOString()
                };
                api_keys.free_status = free_status;

                await supabaseAdmin
                    .from('profiles')
                    .update({ avatar: JSON.stringify({ ...current, api_keys }) })
                    .eq('username', 'SYSTEM_CONFIG');
            } catch (err) {
                // best-effort only
            }
        };

        const parseAvatarMeta = (avatarRaw?: string): { meta: any; emoji: string } => {
            if (!avatarRaw) return { meta: {}, emoji: '' };
            try {
                const parsed = JSON.parse(avatarRaw);
                if (parsed && typeof parsed === 'object') {
                    const emoji = typeof (parsed as any).emoji === 'string' ? (parsed as any).emoji : '';
                    return { meta: parsed, emoji };
                }
            } catch (e) {}
            return { meta: {}, emoji: avatarRaw };
        };

        const toInt = (v: any, fallback: number) => {
            const n = typeof v === 'number' ? v : Number(v);
            return Number.isFinite(n) ? Math.trunc(n) : fallback;
        };

        const resolveApiKey = (type: 'image' | 'text', settings?: any): string => {
            if (type === 'image') {
                if (settings?.api_keys?.paid) return String(settings.api_keys.paid || '').trim();
                return (process.env.PAID_API_KEY || process.env.API_KEY || process.env.GEMINI_API_KEY || "").trim();
            }

            const candidates = getFreeKeys(settings);
            const available = candidates.filter(k => !isFreeKeyDisabledToday(k, settings));
            if (available.length > 0) return available[Math.floor(Math.random() * available.length)];

            // last resort: single key
            return (process.env.API_KEY || process.env.GEMINI_API_KEY || "").trim();
        };

        const shuffleKeys = (keys: string[]) => {
            const arr = [...keys];
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            return arr;
        };

        const generateTextStreamWithFreeKeyFailover = async (
            systemSettings: any,
            prompt: string,
            model: string,
            onChunk: (text: string) => void
        ) => {
            const GoogleGenAI = await getGoogleGenAI();
            const candidates = getFreeKeys(systemSettings);
            const available = candidates.filter(k => !isFreeKeyDisabledToday(k, systemSettings));
            let fallbacks = shuffleKeys((available.length > 0 ? available : candidates).map(k => String(k || '').trim()).filter(Boolean));

            if (lastGoodFreeTextKey && fallbacks.includes(lastGoodFreeTextKey)) {
                fallbacks = [lastGoodFreeTextKey, ...fallbacks.filter(k => k !== lastGoodFreeTextKey)];
            }

            let lastErr: any = null;

            for (const key of fallbacks) {
                const apiKey = String(key || '').trim();
                if (!apiKey) continue;

                let hasOutput = false;
                try {
                    const ai = new GoogleGenAI({ apiKey });
                    const resp = await ai.models.generateContentStream({ model, contents: prompt });
                    for await (const chunk of resp as any) {
                        if (chunk?.text) {
                            if (!hasOutput) lastGoodFreeTextKey = apiKey;
                            hasOutput = true;
                            onChunk(chunk.text);
                        }
                    }
                    return;
                } catch (e: any) {
                    lastErr = e;
                    if (!hasOutput && shouldDisableFreeKeyForToday(e)) {
                        markFreeKeyDisabledToday(apiKey, e).catch(() => {});
                        continue;
                    }
                    throw e;
                }
            }

            throw lastErr || new Error('No available API key');
        };

        const generateTextWithFreeKeyFailover = async (
            systemSettings: any,
            prompt: string,
            model: string,
            config?: any
        ) => {
            const GoogleGenAI = await getGoogleGenAI();
            const candidates = getFreeKeys(systemSettings);
            const available = candidates.filter(k => !isFreeKeyDisabledToday(k, systemSettings));
            let fallbacks = shuffleKeys((available.length > 0 ? available : candidates).map(k => String(k || '').trim()).filter(Boolean));

            if (lastGoodFreeTextKey && fallbacks.includes(lastGoodFreeTextKey)) {
                fallbacks = [lastGoodFreeTextKey, ...fallbacks.filter(k => k !== lastGoodFreeTextKey)];
            }

            let lastErr: any = null;
            for (const key of fallbacks) {
                const apiKey = String(key || '').trim();
                if (!apiKey) continue;
                try {
                    const ai = new GoogleGenAI({ apiKey });
                    const result = await ai.models.generateContent({ model, contents: prompt, ...(config ? { config } : {}) });
                    lastGoodFreeTextKey = apiKey;
                    return result;
                } catch (e: any) {
                    lastErr = e;
                    if (shouldDisableFreeKeyForToday(e)) {
                        markFreeKeyDisabledToday(apiKey, e).catch(() => {});
                        continue;
                    }
                    throw e;
                }
            }
            throw lastErr || new Error('No available API key');
        };

        const getSystemSettings = async () => {
            const now = Date.now();
            if (systemSettingsCache && systemSettingsCache.expiresAt > now) return systemSettingsCache.value;

            const { data: rows } = await supabaseAdmin
                .from('profiles')
                .select('avatar')
                .eq('username', 'SYSTEM_CONFIG')
                .order('created_at', { ascending: false })
                .limit(1);

            const base: any = {
                reg_mode: 'open',
                regular_credits: 5,
                invite_credits: 10,
                daily_checkin_credits: 3,
                cashback_percentage: 30,
                public_content: {
                    contact: {
                        wechat: 'adamworks78',
                        email: 'adam@7878.store'
                    }
                },
                recharge_config: {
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
                        ]
                    }
                },
                free_tier_cooldown: 30,
                cost_config: {},
                prompt_config: {},
                api_keys: {},
                quiz_questions: DEFAULT_HARD_QUESTIONS,
                quiz_config: { total: 10, distribution: { easy: 3, medium: 4, hard: 3 } },
                maintenance_mode: false,
                maintenance_message: '',
                maintenance_end_time: ''
            };

            const avatar = rows?.[0]?.avatar;
            if (!avatar) {
                systemSettingsCache = { value: base, expiresAt: now + SYSTEM_SETTINGS_TTL_MS };
                return base;
            }
            try {
                const parsed = JSON.parse(avatar);
                const merged = { ...base, ...parsed };
                systemSettingsCache = { value: merged, expiresAt: now + SYSTEM_SETTINGS_TTL_MS };
                return merged;
            } catch {
                systemSettingsCache = { value: base, expiresAt: now + SYSTEM_SETTINGS_TTL_MS };
                return base;
            }
        };

        const applyTemplate = (template: string, vars: Record<string, any>) => {
            let out = template;
            for (const [k, v] of Object.entries(vars)) {
                out = out.replaceAll(`{{${k}}}`, String(v ?? ''));
            }
            return out;
        };

        const getPromptTemplate = (settings: any, key: string): string => {
            const fromDb = settings?.prompt_config?.[key];
            if (typeof fromDb === 'string' && fromDb.trim()) return fromDb;
            const fromDefault = (DEFAULT_PROMPTS as any)?.[key];
            if (typeof fromDefault === 'string' && fromDefault.trim()) return fromDefault;
            return '';
        };

        const getLatestProfile = async (userId: string) => {
            const { data: rows } = await supabaseAdmin
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .order('created_at', { ascending: false })
                .limit(1);
            return rows?.[0] ?? null;
        };

        const spendCredits = async (
            userId: string,
            amount: number,
            description: string
        ): Promise<{ credits_before: number; credits_after: number; spent: number }> => {
            const safeAmount = typeof amount === 'number' ? amount : 0;
            if (!safeAmount || safeAmount <= 0) {
                const profileRow = await getLatestProfile(userId);
                const current = profileRow?.credits ?? 0;
                return { credits_before: current, credits_after: current, spent: 0 };
            }
            const profileRow = await getLatestProfile(userId);
            const current = profileRow?.credits ?? 0;
            if (current < safeAmount) {
                throw new Error('积分不足');
            }
            const next = current - safeAmount;
            await supabaseAdmin.from('profiles').update({ credits: next }).eq('id', userId);
            await supabaseAdmin.from('credit_logs').insert({
                user_id: userId,
                amount: -safeAmount,
                type: 'spend',
                description
            });
            return { credits_before: current, credits_after: next, spent: safeAmount };
        };

        const refundCredits = async (
            userId: string,
            amount: number,
            description: string,
            idempotencyKey?: string
        ): Promise<{ credits_before: number; credits_after: number; refunded: number }> => {
            const safeAmount = typeof amount === 'number' ? amount : 0;
            if (!safeAmount || safeAmount <= 0) {
                const profileRow = await getLatestProfile(userId);
                const current = profileRow?.credits ?? 0;
                return { credits_before: current, credits_after: current, refunded: 0 };
            }

            const finalDesc = `${idempotencyKey ? `REFUND:${idempotencyKey} ` : ''}${description || ''}`.trim();
            if (finalDesc) {
                const { data: existing } = await supabaseAdmin
                    .from('credit_logs')
                    .select('id')
                    .eq('user_id', userId)
                    .eq('type', 'refund')
                    .eq('description', finalDesc)
                    .limit(1);
                if (Array.isArray(existing) && existing.length > 0) {
                    const profileRow = await getLatestProfile(userId);
                    const current = profileRow?.credits ?? 0;
                    return { credits_before: current, credits_after: current, refunded: 0 };
                }
            }

            const profileRow = await getLatestProfile(userId);
            const current = profileRow?.credits ?? 0;
            const next = current + safeAmount;
            await supabaseAdmin.from('profiles').update({ credits: next }).eq('id', userId);
            await supabaseAdmin.from('credit_logs').insert({
                user_id: userId,
                amount: safeAmount,
                type: 'refund',
                description: finalDesc || description || ''
            });
            return { credits_before: current, credits_after: next, refunded: safeAmount };
        };

        // --- PUBLIC ENDPOINTS (No Auth Required) ---

        if (mode === 'get_system_config') {
            const systemSettings = await getSystemSettings();
            const config = {
                maintenance_mode: systemSettings.maintenance_mode,
                maintenance_message: systemSettings.maintenance_message,
                maintenance_end_time: systemSettings.maintenance_end_time,
                regular_credits: systemSettings.regular_credits,
                invite_credits: systemSettings.invite_credits,
                daily_checkin_credits: systemSettings.daily_checkin_credits,
                cashback_percentage: systemSettings.cashback_percentage,
                cost_config: systemSettings.cost_config || {},
                recharge_config: systemSettings.recharge_config || {},
                public_content: systemSettings.public_content || {}
            };
            return new Response(JSON.stringify({ config }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'get_reg_status') {
            const systemSettings = await getSystemSettings();
            return new Response(JSON.stringify({
                reg_mode: systemSettings.reg_mode,
                regular_credits: systemSettings.regular_credits,
                cost_config: systemSettings.cost_config || {}
            }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'get_quiz_questions') {
            const systemSettings = await getSystemSettings();
            const bank = Array.isArray(systemSettings.quiz_questions) && systemSettings.quiz_questions.length > 0
                ? systemSettings.quiz_questions
                : DEFAULT_HARD_QUESTIONS;
            const total = Math.max(1, Math.min(systemSettings.quiz_config?.total ?? 10, 20));
            const shuffled = [...bank].sort(() => 0.5 - Math.random());
            const questions = shuffled.slice(0, Math.min(total, shuffled.length));
            return new Response(JSON.stringify({ success: true, questions }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'get_spirit_plaza') {
            const requestedLimit = typeof body?.limit === 'number' ? body.limit : 20;
            const limit = Math.max(1, Math.min(requestedLimit, 50));
            const requestedPool = typeof body?.pool === 'number' ? body.pool : 200;
            const pool = Math.max(limit, Math.min(requestedPool, 500));

            const { data: urlData, error: urlError } = await supabaseAdmin
                .from('readings')
                .select('id, question, cards, interpretation, created_at')
                .eq('spread_name', 'SPIRIT_CARD_ART')
                .not('interpretation', 'like', 'data:%')
                .order('created_at', { ascending: false })
                .limit(pool);

            const { data: dataMeta, error: dataError } = await supabaseAdmin
                .from('readings')
                .select('id, question, cards, created_at')
                .eq('spread_name', 'SPIRIT_CARD_ART')
                .like('interpretation', 'data:%')
                .order('created_at', { ascending: false })
                .limit(pool);

            if (urlError || dataError) {
                const msg = urlError?.message || dataError?.message || 'Failed to load plaza';
                return new Response(JSON.stringify({ success: false, error: msg }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const urlRows = (Array.isArray(urlData) ? urlData : [])
                .filter((r: any) => typeof r?.interpretation === 'string' && String(r.interpretation || '').trim().length > 0)
                .map((r: any) => ({ ...r, image_deferred: false }));

            const dataRows = (Array.isArray(dataMeta) ? dataMeta : [])
                .map((r: any) => ({ ...r, interpretation: '', image_deferred: true }));

            const shuffleInPlace = (arr: any[]) => {
                for (let i = arr.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [arr[i], arr[j]] = [arr[j], arr[i]];
                }
            };

            shuffleInPlace(urlRows);
            shuffleInPlace(dataRows);
            const items = [...urlRows, ...dataRows].slice(0, limit);

            return new Response(JSON.stringify({ success: true, items }), {
                status: 200,
                headers: { ...headers, "Content-Type": "application/json", 'Cache-Control': 'public, max-age=60' }
            });
        }

        if (mode === 'get_spirit_plaza_image') {
            const id = body?.id;
            if (!id || typeof id !== 'string') {
                return new Response(JSON.stringify({ success: false, error: 'Missing id' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const { data, error } = await supabaseAdmin
                .from('readings')
                .select('interpretation')
                .eq('id', id)
                .eq('spread_name', 'SPIRIT_CARD_ART')
                .single();

            if (error || !data?.interpretation) {
                return new Response(JSON.stringify({ success: false, error: error?.message || 'Not found' }), { status: 404, headers: { ...headers, "Content-Type": "application/json" } });
            }

            // Return a stable, cacheable URL instead of a potentially huge data URI payload.
            const safeId = encodeURIComponent(id);
            const src = `/api/tarot?mode=spirit_plaza_image&id=${safeId}`;

            return new Response(JSON.stringify({ success: true, src }), {
                status: 200,
                headers: { ...headers, "Content-Type": "application/json", 'Cache-Control': 'public, max-age=86400' }
            });
        }

        // DEBUG ENDPOINT (ENHANCED)
        if (mode === 'pre_register_check') {
            const debugResult: any = {
                env_check: {
                    url_prefix: supabaseUrl?.substring(0, 8), // Check if https://
                    key_prefix: supabaseServiceKey?.substring(0, 5), // Check if eyJ...
                    key_suffix: supabaseServiceKey?.slice(-3), // Check last 3 chars to verify truncation
                    key_length: supabaseServiceKey?.length,
                    url_source: process.env.SUPABASE_URL ? 'SUPABASE_URL' : (process.env.VITE_SUPABASE_URL ? 'VITE_SUPABASE_URL' : 'None')
                }
            };

            // 1. Try Direct Fetch (Bypass Client) to isolate issue
            // This tests if the URL and Key are valid at a raw HTTP level
            try {
                // Construct a simple query URL (count profiles, limit 1)
                const directUrl = `${supabaseUrl}/rest/v1/profiles?select=count&limit=1`;
                
                const directRes = await fetch(directUrl, {
                    method: 'GET',
                    headers: {
                        'apikey': supabaseServiceKey || '',
                        'Authorization': `Bearer ${supabaseServiceKey}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                debugResult.direct_fetch_status = directRes.status;
                if (!directRes.ok) {
                    debugResult.direct_fetch_text = await directRes.text();
                } else {
                    debugResult.direct_fetch_success = true;
                }
            } catch (fetchErr: any) {
                debugResult.direct_fetch_error = fetchErr.message;
            }

            // 2. Check DB Connection via Client
            const start = Date.now();
            const { count, error } = await supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true });
            const duration = Date.now() - start;

            // If either method failed, report error
            if (error || (debugResult.direct_fetch_status && debugResult.direct_fetch_status !== 200)) {
                 // Serialize error safely
                 let errStr = "未知客户端错误";
                 try { errStr = JSON.stringify(error); } catch(e) {}
                 if (errStr === "{}" || !errStr) errStr = error?.message || "空错误对象";

                 return new Response(JSON.stringify({ 
                     success: false, 
                     error: "数据库连接失败", 
                     db_client_error: errStr,
                     debug_report: debugResult,
                     hint: "请查看 debug_report.direct_fetch_text 获取 Supabase 返回的原始错误。"
                 }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }
            
            return new Response(JSON.stringify({ 
                success: true, 
                message: "后端与数据库连接正常",
                latency: duration,
                count: count,
                debug_report: debugResult
            }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'register_user') {
            if (!email || !password || !username) {
                return new Response(JSON.stringify({ error: "信息不完整，请填写邮箱、用户名和密码" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            if (!/^[a-z0-9]+$/i.test(String(username || '').trim())) {
                return new Response(
                    JSON.stringify({ error: "用户名仅支持英文和数字，请勿输入中文或特殊符号" }),
                    { status: 400, headers: { ...headers, "Content-Type": "application/json" } }
                );
            }
            const { data: existingUsername } = await supabaseAdmin
                .from('profiles')
                .select('id')
                .ilike('username', username)
                .limit(1);

            if (existingUsername && existingUsername.length > 0) {
                return new Response(JSON.stringify({ error: "该用户名已被注册。" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            try {
                const existingAuthUserId = await findAuthUserIdByEmail(supabaseAdmin, String(email));
                if (existingAuthUserId) {
                    return new Response(
                        JSON.stringify({ error: "该邮箱已被注册，请直接登录或更换邮箱" }),
                        { status: 400, headers: { ...headers, "Content-Type": "application/json" } }
                    );
                }
            } catch (e) {
                return new Response(
                    JSON.stringify({ error: "注册失败，请稍后重试" }),
                    { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
                );
            }

            // Check Invite Code if needed
            let initialCredits = 5;
            const { data: sysConfig } = await supabaseAdmin.from('profiles').select('avatar').eq('username', 'SYSTEM_CONFIG').single();
            if (sysConfig?.avatar) {
                const settings = JSON.parse(sysConfig.avatar);
                initialCredits = settings.regular_credits || 5;
                if (settings.reg_mode === 'invite') {
                    if (!invite_code) return new Response(JSON.stringify({ error: "本站当前仅限邀请注册，请输入邀请码。" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
                }
            }

            let inviterId: string | null = null;
            if (invite_code) {
                const inviteCode = String(invite_code || '').trim().toUpperCase();
                const { data: codeData } = await supabaseAdmin.from('recharge_codes').select('*').eq('code', inviteCode).eq('credits', 0).single();
                if (!codeData) return new Response(JSON.stringify({ error: "无效的邀请码" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
                if (codeData.is_used) return new Response(JSON.stringify({ error: "邀请码已被使用" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });

                inviterId = codeData.created_by ? String(codeData.created_by) : null;
                
                // If invite valid, give bonus credits
                const { data: sysConfig } = await supabaseAdmin.from('profiles').select('avatar').eq('username', 'SYSTEM_CONFIG').single();
                if (sysConfig?.avatar) {
                    const settings = JSON.parse(sysConfig.avatar);
                    initialCredits = settings.invite_credits || 10;
                }
            }

            // Use Admin API to create user with email_confirm: true
            const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
                user_metadata: { username }
            });

            if (authError) {
                console.error("Auth Create Error:", authError);
                let userMsg = authError.message;
                
                // Friendly error messages (Case Insensitive Check)
                const lowerMsg = authError.message.toLowerCase();
                if (lowerMsg.includes("invalid authentication credentials") || lowerMsg.includes("database error saving new user")) {
                    userMsg = "系统配置错误：服务端密钥(Service Role Key)无效。请检查 Vercel 环境变量。";
                } else if (lowerMsg.includes("invalid jwt") || lowerMsg.includes("signature")) {
                    userMsg = "系统配置错误：服务端密钥失效。";
                } else if (lowerMsg.includes("already registered") || lowerMsg.includes("already taken")) {
                    userMsg = "该邮箱或用户名已被注册。";
                }
                
                return new Response(JSON.stringify({ error: userMsg }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const userId = authData.user?.id;
            if (!userId) return new Response(JSON.stringify({ error: "注册失败，请稍后重试" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });

            // Create Profile
            const nextMeta: any = { emoji: '🔮' };
            if (inviterId && inviterId !== userId) nextMeta.invited_by = inviterId;
            await supabaseAdmin.from('profiles').upsert({
                id: userId,
                username,
                credits: initialCredits,
                role: 'user',
                avatar: JSON.stringify(nextMeta)
            }, { onConflict: 'id' });

            // Mark Invite Used
            if (invite_code) {
                const inviteCode = String(invite_code || '').trim().toUpperCase();
                const { data: codeRow } = await supabaseAdmin
                    .from('recharge_codes')
                    .select('id')
                    .eq('code', inviteCode)
                    .eq('credits', 0)
                    .limit(1);
                const inviteId = codeRow?.[0]?.id;
                if (inviteId) {
                    await supabaseAdmin.from('recharge_codes').update({ is_used: true, used_by: userId }).eq('id', inviteId);
                }
            }

            return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'check_username') {
            const name = String(body?.username || '').trim();
            if (!name) {
                return new Response(JSON.stringify({ error: "请输入用户名" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }
            if (!/^[a-z0-9]+$/i.test(name)) {
                return new Response(
                    JSON.stringify({ error: "用户名仅支持英文和数字，请勿输入中文或特殊符号" }),
                    { status: 400, headers: { ...headers, "Content-Type": "application/json" } }
                );
            }

            const { data: rows, error } = await supabaseAdmin
                .from('profiles')
                .select('id')
                .ilike('username', name)
                .limit(1);

            if (error) {
                return new Response(JSON.stringify({ error: "用户名检查失败，请稍后重试" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const available = !(rows && rows.length > 0);

            if (!available) {
                return new Response(JSON.stringify({ success: true, available: false }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
            }

            try {
                const emailToCheck = formatEmailFromUsername(name);
                const existingAuthUserId = await findAuthUserIdByEmail(supabaseAdmin, emailToCheck);
                const finalAvailable = !existingAuthUserId;
                return new Response(JSON.stringify({ success: true, available: finalAvailable }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
            } catch {
                return new Response(JSON.stringify({ error: "用户名检查失败，请稍后重试" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }
        }

        if (mode === 'resolve_login') {
            const identifier = String(body?.identifier || '').trim();
            if (!identifier) {
                return new Response(JSON.stringify({ error: "请输入账号或邮箱" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            // If user already typed an email, just return it.
            if (identifier.includes('@')) {
                return new Response(JSON.stringify({ success: true, email: identifier }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
            }

            // Treat as username
            if (!/^[a-z0-9]+$/i.test(identifier)) {
                return new Response(
                    JSON.stringify({ error: "用户名仅支持英文和数字，请勿输入中文或特殊符号" }),
                    { status: 400, headers: { ...headers, "Content-Type": "application/json" } }
                );
            }

            const { data: rows, error } = await supabaseAdmin
                .from('profiles')
                .select('id')
                .ilike('username', identifier)
                .limit(1);

            if (error) {
                return new Response(JSON.stringify({ error: "账号解析失败，请稍后重试" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const userId = rows?.[0]?.id;
            if (!userId) {
                return new Response(JSON.stringify({ error: "未找到该用户名，请检查后重试或使用邮箱登录" }), { status: 404, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const { data: userData, error: userErr } = await supabaseAdmin.auth.admin.getUserById(userId);
            if (userErr || !userData?.user?.email) {
                return new Response(JSON.stringify({ error: "账号解析失败，请使用邮箱登录或稍后重试" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }

            return new Response(JSON.stringify({ success: true, email: userData.user.email }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        // --- AUTHENTICATED ENDPOINTS ---
        
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response(JSON.stringify({ error: "未登录或登录已过期，请重新登录" }), { status: 401, headers: { ...headers, "Content-Type": "application/json" } });
        }
        const token = authHeader.replace(/^Bearer\s+/i, '');
        const [systemSettings, authRes] = await Promise.all([
            getSystemSettings(),
            supabaseAdmin.auth.getUser(token)
        ]);

        const { data: { user }, error: authError } = authRes as any;

        if (authError || !user) {
            return new Response(JSON.stringify({ error: "登录状态无效或已过期，请重新登录" }), { status: 401, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (!mode || mode === 'reading') {
            const mod = await import('./tarot/handlers/reading');
            return mod.handle({
                headers,
                body,
                user,
                systemSettings,
                DEFAULT_PROMPTS,
                resolveApiKey,
                spendCredits,
                refundCredits,
                getPromptTemplate,
                applyTemplate,
                generateTextStreamWithFreeKeyFailover
            });
        }

        if (mode === 'chat') {
            const mod = await import('./tarot/handlers/chat');
            return mod.handle({
                headers,
                body,
                user,
                systemSettings,
                resolveApiKey,
                spendCredits,
                refundCredits,
                getPromptTemplate,
                applyTemplate,
                generateTextStreamWithFreeKeyFailover
            });
        }

        if (mode === 'save_reading') {
            const { question, cards, spreadId, spreadName, interpretation } = body;
            if (!spreadName || !interpretation) {
                return new Response(JSON.stringify({ error: '信息不完整，请填写必填项' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            // Compute cost again (frontend saves after streaming, so we record billing info on the saved row).
            // NOTE: This does not charge again; it only records the expected spend + current remaining credits.
            const costFromSpread = systemSettings?.cost_config?.spread_overrides?.[spreadId];
            const baseCost = typeof systemSettings?.cost_config?.default_spread === 'number' ? systemSettings.cost_config.default_spread : 1;
            const analysisCost = typeof systemSettings?.cost_config?.single_card_analysis === 'number' ? systemSettings.cost_config.single_card_analysis : baseCost;
            const imageCost = typeof systemSettings?.cost_config?.image_generation === 'number' ? systemSettings.cost_config.image_generation : baseCost;
            const computedCost = spreadName === 'SPIRIT_CARD_ART'
                ? imageCost
                : spreadId === 'single_card_definition'
                    ? analysisCost
                    : (typeof costFromSpread === 'number' ? costFromSpread : baseCost);

            const profileRow = await getLatestProfile(user.id);
            const creditsAfter = profileRow?.credits ?? 0;

            const insertPayloadWithCredits: any = {
                user_id: user.id,
                question: question || '',
                cards: cards || {},
                spread_name: spreadName,
                interpretation,
                credits_spent: computedCost,
                credits_after: creditsAfter
            };

            const { error: insertError } = await supabaseAdmin.from('readings').insert(insertPayloadWithCredits);
            if (insertError) {
                const msg = String((insertError as any)?.message || '');
                const missingColumn = msg.includes('credits_spent') || msg.includes('credits_after') || msg.toLowerCase().includes('column') || msg.toLowerCase().includes('schema');
                if (missingColumn) {
                    const insertPayload: any = {
                        user_id: user.id,
                        question: question || '',
                        cards: cards || {},
                        spread_name: spreadName,
                        interpretation
                    };
                    const { error: fallbackError } = await supabaseAdmin.from('readings').insert(insertPayload);
                    if (fallbackError) throw fallbackError;
                } else {
                    throw insertError;
                }
            }

            return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'optimize_prompt') {
            const mod = await import('./tarot/handlers/optimize_prompt');
            return mod.handle({
                headers,
                body,
                user,
                systemSettings,
                DEFAULT_PROMPTS,
                resolveApiKey,
                spendCredits,
                refundCredits,
                getPromptTemplate,
                applyTemplate,
                generateTextWithFreeKeyFailover
            });
        }

        if (mode === 'image_generation') {
            const mod = await import('./tarot/handlers/image_generation');
            return mod.handle({
                headers,
                body,
                user,
                systemSettings,
                DEFAULT_PROMPTS,
                resolveApiKey,
                getLatestProfile,
                spendCredits,
                getPromptTemplate,
                applyTemplate,
                getGoogleGenAI
            });
        }

        if (mode === 'record_quiz_result') {
            const { score } = body;
            const s = typeof score === 'number' ? score : 0;
            await supabaseAdmin.from('credit_logs').insert({
                user_id: user.id,
                amount: s,
                type: 'quiz_pass',
                description: '技能测试'
            });
            return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'check_quiz_status') {
            const { data: rows } = await supabaseAdmin
                .from('credit_logs')
                .select('amount, created_at')
                .eq('user_id', user.id)
                .eq('type', 'quiz_pass')
                .order('created_at', { ascending: false })
                .limit(1);
            const latest = rows?.[0];
            const passed = (latest?.amount ?? 0) >= 60;
            return new Response(JSON.stringify({ success: true, passed }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'get_quiz_history') {
            const { data: history } = await supabaseAdmin
                .from('credit_logs')
                .select('*')
                .eq('user_id', user.id)
                .eq('type', 'quiz_pass')
                .order('created_at', { ascending: false })
                .limit(50);
            return new Response(JSON.stringify({ success: true, history: history || [] }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'explain_quiz_mistakes') {
            const mod = await import('./tarot/handlers/explain_quiz_mistakes');
            return mod.handle({
                headers,
                body,
                systemSettings,
                resolveApiKey,
                getPromptTemplate,
                applyTemplate,
                generateTextWithFreeKeyFailover
            });
        }

        if (mode === 'generate_learning_plan') {
            const mod = await import('./tarot/handlers/generate_learning_plan');
            return mod.handle({
                headers,
                body,
                user,
                systemSettings,
                DEFAULT_PROMPTS,
                resolveApiKey,
                getPromptTemplate,
                applyTemplate,
                generateTextWithFreeKeyFailover,
                supabaseAdmin
            });
        }

        if (mode === 'get_learning_plan') {
            const { data: rows } = await supabaseAdmin
                .from('readings')
                .select('interpretation')
                .eq('user_id', user.id)
                .eq('spread_name', 'SYSTEM_LEARNING_PLAN')
                .order('created_at', { ascending: false })
                .limit(1);
            const raw = rows?.[0]?.interpretation;
            if (!raw) {
                return new Response(JSON.stringify({ success: true, plan: null }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
            }
            try {
                const plan = JSON.parse(raw);
                return new Response(JSON.stringify({ success: true, plan }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
            } catch {
                return new Response(JSON.stringify({ success: true, plan: null }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
            }
        }

        if (mode === 'save_learning_plan') {
            const { plan_data } = body;
            if (!plan_data) {
                return new Response(JSON.stringify({ error: 'Missing plan_data' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }
            const planJson = JSON.stringify(plan_data);
            await supabaseAdmin.from('readings').insert({
                user_id: user.id,
                question: 'Learning Plan',
                cards: {},
                spread_name: 'SYSTEM_LEARNING_PLAN',
                interpretation: planJson
            });
            return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'get_profile') {
            const { data: rows } = await supabaseAdmin.from('profiles').select('*').eq('id', user.id).order('created_at', { ascending: false }).limit(1);
            const profile = rows?.[0] ?? null;
            // IMPORTANT: If profile is null, this returns { profile: null }, which the frontend might log as {}
            return new Response(JSON.stringify({ profile }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'daily_checkin') {
            const today = new Date().toISOString().split('T')[0];
            const { data: rows } = await supabaseAdmin.from('profiles').select('avatar, credits').eq('id', user.id).order('created_at', { ascending: false }).limit(1);
            const profile = rows?.[0] ?? null;
            
            const { meta, emoji } = parseAvatarMeta(profile?.avatar);
            const lastCheckIn = (meta as any)?.last_checkin || '';

            if (lastCheckIn === today) {
                return new Response(JSON.stringify({ error: "今日已签到" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            // Get credits amount from system settings
            let checkinCredits = 3;
            try {
                const { data: sysConfig } = await supabaseAdmin.from('profiles').select('avatar').eq('username', 'SYSTEM_CONFIG').single();
                if (sysConfig?.avatar) {
                    const settings = JSON.parse(sysConfig.avatar);
                    if (settings.daily_checkin_credits) checkinCredits = settings.daily_checkin_credits;
                }
            } catch(e) {}

            const nextMeta: any = { ...(meta || {}), last_checkin: today };
            const nextEmoji = (emoji || (typeof nextMeta.emoji === 'string' ? nextMeta.emoji : '') || '🔮');
            nextMeta.emoji = nextEmoji;

            await supabaseAdmin.from('profiles').update({ 
                credits: (profile?.credits || 0) + checkinCredits,
                avatar: JSON.stringify(nextMeta)
            }).eq('id', user.id);
            
            // Log
            await supabaseAdmin.from('credit_logs').insert({
                user_id: user.id,
                amount: checkinCredits,
                type: 'checkin',
                description: `每日签到奖励`
            });

            return new Response(JSON.stringify({ success: true, credits: checkinCredits }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }
        
        if (mode === 'get_checkin_status') {
            const today = new Date().toISOString().split('T')[0];
            const { data: rows } = await supabaseAdmin.from('profiles').select('avatar').eq('id', user.id).order('created_at', { ascending: false }).limit(1);
            const profile = rows?.[0] ?? null;
            let checkedIn = false;
            try {
                const { meta } = parseAvatarMeta(profile?.avatar);
                if (meta?.last_checkin === today) checkedIn = true;
            } catch(e) {}
            
            // Get configured amount
            let amount = 3;
            try {
                const { data: sysConfig } = await supabaseAdmin.from('profiles').select('avatar').eq('username', 'SYSTEM_CONFIG').single();
                if (sysConfig?.avatar) amount = JSON.parse(sysConfig.avatar).daily_checkin_credits || 3;
            } catch(e){}

            return new Response(JSON.stringify({ success: true, checked_in: checkedIn, amount }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'redeem_code') {
            if (!input_code) return new Response(JSON.stringify({ error: "Missing Code" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });

            const codeUpper = String(input_code || '').trim().toUpperCase();
            const { data: codeData } = await supabaseAdmin.from('recharge_codes').select('*').eq('code', codeUpper).single();
            
            if (!codeData) return new Response(JSON.stringify({ error: "无效的充值码" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            if (codeData.is_used) return new Response(JSON.stringify({ error: "充值码已被使用" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            if (codeData.credits <= 0) return new Response(JSON.stringify({ error: "此代码不是充值码" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });

            const { data: rows } = await supabaseAdmin.from('profiles').select('credits, membership_tier, avatar').eq('id', user.id).order('created_at', { ascending: false }).limit(1);
            const profile = rows?.[0] ?? null;
            
            // Mark used
            await supabaseAdmin.from('recharge_codes').update({ is_used: true, used_by: user.id }).eq('id', codeData.id);
            
            // Add credits
            await supabaseAdmin.from('profiles').update({ credits: (profile?.credits || 0) + codeData.credits, membership_tier: 'vip' }).eq('id', user.id);
            
            // Log
            await supabaseAdmin.from('credit_logs').insert({
                user_id: user.id,
                amount: codeData.credits,
                type: 'recharge',
                description: `兑换充值码: ${codeUpper}`
            });

            try {
                const inferRmbAmountFromSettings = (credits: number): number => {
                    const cfg = (systemSettings as any)?.recharge_config;
                    const packages = Array.isArray(cfg?.packages) ? cfg.packages : [];
                    const hit = packages.find((p: any) => Math.floor(Number(p?.credits || 0)) === Math.floor(Number(credits || 0)));
                    const pkgAmount = hit ? Number(hit.amount) : NaN;
                    if (Number.isFinite(pkgAmount) && pkgAmount > 0) return pkgAmount;

                    const flex = cfg?.flex;
                    if (flex && (flex.enabled === undefined || !!flex.enabled)) {
                        const unitPrice = Number(flex.unit_price);
                        if (Number.isFinite(unitPrice) && unitPrice > 0) {
                            const base = Math.max(1, Math.floor(Number(credits || 0))) * unitPrice;
                            const tiers = Array.isArray(flex.discount_tiers) ? flex.discount_tiers : [];
                            let multiplier = 1;
                            for (const t of tiers) {
                                const threshold = Number(t?.threshold_amount);
                                const m = Number(t?.multiplier);
                                if (Number.isFinite(threshold) && Number.isFinite(m) && base >= threshold) {
                                    multiplier = m;
                                    break;
                                }
                            }
                            const amt = base * multiplier;
                            return Number.isFinite(amt) && amt > 0 ? amt : 0;
                        }
                    }
                    return 0;
                };

                const { meta: invitedMeta } = parseAvatarMeta(profile?.avatar);
                const inviterId = String(invitedMeta?.invited_by || '').trim();
                const rawAmount = Number((codeData as any)?.amount);
                const rmbAmount = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : inferRmbAmountFromSettings(codeData.credits);
                const percentageRaw = (systemSettings as any)?.cashback_percentage;
                const percentage = Math.max(0, Math.min(100, Number(percentageRaw ?? 30)));
                const cashback = Number.isFinite(rmbAmount) && rmbAmount > 0 ? Math.round(rmbAmount * (percentage / 100)) : 0;

                if (inviterId && inviterId !== user.id && cashback > 0) {
                    const desc = `邀请返现(兑换) from_user:${user.id} code:${codeUpper}`;
                    const { data: existing } = await supabaseAdmin
                        .from('credit_logs')
                        .select('id')
                        .eq('user_id', inviterId)
                        .eq('type', 'cashback')
                        .eq('description', desc)
                        .limit(1);

                    if (!existing || existing.length === 0) {
                        const { data: inviterRows } = await supabaseAdmin
                            .from('profiles')
                            .select('membership_tier, avatar')
                            .eq('id', inviterId)
                            .order('created_at', { ascending: false })
                            .limit(1);
                        const inviterProfile = inviterRows?.[0] ?? null;

                        if (inviterProfile && inviterProfile.membership_tier === 'vip') {
                            const { meta: inviterMeta, emoji: inviterEmoji } = parseAvatarMeta(inviterProfile.avatar);
                            const currentBalance = Math.max(0, toInt(inviterMeta?.cash_balance, 0));
                            const nextBalance = currentBalance + cashback;
                            const nextInviterMeta: any = { ...(inviterMeta || {}), emoji: inviterEmoji || '🔮', cash_balance: nextBalance };

                            const { error: cashbackUpErr } = await supabaseAdmin
                                .from('profiles')
                                .update({ avatar: JSON.stringify(nextInviterMeta) })
                                .eq('id', inviterId);
                            if (cashbackUpErr) throw cashbackUpErr;

                            const { error: cashbackLogErr } = await supabaseAdmin.from('credit_logs').insert({
                                user_id: inviterId,
                                amount: cashback,
                                type: 'cashback',
                                description: desc,
                            });
                            if (cashbackLogErr) throw cashbackLogErr;
                        }
                    }
                }

            } catch (e) {}

            return new Response(JSON.stringify({ success: true, credits: codeData.credits, membership_tier: 'vip' }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'bind_invite_code') {
            const raw = String((body as any)?.invite_code || '').trim();
            const inviteCode = raw.toUpperCase();
            if (!inviteCode) {
                return new Response(JSON.stringify({ error: 'Missing invite_code' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const { data: codeData } = await supabaseAdmin
                .from('recharge_codes')
                .select('*')
                .eq('code', inviteCode)
                .eq('credits', 0)
                .single();

            if (!codeData) {
                return new Response(JSON.stringify({ error: '无效的邀请码' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }
            if (codeData.is_used) {
                return new Response(JSON.stringify({ error: '邀请码已被使用' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const inviterId = codeData.created_by ? String(codeData.created_by) : '';
            if (!inviterId) {
                return new Response(JSON.stringify({ error: '邀请码缺少邀请人' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }
            if (inviterId === user.id) {
                return new Response(JSON.stringify({ error: 'Inviter cannot be self' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const { data: rows } = await supabaseAdmin
                .from('profiles')
                .select('avatar')
                .eq('id', user.id)
                .order('created_at', { ascending: false })
                .limit(1);
            const profile = rows?.[0] ?? null;
            const { meta, emoji } = parseAvatarMeta(profile?.avatar);
            const currentInviter = String((meta as any)?.invited_by || '').trim();
            if (currentInviter) {
                return new Response(JSON.stringify({ error: 'invited_by already set' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const nextMeta: any = { ...(meta || {}), emoji: emoji || '🔮', invited_by: inviterId };
            await supabaseAdmin
                .from('profiles')
                .update({ avatar: JSON.stringify(nextMeta) })
                .eq('id', user.id);

            await supabaseAdmin
                .from('recharge_codes')
                .update({ is_used: true, used_by: user.id })
                .eq('id', codeData.id);

            await supabaseAdmin.from('credit_logs').insert({
                user_id: user.id,
                amount: 0,
                type: 'invite_bind',
                description: `绑定邀请码: ${inviteCode}`
            });

            return new Response(JSON.stringify({ success: true, inviter_id: inviterId, invite_code: inviteCode }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'recalculate_cash_balance') {
            const { data: pRows } = await supabaseAdmin
                .from('profiles')
                .select('avatar')
                .eq('id', user.id)
                .order('created_at', { ascending: false })
                .limit(1);
            const prof = pRows?.[0] ?? null;
            const { meta, emoji } = parseAvatarMeta(prof?.avatar);

            const { data: logs } = await supabaseAdmin
                .from('credit_logs')
                .select('type, amount')
                .eq('user_id', user.id)
                .in('type', ['cashback', 'cash_exchange', 'cash_withdraw_request', 'cash_withdraw_cancel', 'cash_withdraw_rejected'])
                .order('created_at', { ascending: false })
                .limit(2000);

            let cash = 0;
            for (const l of (logs || [])) {
                const t = String((l as any)?.type || '');
                const rawAmt = Number((l as any)?.amount);
                const amt = Number.isFinite(rawAmt) ? rawAmt : 0;

                if (t === 'cashback') cash += amt;
                else if (t === 'cash_withdraw_request') cash += amt; // already negative
                else if (t === 'cash_withdraw_cancel') cash += amt;
                else if (t === 'cash_withdraw_rejected') cash += amt;
                else if (t === 'cash_exchange') cash -= Math.abs(amt); // historical logs may be positive
            }
            cash = Math.max(0, Math.trunc(cash));

            const { data: pendingRows } = await supabaseAdmin
                .from('cash_withdrawals')
                .select('amount')
                .eq('user_id', user.id)
                .eq('status', 'pending')
                .order('created_at', { ascending: false })
                .limit(2000);
            const frozen = Math.max(0, Math.trunc((pendingRows || []).reduce((sum: number, r: any) => sum + Math.max(0, Math.floor(Number(r?.amount || 0))), 0)));

            const nextMeta: any = { ...(meta || {}), emoji: emoji || '🔮', cash_balance: cash, cash_frozen: frozen };
            const { error: upErr } = await supabaseAdmin
                .from('profiles')
                .update({ avatar: JSON.stringify(nextMeta) })
                .eq('id', user.id);
            if (upErr) throw upErr;

            return new Response(JSON.stringify({ success: true, cash_balance: cash, cash_frozen: frozen }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'exchange_cash') {
            const raw = (body as any)?.amount;
            const amt = Math.floor(Number(raw || 0));
            if (!Number.isFinite(amt) || amt <= 0) {
                return new Response(JSON.stringify({ error: 'Invalid amount' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const { data: rows } = await supabaseAdmin
                .from('profiles')
                .select('credits, avatar')
                .eq('id', user.id)
                .order('created_at', { ascending: false })
                .limit(1);
            const profile = rows?.[0] ?? null;
            const currentCredits = profile?.credits ?? 0;

            const { meta, emoji } = parseAvatarMeta(profile?.avatar);
            const cashBalance = Math.max(0, toInt((meta as any)?.cash_balance, 0));
            if (cashBalance < amt) {
                return new Response(JSON.stringify({ error: '现金积分不足' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const nextMeta: any = { ...(meta || {}), emoji: emoji || '🔮', cash_balance: cashBalance - amt };
            const nextCredits = currentCredits + amt;

            await supabaseAdmin
                .from('profiles')
                .update({ credits: nextCredits, avatar: JSON.stringify(nextMeta) })
                .eq('id', user.id);

            await supabaseAdmin.from('credit_logs').insert({
                user_id: user.id,
                amount: -amt,
                type: 'cash_exchange',
                description: `现金兑换积分: ${amt}`
            });

            return new Response(JSON.stringify({ success: true, exchanged: amt, credits: nextCredits, cash_balance: cashBalance - amt }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'get_inviter_info') {
            const { data: rows } = await supabaseAdmin
                .from('profiles')
                .select('avatar')
                .eq('id', user.id)
                .order('created_at', { ascending: false })
                .limit(1);
            const profile = rows?.[0] ?? null;
            const { meta } = parseAvatarMeta(profile?.avatar);
            const inviterId = String((meta as any)?.invited_by || '').trim();
            if (!inviterId) {
                return new Response(JSON.stringify({ success: true, inviter_id: null, inviter_username: null }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
            }
            const { data: inviterRows } = await supabaseAdmin
                .from('profiles')
                .select('username')
                .eq('id', inviterId)
                .order('created_at', { ascending: false })
                .limit(1);
            const inviterUsername = inviterRows?.[0]?.username ?? null;
            return new Response(JSON.stringify({ success: true, inviter_id: inviterId, inviter_username: inviterUsername }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'create_invite_code') {
            const { data: rows } = await supabaseAdmin
                .from('profiles')
                .select('membership_tier')
                .eq('id', user.id)
                .order('created_at', { ascending: false })
                .limit(1);
            const profile = rows?.[0] ?? null;
            if (!profile || profile.membership_tier !== 'vip') {
                return new Response(JSON.stringify({ error: 'VIP only' }), { status: 403, headers: { ...headers, "Content-Type": "application/json" } });
            }

            let code = '';
            for (let i = 0; i < 6; i++) {
                const candidate = 'INV-' + Math.random().toString(36).substring(2, 8).toUpperCase();
                const { data: existing } = await supabaseAdmin
                    .from('recharge_codes')
                    .select('id')
                    .eq('code', candidate)
                    .limit(1);
                if (!existing || existing.length === 0) {
                    code = candidate;
                    break;
                }
            }
            if (!code) {
                return new Response(JSON.stringify({ error: 'Failed to generate code' }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }

            await supabaseAdmin.from('recharge_codes').insert({ code, credits: 0, created_by: user.id });
            return new Response(JSON.stringify({ success: true, code }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'get_my_invite_codes') {
            const safeLimit = Math.max(1, Math.min(Math.floor(Number((body as any)?.limit || 50)), 100));
            const { data: list } = await supabaseAdmin
                .from('recharge_codes')
                .select('*')
                .eq('credits', 0)
                .eq('created_by', user.id)
                .order('created_at', { ascending: false })
                .limit(safeLimit);

            const usedByIds = Array.from(new Set((list || []).filter((c: any) => c.used_by).map((c: any) => c.used_by)));
            const { data: profiles } = usedByIds.length
                ? await supabaseAdmin.from('profiles').select('id, username').in('id', usedByIds)
                : { data: [] as any[] };
            const map: any = {};
            (profiles || []).forEach((p: any) => map[p.id] = p.username);

            const enriched = (list || []).map((c: any) => ({
                ...c,
                used_by_username: c.used_by ? (map[c.used_by] || null) : null
            }));

            return new Response(JSON.stringify({ success: true, invite_codes: enriched }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'get_withdrawals') {
            const safeLimit = Math.max(1, Math.min(Math.floor(Number((body as any)?.limit || 30)), 100));
            const { data: rows } = await supabaseAdmin
                .from('cash_withdrawals')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(safeLimit);
            return new Response(JSON.stringify({ success: true, withdrawals: rows || [] }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'request_withdrawal') {
            const rawAmount = (body as any)?.amount;
            const amt = Math.floor(Number(rawAmount || 0));
            const method = String((body as any)?.method || 'alipay').trim() || 'alipay';
            const account = String((body as any)?.account || '').trim();
            const accountName = String((body as any)?.account_name || '').trim();
            const note = String((body as any)?.note || '').trim();

            if (!Number.isFinite(amt) || amt <= 0) {
                return new Response(JSON.stringify({ error: 'Invalid amount' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }
            if (!account) {
                return new Response(JSON.stringify({ error: 'Missing account' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const { data: profileRows } = await supabaseAdmin
                .from('profiles')
                .select('avatar')
                .eq('id', user.id)
                .order('created_at', { ascending: false })
                .limit(1);
            const profile = profileRows?.[0] ?? null;
            const { meta, emoji } = parseAvatarMeta(profile?.avatar);
            const cashBalance = Math.max(0, toInt((meta as any)?.cash_balance, 0));
            const cashFrozen = Math.max(0, toInt((meta as any)?.cash_frozen, 0));
            if (cashBalance < amt) {
                return new Response(JSON.stringify({ error: '现金积分不足' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const nextMeta: any = {
                ...(meta || {}),
                emoji: emoji || '🔮',
                cash_balance: cashBalance - amt,
                cash_frozen: cashFrozen + amt
            };

            await supabaseAdmin
                .from('profiles')
                .update({ avatar: JSON.stringify(nextMeta) })
                .eq('id', user.id);

            const { data: inserted, error: insErr } = await supabaseAdmin
                .from('cash_withdrawals')
                .insert({
                    user_id: user.id,
                    amount: amt,
                    method,
                    account,
                    account_name: accountName || null,
                    note: note || null,
                    status: 'pending'
                })
                .select('id')
                .single();
            if (insErr) {
                await supabaseAdmin
                    .from('profiles')
                    .update({ avatar: JSON.stringify({ ...(meta || {}), emoji: emoji || '🔮', cash_balance: cashBalance, cash_frozen: cashFrozen }) })
                    .eq('id', user.id);
                throw insErr;
            }

            await supabaseAdmin.from('credit_logs').insert({
                user_id: user.id,
                amount: -amt,
                type: 'cash_withdraw_request',
                description: `提现申请: ${amt}`
            });

            return new Response(JSON.stringify({ success: true, id: inserted?.id, cash_balance: cashBalance - amt, cash_frozen: cashFrozen + amt }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        if (mode === 'cancel_withdrawal') {
            const withdrawalId = String((body as any)?.id || '').trim();
            if (!withdrawalId) {
                return new Response(JSON.stringify({ error: 'Missing id' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const { data: wRow } = await supabaseAdmin
                .from('cash_withdrawals')
                .select('*')
                .eq('id', withdrawalId)
                .eq('user_id', user.id)
                .single();
            if (!wRow) {
                return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { ...headers, "Content-Type": "application/json" } });
            }
            if (wRow.status !== 'pending') {
                return new Response(JSON.stringify({ error: 'Not cancellable' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
            }

            const amt = Math.max(0, Math.floor(Number(wRow.amount || 0)));

            const { data: profileRows } = await supabaseAdmin
                .from('profiles')
                .select('avatar')
                .eq('id', user.id)
                .order('created_at', { ascending: false })
                .limit(1);
            const profile = profileRows?.[0] ?? null;
            const { meta, emoji } = parseAvatarMeta(profile?.avatar);
            const cashBalance = Math.max(0, toInt((meta as any)?.cash_balance, 0));
            const cashFrozen = Math.max(0, toInt((meta as any)?.cash_frozen, 0));

            const nextMeta: any = {
                ...(meta || {}),
                emoji: emoji || '🔮',
                cash_balance: cashBalance + amt,
                cash_frozen: Math.max(0, cashFrozen - amt)
            };

            await supabaseAdmin
                .from('profiles')
                .update({ avatar: JSON.stringify(nextMeta) })
                .eq('id', user.id);

            await supabaseAdmin
                .from('cash_withdrawals')
                .update({ status: 'cancelled' })
                .eq('id', withdrawalId)
                .eq('user_id', user.id);

            await supabaseAdmin.from('credit_logs').insert({
                user_id: user.id,
                amount: amt,
                type: 'cash_withdraw_cancel',
                description: `取消提现: ${amt}`
            });

            return new Response(JSON.stringify({ success: true, cash_balance: cashBalance + amt, cash_frozen: Math.max(0, cashFrozen - amt) }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }
        
        if (mode === 'get_credit_logs') {
            const { data: logs } = await supabaseAdmin.from('credit_logs').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20);
            return new Response(JSON.stringify({ success: true, logs }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        return new Response(JSON.stringify({ error: "Mode not implemented or unknown" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });

    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
    }
}