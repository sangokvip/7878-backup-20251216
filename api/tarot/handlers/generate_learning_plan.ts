export const handle = async (ctx: any): Promise<Response> => {
    const {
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
    } = ctx;

    const { score } = body;

    const apiKey = resolveApiKey('text', systemSettings);
    if (!apiKey) {
        return new Response(
            JSON.stringify({ error: '系统未配置 AI 接口密钥，请联系管理员' }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    const s = typeof score === 'number' ? score : 0;
    const template = getPromptTemplate(systemSettings, 'learning_plan') || (DEFAULT_PROMPTS as any).learning_plan;
    const prompt = applyTemplate(template, { score: String(s) });

    const result = await generateTextWithFreeKeyFailover(
        systemSettings,
        prompt,
        'gemini-2.5-flash',
        { responseMimeType: 'application/json' }
    );

    const planJson = (result as any).text;

    await supabaseAdmin.from('readings').insert({
        user_id: user.id,
        question: `Learning Plan (${s})`,
        cards: { score: s },
        spread_name: 'SYSTEM_LEARNING_PLAN',
        interpretation: planJson
    });

    return new Response(
        JSON.stringify({ success: true, plan_json: planJson }),
        { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
    );
};
