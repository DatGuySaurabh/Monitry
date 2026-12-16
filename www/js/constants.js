(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  var THEMES = [
    {
      id: 'emerald',
      name: 'Spendly emerald',
      tagline: 'Balanced, fresh, focused',
      dark: { bg: '#0c1513', surface: '#15221f', text: '#edf4f1', muted: '#9db2ac', accent: '#52d1ae', onAccent: '#08201a' },
      light: { bg: '#f1f5f3', surface: '#ffffff', text: '#112622', muted: '#4f635e', accent: '#176654', onAccent: '#ffffff' }
    },
    {
      id: 'midnight-cyan',
      name: 'Midnight cyan',
      tagline: 'Cool, technical, clean',
      dark: { bg: '#0a0f14', surface: '#0f1822', text: '#e4edf5', muted: '#8da2b6', accent: '#22d3ee', onAccent: '#062128' },
      light: { bg: '#eff6fa', surface: '#ffffff', text: '#0c1d2b', muted: '#4b657a', accent: '#0891b2', onAccent: '#ffffff' }
    },
    {
      id: 'ink-amber',
      name: 'Ink and amber',
      tagline: 'Warm, editorial, confident',
      dark: { bg: '#0c0d10', surface: '#14161b', text: '#ecebe6', muted: '#9a9a94', accent: '#f5b942', onAccent: '#1a1405' },
      light: { bg: '#faf8f2', surface: '#ffffff', text: '#1d1a14', muted: '#645e52', accent: '#b45309', onAccent: '#ffffff' }
    },
    {
      id: 'paper-indigo',
      name: 'Paper and indigo',
      tagline: 'Quiet, bookish, calm',
      dark: { bg: '#0f1117', surface: '#171a23', text: '#e9eaf0', muted: '#9a9eb0', accent: '#8b9bff', onAccent: '#0c1026' },
      light: { bg: '#f3f4fa', surface: '#ffffff', text: '#16192c', muted: '#525874', accent: '#4f46e5', onAccent: '#ffffff' }
    },
    {
      id: 'slate-lime',
      name: 'Slate and lime',
      tagline: 'Fresh, lab, organic',
      dark: { bg: '#0f1412', surface: '#161d1a', text: '#e6efe9', muted: '#8aa097', accent: '#a3e635', onAccent: '#121f04' },
      light: { bg: '#f3f7f2', surface: '#ffffff', text: '#132117', muted: '#4f6556', accent: '#4d7c0f', onAccent: '#ffffff' }
    },
    {
      id: 'mono-coral',
      name: 'Mono and coral',
      tagline: 'Stark, bold, minimal',
      dark: { bg: '#0b0b0c', surface: '#141415', text: '#f1f1ef', muted: '#94949a', accent: '#ff6b57', onAccent: '#240704' },
      light: { bg: '#f7f6f5', surface: '#ffffff', text: '#151517', muted: '#5d5d64', accent: '#d93829', onAccent: '#ffffff' }
    },
    {
      id: 'navy-sky',
      name: 'Navy and sky',
      tagline: 'Trustworthy, calm, corporate',
      dark: { bg: '#0b1220', surface: '#111a2e', text: '#e6ecf7', muted: '#8b9ab5', accent: '#60a5fa', onAccent: '#08182e' },
      light: { bg: '#f0f5fc', surface: '#ffffff', text: '#0f1c33', muted: '#4d6080', accent: '#2563eb', onAccent: '#ffffff' }
    },
    {
      id: 'material-sage',
      name: 'Material sage',
      tagline: 'Material You tonal green',
      dark: { bg: '#0f1411', surface: '#18201b', text: '#e2e8e3', muted: '#9aa89e', accent: '#86efac', onAccent: '#052e16' },
      light: { bg: '#f5f8f5', surface: '#ffffff', text: '#17221b', muted: '#526357', accent: '#15803d', onAccent: '#ffffff' }
    },
    {
      id: 'terracotta-clay',
      name: 'Terracotta clay',
      tagline: 'Warm clay, expressive',
      dark: { bg: '#161110', surface: '#211917', text: '#f3eae7', muted: '#b09d97', accent: '#f4978e', onAccent: '#3b0d09' },
      light: { bg: '#fbf6f4', surface: '#ffffff', text: '#271815', muted: '#6d5650', accent: '#c2410c', onAccent: '#ffffff' }
    },
    {
      id: 'neobank-lime',
      name: 'Neobank lime',
      tagline: 'Matte charcoal & acid lime',
      dark: { bg: '#111211', surface: '#1c1d1c', text: '#f4f5f2', muted: '#9b9e99', accent: '#c5f14b', onAccent: '#121608' },
      light: { bg: '#f4f5f2', surface: '#ffffff', text: '#141612', muted: '#5c6158', accent: '#5a8f00', onAccent: '#ffffff' }
    }
  ];

  var DEFAULT_CAT_E = {
    Food: ['#e07a3f', 'utensils'],
    Transport: ['#3a5ba0', 'bus'],
    Shopping: ['#b5446e', 'bag'],
    Bills: ['#6c5b7b', 'receipt'],
    Health: ['#2a9d8f', 'heart'],
    Fun: ['#d99b26', 'film'],
    Travel: ['#4c9f70', 'plane'],
    Other: ['#6d7f7c', 'tag']
  };

  var DEFAULT_CAT_I = {
    Salary: ['#14755d', 'briefcase'],
    Freelance: ['#2a9d8f', 'laptop'],
    Bonus: ['#3a7bd5', 'gift'],
    Other: ['#4c9f70', 'coins']
  };

  var IMPORT_CATEGORY_STYLE = {
    food: ['#e07a3f', 'utensils'],
    sushi: ['#e05a47', 'utensils'],
    shopping: ['#b5446e', 'bag'],
    rent: ['#5b6c8f', 'home'],
    home: ['#5b6c8f', 'home'],
    electricity: ['#d99b26', 'zap'],
    bills: ['#6c5b7b', 'receipt'],
    telephone: ['#3a7bd5', 'wallet'],
    car: ['#3a5ba0', 'car'],
    transportation: ['#3a5ba0', 'bus'],
    transport: ['#3a5ba0', 'bus'],
    health: ['#2a9d8f', 'heart'],
    gym: ['#14755d', 'activity'],
    entertainment: ['#d99b26', 'film'],
    beauty: ['#c2597c', 'sparkles'],
    education: ['#4f46e5', 'book'],
    electronics: ['#0891b2', 'laptop'],
    insurance: ['#4c9f70', 'shield'],
    pf: ['#4c9f70', 'bank'],
    tax: ['#be2646', 'receipt'],
    social: ['#e07a3f', 'coffee'],
    misc: ['#6d7f7c', 'tag'],
    salary: ['#14755d', 'briefcase'],
    refunds: ['#2a9d8f', 'rotateCcw'],
    grants: ['#3a7bd5', 'coins'],
    awards: ['#d99b26', 'sparkles']
  };

  var NOTE_SUGGESTIONS = {
    Food: ['Lunch', 'Dinner', 'Coffee', 'Groceries', 'Snacks'],
    Transport: ['Metro card', 'Auto fare', 'Cab', 'Petrol', 'Parking'],
    Shopping: ['Amazon order', 'Grocery', 'Clothes', 'Home items'],
    Bills: ['Electricity', 'Wi-Fi', 'Mobile recharge', 'Rent'],
    Health: ['Pharmacy', 'Doctor visit', 'Gym', 'Lab test'],
    Fun: ['Movie', 'Streaming', 'Dining out', 'Games'],
    Travel: ['Train ticket', 'Flight', 'Hotel', 'Cab to airport'],
    Other: ['Gift', 'Stationery', 'Misc'],
    Salary: ['Monthly salary', 'Stipend'],
    Freelance: ['Client project', 'Consulting'],
    Bonus: ['Performance bonus', 'Cashback', 'Refund']
  };

  var ACCOUNT_TYPES = {
    cash: { icon: '💵', label: 'Cash' },
    bank: { icon: '🏦', label: 'Current account' },
    savings: { icon: '🐖', label: 'Savings' },
    credit: { icon: '💳', label: 'Credit card' },
    wallet: { icon: '📱', label: 'UPI / Wallet' }
  };

  var PRESET_EMOJIS = ['🍽️', '🚌', '🛍️', '🧾', '💊', '🎬', '✈️', '📦', '☕', '🛒', '🏠', '📚', '🎮', '💼', '💰', '🎁', '⚡', '🏋️'];
  var PRESET_COLORS = ['#e07a3f', '#3a5ba0', '#b5446e', '#6c5b7b', '#2a9d8f', '#d99b26', '#4c9f70', '#be2646', '#2563eb', '#6d7f7c'];
  var AVATARS = ['orb', 'waves', 'prism', 'leaf', 'peak', 'grid'];

  S.CONSTANTS = {
    STORAGE_KEY: 'spendly',
    THEME_KEY: 'spendly-theme',
    PALETTE_KEY: 'spendly-palette',
    UNLOCK_SESSION_KEY: 'spendly-unlocked',
    THEMES: THEMES,
    DEFAULT_CAT_E: DEFAULT_CAT_E,
    DEFAULT_CAT_I: DEFAULT_CAT_I,
    IMPORT_CATEGORY_STYLE: IMPORT_CATEGORY_STYLE,
    NOTE_SUGGESTIONS: NOTE_SUGGESTIONS,
    ACCOUNT_TYPES: ACCOUNT_TYPES,
    PRESET_EMOJIS: PRESET_EMOJIS,
    PRESET_COLORS: PRESET_COLORS,
    AVATARS: AVATARS
  };
})(typeof window !== 'undefined' ? window : globalThis);
