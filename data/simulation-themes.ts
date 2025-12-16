
export const THEMES = {
  default: {
    id: 'default',
    backGradient: 'from-stone-700 to-stone-900',
    backBorder: 'border-stone-600',
    accentColor: 'text-purple-900',
    ringColor: 'ring-purple-200',
    activeBorder: 'border-purple-900',
    placeholderBorder: 'border-stone-300',
    iconColor: 'text-stone-300',
    backPattern: 'opacity-20'
  },
  love: {
    id: 'love',
    backGradient: 'from-rose-900 to-pink-950',
    backBorder: 'border-rose-400/30',
    accentColor: 'text-rose-700',
    ringColor: 'ring-rose-200',
    activeBorder: 'border-rose-500',
    placeholderBorder: 'border-rose-200',
    iconColor: 'text-rose-200',
    backPattern: 'opacity-30 mix-blend-overlay'
  },
  soccer: {
    id: 'soccer',
    backGradient: 'from-emerald-900 to-green-950',
    backBorder: 'border-emerald-400/30',
    accentColor: 'text-emerald-800',
    ringColor: 'ring-emerald-200',
    activeBorder: 'border-emerald-600',
    placeholderBorder: 'border-emerald-200',
    iconColor: 'text-emerald-200',
    backPattern: 'opacity-30'
  },
  intellect: {
    id: 'intellect',
    backGradient: 'from-slate-800 to-blue-950',
    backBorder: 'border-blue-400/30',
    accentColor: 'text-blue-900',
    ringColor: 'ring-blue-200',
    activeBorder: 'border-blue-800',
    placeholderBorder: 'border-blue-200',
    iconColor: 'text-blue-200',
    backPattern: 'opacity-20'
  },
  nature: {
    id: 'nature',
    backGradient: 'from-amber-900 to-yellow-950',
    backBorder: 'border-amber-400/30',
    accentColor: 'text-amber-800',
    ringColor: 'ring-amber-200',
    activeBorder: 'border-amber-700',
    placeholderBorder: 'border-amber-200',
    iconColor: 'text-amber-200',
    backPattern: 'opacity-20'
  },
  wealth: {
    id: 'wealth',
    backGradient: 'from-yellow-700 to-yellow-950',
    backBorder: 'border-yellow-400/30',
    accentColor: 'text-yellow-700',
    ringColor: 'ring-yellow-200',
    activeBorder: 'border-yellow-500',
    placeholderBorder: 'border-yellow-200',
    iconColor: 'text-yellow-200',
    backPattern: 'opacity-30'
  }
};

export const getSpreadTheme = (spreadId: string) => {
  if (['love_development', 'secret_crush'].includes(spreadId)) return THEMES.love;
  if (['soccer_regular', 'soccer_knockout'].includes(spreadId)) return THEMES.soccer;
  if (['two_choices', 'arrow_of_time', 'object_search_7', 'development_trend'].includes(spreadId)) return THEMES.intellect;
  if (['four_seasons'].includes(spreadId)) return THEMES.nature;
  if (['stock_pentagram', 'stock_cross'].includes(spreadId)) return THEMES.wealth;
  return THEMES.default;
};
