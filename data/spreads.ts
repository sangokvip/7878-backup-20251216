// --- Spread Definitions ---
export const SPREADS = {
  holy_triangle: {
    id: 'holy_triangle',
    name: '圣三角',
    description: '经典的塔罗牌阵，展示事件的因果流变。',
    cardCount: 3,
    layoutType: 'triangle', // Special identifier for visual layout
    positions: [
      { id: 1, name: '起因 / 潜意识 (Root/Subconscious)' },
      { id: 2, name: '暗示 / 建议 (Hint/Advice)' },
      { id: 3, name: '结果 / 发展 (Result/Development)' }
    ],
    questions: [
        "这件事发展下去结果会怎样？",
        "我目前面临的处境及建议？",
        "这段关系的发展趋势？"
    ]
  },
  arrow_of_time: {
    id: 'arrow_of_time',
    name: '时间之箭',
    description: '清晰展现事情的时间线和演变逻辑 (过去 -> 现在 -> 未来)。',
    cardCount: 3,
    layoutType: 'arrow',
    positions: [
      { id: 1, name: '过去 (Past)' },
      { id: 2, name: '现在 (Present)' },
      { id: 3, name: '未来 (Future)' }
    ],
    questions: [
        "过去发生的事如何影响现在？",
        "这件事随时间推移会如何发展？",
        "未来的走向是什么？"
    ]
  },
  yes_no_spread: {
    id: 'yes_no_spread',
    name: '是非题牌阵',
    description: '通过正逆位数量快速判断：全正=是，全逆=否。正位=资源，逆位=问题。',
    cardCount: 3,
    layoutType: 'row_3',
    positions: [
      { id: 1, name: '牌 1' },
      { id: 2, name: '牌 2' },
      { id: 3, name: '牌 3' }
    ],
    questions: [
        "我应该接受这份工作吗？",
        "他喜欢我吗？",
        "这个计划能成功吗？"
    ]
  },
  two_choices: {
    id: 'two_choices',
    name: '二选一牌阵',
    description: '在两个选项中犹豫时的最佳选择。深度分析潜意识与两条路径的发展。',
    cardCount: 7,
    layoutType: 'choice_7',
    positions: [
      { id: 1, name: '潜意识/倾向 (Inner Self)' },
      { id: 2, name: '选择A: 现状 (Path A: Current)' },
      { id: 3, name: '选择A: 过程 (Path A: Process)' },
      { id: 4, name: '选择A: 结果 (Path A: Result)' },
      { id: 5, name: '选择B: 现状 (Path B: Current)' },
      { id: 6, name: '选择B: 过程 (Path B: Process)' },
      { id: 7, name: '选择B: 结果 (Path B: Result)' }
    ],
    questions: [
        "选A还是选B对我更有利？",
        "如果我辞职创业会怎样？vs 如果继续上班会怎样？",
        "两个追求者我该选谁？"
    ]
  },
  development_trend: {
    id: 'development_trend',
    name: '发展走势牌阵',
    description: '针对具体问题的深度剖析。通过分析优劣势与潜意识，提供从现状到结果的完整发展路径。',
    cardCount: 5,
    layoutType: 'trend_5',
    positions: [
      { id: 1, name: '核心/潜意识 (Core/Subconscious)' },
      { id: 2, name: '优势 (Strengths)' },
      { id: 3, name: '劣势 (Weaknesses)' },
      { id: 4, name: '建议 (Advice)' },
      { id: 5, name: '结果 (Result)' }
    ],
    questions: [
      "我目前的处境及未来发展趋势？",
      "这件事成功的几率大吗？",
      "我该如何发挥优势克服劣势？"
    ]
  },
  love_development: {
    id: 'love_development',
    name: '感情发展牌阵',
    description: '深度分析双方想法、关系时间线及阻碍。',
    cardCount: 6,
    layoutType: 'love_cross',
    positions: [
      { id: 1, name: '我的想法 (My View)' },
      { id: 2, name: '对方想法 (Partner View)' },
      { id: 3, name: '过去 (Past)' },
      { id: 4, name: '现在 (Present)' },
      { id: 5, name: '未来 (Future)' },
      { id: 6, name: '阻碍/外在影响 (Obstacles)' }
    ],
    questions: [
        "我和TA的关系未来如何发展？",
        "对方目前对我的真实想法？",
        "我们之间存在的阻碍是什么？"
    ]
  },
  four_seasons: {
    id: 'four_seasons',
    name: '四季牌阵',
    description: '基于元素的全方位运势分析 (核心、行动、情感、思维、物质)。',
    cardCount: 5,
    layoutType: 'cross_5',
    positions: [
      { id: 1, name: '核心课题 (Core Theme)' },
      { id: 2, name: '行动/权杖 (Action/Fire)' },
      { id: 3, name: '情感/圣杯 (Emotion/Water)' },
      { id: 4, name: '思维/宝剑 (Intellect/Air)' },
      { id: 5, name: '物质/星币 (Material/Earth)' }
    ],
    questions: [
        "未来三个月我的整体运势如何？",
        "我在感情、事业、财运方面各有什么需要注意的？",
        "下个阶段我应该把重心放在哪里？"
    ]
  },
  secret_crush: {
    id: 'secret_crush',
    name: '暗恋牌阵',
    description: '专门针对暗恋关系的深度分析，探索对方心意与行动建议。',
    cardCount: 5,
    layoutType: 'crush_5',
    positions: [
      { id: 1, name: '对方是否喜欢你 (Do they like you?)' },
      { id: 2, name: '我是否采取行动 (Should I act?)' },
      { id: 3, name: '能否在一起 (Possibility?)' },
      { id: 4, name: '对方有喜欢的人吗 (Is there another?)' },
      { id: 5, name: '建议 (Advice)' }
    ],
    questions: [
        "暗恋的TA知道我的心意吗？",
        "我和TA有机会成为恋人吗？",
        "我应该主动表白吗？"
    ]
  },
  soccer_regular: {
    id: 'soccer_regular',
    name: '足球比赛:常规赛',
    description: '针对90分钟常规赛的预测。分析主客队半场表现及全场走势。',
    cardCount: 5,
    layoutType: 'soccer_regular',
    positions: [
      { id: 1, name: '全场总览 (Overview)' },
      { id: 2, name: '主队: 上半场 (Home 1st Half)' },
      { id: 3, name: '主队: 下半场 (Home 2nd Half)' },
      { id: 4, name: '客队: 上半场 (Away 1st Half)' },
      { id: 5, name: '客队: 下半场 (Away 2nd Half)' }
    ],
    questions: [
        "预测这场比赛的最终结果？",
        "主队上半场能否进球？",
        "客队是否有机会爆冷？"
    ]
  },
  soccer_knockout: {
    id: 'soccer_knockout',
    name: '足球比赛:淘汰赛',
    description: '包含加时赛和点球大战的深度预测。适用于杯赛决赛等关键场次。',
    cardCount: 9,
    layoutType: 'soccer_knockout',
    positions: [
      { id: 1, name: '全场总览 (Overview)' },
      { id: 2, name: '主队: 上半场 (Home 1st Half)' },
      { id: 3, name: '主队: 下半场 (Home 2nd Half)' },
      { id: 4, name: '客队: 上半场 (Away 1st Half)' },
      { id: 5, name: '客队: 下半场 (Away 2nd Half)' },
      { id: 6, name: '主队: 加时赛 (Home Extra Time)' },
      { id: 7, name: '客队: 加时赛 (Away Extra Time)' },
      { id: 8, name: '主队: 点球大战 (Home Penalties)' },
      { id: 9, name: '客队: 点球大战 (Away Penalties)' }
    ],
    questions: [
        "这场决赛谁能夺冠？",
        "比赛会进入点球大战吗？",
        "整场比赛走势如何？"
    ]
  },
  stock_pentagram: {
    id: 'stock_pentagram',
    name: '五芒星市场阵',
    description: '针对个股的中长线深度分析。从基本面、外部环境、多空博弈（利好vs隐患）四个维度，预测最终走势。',
    cardCount: 5,
    layoutType: 'pentagram',
    positions: [
      { id: 1, name: '核心本质 (The Core)' },
      { id: 2, name: '外部环境 (External)' },
      { id: 3, name: '隐形风险 (Hidden Risks)' },
      { id: 4, name: '利好因素 (Support)' },
      { id: 5, name: '最终走势 (Final Projection)' }
    ],
    questions: [
        "这只股票未来一个月的走势？",
        "目前的基本面和市场情绪如何？",
        "有什么潜在的利空消息？"
    ]
  },
  stock_cross: {
    id: 'stock_cross',
    name: '买卖决策十字阵',
    description: '基于风险收益比(Risk/Reward)的短线交易决策分析。分析动机、获利潜力、下行风险与行动建议。',
    cardCount: 4,
    layoutType: 'cross_4',
    positions: [
      { id: 1, name: '你的动机 (Mindset)' },
      { id: 2, name: '获利潜力 (Upside)' },
      { id: 3, name: '潜在风险 (Downside)' },
      { id: 4, name: '行动建议 (Action)' }
    ],
    questions: [
        "现在是买入的好时机吗？",
        "这笔交易的风险收益比如何？",
        "我应该止盈还是止损？"
    ]
  },
  object_search_7: {
    id: 'object_search_7',
    name: '寻物七星阵',
    description: '专门用于寻找丢失物品的牌阵，呈V字形排列。通过物品现状、成因、方位、环境特征、干扰、时机和结果七个维度，全方位锁定线索。',
    cardCount: 7,
    layoutType: 'v_shape_7',
    positions: [
      { id: 1, name: '物品现状 (Object State)' },
      { id: 2, name: '丢失成因 (The Cause)' },
      { id: 3, name: '大致方位 (Direction)' },
      { id: 4, name: '环境特征 (Visual Clue)' },
      { id: 5, name: '干扰与盲点 (Obstacle)' },
      { id: 6, name: '搜寻时机/助手 (Timing)' },
      { id: 7, name: '最终结果 (Outcome)' }
    ],
    questions: [
        "我的东西丢在哪里了？",
        "我还能找回它吗？",
        "有什么视觉线索可以帮我找到它？"
    ]
  }
};

// --- Spread Categories ---
export const SPREAD_CATEGORIES = [
  { 
    id: 'classic', 
    name: '🔮 经典通用', 
    spreads: ['holy_triangle', 'development_trend', 'four_seasons', 'arrow_of_time', 'object_search_7', 'two_choices', 'yes_no_spread'] 
  },
  { 
    id: 'love', 
    name: '❤️ 情感关系', 
    spreads: ['love_development', 'secret_crush'] 
  },
  { 
    id: 'wealth', 
    name: '💰 财富投资', 
    spreads: ['stock_pentagram', 'stock_cross'] 
  },
  { 
    id: 'sports', 
    name: '⚽ 体育竞技', 
    spreads: ['soccer_regular', 'soccer_knockout'] 
  }
];

export const MARKET_OPTIONS = [
    { value: 'CN', label: '🇨🇳 A股' },
    { value: 'HK', label: '🇭🇰 港股' },
    { value: 'US', label: '🇺🇸 美股' },
    { value: 'FUND', label: '📊 基金' },
    { value: 'CRYPTO', label: '🪙 加密' },
    { value: 'OTHER', label: '🌐 其他' }
];

// --- Practice Questions for Simulation ---
export const PRACTICE_QUESTIONS = {
  love: [
    "他/她目前对我的真实想法是什么？",
    "我们将来的关系发展会如何？",
    "这段感情中我需要注意什么隐患？",
    "单身的我近期会有桃花运吗？",
    "我和前任还有复合的可能性吗？",
    "在这段关系中我应该如何调整自己？",
    "真爱什么时候会出现？"
  ],
  career: [
    "我目前的工作发展前景如何？",
    "近期适合跳槽或转行吗？",
    "我在职场中遇到的最大阻碍是什么？",
    "如何改善我与同事/上司的关系？",
    "创业/副业这个想法可行吗？",
    "我目前的项目会顺利完成吗？",
    "我适合往哪个方向发展事业？"
  ],
  wealth: [
    "近期我的财运走势如何？",
    "这只股票（例如Tesla）在未来3个月的走势如何？",
    "目前的投资项目值得继续持有吗？",
    "有什么方法可以改善我的财务状况？",
    "我应该注意哪些潜在的财务风险？",
    "未来三个月的财务状况会有好转吗？"
  ],
  sports: [
    "今晚的比赛主队能获胜吗？",
    "这场决赛会不会进入点球大战？",
    "客队在下半场会有奇迹逆转吗？",
    "预测一下这场德比大战的走势？",
    "主队今天的进攻状态如何？"
  ],
  general: [
    "近期我的整体运势如何？",
    "宇宙想给我什么指引？",
    "目前困扰我的这件事，最终结果会怎样？",
    "我需要克服的内在恐惧是什么？",
    "接下来的一周我应该专注于什么？"
  ]
} as const;
