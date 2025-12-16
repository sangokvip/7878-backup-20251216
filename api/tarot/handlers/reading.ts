export const handle = async (ctx: any): Promise<Response> => {
    const {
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
    } = ctx;

    const { question, cards, spreadId, spreadName, matchDate } = body;

    const apiKey = resolveApiKey('text', systemSettings);
    if (!apiKey) {
        return new Response(
            JSON.stringify({ error: '系统未配置 AI 接口密钥，请联系管理员' }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    const costFromSpread = systemSettings?.cost_config?.spread_overrides?.[spreadId];
    const baseCost = typeof systemSettings?.cost_config?.default_spread === 'number'
        ? systemSettings.cost_config.default_spread
        : 1;
    const analysisCost = typeof systemSettings?.cost_config?.single_card_analysis === 'number'
        ? systemSettings.cost_config.single_card_analysis
        : baseCost;
    const cost = spreadId === 'single_card_definition'
        ? analysisCost
        : (typeof costFromSpread === 'number' ? costFromSpread : baseCost);

    await spendCredits(user.id, cost, `AI 解读: ${spreadName || spreadId || 'General'}`);

    const makeRequestId = () => {
        try {
            return (crypto as any)?.randomUUID?.() || `${Date.now()}_${Math.random().toString(16).slice(2)}`;
        } catch {
            return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
        }
    };
    const requestId = makeRequestId();
    const refundOnce = (() => {
        let done = false;
        return async () => {
            if (done) return;
            done = true;
            try {
                await refundCredits(
                    user.id,
                    cost,
                    `AI 解读失败退款: ${spreadName || spreadId || 'General'}`,
                    requestId
                );
            } catch {
            }
        };
    })();

    const looksLikeCodeOrError = (text: string) => {
        const s = String(text || '').trim();
        if (!s) return true;
        const lower = s.toLowerCase();
        if (s.includes('```')) return true;
        if (s.includes('[Error:') || s.includes('[error:')) return true;
        if (lower.includes('typeerror') || lower.includes('referenceerror') || lower.includes('syntaxerror')) return true;
        if (lower.includes('unhandled') || lower.includes('stack') || lower.includes(' at ')) return true;
        if (lower.startsWith('error:') || lower.startsWith('exception:')) return true;
        if (lower.startsWith('<!doctype') || lower.startsWith('<html')) return true;
        if (lower.startsWith('{') || lower.startsWith('[')) return true;
        if (lower.includes('import ') || lower.includes('export ') || lower.includes('const ') || lower.includes('function ')) return true;
        return false;
    };

    const looksChineseEnough = (text: string) => {
        const s = String(text || '').slice(0, 200);
        const han = (s.match(/[\u4e00-\u9fff]/g) || []).length;
        const latin = (s.match(/[A-Za-z]/g) || []).length;
        return han >= 4 && han >= Math.floor(latin / 2);
    };

    const cardsStr = typeof cards === 'string' ? cards : JSON.stringify(cards ?? {});
    const templateKey =
        spreadId === 'single_card_definition' ? 'analysis'
            : (typeof spreadId === 'string' && spreadId.startsWith('soccer')) ? 'soccer'
                : (typeof spreadId === 'string' && spreadId.startsWith('stock')) ? 'stock'
                    : (typeof spreadId === 'string' && spreadId.includes('object_search')) ? 'object_search'
                        : (typeof spreadId === 'string' && (DEFAULT_PROMPTS as any)[spreadId]) ? spreadId
                            : (typeof spreadId === 'string' && typeof systemSettings?.prompt_config?.[spreadId] === 'string') ? spreadId
                                : 'default';

    const template = getPromptTemplate(systemSettings, templateKey) || (DEFAULT_PROMPTS as any).default;
    const prompt = applyTemplate(template, {
        question,
        cards: cardsStr,
        matchDate: matchDate || ''
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
        async start(controller) {
            try {
                let started = false;
                let buffer = '';
                await generateTextStreamWithFreeKeyFailover(
                    systemSettings,
                    prompt,
                    'gemini-2.5-flash',
                    (t: string) => {
                        if (started) {
                            controller.enqueue(encoder.encode(t));
                            return;
                        }

                        buffer += String(t || '');
                        if (buffer.length < 60) return;

                        if (looksLikeCodeOrError(buffer) || !looksChineseEnough(buffer)) {
                            throw new Error('AI_OUTPUT_INVALID');
                        }

                        started = true;
                        controller.enqueue(encoder.encode(buffer));
                        buffer = '';
                    }
                );

                if (!started) {
                    const tail = String(buffer || '').trim();
                    if (tail && !looksLikeCodeOrError(tail) && looksChineseEnough(tail)) {
                        controller.enqueue(encoder.encode(buffer));
                    } else {
                        await refundOnce();
                        controller.enqueue(encoder.encode('本次 AI 解读失败，已自动退还积分。请稍后重试。'));
                    }
                }
            } catch (e: any) {
                await refundOnce();
                controller.enqueue(encoder.encode('本次 AI 解读失败，已自动退还积分。请稍后重试。'));
            } finally {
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
