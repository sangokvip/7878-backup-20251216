
export const TWO_LAYERS_PAIRS = [
    {
        id: 1,
        theme: "力量的展现 (Power)",
        top: { num: 'I', name: '魔术师', icon: '🪄', desc: '力量的完全开展' },
        bottom: { num: 'XI', name: '正义', icon: '⚖️', desc: '力量的理性使用' }
    },
    {
        id: 2,
        theme: "内在的智慧 (Wisdom)",
        top: { num: 'II', name: '女祭司', icon: '📜', desc: '静默与直觉' },
        bottom: { num: 'XII', name: '倒吊人', icon: '🙃', desc: '无为与新视角' }
    },
    {
        id: 3,
        theme: "生命的过程 (Life)",
        top: { num: 'III', name: '女皇', icon: '👑', desc: '生命的丰饶开展' },
        bottom: { num: 'XIII', name: '死神', icon: '💀', desc: '生命的转化结束' }
    },
    {
        id: 4,
        theme: "秩序与调和 (Order)",
        top: { num: 'IV', name: '皇帝', icon: '🏰', desc: '建立权威统治' },
        bottom: { num: 'XIV', name: '节制', icon: '🍷', desc: '寻求和平妥协' }
    },
    {
        id: 5,
        theme: "信仰与物质 (Belief)",
        top: { num: 'V', name: '教皇', icon: '⛪', desc: '灵性的传统指引' },
        bottom: { num: 'XV', name: '恶魔', icon: '👿', desc: '物欲的沉沦束缚' }
    },
    {
        id: 6,
        theme: "选择与剧变 (Choice)",
        top: { num: 'VI', name: '恋人', icon: '💞', desc: '上天的祝福与爱' },
        bottom: { num: 'XVI', name: '高塔', icon: '⚡', desc: '上天的雷罚剧变' }
    },
    {
        id: 7,
        theme: "胜利与宁静 (Victory)",
        top: { num: 'VII', name: '战车', icon: '🛒', desc: '外在的意志胜利' },
        bottom: { num: 'XVII', name: '星星', icon: '✨', desc: '内在的宁静希望' }
    },
    {
        id: 8,
        theme: "力量的转化 (Strength)",
        top: { num: 'VIII', name: '力量', icon: '🦁', desc: '柔性克刚的韧性' },
        bottom: { num: 'XVIII', name: '月亮', icon: '🌙', desc: '克服内在的恐惧' }
    },
    {
        id: 9,
        theme: "追寻与光明 (Seeking)",
        top: { num: 'IX', name: '隐士', icon: '🕯️', desc: '独自的灵性追寻' },
        bottom: { num: 'XIX', name: '太阳', icon: '☀️', desc: '获得的全面胜利' }
    },
    {
        id: 10,
        theme: "宿命与感召 (Karma)",
        top: { num: 'X', name: '命运之轮', icon: '🎡', desc: '外在命运的流转' },
        bottom: { num: 'XX', name: '审判', icon: '🎺', desc: '内在灵魂的感召' }
    }
];

export const THREE_ORDERS = [
    {
        id: 1,
        title: "第一阶：显意识与身 (Conscious / Body)",
        range: "I - VII",
        concept: "身 (The Body)",
        desc: "愚人在这一阶段主要关注外在世界，学习如何在这个社会中生存、建立身份、运用力量。这代表了我们世俗的一面，包括与父母、师长、情人的关系，以及在社会中取得成功的渴望。",
        color: "from-blue-50 to-white border-blue-200 text-blue-900",
        iconColor: "text-blue-600",
        cards: [
            { num: 'I', name: '魔术师', icon: '🪄' },
            { num: 'II', name: '女祭司', icon: '📜' },
            { num: 'III', name: '女皇', icon: '👑' },
            { num: 'IV', name: '皇帝', icon: '🏰' },
            { num: 'V', name: '教皇', icon: '⛪' },
            { num: 'VI', name: '恋人', icon: '💞' },
            { num: 'VII', name: '战车', icon: '🛒' }
        ]
    },
    {
        id: 2,
        title: "第二阶：潜意识与心 (Subconscious / Mind)",
        range: "VIII - XIV",
        concept: "心 (The Mind)",
        desc: "愚人开始向内转，脱离对外在名利的单纯追求。他在“力量”中学会克制，在“隐士”中学会独处，在“死神”中经历转化。这代表了心理层面的成长、道德法则的确立以及对自我的深度探索。",
        color: "from-purple-50 to-white border-purple-200 text-purple-900",
        iconColor: "text-purple-600",
        cards: [
            { num: 'VIII', name: '力量', icon: '🦁' },
            { num: 'IX', name: '隐士', icon: '🕯️' },
            { num: 'X', name: '命运之轮', icon: '🎡' },
            { num: 'XI', name: '正义', icon: '⚖️' },
            { num: 'XII', name: '倒吊人', icon: '🙃' },
            { num: 'XIII', name: '死神', icon: '💀' },
            { num: 'XIV', name: '节制', icon: '🍷' }
        ]
    },
    {
        id: 3,
        title: "第三阶：超意识与灵 (Superconscious / Spirit)",
        range: "XV - XXI",
        concept: "灵 (The Spirit)",
        desc: "这是通往开悟的必经之路。愚人必须面对最深层的恐惧（恶魔、高塔），穿越幻象（月亮），最终获得宇宙意识（星星、太阳）。这代表了灵性的整合，看破物质幻象，达到天人合一的境界。",
        color: "from-amber-50 to-white border-amber-200 text-amber-900",
        iconColor: "text-amber-600",
        cards: [
            { num: 'XV', name: '恶魔', icon: '👿' },
            { num: 'XVI', name: '高塔', icon: '⚡' },
            { num: 'XVII', name: '星星', icon: '✨' },
            { num: 'XVIII', name: '月亮', icon: '🌙' },
            { num: 'XIX', name: '太阳', icon: '☀️' },
            { num: 'XX', name: '审判', icon: '🎺' },
            { num: 'XXI', name: '世界', icon: '🌍' }
        ]
    }
];

export const VERTICAL_PATHS = [
    {
        id: 1,
        title: "第1柱：能力与束缚",
        cards: [{ n: 'I', t: '魔术师' }, { n: 'VIII', t: '力量' }, { n: 'XV', t: '恶魔' }],
        desc: "这是关于「能动性」的课题。第一层的魔术师展示了纯粹的能力与创造；但如果不经过第二层力量的内在驯化（克制本能），这份能力就会在第三层堕落为恶魔的奴役（被欲望控制）。"
    },
    {
        id: 2,
        title: "第2柱：智慧与启示",
        cards: [{ n: 'II', t: '女祭司' }, { n: 'IX', t: '隐士' }, { n: 'XVI', t: '高塔' }],
        desc: "这是关于「知晓」的课题。女祭司拥有静默的直觉；隐士主动提灯寻找真理；但真正的天启往往如高塔般，以毁灭性的方式打破旧有的认知结构，带来彻底的觉醒。"
    },
    {
        id: 3,
        title: "第3柱：创造与自然",
        cards: [{ n: 'III', t: '女皇' }, { n: 'X', t: '命运之轮' }, { n: 'XVII', t: '星星' }],
        desc: "这是关于「自然法则」的课题。女皇代表大地的丰饶；命运之轮揭示了世事无常的流转；而星星则在更高的层面，展示了宇宙永恒不变的希望与秩序。"
    },
    {
        id: 4,
        title: "第4柱：秩序与现实",
        cards: [{ n: 'IV', t: '皇帝' }, { n: 'XI', t: '正义' }, { n: 'XVIII', t: '月亮' }],
        desc: "这是关于「规则」的课题。皇帝建立了人为的社会结构；正义加入了因果与道德的考量；而月亮则揭示了秩序背后的阴影与潜意识的混沌，提醒我们理性之外的现实。"
    },
    {
        id: 5,
        title: "第5柱：教导与悟道",
        cards: [{ n: 'V', t: '教皇' }, { n: 'XII', t: '倒吊人' }, { n: 'XIX', t: '太阳' }],
        desc: "这是关于「信仰」的课题。教皇提供外在的宗教教条；倒吊人通过自我牺牲获得内在的独特视角；最终在太阳中，我们获得了无需中介的、纯粹的真理之光。"
    },
    {
        id: 6,
        title: "第6柱：抉择与重生",
        cards: [{ n: 'VI', t: '恋人' }, { n: 'XIII', t: '死神' }, { n: 'XX', t: '审判' }],
        desc: "这是关于「转化」的课题。恋人代表通过爱与结合做出选择；死神代表旧自我的彻底消亡；审判则是在死神之后，灵魂响应号角的复活与最终的升华。"
    },
    {
        id: 7,
        title: "第7柱：胜利与圆满",
        cards: [{ n: 'VII', t: '战车' }, { n: 'XIV', t: '节制' }, { n: 'XXI', t: '世界' }],
        desc: "这是关于「成功」的课题。战车是凭借意志力获得的小我胜利；节制通过炼金术般的调和达到平衡；世界则是最终的、宏大的、与宇宙合一的完美终章。"
    }
];
