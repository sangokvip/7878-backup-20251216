
export type ElementType = 'fire' | 'water' | 'air' | 'earth' | 'spirit';
export type CardType = 'major' | 'wands' | 'cups' | 'swords' | 'pentacles';

export interface Card {
  id: string;
  name: string;
  nameEn?: string; // English Name for AI Prompts
  type: CardType;
  element: ElementType;
  keywords: string;
  rank?: string; // For minor arcana
  icon: string; // Ensure icon is mandatory
  desc?: string; // Short description for numerology
}

export interface DrawnCard extends Card {
  isReversed: boolean;
}

export interface ElementData {
  title: string;
  english: string;
  colorText: string;
  colorBg: string;
  colorBorder: string;
  icon: string;
  motto: string;
  keywords: string[];
  astrology: string;
  direction: string;
  positive: string;
  negative: string;
}

export interface ElementDeepData {
  philosophy: string;
  interaction: {
    friend: string;
    foe: string;
    dynamic: string;
  };
  court: {
    page: { title: string; desc: string };
    knight: { title: string; desc: string };
    queen: { title: string; desc: string };
    king: { title: string; desc: string };
  };
  journey: string;
  // New: Diagnosis for energy imbalance
  diagnosis: {
    balanced: string;
    excess: string;
    deficient: string;
  };
  // New: Timing and Manifestation properties
  timing: {
    season: string;
    speed: string;
    unit: string; // e.g., "Days", "Weeks"
  };
}

export interface NumerologyData {
  num: number;
  label: string;
  stability: number;
  mean: string;
  philosophy: string; // New: Deep explanation
  keywords: string[]; // New: Tag keywords
  advice: string;     // New: Practical advice
  cards: {
    name: string;
    icon: string;
    desc: string;
  }[];
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  question: string;
  // Changed from fixed {1,2,3} to flexible record to support all spread types
  cards: Record<string | number, DrawnCard>;
  interpretation: string;
}
