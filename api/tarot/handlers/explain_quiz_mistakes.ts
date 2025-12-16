export const handle = async (ctx: any): Promise<Response> => {
    const {
        headers,
        body,
        systemSettings,
        resolveApiKey,
        getPromptTemplate,
        applyTemplate,
        generateTextWithFreeKeyFailover
    } = ctx;

    const { mistakes } = body;

    const apiKey = resolveApiKey('text', systemSettings);
    if (!apiKey) {
        return new Response(
            JSON.stringify({ error: '系统未配置 AI 接口密钥，请联系管理员' }),
            { status: 500, headers: { ...headers, "Content-Type": "application/json" } }
        );
    }

    const list = Array.isArray(mistakes) ? mistakes : [];
    const mistakesText = list
        .map((m: any, i: number) => `${i + 1}. 题目: ${m.question}\n你的选择: ${m.userOption}\n正确答案: ${m.correctOption}\n`)
        .join('\n');

    const explainTemplate = getPromptTemplate(systemSettings, 'explain_quiz_mistakes') ||
        `你是一位严格但友善的塔罗导师。请用中文简体解释以下错题：\n{{mistakesText}}\n\n要求：指出核心知识点 + 给一个记忆技巧。`;

    const prompt = applyTemplate(explainTemplate, { mistakesText });
    const result = await generateTextWithFreeKeyFailover(systemSettings, prompt, 'gemini-2.5-flash');

    return new Response(
        JSON.stringify({ success: true, explanation: (result as any).text }),
        { status: 200, headers: { ...headers, "Content-Type": "application/json" } }
    );
};
