(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  function renderAvatar(id, size) {
    var sz = size || 28;
    var key = id || 'orb';
    var inner = '';
    if (key === 'waves') {
      inner = '<path d="M4 18c4-5 8 5 12 0s8 5 12 0" stroke="var(--acc)" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M4 12c4-5 8 5 12 0s8 5 12 0" stroke="var(--ink)" stroke-opacity="0.55" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    } else if (key === 'prism') {
      inner = '<polygon points="16,5 26,24 6,24" fill="var(--acc)" fill-opacity="0.22" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/><line x1="16" y1="5" x2="16" y2="24" stroke="var(--acc)" stroke-width="1.6"/>';
    } else if (key === 'leaf') {
      inner = '<path d="M8 24C8 13 15 7 25 7c0 10-6 17-17 17z" fill="var(--acc)" fill-opacity="0.24" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/><path d="M8 24L20 12" stroke="var(--acc)" stroke-width="1.6" stroke-linecap="round"/>';
    } else if (key === 'peak') {
      inner = '<path d="M4 23l8-11 5 6 4-5 7 10z" fill="var(--acc)" fill-opacity="0.24" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/>';
    } else if (key === 'grid') {
      inner = '<rect x="7" y="7" width="7.5" height="7.5" rx="2" fill="var(--acc)"/><rect x="17.5" y="7" width="7.5" height="7.5" rx="2" fill="var(--acc)" fill-opacity="0.35"/><rect x="7" y="17.5" width="7.5" height="7.5" rx="2" fill="var(--acc)" fill-opacity="0.35"/><rect x="17.5" y="17.5" width="7.5" height="7.5" rx="2" fill="var(--acc)" fill-opacity="0.7"/>';
    } else {
      inner = '<circle cx="16" cy="16" r="8" fill="var(--acc)" fill-opacity="0.22" stroke="var(--acc)" stroke-width="2"/><circle cx="19" cy="13" r="3" fill="var(--acc)"/>';
    }
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 32 32" aria-hidden="true" style="border-radius:7px;border:1px solid var(--line-strong);background:var(--card-2);flex:none">' + inner + '</svg>';
  }

  function renderBudgetRing(pct, barColor, size) {
    var sz = size || 58;
    var r = 23;
    var c = 2 * Math.PI * r;
    var clamped = Math.max(0, Math.min(100, pct));
    var offset = c - (clamped / 100) * c;
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 58 58" role="img" aria-label="Budget used ' + pct + '%">' +
      '<circle cx="29" cy="29" r="' + r + '" fill="none" stroke="var(--card-2)" stroke-width="6"/>' +
      '<circle cx="29" cy="29" r="' + r + '" fill="none" stroke="' + barColor + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 29 29)"/>' +
      '<text x="29" y="33" font-size="12" font-weight="800" text-anchor="middle" style="fill:var(--ink)">' + pct + '%</text>' +
      '</svg>';
  }

  function renderEmptyArt(kind) {
    var art = '';
    if (kind === 'search') {
      art = '<circle cx="34" cy="34" r="16" stroke="var(--acc)" stroke-width="2.2" fill="var(--acc)" fill-opacity="0.08"/><path d="m46 46 12 12" stroke="var(--acc)" stroke-width="2.5" stroke-linecap="round"/><path d="M28 34h12" stroke="var(--mut)" stroke-width="2" stroke-linecap="round"/>';
    } else if (kind === 'insights') {
      art = '<rect x="14" y="34" width="10" height="22" rx="3" fill="var(--acc)" fill-opacity="0.25" stroke="var(--acc)" stroke-width="1.8"/><rect x="30" y="22" width="10" height="34" rx="3" fill="var(--acc)" fill-opacity="0.4" stroke="var(--acc)" stroke-width="1.8"/><rect x="46" y="14" width="10" height="42" rx="3" fill="var(--acc)" fill-opacity="0.18" stroke="var(--acc)" stroke-width="1.8"/>';
    } else {
      art = '<rect x="14" y="16" width="44" height="38" rx="8" fill="var(--acc)" fill-opacity="0.1" stroke="var(--acc)" stroke-width="2"/><path d="M14 27h44" stroke="var(--acc)" stroke-width="2"/><circle cx="46" cy="38" r="4" fill="var(--acc)"/><path d="M23 36h12M23 43h8" stroke="var(--mut)" stroke-width="2" stroke-linecap="round"/>';
    }
    return '<svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">' + art + '</svg>';
  }

  function renderMoneyPotSVG(opts) {
    var o = opts || {};
    var sz = o.size || 88;
    var fillPct = Math.max(14, Math.min(94, Number(o.fillPct) || 52));
    var fillY = Math.round(104 - (fillPct / 100) * 58);
    var anim = o.anim || '';
    var expanded = Boolean(o.expanded);
    var isNeg = Boolean(o.negative);
    var esc = S.STORE ? S.STORE.esc : function (v) {
      return String(v || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    };
    var sym = esc(o.currency || '₹');
    var clipId = 'pot-belly-clip' + (o.idSuffix ? '-' + String(o.idSuffix).replace(/[^a-zA-Z0-9_-]/g, '') : '');
    var hasHand = anim === 'in' || anim === 'out';
    var viewBox = hasHand ? '0 -24 120 144' : '0 0 120 120';
    var potCls = 'pot-svg' + (anim ? ' pot-anim-' + anim : '') + (expanded ? ' is-open' : '');
    var bellyPath = 'M44 38 C44 43 24 50 24 75 C24 98 38 108 60 108 C82 108 96 98 96 75 C96 50 76 43 76 38 Z';

    // Build realistic 3D metallic coin layers stacked up to fillY
    var coinRows = [
      { y: 103, xs: [38, 52, 67, 81] },
      { y: 97, xs: [32, 46, 60, 74, 88] },
      { y: 91, xs: [36, 50, 64, 78] },
      { y: 85, xs: [30, 44, 58, 72, 86] },
      { y: 79, xs: [35, 49, 63, 77] },
      { y: 73, xs: [31, 45, 59, 73, 86] },
      { y: 67, xs: [37, 51, 65, 79] },
      { y: 61, xs: [34, 48, 62, 76, 87] },
      { y: 55, xs: [40, 54, 68, 80] },
      { y: 49, xs: [45, 58, 71] }
    ];
    var coinPalette = isNeg
      ? ['#fb7185', '#e11d48', '#fda4af', '#9f1239']
      : ['#fbbf24', '#f59e0b', '#fde68a', '#b45309'];
    var coinsHTML = '';
    var topCoinY = 103;
    coinRows.forEach(function (row, rIdx) {
      if (row.y < fillY) return;
      if (row.y < topCoinY) topCoinY = row.y;
      row.xs.forEach(function (cx, cIdx) {
        var face = (rIdx + cIdx) % 2 === 0 ? coinPalette[0] : coinPalette[1];
        var rim = coinPalette[2];
        var edge = coinPalette[3];
        coinsHTML += '<g class="pot-pile-coin">' +
          '<ellipse cx="' + cx + '" cy="' + (row.y + 2.3) + '" rx="7.6" ry="3.3" fill="' + edge + '"/>' +
          '<ellipse cx="' + cx + '" cy="' + row.y + '" rx="7.6" ry="3.3" fill="' + face + '" stroke="' + edge + '" stroke-width="0.9"/>' +
          '<ellipse cx="' + cx + '" cy="' + (row.y - 0.3) + '" rx="5.1" ry="1.9" fill="none" stroke="' + rim + '" stroke-opacity="0.72" stroke-width="0.8"/>' +
          '</g>';
      });
    });

    var handInHTML = anim === 'in'
      ? '<g class="pot-hand pot-hand-in">' +
        '<path d="M89 -16 L112 -24 L118 -8 L95 2 Z" fill="var(--acc)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M84 -12 L92 -15 L97 0 L89 4 Z" fill="#f8fafc" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M86 -10 L72 -4 C66 -1 62 4 61 10 L59 17 C58.5 19.8 61.5 21 63.5 19 L68 14 L67 20 C66.8 22.8 70.2 23.4 71.8 20.6 L76 13 C78.5 11.5 81 9 83 7 L91 2 Z" fill="#f2c29b" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M72 13 C74.5 15 78 14.5 80 12.2" stroke="#c88d61" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
        '<path d="M64 3 C60 6 57 10 56 15 C55.4 17.6 58.6 18.8 60.4 16.5 L64.5 11" fill="#e8b288" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<circle cx="71" cy="3" r="1.4" fill="#c88d61" fill-opacity="0.55"/>' +
        '</g>' +
        '<g class="pot-hand-coin pot-hand-coin-in">' +
        '<circle cx="60" cy="18" r="8.5" fill="#fbbf24" stroke="#92400e" stroke-width="1.8"/>' +
        '<circle cx="60" cy="18" r="5.8" fill="none" stroke="#fef3c7" stroke-width="1"/>' +
        '<text x="60" y="21.5" text-anchor="middle" font-size="10" font-weight="800" fill="#78350f">' + sym + '</text>' +
        '</g>'
      : '';

    var handOutHTML = anim === 'out'
      ? '<g class="pot-hand pot-hand-out">' +
        '<path d="M89 -16 L112 -24 L118 -8 L95 2 Z" fill="var(--acc)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M84 -12 L92 -15 L97 0 L89 4 Z" fill="#f8fafc" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M86 -10 L71 -4 C65 -1 60 4 58 10 L54 19 C53 22 56.5 23.4 58.4 20.6 L62.5 14 L62 21.5 C61.8 24.4 65.5 24.8 66.8 21.8 L70.2 14.5 L71 20 C71.5 22.6 74.8 22.5 75.8 19.6 L78.5 11.5 C81.5 9.2 84.5 6.8 91 2 Z" fill="#f2c29b" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M62 2 C58 5 55 10 54.5 14.5" stroke="#c88d61" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
        '<g class="pot-hand-grab-coin">' +
        '<circle cx="60" cy="21" r="8.2" fill="#fb7185" stroke="#881337" stroke-width="1.8"/>' +
        '<circle cx="60" cy="21" r="5.5" fill="none" stroke="#ffe4e6" stroke-width="1"/>' +
        '<text x="60" y="24.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#ffffff">' + sym + '</text>' +
        '</g>' +
        '</g>'
      : '';

    return '<svg class="' + potCls + '" width="' + sz + '" height="' + sz + '" viewBox="' + viewBox + '" fill="none" aria-hidden="true">' +
      '<defs>' +
      '<clipPath id="' + clipId + '"><path d="' + bellyPath + '"/></clipPath>' +
      '</defs>' +
      '<ellipse cx="60" cy="112" rx="30" ry="4.5" fill="var(--hard-shadow)"/>' +
      '<path d="' + bellyPath + '" fill="var(--card-2)"/>' +
      '<g clip-path="url(#' + clipId + ')">' +
      '<g class="pot-coin-pile">' + coinsHTML + '</g>' +
      '<path d="' + bellyPath + '" fill="var(--card)" fill-opacity="0.16"/>' +
      '<path class="pot-coin-glint" d="M52 ' + Math.max(46, topCoinY - 5) + ' l1.4 3.2 3.2 1.4 -3.2 1.4 -1.4 3.2 -1.4-3.2 -3.2-1.4 3.2-1.4z" fill="#fef3c7"/>' +
      '</g>' +
      '<path d="' + bellyPath + '" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M33 66 C31 76 34 88 40 95" stroke="#ffffff" stroke-opacity="0.58" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M86 64 C88 73 86 82 82 89" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/>' +
      '<rect x="38" y="30" width="44" height="8.5" rx="4.25" fill="var(--card)" stroke="var(--ink)" stroke-width="2.4"/>' +
      '<ellipse class="pot-mouth-ring" cx="60" cy="34" rx="14" ry="2.6" stroke="var(--warn)" stroke-width="1.6" stroke-opacity="0"/>' +
      '<circle cx="60" cy="79" r="11" fill="var(--card)" fill-opacity="0.82" stroke="var(--ink)" stroke-width="1.5"/>' +
      '<text x="60" y="84" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)" style="font-family:var(--font-display)">' + sym + '</text>' +
      '<g class="pot-coin pot-coin-ambient-in">' +
      '<circle cx="44" cy="14" r="7.5" fill="var(--in)" stroke="var(--ink)" stroke-width="1.6"/>' +
      '<text x="44" y="17.5" text-anchor="middle" font-size="9" font-weight="800" fill="var(--onacc)">' + sym + '</text>' +
      '</g>' +
      '<g class="pot-coin pot-coin-ambient-out">' +
      '<circle cx="76" cy="26" r="7" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/>' +
      '<text x="76" y="29" text-anchor="middle" font-size="9" font-weight="800" fill="var(--onacc)">' + sym + '</text>' +
      '</g>' +
      (anim === 'in'
        ? '<g class="pot-burst pot-burst-in-1"><circle cx="50" cy="8" r="8" fill="#fbbf24" stroke="#92400e" stroke-width="1.6"/><text x="50" y="11.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#78350f">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-in-2"><circle cx="61" cy="4" r="8.5" fill="var(--in)" stroke="var(--ink)" stroke-width="1.6"/><text x="61" y="7.5" text-anchor="middle" font-size="10" font-weight="800" fill="var(--onacc)">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-in-3"><circle cx="71" cy="10" r="7.5" fill="#fde68a" stroke="#92400e" stroke-width="1.6"/><text x="71" y="13" text-anchor="middle" font-size="9" font-weight="800" fill="#78350f">' + sym + '</text></g>'
        : '') +
      (anim === 'out'
        ? '<g class="pot-burst pot-burst-out-1"><circle cx="50" cy="30" r="7.5" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/><text x="50" y="33" text-anchor="middle" font-size="9" font-weight="800" fill="var(--onacc)">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-out-2"><circle cx="61" cy="27" r="8.2" fill="#fbbf24" stroke="#92400e" stroke-width="1.6"/><text x="61" y="30.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#78350f">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-out-3"><circle cx="71" cy="31" r="7.2" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/><text x="71" y="34" text-anchor="middle" font-size="8.5" font-weight="800" fill="var(--onacc)">' + sym + '</text></g>'
        : '') +
      handInHTML +
      handOutHTML +
      '</svg>';
  }

  function renderPotFlowGauge(savRate, hasIncome, hasExpense) {
    var sz = 66;
    var r = 25;
    var c = 2 * Math.PI * r;
    var pct = savRate !== null ? Math.max(0, Math.min(100, savRate)) : (hasIncome ? 100 : 0);
    var offset = c - (pct / 100) * c;
    var ringColor = savRate !== null && savRate < 0 ? 'var(--sp)' : (!hasIncome && hasExpense ? 'var(--sp)' : 'var(--in)');
    var centerTxt = savRate !== null ? (savRate + '%') : (hasExpense ? '−' : '0%');
    var subLbl = savRate !== null ? (savRate >= 0 ? 'saved' : 'over') : (hasExpense ? 'out' : 'idle');

    return '<svg class="pot-gauge-svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 66 66" role="img" aria-label="Savings rate ' + centerTxt + '">' +
      '<circle cx="33" cy="33" r="' + r + '" fill="none" stroke="var(--card)" stroke-width="6"/>' +
      '<circle cx="33" cy="33" r="' + r + '" fill="none" stroke="' + ringColor + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 33 33)"/>' +
      '<text x="33" y="32" font-size="13" font-weight="800" text-anchor="middle" style="fill:var(--ink);font-family:var(--font-display)">' + centerTxt + '</text>' +
      '<text x="33" y="43" font-size="8.5" font-weight="700" text-anchor="middle" style="fill:var(--mut);text-transform:uppercase;letter-spacing:0.04em">' + subLbl + '</text>' +
      '</svg>';
  }

  function renderBankVaultSVG(opts) {
    var o = opts || {};
    var sz = o.size || 104;
    var fillPct = Math.max(16, Math.min(90, Number(o.fillPct) || 65));
    var fillY = Math.round(98 - (fillPct / 100) * 52);
    var isNeg = Boolean(o.negative);
    var spinning = Boolean(o.spin);
    var esc = S.STORE ? S.STORE.esc : function (v) { return String(v || ''); };
    var sym = esc(o.currency || '₹');
    var fillCol = isNeg ? 'var(--sp)' : 'var(--in)';
    var cls = 'vault-svg' + (spinning ? ' is-spinning' : '');

    return '<svg class="' + cls + '" width="' + sz + '" height="' + sz + '" viewBox="0 0 130 130" fill="none" aria-hidden="true">' +
      '<defs>' +
      '<clipPath id="vault-win-clip"><rect x="24" y="34" width="82" height="68" rx="10"/></clipPath>' +
      '</defs>' +
      '<ellipse cx="65" cy="118" rx="42" ry="5.5" fill="var(--hard-shadow)"/>' +
      '<rect x="30" y="108" width="12" height="7" rx="3" fill="var(--ink)"/>' +
      '<rect x="88" y="108" width="12" height="7" rx="3" fill="var(--ink)"/>' +
      '<rect x="16" y="22" width="98" height="88" rx="16" fill="var(--card-2)" stroke="var(--ink)" stroke-width="2.6"/>' +
      '<rect x="24" y="34" width="82" height="68" rx="10" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>' +
      '<g clip-path="url(#vault-win-clip)">' +
      '<g class="vault-liquid-shift">' +
      '<path d="M-10 ' + (fillY + 2) + ' Q 25 ' + (fillY - 5) + ' 60 ' + (fillY + 2) + ' T 140 ' + (fillY + 2) + ' V 106 H -10 Z" fill="' + fillCol + '" fill-opacity="0.24"/>' +
      '<path d="M-10 ' + fillY + ' Q 30 ' + (fillY + 6) + ' 70 ' + fillY + ' T 150 ' + fillY + ' V 106 H -10 Z" fill="' + fillCol + '" fill-opacity="0.45"/>' +
      '</g>' +
      '<rect x="30" y="88" width="22" height="9" rx="2.5" fill="var(--warn)" fill-opacity="0.72" stroke="var(--ink)" stroke-opacity="0.35" stroke-width="1.2"/>' +
      '<rect x="34" y="80" width="22" height="8" rx="2.5" fill="var(--warn)" fill-opacity="0.88" stroke="var(--ink)" stroke-opacity="0.35" stroke-width="1.2"/>' +
      '<ellipse cx="86" cy="94" rx="11" ry="4" fill="var(--warn)" fill-opacity="0.78" stroke="var(--ink)" stroke-opacity="0.3" stroke-width="1.1"/>' +
      '<ellipse cx="86" cy="88" rx="11" ry="4" fill="var(--warn)" fill-opacity="0.9" stroke="var(--ink)" stroke-opacity="0.3" stroke-width="1.1"/>' +
      '</g>' +
      '<rect x="12" y="42" width="7" height="14" rx="3" fill="var(--acc)" stroke="var(--ink)" stroke-width="1.8"/>' +
      '<rect x="12" y="76" width="7" height="14" rx="3" fill="var(--acc)" stroke="var(--ink)" stroke-width="1.8"/>' +
      '<rect x="103" y="46" width="7" height="7" rx="2" fill="var(--ink)"/>' +
      '<rect x="103" y="64" width="7" height="7" rx="2" fill="var(--ink)"/>' +
      '<rect x="103" y="82" width="7" height="7" rx="2" fill="var(--ink)"/>' +
      '<circle cx="65" cy="28" r="3" fill="' + fillCol + '"/>' +
      '<g class="vault-dial">' +
      '<circle cx="65" cy="66" r="20" fill="var(--card)" stroke="var(--ink)" stroke-width="2.3"/>' +
      '<circle cx="65" cy="66" r="14" stroke="var(--acc)" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="4 3"/>' +
      '<path d="M65 48v8M65 76v8M47 66h8M75 66h8" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="65" cy="66" r="8.5" fill="var(--acc)" stroke="var(--ink)" stroke-width="1.8"/>' +
      '<text x="65" y="70" text-anchor="middle" font-size="11" font-weight="800" fill="var(--onacc)" style="font-family:var(--font-display)">' + sym + '</text>' +
      '</g>' +
      '<g class="vault-sparkle">' +
      '<path d="M95 41l1.5 3.5L100 46l-3.5 1.5L95 51l-1.5-3.5L90 46l3.5-1.5z" fill="var(--warn)"/>' +
      '</g>' +
      '</svg>';
  }

  function renderAccountCardArt(accType, currency) {
    var art = '';
    var cur = currency || '₹';
    var esc = S.STORE ? S.STORE.esc : function (v) { return String(v || ''); };
    var curSym = esc(cur);
    var curSeal = '<g class="bank-cur-seal">' +
      '<circle cx="242" cy="110" r="28" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.6"/>' +
      '<circle cx="242" cy="110" r="21" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.2" stroke-dasharray="3 3"/>' +
      '<text x="242" y="119" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor" fill-opacity="0.26" style="font-family:var(--font-display)">' + curSym + '</text>' +
      '</g>';

    var curMotif = cur === '$'
      ? '<text x="36" y="138" font-size="16" font-weight="800" fill="currentColor" fill-opacity="0.14" style="font-family:var(--font-display)">$</text>' +
        '<path d="M18 28h34M18 35h22" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.5" stroke-linecap="round"/>'
      : cur === '€'
      ? '<circle cx="176" cy="44" r="22" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.4" stroke-dasharray="2 6"/>' +
        '<text x="36" y="138" font-size="16" font-weight="800" fill="currentColor" fill-opacity="0.14" style="font-family:var(--font-display)">€</text>'
      : '<path d="M18 128c16-14 38-14 54 0M26 138c11-10 27-10 38 0" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.4" fill="none"/>' +
        '<text x="36" y="138" font-size="16" font-weight="800" fill="currentColor" fill-opacity="0.14" style="font-family:var(--font-display)">₹</text>';

    if (accType === 'cash') {
      art = '<rect x="138" y="34" width="110" height="62" rx="10" transform="rotate(-14 193 65)" fill="currentColor" fill-opacity="0.09" stroke="currentColor" stroke-opacity="0.24" stroke-width="1.6"/>' +
        '<rect x="148" y="42" width="90" height="46" rx="6" transform="rotate(-14 193 65)" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.2" stroke-dasharray="4 3"/>' +
        '<rect x="156" y="64" width="108" height="62" rx="10" transform="rotate(-4 210 95)" fill="currentColor" fill-opacity="0.11" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.6"/>' +
        '<circle cx="192" cy="95" r="14" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.5"/>' +
        '<text x="192" y="100" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor" fill-opacity="0.28" style="font-family:var(--font-display)">' + curSym + '</text>' +
        '<path d="M12 146 Q 80 118 152 138 T 288 122" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.6" fill="none"/>';
    } else if (accType === 'savings') {
      art = '<circle cx="212" cy="78" r="52" fill="currentColor" fill-opacity="0.07"/>' +
        '<ellipse cx="200" cy="92" rx="34" ry="23" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.8"/>' +
        '<path d="M232 84 h11 v13 h-10" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M172 76 c-5 -8 1 -15 9 -11" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.5"/>' +
        '<path d="M180 112 v10 h9 v-8 M210 112 v10 h9 v-8" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<path d="M166 88 c-8 -2 -10 -10 -4 -13" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
        '<path d="M190 74 h18" stroke="currentColor" stroke-opacity="0.36" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="199" cy="54" r="9" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-opacity="0.38" stroke-width="1.5"/>' +
        '<text x="199" y="58" text-anchor="middle" font-size="10.5" font-weight="800" fill="currentColor" fill-opacity="0.52" style="font-family:var(--font-display)">' + curSym + '</text>' +
        '<circle cx="218" cy="84" r="2.2" fill="currentColor" fill-opacity="0.45"/>' +
        '<path d="M150 42 l1.8 4 4 1.8 -4 1.8 -1.8 4 -1.8-4 -4-1.8 4-1.8z" fill="currentColor" fill-opacity="0.28"/>';
    } else if (accType === 'credit') {
      art = '<circle cx="232" cy="40" r="58" fill="currentColor" fill-opacity="0.08"/>' +
        '<circle cx="232" cy="40" r="40" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.3" stroke-dasharray="5 4"/>' +
        '<path d="M-10 124 C 60 84, 130 144, 210 98 C 250 76, 275 90, 300 72" stroke="currentColor" stroke-opacity="0.24" stroke-width="1.8" fill="none"/>' +
        '<path d="M-10 142 C 70 102, 140 160, 224 116 C 256 98, 278 110, 300 94" stroke="currentColor" stroke-opacity="0.15" stroke-width="1.4" fill="none"/>' +
        '<path d="M188 46 l14 -6 14 6 v12 c0 10-6 17-14 21-8-4-14-11-14-21z" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-opacity="0.25" stroke-width="1.4"/>';
    } else if (accType === 'wallet') {
      art = '<circle cx="228" cy="76" r="56" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.5"/>' +
        '<circle cx="228" cy="76" r="36" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="6 4"/>' +
        '<rect x="150" y="48" width="24" height="24" rx="4" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.4"/>' +
        '<rect x="156" y="54" width="12" height="12" rx="2" fill="currentColor" fill-opacity="0.18"/>' +
        '<path d="M228 60 L 218 78 H 228 L 224 92 L 238 73 H 228 Z" fill="currentColor" fill-opacity="0.34"/>';
    } else {
      art = '<path d="M-10 112 Q 70 68 150 104 T 300 84" stroke="currentColor" stroke-opacity="0.22" stroke-width="2" fill="none"/>' +
        '<path d="M-10 132 Q 78 90 158 122 T 300 106 L 300 166 L -10 166 Z" fill="currentColor" fill-opacity="0.1"/>' +
        '<path d="M174 56 L 204 40 L 234 56 Z" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M182 58v20M196 58v20M212 58v20M226 58v20M172 80h64" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.6" stroke-linecap="round"/>';
    }
    return '<svg class="bank-card-art" viewBox="0 0 280 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + art + curMotif + curSeal + '</svg>';
  }

  function renderCardChipSVG() {
    return '<svg class="bank-chip" width="32" height="24" viewBox="0 0 32 24" aria-hidden="true">' +
      '<rect x="1" y="1" width="30" height="22" rx="5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.4"/>' +
      '<path d="M1 9h10M21 9h10M1 15h10M21 15h10M11 1v22M21 1v22" stroke="currentColor" stroke-opacity="0.38" stroke-width="1.1"/>' +
      '</svg>';
  }

  function renderContactlessSVG() {
    return '<svg class="bank-nfc" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M7.5 15.5a5 5 0 0 0 0-7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M11 18a8.5 8.5 0 0 0 0-12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M14.5 20.5a12 12 0 0 0 0-17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>';
  }

  S.GRAPHICS = {
    renderAvatar: renderAvatar,
    renderBudgetRing: renderBudgetRing,
    renderEmptyArt: renderEmptyArt,
    renderMoneyPotSVG: renderMoneyPotSVG,
    renderPotFlowGauge: renderPotFlowGauge,
    renderBankVaultSVG: renderBankVaultSVG,
    renderAccountCardArt: renderAccountCardArt,
    renderCardChipSVG: renderCardChipSVG,
    renderContactlessSVG: renderContactlessSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
