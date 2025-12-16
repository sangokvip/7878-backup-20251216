import { Card, ElementData } from '../types';

// --- Data Generation ---
const majorsList = [
  { n: "愚人", en: "The Fool", k: "新开始, 冒险", r: "0", d: "踏上未知的旅程" },
  { n: "魔术师", en: "The Magician", k: "创造, 意志", r: "I", d: "显化现实的能力" },
  { n: "女祭司", en: "The High Priestess", k: "直觉, 潜意识", r: "II", d: "内在的智慧与直觉" },
  { n: "女皇", en: "The Empress", k: "丰饶, 母性", r: "III", d: "自然的丰盛与滋养" },
  { n: "皇帝", en: "The Emperor", k: "权威, 结构", r: "IV", d: "建立秩序与规则" },
  { n: "教皇", en: "The Hierophant", k: "传统, 信仰", r: "V", d: "精神层面的指引" },
  { n: "恋人", en: "The Lovers", k: "爱, 选择", r: "VI", d: "深层的情感结合" },
  { n: "战车", en: "The Chariot", k: "胜利, 控制", r: "VII", d: "意志力克服困难" },
  { n: "力量", en: "Strength", k: "勇气, 耐心", r: "VIII", d: "以柔克刚的韧性" },
  { n: "隐士", en: "The Hermit", k: "内省, 指引", r: "IX", d: "独自寻求真理" },
  { n: "命运之轮", en: "Wheel of Fortune", k: "转折, 循环", r: "X", d: "命运的不可抗力" },
  { n: "正义", en: "Justice", k: "公平, 真相", r: "XI", d: "因果的客观平衡" },
  { n: "倒吊人", en: "The Hanged Man", k: "牺牲, 新视角", r: "XII", d: "换个角度看世界" },
  { n: "死神", en: "Death", k: "结束, 转化", r: "XIII", d: "旧事物的彻底终结" },
  { n: "节制", en: "Temperance", k: "平衡, 融合", r: "XIV", d: "能量的炼金与调和" },
  { n: "恶魔", en: "The Devil", k: "束缚, 欲望", r: "XV", d: "物质世界的诱惑" },
  { n: "高塔", en: "The Tower", k: "剧变, 崩塌", r: "XVI", d: "突如其来的觉醒" },
  { n: "星星", en: "The Star", k: "希望, 灵感", r: "XVII", d: "宁静的疗愈之光" },
  { n: "月亮", en: "The Moon", k: "幻象, 不安", r: "XVIII", d: "潜意识的迷茫" },
  { n: "太阳", en: "The Sun", k: "成功, 快乐", r: "XIX", d: "光明的生命力" },
  { n: "审判", en: "Judgement", k: "觉醒, 召唤", r: "XX", d: "灵魂的最终感召" },
  { n: "世界", en: "The World", k: "圆满, 完成", r: "XXI", d: "旅程的完美终章" }
];

export const MAJORS: Card[] = majorsList.map((m, i) => ({
  name: m.n,
  nameEn: m.en,
  type: 'major',
  element: 'spirit',
  keywords: m.k,
  id: `major-${i}`,
  icon: '☸',
  rank: m.r,
  desc: m.d
}));

const suits = [
  { type: 'wands', name: '权杖', en: 'Wands', el: 'fire', icon: '🔥', keyBase: '行动' },
  { type: 'cups', name: '圣杯', en: 'Cups', el: 'water', icon: '💧', keyBase: '情感' },
  { type: 'swords', name: '宝剑', en: 'Swords', el: 'air', icon: '⚔️', keyBase: '思想' },
  { type: 'pentacles', name: '星币', en: 'Pentacles', el: 'earth', icon: '🌟', keyBase: '物质' }
] as const;

const ranks = [
  { r: 'Ace', en: 'Ace', k: '开端' }, { r: '2', en: 'Two', k: '选择' }, { r: '3', en: 'Three', k: '合作' },
  { r: '4', en: 'Four', k: '稳定' }, { r: '5', en: 'Five', k: '冲突' }, { r: '6', en: 'Six', k: '和谐' },
  { r: '7', en: 'Seven', k: '策略' }, { r: '8', en: 'Eight', k: '行动' }, { r: '9', en: 'Nine', k: '圆满' },
  { r: '10', en: 'Ten', k: '完成' }, { r: 'Page', en: 'Page', k: '消息' }, { r: 'Knight', en: 'Knight', k: '追求' },
  { r: 'Queen', en: 'Queen', k: '关怀' }, { r: 'King', en: 'King', k: '掌控' }
];

export const MINORS: Card[] = [];
suits.forEach(suit => {
  ranks.forEach(rank => {
    MINORS.push({
      name: `${suit.name}${rank.r}`,
      nameEn: `${rank.en} of ${suit.en}`,
      type: suit.type,
      element: suit.el,
      keywords: `${suit.keyBase}: ${rank.k}`,
      id: `${suit.type}-${rank.r}`,
      rank: rank.r,
      icon: suit.icon,
      desc: `${suit.keyBase}层面的${rank.k}`
    });
  });
});

export const FULL_DECK: Card[] = [...MAJORS, ...MINORS];

export const ELEMENT_DATA: Record<string, ElementData> = {
  wands: {
    title: "权杖 (Wands)", english: "Fire", colorText: "text-orange-800", colorBg: "bg-orange-50", colorBorder: "border-orange-200", icon: "🔥",
    motto: "I WILL (我欲)", keywords: ["行动", "激情", "灵感", "意志"], astrology: "白羊/狮子/射手", direction: "南方",
    positive: "生命力，动能，冒险。", negative: "冲动，鲁莽，争吵。"
  },
  cups: {
    title: "圣杯 (Cups)", english: "Water", colorText: "text-cyan-800", colorBg: "bg-cyan-50", colorBorder: "border-cyan-200", icon: "💧",
    motto: "I FEEL (我感)", keywords: ["情感", "直觉", "人际", "潜意识"], astrology: "巨蟹/天蝎/双鱼", direction: "西方",
    positive: "连接，爱，想象力。", negative: "情绪化，敏感，逃避。"
  },
  swords: {
    title: "宝剑 (Swords)", english: "Air", colorText: "text-slate-800", colorBg: "bg-slate-50", colorBorder: "border-slate-300", icon: "⚔️",
    motto: "I THINK (我思)", keywords: ["理智", "逻辑", "沟通", "真相"], astrology: "双子/天秤/水瓶", direction: "东方",
    positive: "清晰思维，智慧。", negative: "冷酷，焦虑，言语伤人。"
  },
  pentacles: {
    title: "星币 (Pentacles)", english: "Earth", colorText: "text-emerald-800", colorBg: "bg-emerald-50", colorBorder: "border-emerald-200", icon: "🌟",
    motto: "I HAVE (我有)", keywords: ["物质", "金钱", "安全", "成果"], astrology: "金牛/处女/摩羯", direction: "北方",
    positive: "稳固，财富，健康。", negative: "固执，贪婪，唯物。"
  }
};