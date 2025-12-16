export const handle = async (ctx: any): Promise<Response> => {
    const {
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
    } = ctx;

    const { cardName, stylePrompt, signature } = body;

    const apiKey = resolveApiKey('image', systemSettings);
    if (!apiKey) {
        return new Response(
            JSON.stringify({ error: '系统未配置 AI 接口密钥，请联系管理员' }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    const profileRow = await getLatestProfile(user.id);
    if (profileRow?.membership_tier !== 'vip') {
        return new Response(
            JSON.stringify({ error: '生图功能仅限 VIP 会员使用' }),
            { status: 403, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    const cost = typeof systemSettings?.cost_config?.image_generation === 'number'
        ? systemSettings.cost_config.image_generation
        : 1;
    const currentCredits = profileRow?.credits ?? 0;
    if (cost > 0 && currentCredits < cost) {
        return new Response(
            JSON.stringify({ error: '积分不足' }),
            { status: 402, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
        async start(controller) {
            const send = (obj: any) => controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
            let keepAliveTimer: any = null;
            try {
                const GoogleGenAI = await getGoogleGenAI();
                const ai = new GoogleGenAI({ apiKey });

                send({ type: 'thought', content: 'Connecting to Gemini image model...' });

                const makeUncompressiblePadding = (bytes: number) => {
                    const u8 = new Uint8Array(bytes);
                    crypto.getRandomValues(u8);
                    let out = '';
                    for (let i = 0; i < u8.length; i++) out += u8[i].toString(16).padStart(2, '0');
                    return out;
                };
                send({ type: 'ping', content: '', pad: makeUncompressiblePadding(2500) });

                keepAliveTimer = setInterval(() => {
                    try {
                        send({ type: 'ping', content: '' });
                    } catch {
                    }
                }, 8000);

                const template = getPromptTemplate(systemSettings, 'image_generation') || (DEFAULT_PROMPTS as any).image_generation;
                const input = applyTemplate(template, {
                    cardName: cardName || '',
                    stylePrompt: stylePrompt || '',
                    signature: signature || ''
                });

                const interaction = await (ai as any).interactions.create({
                    model: 'gemini-3-pro-image-preview',
                    input,
                    response_modalities: ['image']
                });

                const outputs = interaction?.outputs || [];
                const img = outputs.find((o: any) => o?.type === 'image');
                if (!img?.data) {
                    send({ type: 'error', content: 'Stream ended without image data' });
                    controller.close();
                    return;
                }

                const mimeType = img.mime_type || 'image/png';
                const dataUrl = `data:${mimeType};base64,${img.data}`;

                await spendCredits(user.id, cost, 'AI 生图');
                send({ type: 'image', content: dataUrl });
            } catch (e: any) {
                const rawMsg = String(e?.message || 'Image generation failed');
                const lower = rawMsg.toLowerCase();
                const isQuota = rawMsg.includes('429') || lower.includes('quota') || lower.includes('too_many_requests') || lower.includes('resource_exhausted');
                const msg = isQuota
                    ? 'Gemini 配额不足或请求过多（429）。请更换/充值 Gemini API Key，或切换到 Pollinations 引擎再试。'
                    : rawMsg;
                send({ type: 'error', content: msg });
            } finally {
                if (keepAliveTimer) clearInterval(keepAliveTimer);
                controller.close();
            }
        }
    });

    return new Response(stream, {
        status: 200,
        headers: {
            ...headers,
            "Content-Type": "text/plain; charset=utf-8",
            "Content-Encoding": "identity",
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no"
        }
    });
};
