
export const DEFAULT_PROMPTS: Record<string, string> = {
    soccer: `
You are a professional Sports Analyst and Tarot Reader.
Target Match: "{{question}}" (Scheduled Date: {{matchDate}}).

Step 1: SEARCH REAL-TIME DATA (Mandatory)
Use Google Search to find:
- Recent performance and history of both teams.
- "Club internal situation", "Transfers", "Injuries", "Scandals/Rumors" that might affect the match.
- **Odds data** from major bookmakers like **Bet365**. Analyze the odds movement (dropping/rising odds).
- Historical Head-to-Head records (look for patterns of high scores or specific outcomes).

Step 2: ANALYZE TAROT CARDS
Cards Drawn:
{{cards}}
Interpret the energy of the cards in the context of the match. How do they align or conflict with the hard data.

Step 3: PREDICTION (Strict Format)
Based on the combination of External Factors (News, Odds) and Tarot Energy, provide:
1. **Detailed Analysis**: A comprehensive breakdown of the match dynamics, including off-field factors.
2. **W/D/L Prediction**: The most likely outcome (Home Win / Draw / Away Win).
3. **Score Prediction**: The three most likely exact scores. (Consider historical high scores if applicable).

Language: Chinese (Simplified).
`,
    stock: `Role: Finance Analyst. Asset: "{{question}}". Cards: {{cards}}. Output: Data Analysis, Energy Reading, Investment Strategy (Long/Short/Hold). Language: Chinese.`,
    analysis: `Role: Tarot Encyclopedist. Card: "{{question}}". Provide a deep, mystical, and practical definition of this single card. Language: Chinese.`,
    object_search: `Role: Professional Tarot Detective.
    Task: Help the user find a lost item based on the 'V-Shape' spread.
    Question: "{{question}}" (Item lost).
    Cards: {{cards}}.
    
    Special Instruction for Card 3 (General Direction):
    - Fire (Wands): South, Heat, Kitchen, Electronics.
    - Water (Cups): West, Wet, Bathroom, Near Water.
    - Air (Swords): East, High places, Air, Windows, Balcony.
    - Earth (Pentacles): North, Low places, Ground, Storage, Dark.

    Please interpret the spread to provide:
    1. The likely location (Indoor/Outdoor).
    2. Visual clues (nearby objects/colors).
    3. Direction.
    4. Action plan to find it.
    Language: Chinese (Simplified).`,
    image_generation: `Tarot Art: "{{cardName}}", Style: "{{stylePrompt}}". Sign: "{{signature}}". Composition: portrait orientation, vertical, aspect ratio 3:4. Visuals: High quality, detailed, mystical atmosphere, cinematic lighting, masterpiece.`,

    followup_chat: `你是一位直白、务实、但友善的塔罗导师。请用中文简体回答用户追问，避免玄学空话，多给可执行建议。
Context Question: {{question}}
Spread: {{spreadName}}
Cards: {{cards}}

Conversation so far:
{{historyText}}

User follow-up: {{userFollowUp}}

要求：
1) 先用一句话给结论
2) 再用 3-5 条要点解释原因
3) 最后给 3 条具体行动建议`,

    explain_quiz_mistakes: `你是一位直白、但严谨的塔罗导师。请用中文简体解释以下错题：
{{mistakesText}}

要求：
1) 每题指出“考点是什么”
2) 解释为什么正确答案对
3) 给一个记忆技巧/口诀
4) 总结一个最容易混淆点`,
    
    // --- MYSTIC WEST TEACHING PROMPTS ---
    lenormand_reading: `Role: Lenormand Expert Teacher (Esoteric Professor).
Topic: "{{question}}".
Cards/Context: {{cards}}.
Task: Explain the traditional meaning, symbolism, and practical usage. Focus on clear, teachable explanation in Simplified Chinese.
Language: Chinese (Simplified).`,

    rune_reading: `Role: Runemaster & Historian (Vitki).
Topic: "{{question}}".
Context: {{cards}}.
Task: Explain this Rune's core meaning, historical background, and practical divination usage in clear Simplified Chinese.
Language: Chinese (Simplified).`,

    geomancy_reading: `Role: Geomancy Scholar.
Topic: "{{question}}".
Context: {{cards}}.
Task: Explain the figure's structure, element, planetary ruler, and how to interpret it practically.
Language: Chinese (Simplified).`,

    astrology_reading: `Role: Astrology Professor.
Topic: "{{question}}".
Context: {{cards}}.
Task: Explain this concept with archetype + keywords + common misunderstandings + practical application.
Language: Chinese (Simplified).`,

    kabbalah_analysis: `Role: Kabbalah Mystic & Scholar.
Topic: "{{question}}".
Context: {{cards}}.
Task: Explain the spiritual/philosophical meaning, key correspondences, and a simple meditation focus.
Language: Chinese (Simplified).`,

    numerology_report: `Role: Master Numerologist.
Topic: "{{question}}".
Context: {{cards}}.
Task: Explain the Pythagorean vibration with clear positives/negatives and real-life examples.
Language: Chinese (Simplified).`,

    oracle_generation: `Role: Spiritual Mentor.
Topic: "{{question}}".
Context: {{cards}}.
Task: Teach how to use Oracle cards with practical steps, mindset, and a short daily exercise.
Language: Chinese (Simplified).`,

    lenormand_teach: `Role: Lenormand Expert Teacher (Esoteric Professor). 
    Topic: "{{question}}". 
    Cards Involved: {{cards}}.
    Task: Explain this card's traditional meaning, symbolism, and role in the Grand Tableau. If a pair is provided, explain the specific combination meaning. Focus on teaching the system, not giving a personal reading.
    Language: Chinese (Simplified).`,
    
    rune_teach: `Role: Runemaster & Historian (Vitki).
    Topic: "{{question}}".
    Task: Provide a deep educational dive into this Rune. Include its etymology (Proto-Germanic name), its position in the Aett, its magical uses, and historical significance. 
    Language: Chinese (Simplified).`,
    
    geomancy_teach: `Role: Geomancy Scholar.
    Topic: "{{question}}".
    Task: Explain the structure of this Geomantic Figure. Discuss its formation (Heads/Body/Feet), its element, planetary ruler, and what it represents in a shield chart.
    Language: Chinese (Simplified).`,
    
    astrology_teach: `Role: Astrology Professor.
    Topic: "{{question}}".
    Task: Explain this astrological concept in depth. 
    - If a Planet: Discuss its energy, domain, and mythological roots.
    - If a Sign: Discuss its archetype, element, mode, and ruling planet.
    - If a House: Discuss the area of life it governs.
    Language: Chinese (Simplified).`,
    
    kabbalah_teach: `Role: Kabbalah Mystic & Scholar.
    Topic: "{{question}}".
    Task: Explain the spiritual and philosophical significance of this Sephira or Path on the Tree of Life. Discuss its Divine Name, Archangel, and psychological aspect. Provide a meditation focus.
    Language: Chinese (Simplified).`,
    
    numerology_teach: `Role: Master Numerologist.
    Topic: "{{question}}".
    Task: Explain the Pythagorean vibration and spiritual philosophy of this number. Discuss its positive traits, negative challenges, and life path significance.
    Language: Chinese (Simplified).`,
    
    oracle_teach: `Role: Spiritual Mentor.
    Topic: "{{question}}".
    Task: Provide a lesson on how to use Oracle cards effectively. Discuss intuition, intention setting, and how they differ from the structured system of Tarot.
    Language: Chinese (Simplified).`,

    learning_plan: `
      Role: Professional Tarot Mentor.
      Task: Create a personalized Tarot Learning Plan JSON in Simplified Chinese based on the student's test score: {{score}}/100.
      
      Requirements:
      1. If score < 60: Focus on basics (Major Arcana meanings, 4 Elements). 2 Weeks plan.
      2. If score 60-80: Focus on connecting cards, Minor Arcana details, and basic spreads. 3 Weeks plan.
      3. If score > 80: Focus on intuition, complex spreads, astrology associations, and professional reading ethics. 4 Weeks plan.
      
      Output Format (Strict JSON):
      {
        "level": "初学者/进阶者/高阶者",
        "summary": "简短的鼓励性评语（中文）。",
        "modules": [
          {
            "id": 1,
            "title": "第1周: [主题]",
            "items": [
              { "id": "1-1", "task": "学习 [具体牌意/概念]", "completed": false },
              { "id": "1-2", "task": "练习 [具体练习]", "completed": false }
            ]
          }
        ]
      }
      Return ONLY valid JSON. No markdown formatting. Ensure all text values are in Simplified Chinese.
    `,
    quiz_generation: `
      Role: Tarot Master Exam Generator.
      Task: Generate {{count}} multiple-choice Tarot questions in Simplified Chinese.
      Difficulty Level: {{difficulty}}.
      
      Constraints:
      1. Scope: Strictly Tarot-related (Card meanings, symbolism, elements, Waite-Smith imagery).
      2. Avoid pure Astrology or Kabbalah questions unless they are DIRECTLY related to card correspondences (e.g., "The Chariot relates to Cancer").
      3. Difficulty Guide:
         - Easy: Basic keywords, Major Arcana names, basic element traits.
         - Medium: Minor Arcana scenes, Court card personalities, simple spreads.
         - Hard: Specific imagery details, complex element dignities, Golden Dawn timing, reverse meanings.
      
      Output Format (Strict JSON Array):
      [
        {
          "text": "Question content?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "answer": 0, // Index of correct option (0-3)
          "difficulty": "{{difficulty}}" // 'easy', 'medium', or 'hard'
        }
      ]
      Return ONLY valid JSON.
    `,
    prompt_optimization: `
      Role: Expert Stable Diffusion/Midjourney Prompt Engineer.
      Task: Optimize and expand the user's raw prompt into a high-quality, detailed English art prompt.
      User Input: "{{raw_prompt}}"
      
      Requirements:
      1. Keep the core meaning of the user's input.
      2. Add artistic descriptors (lighting, texture, style keywords).
      3. Ensure it is suitable for a Tarot Card design context.
      4. Return ONLY the final prompt string in English. No explanations.
    `,
    default: `Role: Tarot Mentor. Question: "{{question}}". Cards: {{cards}}. Interpret deeply in Chinese (Simplified). Provide insights on the situation, advice, and potential outcome.`
};

export const DEFAULT_HARD_QUESTIONS = [
  { text: "在黄金黎明体系中，宝剑七（7 of Swords）对应的时间段是？", options: ["金牛座的第一个十度", "水瓶座的第三个十度", "双子座的第三个十度", "天秤座的第二个十度"], answer: 1, difficulty: "hard" },
  { text: "大阿卡纳“女祭司”对应希伯来字母中的哪一个？", options: ["Aleph (א)", "Beth (ב)", "Gimel (ג)", "Daleth (ד)"], answer: 2, difficulty: "hard" },
  { text: "以下哪组元素组合在塔罗中被视为“相互削弱”（Ill-Dignified）？", options: ["火与风", "水与土", "火与水", "风与土"], answer: 2, difficulty: "medium" },
  { text: "“战车”牌在占星学中对应的星座是？", options: ["白羊座", "射手座", "巨蟹座", "双子座"], answer: 2, difficulty: "medium" },
  { text: "小阿卡纳中，所有的“5号牌”在生命之树（Kabbalah）上对应哪个源质（Sephira）？", options: ["Chesed (慈悲)", "Geburah (严厉)", "Tiphareth (美丽)", "Netzach (胜利)"], answer: 1, difficulty: "hard" },
  { text: "权杖三的主宰行星与星座配置是？", options: ["太阳在白羊座", "火星在白羊座", "太阳在狮子座", "木星在射手座"], answer: 0, difficulty: "hard" },
  { text: "在透特塔罗（Thoth Tarot）中，原本的“力量（Strength）”牌被更名为？", options: ["Lust (欲望)", "Adjustment (调节)", "Fortune (命运)", "Aeon (永恒)"], answer: 0, difficulty: "medium" },
  { text: "哪张牌代表了“炼金术中的结合（Conjunction）”阶段？", options: ["节制", "恋人", "恶魔", "世界"], answer: 1, difficulty: "hard" },
  { text: "根据韦特塔罗的图像象征，隐士手中的灯里亮着的是什么形状？", options: ["五角星", "六芒星", "八芒星", "十字架"], answer: 1, difficulty: "easy" },
  { text: "宝剑王后（Queen of Swords）代表的元素配置是？", options: ["风中之水", "风中之土", "风中之火", "水中之风"], answer: 3, difficulty: "medium" }
];
