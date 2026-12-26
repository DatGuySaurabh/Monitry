(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});

  // Minimal 1.85px-stroke geometric vector icons (24x24 viewBox)
  var PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20z"/><path d="M9 21.5V13h6v8.5"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 9.5h18"/>',
    insights: '<path d="M4 19.5h16"/><path d="M7 16v-5M12 16V7M17 16v-8"/>',
    accounts: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/><circle cx="16.5" cy="14" r="1"/>',
    more: '<path d="M5 2.5v11.9M5 19.6v1.9M12 2.5v2.4M12 10.1v11.4M19 2.5v11.9M19 19.6v1.9"/><circle cx="5" cy="17" r="2.6" fill="var(--bg)" stroke="var(--acc)"/><circle cx="12" cy="7.5" r="2.6" fill="var(--bg)" stroke="var(--acc)"/><circle cx="19" cy="17" r="2.6" fill="var(--bg)" stroke="var(--acc)"/><path d="M3.9 16.6a1.2 1.2 0 0 1 1.1-.8M10.9 7.1a1.2 1.2 0 0 1 1.1-.8M17.9 16.6a1.2 1.2 0 0 1 1.1-.8" stroke="var(--acc)" stroke-width="1.2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevLeft: '<path d="m15 18-6-6 6-6"/>',
    chevRight: '<path d="m9 18 6-6-6-6"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    lock: '<rect x="4.5" y="11" width="15" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    calc: '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M8 7h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2M16 16h0"/>',
    split: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    transfer: '<path d="M7 17 3 13l4-4M3 13h14M17 7l4 4-4 4M21 11H7"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="9.5" cy="9.5" r="1"/><circle cx="14.5" cy="9.5" r="1"/><circle cx="15" cy="14" r="1"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.9 17.9A10.6 10.6 0 0 1 12 18.5C5.5 18.5 2 12 2 12a18 18 0 0 1 4.1-5.1M9.9 5.2A9.8 9.8 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a18 18 0 0 1-2.2 3.2"/><path d="M3 3l18 18"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
    bank: '<path d="M3 9.5 12 4l9 5.5z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 19.5h18"/>',
    savings: '<path d="M19 11c0-3.2-2.7-5.5-6.5-5.5S6 7.8 6 11c0 1.8.8 3.3 2.1 4.3V18h2.5v-1.2c.6.1 1.2.2 1.9.2s1.3-.1 1.9-.2V18H17v-2.7c1.2-.9 2-2.4 2-4.3z"/><path d="M19 10.5h2v2.5h-2M10.2 8.5h4.2"/><circle cx="15.3" cy="9.8" r="0.7" fill="currentColor"/><circle cx="12.3" cy="3.2" r="1.4"/>',
    credit: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19M6.5 14.5h4"/>',
    wallet: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 17.5h3"/>',
    utensils: '<path d="M6 3v7a2.5 2.5 0 0 0 5 0V3M8.5 3v18M17 3v18M17 3c2 2 2.5 5 0 7.5"/>',
    cart: '<circle cx="9" cy="19.5" r="1.5"/><circle cx="18" cy="19.5" r="1.5"/><path d="M3 4h2.5l2.2 11h11l2-8H6.5"/>',
    coffee: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 9.5h2a2.5 2.5 0 0 1 0 5h-2M7 3.5v2M11 3.5v2"/>',
    bus: '<rect x="4.5" y="3.5" width="15" height="14" rx="2.5"/><path d="M4.5 11.5h15M8 17.5v2.5M16 17.5v2.5M8 14.5h.01M16 14.5h.01"/>',
    car: '<path d="M5 12.5 7 7h10l2 5.5V17h-2v1.5h-2V17H9v1.5H7V17H5z"/><path d="M7.5 14h.01M16.5 14h.01"/>',
    fuel: '<rect x="4" y="4" width="10" height="16" rx="1.5"/><path d="M6.5 8h5M14 9l3 2v6a1.5 1.5 0 0 0 3 0v-5l-2-2"/>',
    train: '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M9 18l-2 3M15 18l2 3M9 14.5h.01M15 14.5h.01"/>',
    bag: '<path d="M5.5 8h13l-1 12.5h-11z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    shirt: '<path d="M8.5 4 4 7l2 3.5L8 9.5V20h8V9.5l2 1L20 7l-4.5-3a3.5 3.5 0 0 1-7 0z"/>',
    receipt: '<path d="M5 3.5h14v17l-2.3-1.5-2.3 1.5L12 19l-2.4 1.5L7.3 19 5 20.5z"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5"/>',
    zap: '<path d="M13 2.5 4.5 13h6.5l-1 8.5L19.5 11H13z"/>',
    wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0M12 19.5h.01"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2"/><path d="M11 18h2"/>',
    tv: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m8 2 4 4 4-4"/>',
    heart: '<path d="M12 20s-7.5-4.5-7.5-10a4.5 4.5 0 0 1 7.5-3.2A4.5 4.5 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10z"/>',
    activity: '<path d="M3 12h4l2.5-6 4 12 2.5-6h5"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21"/>',
    gamepad: '<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M7 12h4M9 10v4M15.5 11h.01M17.5 13h.01"/>',
    plane: '<path d="M3 14l18-7-4 13-4.5-4-4.5 2.5 1-4.5z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20"/>',
    laptop: '<rect x="4" y="4.5" width="16" height="11" rx="1.5"/><path d="M2 18.5h20"/>',
    shield: '<path d="M12 3 4.5 6.5v5.5c0 4.8 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.7 7.5-9.5V6.5z"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2"/>',
    gift: '<rect x="3.5" y="8" width="17" height="12.5" rx="1.5"/><path d="M12 8v12.5M3.5 12h17M8.5 8a2.2 2.2 0 1 1 3.5-2.2A2.2 2.2 0 1 1 15.5 8"/>',
    coins: '<ellipse cx="12" cy="7" rx="6.5" ry="2.5"/><path d="M5.5 7v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5V7M5.5 12v5c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-5"/>',
    trendingUp: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2"/><circle cx="17" cy="17" r="2"/>',
    award: '<circle cx="12" cy="8.5" r="5"/><path d="m8.5 13-1 8 4.5-2.5L16.5 21l-1-8"/>',
    scissors: '<circle cx="6.5" cy="6.5" r="2.5"/><circle cx="6.5" cy="17.5" r="2.5"/><path d="M8.5 8.5 20 18M8.5 15.5 20 6"/>',
    paw: '<circle cx="8" cy="7" r="1.5"/><circle cx="16" cy="7" r="1.5"/><circle cx="5.5" cy="11.5" r="1.5"/><circle cx="18.5" cy="11.5" r="1.5"/><path d="M8.5 18.5c0-2.5 1.5-4.5 3.5-4.5s3.5 2 3.5 4.5c0 1-1 1.5-3.5 1.5s-3.5-.5-3.5-1.5z"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.2"/><path d="M17 14a4.5 4.5 0 0 1 4 4.5"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.8 5.8a1.5 1.5 0 0 0 2.1 2.1l5.8-5.8a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.1-2.1z"/>',
    handHeart: '<path d="M12 13s-4.5-2.7-4.5-6a2.7 2.7 0 0 1 4.5-1.9A2.7 2.7 0 0 1 16.5 7c0 3.3-4.5 6-4.5 6z"/><path d="M4 17h5l3 2h7"/>',
    rotateCcw: '<path d="M3 10a9 9 0 1 0 3-6.7L3 6.5"/><path d="M3 2.5v4h4"/>',
    sparkles: '<path d="m12 3 1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7zM18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    scan: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7"/>',
    tag: '<path d="M3.5 11.5V4.5h7l9 9-7 7z"/><circle cx="8" cy="8.5" r="1"/>'
  };

  var LEGACY_EMOJI_MAP = {
    '🍽️': 'utensils', '🚌': 'bus', '🛍️': 'bag', '🧾': 'receipt', '💊': 'heart',
    '🎬': 'film', '✈️': 'plane', '📦': 'tag', '💼': 'briefcase', '💻': 'laptop',
    '🎁': 'gift', '💰': 'coins', '🏷️': 'tag', '🏠': 'home', '🏡': 'home',
    '⚡': 'zap', '🚗': 'car', '🏋️': 'activity', '📚': 'book', '🛡️': 'shield',
    '🏛️': 'bank', '📑': 'receipt', '🎉': 'sparkles', '↩️': 'rotateCcw',
    '🤝': 'users', '🏆': 'award', '☕': 'coffee', '🍣': 'utensils', '✨': 'sparkles',
    '📱': 'phone', '🎯': 'target', '💵': 'cash', '🏦': 'bank', '🐖': 'savings',
    '💳': 'credit', '🔁': 'transfer', '🛒': 'cart', '⛽': 'fuel'
  };

  var NAME_ICON_MAP = {
    food: 'utensils', sushi: 'utensils', groceries: 'cart', coffee: 'coffee',
    transport: 'bus', transportation: 'bus', car: 'car', fuel: 'fuel', train: 'train',
    shopping: 'bag', clothes: 'shirt', rent: 'home', home: 'home',
    bills: 'receipt', electricity: 'zap', wifi: 'wifi', phone: 'phone', telephone: 'phone',
    subscriptions: 'tv', health: 'heart', gym: 'activity', fitness: 'activity',
    fun: 'film', entertainment: 'film', gaming: 'gamepad', travel: 'plane',
    education: 'book', electronics: 'laptop', insurance: 'shield', pf: 'bank',
    tax: 'percent', pets: 'paw', repair: 'wrench', beauty: 'scissors',
    charity: 'handHeart', gifts: 'gift', social: 'users', other: 'tag', misc: 'tag',
    salary: 'briefcase', freelance: 'laptop', business: 'coins',
    investments: 'trendingUp', bonus: 'award', awards: 'award',
    refund: 'rotateCcw', refunds: 'rotateCcw', grants: 'users'
  };

  var PICKER_ICONS = [
    'utensils', 'cart', 'coffee', 'bus', 'car', 'fuel', 'train', 'bag',
    'shirt', 'home', 'receipt', 'zap', 'wifi', 'phone', 'tv', 'heart',
    'activity', 'film', 'gamepad', 'plane', 'book', 'laptop', 'shield',
    'briefcase', 'gift', 'coins', 'trendingUp', 'percent', 'award',
    'scissors', 'paw', 'users', 'wrench', 'handHeart', 'rotateCcw',
    'sparkles', 'target', 'tag'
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
