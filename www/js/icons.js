(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  // Minimal 1.8px-stroke geometric vector icons (24x24 viewBox)
  var PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20z"/><path d="M9 21.5V13h6v8.5"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 9.5h18"/>',
    insights: '<path d="M4 19.5h16"/><path d="M7 16v-5M12 16V7M17 16v-8"/>',
    accounts: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/><circle cx="16.5" cy="14" r="1"/>',
    more: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevLeft: '<path d="m15 18-6-6 6-6"/>',
    chevRight: '<path d="m9 18 6-6-6-6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    lock: '<rect x="4.5" y="11" width="15" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    calc: '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M8 7h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2M16 16h0"/>',
    split: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    transfer: '<path d="M7 17 3 13l4-4M3 13h14M17 7l4 4-4 4M21 11H7"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="9.5" cy="9.5" r="1"/><circle cx="14.5" cy="9.5" r="1"/><circle cx="15" cy="14" r="1"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
    bank: '<path d="M3 9.5 12 4l9 5.5z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 19.5h18"/>',
    savings: '<path d="M12 3v12M8 11l4 4 4-4"/><rect x="4" y="17" width="16" height="3.5" rx="1.5"/>',
    credit: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19M6.5 14.5h4"/>',
    wallet: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 17.5h3"/>',
    utensils: '<path d="M6 3v7a2.5 2.5 0 0 0 5 0V3M8.5 3v18M17 3v18M17 3c2 2 2.5 5 0 7.5"/>',
    bus: '<rect x="4.5" y="3.5" width="15" height="14" rx="2.5"/><path d="M4.5 11.5h15M8 17.5v2.5M16 17.5v2.5M8 14.5h.01M16 14.5h.01"/>',
    bag: '<path d="M5.5 8h13l-1 12.5h-11z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    receipt: '<path d="M5 3.5h14v17l-2.3-1.5-2.3 1.5L12 19l-2.4 1.5L7.3 19 5 20.5z"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5"/>',
    heart: '<path d="M12 20s-7.5-4.5-7.5-10a4.5 4.5 0 0 1 7.5-3.2A4.5 4.5 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10z"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21"/>',
    plane: '<path d="M3 14l18-7-4 13-4.5-4-4.5 2.5 1-4.5z"/>',
    tag: '<path d="M3.5 11.5V4.5h7l9 9-7 7z"/><circle cx="8" cy="8.5" r="1"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2"/>',
    laptop: '<rect x="4" y="4.5" width="16" height="11" rx="1.5"/><path d="M2 18.5h20"/>',
    gift: '<rect x="3.5" y="8" width="17" height="12.5" rx="1.5"/><path d="M12 8v12.5M3.5 12h17M8.5 8a2.2 2.2 0 1 1 3.5-2.2A2.2 2.2 0 1 1 15.5 8"/>',
    coins: '<ellipse cx="12" cy="7" rx="6.5" ry="2.5"/><path d="M5.5 7v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5V7M5.5 12v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-5"/>',
    zap: '<path d="M13 2.5 4.5 13h6.5l-1 8.5L19.5 11H13z"/>',
    car: '<path d="M5 12.5 7 7h10l2 5.5V17h-2v1.5h-2V17H9v1.5H7V17H5z"/><path d="M7.5 14h.01M16.5 14h.01"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20"/>',
    shield: '<path d="M12 3 4.5 6.5v5.5c0 4.8 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.7 7.5-9.5V6.5z"/>',
    activity: '<path d="M3 12h4l2.5-6 4 12 2.5-6h5"/>',
    rotateCcw: '<path d="M3 10a9 9 0 1 0 3-6.7L3 6.5"/><path d="M3 2.5v4h4"/>',
    sparkles: '<path d="m12 3 1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7zM18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    coffee: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 9.5h2a2.5 2.5 0 0 1 0 5h-2M7 3.5v2M11 3.5v2"/>',
    eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.9 17.9A10.6 10.6 0 0 1 12 18.5C5.5 18.5 2 12 2 12a18 18 0 0 1 4.1-5.1M9.9 5.2A9.8 9.8 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a18 18 0 0 1-2.2 3.2"/><path d="M3 3l18 18"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
  };

  var LEGACY_EMOJI_MAP = {
    '🍽️': 'utensils',
    '🚌': 'bus',
    '🛍️': 'bag',
    '🧾': 'receipt',
    '💊': 'heart',
    '🎬': 'film',
    '✈️': 'plane',
    '📦': 'tag',
    '💼': 'briefcase',
    '💻': 'laptop',
    '🎁': 'gift',
    '💰': 'coins',
    '🏷️': 'tag',
    '🏠': 'home',
    '🏡': 'home',
    '⚡': 'zap',
    '🚗': 'car',
    '🏋️': 'activity',
    '📚': 'book',
    '🛡️': 'shield',
    '🏛️': 'bank',
    '📑': 'receipt',
    '🎉': 'sparkles',
    '↩️': 'rotateCcw',
    '🤝': 'users',
    '🏆': 'sparkles',
    '☕': 'coffee',
    '🍣': 'utensils',
    '✨': 'sparkles',
    '📱': 'wallet',
    '🎯': 'target',
    '💵': 'cash',
    '🏦': 'bank',
    '🐖': 'savings',
    '💳': 'credit',
    '🔁': 'transfer'
  };

  var NAME_ICON_MAP = {
    food: 'utensils',
    sushi: 'utensils',
    coffee: 'coffee',
    transport: 'bus',
    transportation: 'bus',
    car: 'car',
    shopping: 'bag',
    bills: 'receipt',
    electricity: 'zap',
    rent: 'home',
    home: 'home',
    health: 'heart',
    gym: 'activity',
    fun: 'film',
    entertainment: 'film',
    travel: 'plane',
    other: 'tag',
    misc: 'tag',
    salary: 'briefcase',
    freelance: 'laptop',
    bonus: 'gift',
    refunds: 'rotateCcw',
    grants: 'coins',
    awards: 'sparkles',
    education: 'book',
    electronics: 'laptop',
    insurance: 'shield',
    pf: 'bank',
    tax: 'receipt',
    telephone: 'wallet',
    beauty: 'sparkles',
    social: 'coffee'
  };

  var PICKER_ICONS = [
    'utensils', 'coffee', 'bus', 'car', 'bag', 'receipt', 'zap', 'home',
    'heart', 'activity', 'film', 'plane', 'book', 'laptop', 'shield',
    'briefcase', 'gift', 'coins', 'tag', 'target'
  ];

  function svg(name, size) {
    var sz = size || 18;
    var p = PATHS[name] || PATHS.tag;
    return '<svg class="ico" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function resolveIconKey(token, fallbackName) {
    if (token && PATHS[token]) return token;
    if (token && LEGACY_EMOJI_MAP[token] && PATHS[LEGACY_EMOJI_MAP[token]]) return LEGACY_EMOJI_MAP[token];
    var low = String(fallbackName || '').trim().toLowerCase();
    if (NAME_ICON_MAP[low] && PATHS[NAME_ICON_MAP[low]]) return NAME_ICON_MAP[low];
    return null;
  }

  function renderCategoryIcon(token, catName, size) {
    var key = resolveIconKey(token, catName);
    if (key) return svg(key, size || 18);
    if (token) return '<span aria-hidden="true">' + S.STORE.esc(token) + '</span>';
    return svg('tag', size || 18);
  }

  function renderAccountIcon(accType, size) {
    var map = { cash: 'cash', bank: 'bank', savings: 'savings', credit: 'credit', wallet: 'wallet' };
    return svg(map[accType] || 'bank', size || 18);
  }

  S.ICONS = {
    PATHS: PATHS,
    PICKER_ICONS: PICKER_ICONS,
    svg: svg,
    resolveIconKey: resolveIconKey,
    renderCategoryIcon: renderCategoryIcon,
    renderAccountIcon: renderAccountIcon
  };
})(typeof window !== 'undefined' ? window : globalThis);
