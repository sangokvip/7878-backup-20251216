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
        generateTextWithFreeKeyFailover
    } = ctx;

    const { raw_prompt } = body;

    const apiKey = resolveApiKey('text', systemSettings);
    if (!apiKey) {
        return new Response(
            JSON.stringify({ error: '系统未配置 AI 接口密钥，请联系管理员' }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    const cost = typeof systemSettings?.cost_config?.prompt_optimization === 'number'
        ? systemSettings.cost_config.prompt_optimization
        : 1;
    await spendCredits(user.id, cost, 'AI 提示词润色');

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
                await refundCredits(user.id, cost, 'AI 提示词润色失败退款', requestId);
            } catch {
            }
        };
    })();

    const template = getPromptTemplate(systemSettings, 'prompt_optimization') || (DEFAULT_PROMPTS as any).prompt_optimization;
    const prompt = applyTemplate(template, { raw_prompt: raw_prompt || '' });

    try {
        const result = await generateTextWithFreeKeyFailover(systemSettings, prompt, 'gemini-2.5-flash');
        return new Response(
            JSON.stringify({ success: true, optimized_prompt: (result as any).text }),
            { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
        );
    } catch {
        await refundOnce();
        return new Response(
            JSON.stringify({ success: false, error: '本次 AI 提示词润色失败，已自动退还积分。请稍后重试。' }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }
};
