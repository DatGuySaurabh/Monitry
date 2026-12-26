(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  var THEMES = [
    {
      id: 'emerald',
      name: 'Monitry emerald',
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
    Groceries: ['#2a9d8f', 'cart'],
    Coffee: ['#8b5e3c', 'coffee'],
    Transport: ['#3a5ba0', 'bus'],
    Fuel: ['#c85a32', 'fuel'],
    Shopping: ['#b5446e', 'bag'],
    Rent: ['#5b6c8f', 'home'],
    Bills: ['#6c5b7b', 'receipt'],
    Subscriptions: ['#7c3aed', 'tv'],
    Health: ['#14755d', 'heart'],
    Fitness: ['#0891b2', 'activity'],
    Fun: ['#d99b26', 'film'],
    Travel: ['#4c9f70', 'plane'],
    Education: ['#4f46e5', 'book'],
    Gifts: ['#db2777', 'gift'],
    Other: ['#6d7f7c', 'tag']
  };

  var DEFAULT_CAT_I = {
    Salary: ['#14755d', 'briefcase'],
    Freelance: ['#2a9d8f', 'laptop'],
    Business: ['#3a7bd5', 'coins'],
    Investments: ['#4f46e5', 'trendingUp'],
    Bonus: ['#d99b26', 'award'],
    Refund: ['#0891b2', 'rotateCcw'],
    Other: ['#4c9f70', 'tag']
  };

  var IMPORT_CATEGORY_STYLE = {
    food: ['#e07a3f', 'utensils'],
    sushi: ['#e05a47', 'utensils'],
    groceries: ['#2a9d8f', 'cart'],
    coffee: ['#8b5e3c', 'coffee'],
    shopping: ['#b5446e', 'bag'],
    clothes: ['#b5446e', 'shirt'],
    rent: ['#5b6c8f', 'home'],
    home: ['#5b6c8f', 'home'],
    electricity: ['#d99b26', 'zap'],
    wifi: ['#0891b2', 'wifi'],
    bills: ['#6c5b7b', 'receipt'],
    telephone: ['#3a7bd5', 'phone'],
    subscriptions: ['#7c3aed', 'tv'],
    car: ['#3a5ba0', 'car'],
    fuel: ['#c85a32', 'fuel'],
    train: ['#3a5ba0', 'train'],
    transportation: ['#3a5ba0', 'bus'],
    transport: ['#3a5ba0', 'bus'],
    health: ['#2a9d8f', 'heart'],
    gym: ['#14755d', 'activity'],
    fitness: ['#0891b2', 'activity'],
    entertainment: ['#d99b26', 'film'],
    gaming: ['#7c3aed', 'gamepad'],
    beauty: ['#c2597c', 'scissors'],
    education: ['#4f46e5', 'book'],
    electronics: ['#0891b2', 'laptop'],
    insurance: ['#4c9f70', 'shield'],
    pf: ['#4c9f70', 'bank'],
    tax: ['#be2646', 'percent'],
    pets: ['#8b5e3c', 'paw'],
    repair: ['#6d7f7c', 'wrench'],
    charity: ['#db2777', 'handHeart'],
    social: ['#e07a3f', 'users'],
    misc: ['#6d7f7c', 'tag'],
    salary: ['#14755d', 'briefcase'],
    freelance: ['#2a9d8f', 'laptop'],
    business: ['#3a7bd5', 'coins'],
    investments: ['#4f46e5', 'trendingUp'],
    refunds: ['#2a9d8f', 'rotateCcw'],
    refund: ['#0891b2', 'rotateCcw'],
    grants: ['#3a7bd5', 'users'],
    awards: ['#d99b26', 'award'],
    bonus: ['#d99b26', 'award']
  };

  var NOTE_SUGGESTIONS = {
    Food: ['Lunch', 'Dinner', 'Snacks', 'Restaurant'],
    Groceries: ['Vegetables', 'Milk & bread', 'Blinkit', 'Supermarket'],
    Coffee: ['Coffee', 'Chai', 'Bakery'],
    Transport: ['Metro card', 'Auto fare', 'Cab', 'Bus pass'],
    Fuel: ['Petrol', 'Diesel', 'EV charging'],
    Shopping: ['Amazon order', 'Clothes', 'Home items'],
    Rent: ['House rent', 'Maintenance'],
    Bills: ['Electricity', 'Wi-Fi', 'Mobile recharge', 'Water bill'],
    Subscriptions: ['Netflix', 'Spotify', 'YouTube', 'Cloud storage'],
    Health: ['Pharmacy', 'Doctor visit', 'Lab test'],
    Fitness: ['Gym', 'Supplements', 'Yoga'],
    Fun: ['Movie', 'Concert', 'Games'],
    Travel: ['Train ticket', 'Flight', 'Hotel', 'Cab to airport'],
    Education: ['Course', 'Books', 'Exam fee'],
    Gifts: ['Birthday gift', 'Treat', 'Donation'],
    Other: ['Misc', 'Stationery'],
    Salary: ['Monthly salary', 'Stipend'],
    Freelance: ['Client project', 'Consulting'],
    Business: ['Sales', 'Invoice payment'],
    Investments: ['Dividend', 'Interest', 'Mutual fund'],
    Bonus: ['Performance bonus', 'Reward'],
    Refund: ['Order refund', 'Cashback']
  };

  var ACCOUNT_TYPES = {
    cash: { icon: '💵', label: 'Cash' },
    bank: { icon: '🏦', label: 'Current account' },
    savings: { icon: '🐖', label: 'Savings' },
    credit: { icon: '💳', label: 'Credit card' },
    wallet: { icon: '📱', label: 'UPI / Wallet' }
  };

  var PRESET_COLORS = ['#e07a3f', '#3a5ba0', '#b5446e', '#6c5b7b', '#2a9d8f', '#d99b26', '#4c9f70', '#be2646', '#2563eb', '#7c3aed', '#0891b2', '#6d7f7c'];
  var AVATARS = [
    'orb', 'waves', 'prism', 'leaf', 'peak', 'grid', 'moon', 'sun',
    'comet', 'lotus', 'compass', 'hex', 'rings', 'flame', 'crown', 'bub',
    'cat', 'fox', 'owl', 'whale', 'bear', 'dog', 'panda', 'bunny',
    'koala', 'frog', 'lion', 'deer', 'duck', 'planet', 'cloud', 'bolt',
    'gem', 'flower', 'anchor', 'music', 'rocket', 'coffee', 'mountain', 'shield'
  ];

  S.CONSTANTS = {
    APP_NAME: 'Monitry',
    STORAGE_KEY: 'monitry',
    LEGACY_STORAGE_KEY: 'tallymint',
    LEGACY_SPENDLY_STORAGE_KEY: 'spendly',
    THEME_KEY: 'monitry-theme',
    LEGACY_THEME_KEY: 'tallymint-theme',
    LEGACY_SPENDLY_THEME_KEY: 'spendly-theme',
    PALETTE_KEY: 'monitry-palette',
    LEGACY_PALETTE_KEY: 'tallymint-palette',
    LEGACY_SPENDLY_PALETTE_KEY: 'spendly-palette',
    UNLOCK_SESSION_KEY: 'monitry-unlocked',
    THEMES: THEMES,
    DEFAULT_CAT_E: DEFAULT_CAT_E,
    DEFAULT_CAT_I: DEFAULT_CAT_I,
    IMPORT_CATEGORY_STYLE: IMPORT_CATEGORY_STYLE,
    NOTE_SUGGESTIONS: NOTE_SUGGESTIONS,
    ACCOUNT_TYPES: ACCOUNT_TYPES,
    PRESET_COLORS: PRESET_COLORS,
    AVATARS: AVATARS
  };
})(typeof window !== 'undefined' ? window : globalThis);
