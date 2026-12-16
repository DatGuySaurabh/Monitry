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
    }
  ];

  var DEFAULT_CAT_E = {
    Food: ['#e07a3f', '🍽️'],
    Transport: ['#3a5ba0', '🚌'],
    Shopping: ['#b5446e', '🛍️'],
    Bills: ['#6c5b7b', '🧾'],
    Health: ['#2a9d8f', '💊'],
    Fun: ['#d99b26', '🎬'],
    Travel: ['#4c9f70', '✈️'],
    Other: ['#6d7f7c', '📦']
  };

  var DEFAULT_CAT_I = {
    Salary: ['#14755d', '💼'],
    Freelance: ['#2a9d8f', '💻'],
    Bonus: ['#3a7bd5', '🎁'],
    Other: ['#4c9f70', '💰']
  };

  var IMPORT_CATEGORY_STYLE = {
    food: ['#e07a3f', '🍽️'],
    sushi: ['#e05a47', '🍣'],
    shopping: ['#b5446e', '🛍️'],
    rent: ['#5b6c8f', '🏠'],
    home: ['#5b6c8f', '🏡'],
    electricity: ['#d99b26', '⚡'],
    bills: ['#6c5b7b', '🧾'],
    telephone: ['#3a7bd5', '📱'],
    car: ['#3a5ba0', '🚗'],
    transportation: ['#3a5ba0', '🚌'],
    transport: ['#3a5ba0', '🚌'],
    health: ['#2a9d8f', '💊'],
    gym: ['#14755d', '🏋️'],
    entertainment: ['#d99b26', '🎬'],
    beauty: ['#c2597c', '✨'],
    education: ['#4f46e5', '📚'],
    electronics: ['#0891b2', '💻'],
    insurance: ['#4c9f70', '🛡️'],
    pf: ['#4c9f70', '🏛️'],
    tax: ['#be2646', '📑'],
    social: ['#e07a3f', '🎉'],
    misc: ['#6d7f7c', '📦'],
    salary: ['#14755d', '💼'],
    refunds: ['#2a9d8f', '↩️'],
    grants: ['#3a7bd5', '🤝'],
    awards: ['#d99b26', '🏆']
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
    PRESET_COLORS: PRESET_COLORS
  };
})(typeof window !== 'undefined' ? window : globalThis);
