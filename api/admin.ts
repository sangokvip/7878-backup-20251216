import { GoogleGenAI } from "@google/genai";
import { createClient } from '@supabase/supabase-js';
import { DEFAULT_PROMPTS, DEFAULT_HARD_QUESTIONS } from '../lib/server-constants';

export const config = {
  runtime: 'edge',
};

const uploadToVPS = async (base64Data: string, filename: string): Promise<string | null> => {
    if (!VPS_UPLOAD_URL || VPS_UPLOAD_URL.includes("your-domain.com")) return null;

    try {
        const response = await fetch(VPS_UPLOAD_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Upload-Key': VPS_UPLOAD_KEY
            },
            body: JSON.stringify({
                image: base64Data,
                filename: filename
            })
        });

        if (!response.ok) return null;

        const data = await response.json();
        if (data.success && data.url) {
            return data.url;
        }
        return null;
    } catch (e) {
        return null;
    }
};

const shuffleKeys = (keys: string[]) => {
    const arr = [...keys];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
};

const parseInvitedBy = (avatarRaw?: string): string => {
    if (!avatarRaw) return '';
    try {
        const parsed = JSON.parse(String(avatarRaw));
        const invited = parsed && typeof parsed === 'object' ? (parsed as any).invited_by : '';
        return String(invited || '').trim();
    } catch {
        return '';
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

const generateTextWithFreeKeyFailover = async (
    supabaseAdmin: any,
    systemSettings: any,
    prompt: string,
    model: string,
    config?: any
) => {
    const candidates = getFreeKeys(systemSettings);
    const available = candidates.filter(k => !isFreeKeyDisabledToday(k, systemSettings));
    const fallbacks = shuffleKeys((available.length > 0 ? available : candidates).map(k => String(k || '').trim()).filter(Boolean));

    let lastErr: any = null;
    for (const apiKey of fallbacks) {
        try {
            const ai = new GoogleGenAI({ apiKey });
            const result = await ai.models.generateContent({ model, contents: prompt, ...(config ? { config } : {}) });
            return result;
        } catch (e: any) {
            lastErr = e;
            if (shouldDisableFreeKeyForToday(e)) {
                await markFreeKeyDisabledToday(supabaseAdmin, apiKey, e);
                continue;
            }
            throw e;
        }
    }

    throw lastErr || new Error('暂无可用的 API Key');
};

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const VPS_UPLOAD_URL = (process.env.VITE_VPS_UPLOAD_URL || process.env.VPS_UPLOAD_URL || "").trim();
const VPS_UPLOAD_KEY = (process.env.VITE_VPS_UPLOAD_KEY || process.env.VPS_UPLOAD_KEY || "").trim();

// --- HELPER: Resolve API Key ---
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

const shouldDisableFreeKeyForToday = (e: any) => isLikelyQuotaOrRateLimitError(e) || isLikelyInvalidKeyError(e) || isLikelyModelOverloadedError(e);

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
    return Array.from(new Set(merged));
};

const resolveApiKey = (type: 'image' | 'text', settings?: any): string => {
    if (type === 'image') {
        if (settings?.api_keys?.paid) return String(settings.api_keys.paid || '').trim();
        return (process.env.PAID_API_KEY || process.env.API_KEY || "").trim();
    }

    const candidates = getFreeKeys(settings);
    const available = candidates.filter(k => !isFreeKeyDisabledToday(k, settings));
    if (available.length > 0) return available[Math.floor(Math.random() * available.length)];

    return (process.env.API_KEY || "").trim();
};

const markFreeKeyDisabledToday = async (supabaseAdmin: any, key: string, e: any) => {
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
        // best-effort
    }
};

export default async function handler(req: Request) {
  const headers = {
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (req.method === 'OPTIONS') return new Response("ok", { headers });
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: '请求方法不支持' }), { status: 405, headers: { ...headers, "Content-Type": "application/json" } });

  if (!supabaseUrl || !supabaseServiceKey) {
      return new Response(JSON.stringify({ error: "系统配置错误：缺少数据库凭据" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
  }

  // Cast to any to avoid type errors
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
  }) as any;

  // --- HELPER: System Config ---
  const ensureSystemConfigProfile = async () => {
      const { data: rows } = await supabaseAdmin.from('profiles').select('*').eq('username', 'SYSTEM_CONFIG').order('created_at', { ascending: false }).limit(1);
      const profile = rows?.[0] ?? null;
      if (profile) return profile;

      let userId = '00000000-0000-0000-0000-000000000000'; 
      const { data: newAuth } = await supabaseAdmin.auth.admin.createUser({ email: 'system_config@adamtarot.com', password: 'sys_' + Math.random().toString(36), email_confirm: true, user_metadata: { username: 'SYSTEM_CONFIG' } });
      if (newAuth.user) userId = newAuth.user.id;
      else { const { data } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 }); const existing = data?.users?.find((u: any) => u.email === 'system_config@adamtarot.com'); if (existing) userId = existing.id; }
      const initialSettings = {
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
                  { id: 'vip', title: '尊享包', credits: 78, amount: '50.00', enabled: true }
              ],
              flex: {
                  enabled: true,
                  title: '随心包',
                  unit_price: 1,
                  discount_tiers: [
                      { threshold_amount: 500, multiplier: 0.6 },
                      { threshold_amount: 100, multiplier: 0.7 }
                  ]
              }
          }
      };
      const { data: newProfile } = await supabaseAdmin.from('profiles').insert({ id: userId, username: 'SYSTEM_CONFIG', credits: 5, role: 'admin', avatar: JSON.stringify(initialSettings) }).select().single();
      return newProfile;
  };

  const getSystemSettings = async () => {
      const { data: cfgRows, error } = await supabaseAdmin.from('profiles').select('avatar').eq('username', 'SYSTEM_CONFIG').order('created_at', { ascending: false }).limit(1);
      let config = cfgRows?.[0] ?? null;
      if (error || !config) { const profile = await ensureSystemConfigProfile(); if (profile) config = { avatar: profile.avatar }; }
      let currentSettings: any = {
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
          cost_config: {},
          prompt_config: {},
          api_keys: {},
          quiz_questions: DEFAULT_HARD_QUESTIONS,
          quiz_config: { total: 10, distribution: { easy: 3, medium: 4, hard: 3 } },
          card_overrides: {},
          recharge_config: {
              packages: [
                  { id: 'trial', title: '体验包', credits: 10, amount: '10.00', enabled: true },
                  { id: 'vip', title: '尊享包', credits: 78, amount: '50.00', enabled: true }
              ],
              flex: {
                  enabled: true,
                  title: '随心包',
                  unit_price: 1,
                  discount_tiers: [
                      { threshold_amount: 500, multiplier: 0.6 },
                      { threshold_amount: 100, multiplier: 0.7 }
                  ]
              }
          }
      };
      if (config?.avatar) { try { const parsed = JSON.parse(config.avatar); currentSettings = { ...currentSettings, ...parsed }; } catch(e){} }
      return currentSettings;
  };

  try {
    const authHeader = req.headers.get('Authorization');
    let user = null;
    let authErrorMsg = "";

    if (authHeader) {
        const token = authHeader.replace(/^Bearer\s+/i, '');
        if (token) {
            try {
                // IMPORTANT: Explicitly catch verify errors here
                const { data: { user: u }, error: authError } = await supabaseAdmin.auth.getUser(token);
                if (!authError && u) {
                    user = u;
                } else if (authError) {
                    authErrorMsg = authError.message;
                }
            } catch (authEx: any) {
                if (authEx.message && (authEx.message.includes("JWSInvalidSignature") || authEx.message.includes("JWSError"))) {
                    return new Response(JSON.stringify({ 
                        error: "系统配置不一致：前后端使用了不同的 Supabase 凭据，请重新构建并部署前端" 
                    }), { status: 401, headers: { ...headers, "Content-Type": "application/json" } });
                }
                authErrorMsg = authEx.message;
            }
        }
    }

    if (!user) {
        return new Response(JSON.stringify({ error: "未登录或登录已过期，请重新登录" }), { status: 401, headers: { ...headers, "Content-Type": "application/json" } });
    }

    const { data: rows } = await supabaseAdmin.from('profiles').select('*').eq('id', user.id).order('created_at', { ascending: false }).limit(1);
    const profile = rows?.[0] ?? null;
    if (!profile || profile.role !== 'admin') return new Response(JSON.stringify({ error: "权限不足：仅管理员可访问" }), { status: 403, headers: { ...headers, "Content-Type": "application/json" } });

    const body = await req.json();
    const { 
        mode, 
        raw_prompt, 
        count, 
        difficulty, 
        quiz_questions, 
        card_id, 
        image_base64, 
        category, 
        settings, 
        credits, 
        amount,
        withdrawal_id,
        admin_note,
        inviter,
        target_user_id, 
        new_password, 
        reading_id,
        tier, // for update tier
        // Pagination & Search params
        page = 1,
        pageSize = 20,
        search = '',
        sortField = 'created_at',
        sortOrder = 'desc'
    } = body;

    const systemSettings = await getSystemSettings();

    if (mode === 'admin_optimize_prompt') {
         const apiKey = resolveApiKey('text', systemSettings);
         if (!apiKey) return new Response(JSON.stringify({ error: "系统未配置 AI 接口密钥，请联系管理员" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
         const template = getPromptTemplate(systemSettings, 'admin_optimize_prompt') ||
            `请将以下提示词润色为更适合大模型使用的版本。只返回润色后的文本。
{{raw_prompt}}`;
         const prompt = applyTemplate(template, { raw_prompt: raw_prompt || '' });
         const result = await generateTextWithFreeKeyFailover(
            supabaseAdmin,
            systemSettings,
            prompt,
            'gemini-2.5-flash'
         );
         return new Response(JSON.stringify({ success: true, optimized_prompt: result.text }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    
    if (mode === 'admin_generate_quiz_questions') {
         const apiKey = resolveApiKey('text', systemSettings);
         if (!apiKey) return new Response(JSON.stringify({ error: "系统未配置 AI 接口密钥，请联系管理员" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
         const genCount = Math.min(Math.max(count || 5, 1), 10);
         const template = getPromptTemplate(systemSettings, 'quiz_generation') || DEFAULT_PROMPTS.quiz_generation;
         const prompt = applyTemplate(template, { count: String(genCount), difficulty: difficulty || 'medium' });
         const result = await generateTextWithFreeKeyFailover(
            supabaseAdmin,
            systemSettings,
            prompt,
            'gemini-2.5-flash',
            { responseMimeType: 'application/json' }
         );
         return new Response(JSON.stringify({ success: true, generated: result.text }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    
    if (mode === 'admin_update_quiz_bank') {
        const config = await ensureSystemConfigProfile();
        let currentSettings = {}; if (config.avatar) try { currentSettings = JSON.parse(config.avatar); } catch(e){}
        await supabaseAdmin.from('profiles').update({ avatar: JSON.stringify({ ...currentSettings, quiz_questions }) }).eq('username', 'SYSTEM_CONFIG');
        return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_set_card_face') {
        if (!card_id || !image_base64) return new Response(JSON.stringify({ error: "Missing data" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
        const config = await ensureSystemConfigProfile();
        let currentSettings: any = {}; if (config.avatar) try { currentSettings = JSON.parse(config.avatar); } catch(e){}
        const cardOverrides = currentSettings.card_overrides || {};
        cardOverrides[card_id] = image_base64;
        await supabaseAdmin.from('profiles').update({ avatar: JSON.stringify({ ...currentSettings, card_overrides: cardOverrides }) }).eq('username', 'SYSTEM_CONFIG');
        return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_fetch_users') {
        const safePage = Math.max(1, parseInt(String(page || 1), 10) || 1);
        const safePageSize = Math.max(1, Math.min(parseInt(String(pageSize || 20), 10) || 20, 100));
        const safeSearch = typeof search === 'string' ? search.trim() : '';
        const safeSortField = (sortField === 'credits' || sortField === 'created_at') ? sortField : 'created_at';
        const safeSortOrder = (sortOrder === 'asc' || sortOrder === 'desc') ? sortOrder : 'desc';
        const ascending = safeSortOrder === 'asc';

        let countQuery = supabaseAdmin
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .neq('username', 'SYSTEM_CONFIG');

        let dataQuery = supabaseAdmin
            .from('profiles')
            .select('id, username, created_at, credits, avatar, membership_tier, role')
            .neq('username', 'SYSTEM_CONFIG');

        if (safeSearch) {
            const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safeSearch);
            const orExpr = isUUID
                ? `username.ilike.%${safeSearch}%,id.eq.${safeSearch}`
                : `username.ilike.%${safeSearch}%`;
            countQuery = countQuery.or(orExpr);
            dataQuery = dataQuery.or(orExpr);
        }

        // Stable ordering to ensure pagination doesn't repeat/skip when primary field ties.
        dataQuery = dataQuery
            .order(safeSortField, { ascending })
            .order('id', { ascending: true });

        const from = (safePage - 1) * safePageSize;
        const to = from + safePageSize - 1;
        dataQuery = dataQuery.range(from, to);

        const vipCountQuery = supabaseAdmin
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .eq('membership_tier', 'vip')
            .neq('username', 'SYSTEM_CONFIG');

        const freeCountQuery = supabaseAdmin
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .neq('username', 'SYSTEM_CONFIG')
            .or('membership_tier.is.null,membership_tier.eq.free');

        const [countRes, dataRes, vipCountRes, freeCountRes] = await Promise.all([countQuery, dataQuery, vipCountQuery, freeCountQuery]);
        if (countRes.error) throw countRes.error;
        if (dataRes.error) throw dataRes.error;

        const pageUsers = (dataRes.data || []) as any[];

        const inviterIds = Array.from(
            new Set(
                pageUsers
                    .map((u: any) => parseInvitedBy(u.avatar))
                    .map((s: string) => String(s || '').trim())
                    .filter(Boolean)
            )
        );

        const inviterMap: Record<string, string> = {};
        if (inviterIds.length > 0) {
            const { data: inviterRows } = await supabaseAdmin
                .from('profiles')
                .select('id, username')
                .in('id', inviterIds)
                .order('created_at', { ascending: false });
            (inviterRows || []).forEach((r: any) => {
                if (!inviterMap[r.id]) inviterMap[r.id] = r.username;
            });
        }

        const invitedCountMap: Record<string, number> = {};
        {
            const scanPageSize = 1000;
            const maxScan = 20_000;
            let from = 0;
            while (from < maxScan) {
                const to = from + scanPageSize - 1;
                const { data: avatarRows, error: avatarErr } = await supabaseAdmin
                    .from('profiles')
                    .select('id, avatar')
                    .neq('username', 'SYSTEM_CONFIG')
                    .range(from, to);
                if (avatarErr) throw avatarErr;
                const list = (avatarRows || []) as any[];
                if (list.length === 0) break;
                list.forEach((r: any) => {
                    const inviterId = parseInvitedBy(r.avatar);
                    if (!inviterId) return;
                    invitedCountMap[inviterId] = (invitedCountMap[inviterId] || 0) + 1;
                });
                if (list.length < scanPageSize) break;
                from += scanPageSize;
            }
        }

        const enrichedUsers = pageUsers.map((u: any) => {
            const inviterId = parseInvitedBy(u.avatar);
            const { meta } = parseAvatarMeta(u.avatar);
            const cashBalance = Math.max(0, toInt((meta as any)?.cash_balance, 0));
            return {
                ...u,
                inviter_id: inviterId || null,
                inviter_username: inviterId ? (inviterMap[inviterId] || null) : null,
                invited_count: invitedCountMap[u.id] || 0,
                cash_balance: cashBalance,
            };
        });

        return new Response(
            JSON.stringify({
                success: true,
                users: enrichedUsers,
                totalCount: countRes.count || 0,
                vipCount: vipCountRes.count || 0,
                freeCount: freeCountRes.count || 0
            }),
            { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    if (mode === 'admin_fetch_invited_users') {
        const targetId = String(target_user_id || '').trim();
        if (!targetId) {
            return new Response(JSON.stringify({ error: 'Missing target_user_id' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
        }

        const scanPageSize = 1000;
        const maxScan = 20_000;
        let from = 0;
        const invited: any[] = [];

        while (from < maxScan) {
            const to = from + scanPageSize - 1;
            const { data: rows, error } = await supabaseAdmin
                .from('profiles')
                .select('id, username, created_at, credits, avatar, membership_tier, role')
                .neq('username', 'SYSTEM_CONFIG')
                .range(from, to);
            if (error) throw error;
            const list = (rows || []) as any[];
            if (list.length === 0) break;

            list.forEach((r: any) => {
                const inviterId = parseInvitedBy(r.avatar);
                if (inviterId !== targetId) return;
                const { meta } = parseAvatarMeta(r.avatar);
                const cashBalance = Math.max(0, toInt((meta as any)?.cash_balance, 0));
                invited.push({
                    ...r,
                    cash_balance: cashBalance,
                });
            });

            if (list.length < scanPageSize) break;
            from += scanPageSize;
        }

        invited.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

        return new Response(
            JSON.stringify({ success: true, users: invited }),
            { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    if (mode === 'admin_fetch_recharge_logs') {
        const safePage = Math.max(1, parseInt(String(page || 1), 10) || 1);
        const safePageSize = Math.max(1, Math.min(parseInt(String(pageSize || 50), 10) || 50, 100));
        const safeSearch = typeof search === 'string' ? search.trim() : '';

        let query = supabaseAdmin
            .from('credit_logs')
            .select('*', { count: 'exact' })
            .eq('type', 'recharge');

        if (safeSearch) {
            const { data: matchedUsers } = await supabaseAdmin
                .from('profiles')
                .select('id')
                .ilike('username', `%${safeSearch}%`);

            const matchedIds = matchedUsers?.map((u: any) => u.id) || [];
            if (matchedIds.length > 0) {
                query = query.in('user_id', matchedIds);
            } else {
                const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(safeSearch);
                if (isUUID) {
                    query = query.eq('user_id', safeSearch);
                } else {
                    return new Response(JSON.stringify({ success: true, logs: [], totalCount: 0 }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
                }
            }
        }

        const from = (safePage - 1) * safePageSize;
        const to = from + safePageSize - 1;
        query = query.order('created_at', { ascending: false }).range(from, to);

        const { data: logs, count: totalCount, error } = await query;
        if (error) throw error;

        const userIds = Array.from(new Set((logs || []).map((l: any) => l.user_id)));
        const { data: profiles } = userIds.length
            ? await supabaseAdmin.from('profiles').select('id, username').in('id', userIds)
            : { data: [] as any[] };
        const userMap: any = {};
        (profiles || []).forEach((p: any) => {
            userMap[p.id] = p.username;
        });

        const enriched = (logs || []).map((l: any) => ({
            ...l,
            username: userMap[l.user_id] || 'Unknown User'
        }));

        return new Response(JSON.stringify({ success: true, logs: enriched, totalCount: totalCount || 0 }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_fetch_data') {
        const [rechargeRes, inviteRes] = await Promise.all([
            supabaseAdmin.from('recharge_codes').select('*').gt('credits', 0).order('created_at', { ascending: false }).limit(50),
            supabaseAdmin.from('recharge_codes').select('*').eq('credits', 0).order('created_at', { ascending: false }).limit(50)
        ]);

        const rechargeCodes = rechargeRes.data || [];
        const inviteCodes = inviteRes.data || [];
        
        const enrich = async (list: any[]) => {
             if (!list) return [];
             const usedByIds = Array.from(new Set(list.filter(c => c.used_by).map(c => c.used_by)));
             if (usedByIds.length === 0) return list;
             const { data: profiles } = await supabaseAdmin.from('profiles').select('id, username').in('id', usedByIds);
             const map: any = {}; profiles?.forEach((p:any) => map[p.id] = p.username);
             return list.map(c => ({...c, used_by_username: c.used_by ? map[c.used_by] : null}));
        };

        return new Response(JSON.stringify({ 
            success: true, 
            users: [], 
            codes: await enrich(rechargeCodes), 
            inviteCodes: await enrich(inviteCodes), 
            settings: systemSettings, 
            defaultPrompts: DEFAULT_PROMPTS
        }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    
    if (mode === 'admin_fetch_all_readings') {
        let selectFields = '*';
        // Optimization: Even for Divination, select everything but we will post-process to truncate
        let query = supabaseAdmin
            .from('readings')
            .select(selectFields, { count: 'exact' });
        
        // Category Filtering
        if (category === 'divination') query = query.not('spread_name', 'in', '("SPIRIT_CARD_ART","SYSTEM_LEARNING_PLAN")');
        else if (category === 'art') query = query.eq('spread_name', 'SPIRIT_CARD_ART');
        else if (category === 'plan') query = query.eq('spread_name', 'SYSTEM_LEARNING_PLAN');

        // Search by User (Username) Logic
        if (search) {
            const { data: matchedUsers } = await supabaseAdmin
                .from('profiles')
                .select('id')
                .ilike('username', `%${search}%`);
            
            const matchedIds = matchedUsers?.map(u => u.id) || [];
            if (matchedIds.length > 0) {
                query = query.in('user_id', matchedIds);
            } else {
                const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search);
                if (isUUID) {
                    query = query.eq('user_id', search);
                } else {
                    return new Response(JSON.stringify({ success: true, readings: [], totalCount: 0 }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
                }
            }
        }

        // Pagination
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        query = query.order('created_at', { ascending: false }).range(from, to);

        const { data: readings, count: totalCount, error } = await query;
        
        if (error) throw error;

        // Enrich with Usernames & Process Interpretation for Performance
        const userIds = Array.from(new Set(readings?.map((r: any) => r.user_id)));
        const { data: profiles } = await supabaseAdmin.from('profiles').select('id, username').in('id', userIds);
        const userMap: any = {}; profiles?.forEach((p:any) => userMap[p.id] = p.username);

        const enriched = readings?.map((r: any) => {
            // Determine Status and Create Summary
            const rawText = r.interpretation || '';
            let status = 'success';
            if (!rawText) {
                status = 'empty';
            } else if (rawText.includes('[Error') || rawText.includes('Connection failed') || rawText.includes('积分不足') || rawText.includes('Server Error')) {
                status = 'error';
            }

            // Truncate interpretation heavily for list view to save bandwidth
            // For art, we keep the URL. For text, we trim.
            let summary = rawText;
            if (r.spread_name !== 'SPIRIT_CARD_ART' && rawText.length > 80) {
                summary = rawText.substring(0, 80) + '...';
            }

            return { 
                ...r, 
                username: userMap[r.user_id] || 'Unknown User',
                interpretation: summary, // Replace full text with summary
                status: status, // Flag for UI
                full_loaded: false // Flag to tell frontend this is not the full record
            };
        });
        
        return new Response(JSON.stringify({ success: true, readings: enriched || [], totalCount: totalCount || 0 }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_get_reading_detail') {
        if (!reading_id) return new Response(JSON.stringify({ error: "Missing ID" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
        const { data } = await supabaseAdmin.from('readings').select('interpretation').eq('id', reading_id).single();
        return new Response(JSON.stringify({ success: true, interpretation: data?.interpretation }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_migrate_spirit_plaza_images') {
        const requestedBatchSize = typeof body?.batchSize === 'number' ? body.batchSize : 10;
        const batchSize = Math.max(1, Math.min(requestedBatchSize, 30));

        if (!VPS_UPLOAD_URL || VPS_UPLOAD_URL.includes('your-domain.com')) {
            return new Response(JSON.stringify({ success: false, error: 'VPS upload not configured' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
        }

        const beforeCountRes = await supabaseAdmin
            .from('readings')
            .select('id', { count: 'exact', head: true })
            .eq('spread_name', 'SPIRIT_CARD_ART')
            .like('interpretation', 'data:%');
        const beforeRemaining = beforeCountRes?.count || 0;

        const { data: rows, error } = await supabaseAdmin
            .from('readings')
            .select('id, question, cards, interpretation')
            .eq('spread_name', 'SPIRIT_CARD_ART')
            .like('interpretation', 'data:%')
            .order('created_at', { ascending: false })
            .limit(batchSize);

        if (error) throw error;

        const list = Array.isArray(rows) ? rows : [];
        let migrated = 0;
        let failed = 0;

        for (const r of list) {
            try {
                const base64 = String(r?.interpretation || '');
                if (!base64.startsWith('data:')) {
                    continue;
                }

                const metaCardName = r?.cards?.cardName || r?.question || 'spirit';
                const safeCard = String(metaCardName || 'spirit').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_\-\u4e00-\u9fa5]/g, '');
                const filename = `spirit_${safeCard}_${r.id}.png`;
                const url = await uploadToVPS(base64, filename);
                if (!url) {
                    failed += 1;
                    continue;
                }

                const { error: upErr } = await supabaseAdmin
                    .from('readings')
                    .update({ interpretation: url })
                    .eq('id', r.id);

                if (upErr) {
                    failed += 1;
                    continue;
                }

                migrated += 1;
            } catch (e) {
                failed += 1;
            }
        }

        const afterCountRes = await supabaseAdmin
            .from('readings')
            .select('id', { count: 'exact', head: true })
            .eq('spread_name', 'SPIRIT_CARD_ART')
            .like('interpretation', 'data:%');
        const remaining = afterCountRes?.count || 0;

        return new Response(JSON.stringify({
            success: true,
            scanned: list.length,
            migrated,
            failed,
            remaining,
            beforeRemaining
        }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_update_settings') {
         const config = await ensureSystemConfigProfile();
         let currentSettings = { reg_mode: 'open' }; if (config.avatar) try { currentSettings = JSON.parse(config.avatar); } catch(e){}
         await supabaseAdmin.from('profiles').update({ avatar: JSON.stringify({ ...currentSettings, ...settings }) }).eq('username', 'SYSTEM_CONFIG');
         return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_create_invite') {
         const code = 'INV-' + Math.random().toString(36).substring(2, 8).toUpperCase();
         await supabaseAdmin.from('recharge_codes').insert({ code, credits: 0, created_by: user.id });
         return new Response(JSON.stringify({ success: true, code }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    if (mode === 'admin_create_code') {
         const code = Math.random().toString(36).substring(2, 10).toUpperCase();
         const safeCredits = typeof credits === 'number' && Number.isFinite(credits) ? credits : Number(credits);
         const safeAmount = typeof amount === 'number' && Number.isFinite(amount) ? amount : Number(amount);
         await supabaseAdmin.from('recharge_codes').insert({
             code,
             credits: (Number.isFinite(safeCredits) ? safeCredits : 1) || 1,
             created_by: user.id,
             ...(Number.isFinite(safeAmount) ? { amount: safeAmount } : {})
         });
         return new Response(JSON.stringify({ success: true, code }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_rebind_inviter') {
        const targetId = String(target_user_id || '').trim();
        const inviterRaw = String((inviter as any) ?? '').trim();
        if (!targetId) {
            return new Response(JSON.stringify({ error: 'Missing target_user_id' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
        }

        let inviterId: string | null = null;
        let inviterCode: string | null = null;

        if (inviterRaw) {
            const upper = inviterRaw.toUpperCase();
            if (upper.startsWith('INV-')) {
                inviterCode = upper;
                const { data: codeRow } = await supabaseAdmin
                    .from('recharge_codes')
                    .select('created_by')
                    .eq('code', inviterCode)
                    .eq('credits', 0)
                    .limit(1);
                const createdBy = codeRow?.[0]?.created_by;
                if (!createdBy) {
                    return new Response(JSON.stringify({ error: 'Invalid invite code' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
                }
                inviterId = String(createdBy);
            } else {
                const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(inviterRaw);
                if (isUuid) {
                    const { data: p } = await supabaseAdmin
                        .from('profiles')
                        .select('id')
                        .eq('id', inviterRaw)
                        .limit(1);
                    if (!p || p.length === 0) {
                        return new Response(JSON.stringify({ error: 'Inviter not found' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
                    }
                    inviterId = inviterRaw;
                } else {
                    const { data: p } = await supabaseAdmin
                        .from('profiles')
                        .select('id')
                        .ilike('username', inviterRaw)
                        .neq('username', 'SYSTEM_CONFIG')
                        .limit(1);
                    const pid = p?.[0]?.id;
                    if (!pid) {
                        return new Response(JSON.stringify({ error: 'Inviter not found' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
                    }
                    inviterId = String(pid);
                }
            }
        }

        if (inviterId && inviterId === targetId) {
            return new Response(JSON.stringify({ error: 'Inviter cannot be self' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
        }

        const { data: tRows } = await supabaseAdmin
            .from('profiles')
            .select('avatar')
            .eq('id', targetId)
            .order('created_at', { ascending: false })
            .limit(1);
        const targetProfile = tRows?.[0] ?? null;
        if (!targetProfile) {
            return new Response(JSON.stringify({ error: 'Target not found' }), { status: 404, headers: { ...headers, "Content-Type": "application/json" } });
        }

        const { meta, emoji } = parseAvatarMeta(targetProfile.avatar);
        const nextMeta: any = { ...(meta || {}), emoji: emoji || '🔮' };
        if (inviterId) {
            nextMeta.invited_by = inviterId;
        } else {
            try { delete nextMeta.invited_by; } catch (e) {}
        }

        await supabaseAdmin
            .from('profiles')
            .update({ avatar: JSON.stringify(nextMeta) })
            .eq('id', targetId);

        await supabaseAdmin.from('credit_logs').insert({
            user_id: targetId,
            amount: 0,
            type: 'admin_rebind_inviter',
            description: `admin:${user.id} inviter:${inviterId || 'null'} raw:${inviterRaw || ''}`
        });

        return new Response(JSON.stringify({ success: true, target_user_id: targetId, inviter_id: inviterId, inviter_code: inviterCode }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_fetch_withdrawals') {
        const safePage = Math.max(1, parseInt(String(page || 1), 10) || 1);
        const safePageSize = Math.max(1, Math.min(parseInt(String(pageSize || 20), 10) || 20, 100));
        const from = (safePage - 1) * safePageSize;
        const to = from + safePageSize - 1;

        let query = supabaseAdmin
            .from('cash_withdrawals')
            .select('*', { count: 'exact' })
            .order('created_at', { ascending: false })
            .range(from, to);

        const { data: rows, count: totalCount, error } = await query;
        if (error) throw error;

        const userIds = Array.from(new Set((rows || []).map((r: any) => r.user_id)));
        const { data: profiles } = userIds.length
            ? await supabaseAdmin.from('profiles').select('id, username').in('id', userIds)
            : { data: [] as any[] };
        const userMap: any = {};
        (profiles || []).forEach((p: any) => {
            userMap[p.id] = p.username;
        });

        const enriched = (rows || []).map((r: any) => ({
            ...r,
            username: userMap[r.user_id] || 'Unknown'
        }));

        return new Response(JSON.stringify({ success: true, withdrawals: enriched, totalCount: totalCount || 0 }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_get_withdrawal_pending_count') {
        const { count, error } = await supabaseAdmin
            .from('cash_withdrawals')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'pending');
        if (error) throw error;
        return new Response(JSON.stringify({ success: true, pendingCount: count || 0 }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_mark_withdrawal_paid') {
        const id = String(withdrawal_id || '').trim();
        if (!id) return new Response(JSON.stringify({ error: 'Missing withdrawal_id' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });

        const { data: w, error } = await supabaseAdmin.from('cash_withdrawals').select('*').eq('id', id).single();
        if (error) throw error;
        if (!w) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { ...headers, "Content-Type": "application/json" } });
        if (w.status !== 'pending') {
            return new Response(JSON.stringify({ success: true, status: w.status }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        const amt = Math.max(0, Math.floor(Number(w.amount || 0)));

        const { data: pRows } = await supabaseAdmin
            .from('profiles')
            .select('avatar')
            .eq('id', w.user_id)
            .order('created_at', { ascending: false })
            .limit(1);
        const prof = pRows?.[0] ?? null;
        const { meta, emoji } = parseAvatarMeta(prof?.avatar);
        const cashFrozen = Math.max(0, toInt((meta as any)?.cash_frozen, 0));
        const nextMeta: any = { ...(meta || {}), emoji: emoji || '🔮', cash_frozen: Math.max(0, cashFrozen - amt) };
        await supabaseAdmin.from('profiles').update({ avatar: JSON.stringify(nextMeta) }).eq('id', w.user_id);

        const paidPayload: any = {
            status: 'paid',
            processed_by: user.id,
            processed_at: new Date().toISOString(),
            admin_note: admin_note || null
        };

        const { error: paidErr } = await supabaseAdmin
            .from('cash_withdrawals')
            .update(paidPayload)
            .eq('id', id);

        if (paidErr) {
            const { error: fallbackErr } = await supabaseAdmin
                .from('cash_withdrawals')
                .update({ status: 'paid' })
                .eq('id', id);

            if (fallbackErr) {
                await supabaseAdmin
                    .from('profiles')
                    .update({ avatar: JSON.stringify({ ...(meta || {}), emoji: emoji || '🔮', cash_frozen: cashFrozen }) })
                    .eq('id', w.user_id);

                return new Response(JSON.stringify({ error: fallbackErr.message || 'Update failed' }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }
        }

        await supabaseAdmin.from('credit_logs').insert({
            user_id: w.user_id,
            amount: 0,
            type: 'cash_withdraw_paid',
            description: `提现已打款: ${amt}`
        });

        return new Response(JSON.stringify({ success: true, status: 'paid' }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    if (mode === 'admin_mark_withdrawal_rejected') {
        const id = String(withdrawal_id || '').trim();
        if (!id) return new Response(JSON.stringify({ error: 'Missing withdrawal_id' }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });

        const { data: w, error } = await supabaseAdmin.from('cash_withdrawals').select('*').eq('id', id).single();
        if (error) throw error;
        if (!w) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { ...headers, "Content-Type": "application/json" } });
        if (w.status !== 'pending') {
            return new Response(JSON.stringify({ success: true, status: w.status }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
        }

        const amt = Math.max(0, Math.floor(Number(w.amount || 0)));

        const { data: pRows } = await supabaseAdmin
            .from('profiles')
            .select('avatar')
            .eq('id', w.user_id)
            .order('created_at', { ascending: false })
            .limit(1);
        const prof = pRows?.[0] ?? null;
        const { meta, emoji } = parseAvatarMeta(prof?.avatar);
        const cashBalance = Math.max(0, toInt((meta as any)?.cash_balance, 0));
        const cashFrozen = Math.max(0, toInt((meta as any)?.cash_frozen, 0));
        const nextMeta: any = {
            ...(meta || {}),
            emoji: emoji || '🔮',
            cash_balance: cashBalance + amt,
            cash_frozen: Math.max(0, cashFrozen - amt)
        };
        await supabaseAdmin.from('profiles').update({ avatar: JSON.stringify(nextMeta) }).eq('id', w.user_id);

        const rejectedPayload: any = {
            status: 'rejected',
            processed_by: user.id,
            processed_at: new Date().toISOString(),
            admin_note: admin_note || null
        };

        const { error: rejectedErr } = await supabaseAdmin
            .from('cash_withdrawals')
            .update(rejectedPayload)
            .eq('id', id);

        if (rejectedErr) {
            const { error: fallbackErr } = await supabaseAdmin
                .from('cash_withdrawals')
                .update({ status: 'rejected' })
                .eq('id', id);

            if (fallbackErr) {
                await supabaseAdmin
                    .from('profiles')
                    .update({ avatar: JSON.stringify({ ...(meta || {}), emoji: emoji || '🔮', cash_balance: cashBalance, cash_frozen: cashFrozen }) })
                    .eq('id', w.user_id);

                return new Response(JSON.stringify({ error: fallbackErr.message || 'Update failed' }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
            }
        }

        await supabaseAdmin.from('credit_logs').insert({
            user_id: w.user_id,
            amount: amt,
            type: 'cash_withdraw_rejected',
            description: `提现被拒绝: ${amt}`
        });

        return new Response(JSON.stringify({ success: true, status: 'rejected' }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    if (mode === 'admin_update_credits_user') {
         if (!target_user_id) {
             return new Response(JSON.stringify({ error: "Missing target_user_id" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
         }
         if (typeof credits !== 'number' || Number.isNaN(credits)) {
             return new Response(JSON.stringify({ error: "Invalid credits" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
         }
         const { error } = await supabaseAdmin
             .from('profiles')
             .update({ credits })
             .eq('id', target_user_id);
         if (error) throw error;

         const { data: rows, error: selErr } = await supabaseAdmin
             .from('profiles')
             .select('id, credits')
             .eq('id', target_user_id)
             .order('created_at', { ascending: false })
             .limit(1);
         if (selErr) throw selErr;
         return new Response(JSON.stringify({ success: true, profile: (rows && rows[0]) ? rows[0] : null }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    if (mode === 'admin_update_tier_user') {
         if (!target_user_id) {
             return new Response(JSON.stringify({ error: "Missing target_user_id" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
         }
         if (tier !== 'vip' && tier !== 'free') {
             return new Response(JSON.stringify({ error: "Invalid tier" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });
         }
         const { error } = await supabaseAdmin
             .from('profiles')
             .update({ membership_tier: tier })
             .eq('id', target_user_id);
         if (error) throw error;

         const { data: rows, error: selErr } = await supabaseAdmin
             .from('profiles')
             .select('id, membership_tier')
             .eq('id', target_user_id)
             .order('created_at', { ascending: false })
             .limit(1);
         if (selErr) throw selErr;
         return new Response(JSON.stringify({ success: true, profile: (rows && rows[0]) ? rows[0] : null }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    if (mode === 'admin_ban_user') {
         if (target_user_id === user.id) return new Response(JSON.stringify({ error: "不允许封禁当前登录的管理员账号" }), { status: 403, headers: { ...headers, "Content-Type": "application/json" } });
         await supabaseAdmin.from('profiles').update({ role: body.is_banned ? 'banned' : 'user' }).eq('id', target_user_id);
         return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    if (mode === 'admin_reset_password_user') {
         await supabaseAdmin.auth.admin.updateUserById(target_user_id, { password: new_password });
         return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }
    if (mode === 'admin_delete_user') {
         if (target_user_id === user.id) return new Response(JSON.stringify({ error: "不允许删除当前登录的管理员账号" }), { status: 403, headers: { ...headers, "Content-Type": "application/json" } });
         const { error: profErr } = await supabaseAdmin.from('profiles').delete().eq('id', target_user_id);
         if (profErr) {
             return new Response(JSON.stringify({ error: "删除失败：无法删除用户资料" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
         }
         const { error: authDelErr } = await supabaseAdmin.auth.admin.deleteUser(target_user_id);
         if (authDelErr) {
             return new Response(JSON.stringify({ error: "删除失败：无法删除认证账号" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
         }
         return new Response(JSON.stringify({ success: true }), { status: 200, headers: { ...headers, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "未知操作" }), { status: 400, headers: { ...headers, "Content-Type": "application/json" } });

  } catch (error: any) {
    // Explicitly handle JWT Signature errors
    if (error.message && (error.message.includes("JWSError") || error.message.includes("JWSInvalidSignature"))) {
        return new Response(JSON.stringify({ 
            error: "系统配置错误：前后端密钥不一致，请重新构建并部署" 
        }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ error: "操作失败，请稍后重试" }), { status: 500, headers: { ...headers, "Content-Type": "application/json" } });
  }
}