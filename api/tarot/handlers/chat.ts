export const handle = async (ctx: any): Promise<Response> => {
    const {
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
    } = ctx;

    const { question, cards, spreadName, history, userFollowUp } = body;

    const apiKey = resolveApiKey('text', systemSettings);
    if (!apiKey) {
        return new Response(
            JSON.stringify({ error: '系统未配置 AI 接口密钥，请联系管理员' }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    const userCount = Array.isArray(history) ? history.filter((h: any) => h?.role === 'user').length : 0;
    const chatCost = typeof systemSettings?.cost_config?.followup_chat === 'number' ? systemSettings.cost_config.followup_chat : 1;
    const cost = userCount < 2 ? 0 : chatCost;
    await spendCredits(user.id, cost, `AI 追问: ${spreadName || 'General'}`);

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
                    `AI 追问失败退款: ${spreadName || 'General'}`,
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
    const historyText = Array.isArray(history)
        ? history.map((h: any) => `${h.role === 'user' ? 'User' : 'Model'}: ${h.content || ''}`).join('\n')
        : '';

    const chatTemplate = getPromptTemplate(systemSettings, 'followup_chat') ||
        `你是一位严格但友善的塔罗导师。请用中文简体回答以下问题：\n` +
        `Context Question: {{question}}\n` +
        `Spread: {{spreadName}}\n` +
        `Cards: {{cards}}\n\n` +
        `Conversation so far:\n{{historyText}}\n\n` +
        `User follow-up: {{userFollowUp}}\n` +
        `Please respond with a focused answer and actionable advice.`;

    const prompt = applyTemplate(chatTemplate, {
        question: question || '',
        spreadName: spreadName || '',
        cards: cardsStr,
        historyText,
        userFollowUp: userFollowUp || ''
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
                        controller.enqueue(encoder.encode('本次 AI 追问失败，已自动退还积分。请稍后重试。'));
                    }
                }
            } catch (e: any) {
                await refundOnce();
                controller.enqueue(encoder.encode('本次 AI 追问失败，已自动退还积分。请稍后重试。'));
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
