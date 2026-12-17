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
    var fillPct = Math.max(14, Math.min(92, Number(o.fillPct) || 45));
    var fillY = Math.round(104 - (fillPct / 100) * 60);
    var anim = o.anim || '';
    var expanded = Boolean(o.expanded);
    var isNeg = Boolean(o.negative);
    var esc = S.STORE ? S.STORE.esc : function (v) {
      return String(v || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    };
    var sym = esc(o.currency || '₹');
    var liquidColor = isNeg ? 'var(--sp)' : 'var(--acc)';
    var potCls = 'pot-svg' + (anim ? ' pot-anim-' + anim : '') + (expanded ? ' is-open' : '');
    var bellyPath = 'M44 38 C44 43 24 50 24 75 C24 98 38 108 60 108 C82 108 96 98 96 75 C96 50 76 43 76 38 Z';

    return '<svg class="' + potCls + '" width="' + sz + '" height="' + sz + '" viewBox="0 0 120 120" fill="none" aria-hidden="true">' +
      '<defs>' +
      '<clipPath id="pot-belly-clip"><path d="' + bellyPath + '"/></clipPath>' +
      '</defs>' +
      '<ellipse cx="60" cy="112" rx="30" ry="4.5" fill="var(--hard-shadow)"/>' +
      '<path d="' + bellyPath + '" fill="var(--card-2)"/>' +
      '<g clip-path="url(#pot-belly-clip)">' +
      '<g class="pot-liquid-shift">' +
      '<path class="pot-wave-back" d="M-20 ' + (fillY + 2) + ' Q 10 ' + (fillY - 5) + ' 40 ' + (fillY + 2) + ' T 100 ' + (fillY + 2) + ' T 160 ' + (fillY + 2) + ' V 114 H -20 Z" fill="' + liquidColor + '" fill-opacity="0.28"/>' +
      '<path class="pot-wave-front" d="M-20 ' + fillY + ' Q 15 ' + (fillY + 6) + ' 50 ' + fillY + ' T 120 ' + fillY + ' T 180 ' + fillY + ' V 114 H -20 Z" fill="' + liquidColor + '" fill-opacity="0.55"/>' +
      '</g>' +
      '<ellipse cx="47" cy="100" rx="8" ry="3.2" fill="var(--warn)" fill-opacity="0.65" stroke="var(--ink)" stroke-opacity="0.25" stroke-width="1"/>' +
      '<ellipse cx="62" cy="101.5" rx="9" ry="3.5" fill="var(--warn)" fill-opacity="0.82" stroke="var(--ink)" stroke-opacity="0.25" stroke-width="1"/>' +
      '<ellipse cx="73" cy="99" rx="7.5" ry="3" fill="var(--warn)" fill-opacity="0.6" stroke="var(--ink)" stroke-opacity="0.25" stroke-width="1"/>' +
      '</g>' +
      '<path d="' + bellyPath + '" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M33 66 C31 76 34 88 40 95" stroke="#ffffff" stroke-opacity="0.48" stroke-width="2.6" stroke-linecap="round"/>' +
      '<rect x="38" y="30" width="44" height="8.5" rx="4.25" fill="var(--card)" stroke="var(--ink)" stroke-width="2.4"/>' +
      '<ellipse class="pot-mouth-ring" cx="60" cy="34" rx="14" ry="2.6" stroke="var(--acc)" stroke-width="1.6" stroke-opacity="0"/>' +
      '<text x="60" y="79" text-anchor="middle" font-size="18" font-weight="800" fill="var(--ink)" fill-opacity="0.82" style="font-family:var(--font-display)">' + sym + '</text>' +
      '<g class="pot-coin pot-coin-ambient-in">' +
      '<circle cx="44" cy="14" r="7.5" fill="var(--in)" stroke="var(--ink)" stroke-width="1.6"/>' +
      '<path d="M44 10.6v6.8M40.6 14h6.8" stroke="var(--onacc)" stroke-width="1.8" stroke-linecap="round"/>' +
      '</g>' +
      '<g class="pot-coin pot-coin-ambient-out">' +
      '<circle cx="76" cy="26" r="7" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/>' +
      '<path d="M72.8 26h6.4" stroke="var(--onacc)" stroke-width="1.8" stroke-linecap="round"/>' +
      '</g>' +
      (anim === 'in'
        ? '<g class="pot-burst pot-burst-in-1"><circle cx="52" cy="10" r="7.5" fill="var(--in)" stroke="var(--ink)" stroke-width="1.6"/><path d="M52 6.8v6.4M48.8 10h6.4" stroke="var(--onacc)" stroke-width="1.8" stroke-linecap="round"/></g>' +
          '<g class="pot-burst pot-burst-in-2"><circle cx="62" cy="6" r="8" fill="var(--warn)" stroke="var(--ink)" stroke-width="1.6"/><text x="62" y="9" text-anchor="middle" font-size="9" font-weight="800" fill="var(--ink)">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-in-3"><circle cx="70" cy="12" r="6.8" fill="var(--in)" stroke="var(--ink)" stroke-width="1.6"/><path d="M70 9.2v5.6M67.2 12h5.6" stroke="var(--onacc)" stroke-width="1.6" stroke-linecap="round"/></g>'
        : '') +
      (anim === 'out'
        ? '<g class="pot-burst pot-burst-out-1"><circle cx="52" cy="30" r="7.2" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/><path d="M49 30h6" stroke="var(--onacc)" stroke-width="1.8" stroke-linecap="round"/></g>' +
          '<g class="pot-burst pot-burst-out-2"><circle cx="62" cy="28" r="7.8" fill="var(--sp)" stroke="var(--ink)" stroke-width="1.6"/><text x="62" y="31" text-anchor="middle" font-size="9" font-weight="800" fill="var(--onacc)">' + sym + '</text></g>' +
          '<g class="pot-burst pot-burst-out-3"><circle cx="71" cy="31" r="6.5" fill="var(--warn)" stroke="var(--ink)" stroke-width="1.6"/><path d="M68.4 31h5.2" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round"/></g>'
        : '') +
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

  function renderAccountCardArt(accType, currency) {
    var art = '';
    var cur = currency || '₹';
    var esc = S.STORE ? S.STORE.esc : function (v) { return String(v || ''); };
    var curMotif = cur === '$'
      ? '<path d="M16 24h28M16 32h18" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.5" stroke-linecap="round"/><text x="252" y="142" text-anchor="middle" font-size="38" font-weight="800" fill="currentColor" fill-opacity="0.09" style="font-family:var(--font-display)">$</text>'
      : cur === '€'
      ? '<circle cx="240" cy="40" r="32" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.3" stroke-dasharray="2 7"/><text x="252" y="142" text-anchor="middle" font-size="38" font-weight="800" fill="currentColor" fill-opacity="0.09" style="font-family:var(--font-display)">€</text>'
      : '<path d="M220 132c14-14 34-14 48 0M228 122c9-9 23-9 32 0" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.4" fill="none"/><text x="252" y="142" text-anchor="middle" font-size="38" font-weight="800" fill="currentColor" fill-opacity="0.09" style="font-family:var(--font-display)">' + esc(cur) + '</text>';

    if (accType === 'cash') {
      art = '<circle cx="242" cy="36" r="46" fill="currentColor" fill-opacity="0.08"/>' +
        '<circle cx="242" cy="36" r="28" stroke="currentColor" stroke-opacity="0.2" stroke-width="1.5" stroke-dasharray="4 4"/>' +
        '<rect x="176" y="88" width="96" height="58" rx="9" transform="rotate(-10 224 117)" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5"/>' +
        '<circle cx="224" cy="117" r="14" stroke="currentColor" stroke-opacity="0.24" stroke-width="1.5"/>' +
        '<path d="M16 144 Q 80 118 148 138 T 288 124" stroke="currentColor" stroke-opacity="0.14" stroke-width="1.6" fill="none"/>';
    } else if (accType === 'savings') {
      art = '<circle cx="226" cy="84" r="48" fill="currentColor" fill-opacity="0.07"/>' +
        '<ellipse cx="224" cy="92" rx="34" ry="23" fill="currentColor" fill-opacity="0.13" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.8"/>' +
        '<path d="M256 84 h11 v13 h-10" fill="currentColor" fill-opacity="0.13" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M196 76 c-5 -8 1 -15 9 -11" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.5"/>' +
        '<path d="M204 112 v10 h9 v-8 M234 112 v10 h9 v-8" stroke="currentColor" stroke-opacity="0.26" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<path d="M190 88 c-8 -2 -10 -10 -4 -13" stroke="currentColor" stroke-opacity="0.25" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
        '<path d="M214 74 h18" stroke="currentColor" stroke-opacity="0.34" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="223" cy="56" r="8" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-opacity="0.34" stroke-width="1.5"/>' +
        '<text x="223" y="59.5" text-anchor="middle" font-size="9" font-weight="800" fill="currentColor" fill-opacity="0.45" style="font-family:var(--font-display)">' + esc(cur) + '</text>' +
        '<circle cx="242" cy="84" r="2.2" fill="currentColor" fill-opacity="0.4"/>';
    } else if (accType === 'credit') {
      art = '<circle cx="236" cy="36" r="58" fill="currentColor" fill-opacity="0.08"/>' +
        '<circle cx="264" cy="112" r="48" fill="currentColor" fill-opacity="0.1"/>' +
        '<path d="M-10 128 C 60 88, 130 148, 210 102 C 250 80, 275 94, 300 76" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.8" fill="none"/>' +
        '<path d="M-10 144 C 70 104, 140 162, 224 118 C 256 100, 278 112, 300 96" stroke="currentColor" stroke-opacity="0.14" stroke-width="1.4" fill="none"/>';
    } else if (accType === 'wallet') {
      art = '<circle cx="238" cy="80" r="62" stroke="currentColor" stroke-opacity="0.14" stroke-width="1.5"/>' +
        '<circle cx="238" cy="80" r="40" stroke="currentColor" stroke-opacity="0.2" stroke-width="1.5" stroke-dasharray="6 4"/>' +
        '<circle cx="238" cy="80" r="20" fill="currentColor" fill-opacity="0.1"/>' +
        '<path d="M238 66 L 229 82 H 238 L 235 94 L 247 77 H 238 Z" fill="currentColor" fill-opacity="0.34"/>';
    } else {
      art = '<path d="M-10 112 Q 70 68 150 104 T 300 84" stroke="currentColor" stroke-opacity="0.2" stroke-width="2" fill="none"/>' +
        '<path d="M-10 132 Q 78 90 158 122 T 300 106 L 300 166 L -10 166 Z" fill="currentColor" fill-opacity="0.1"/>' +
        '<circle cx="242" cy="40" r="44" fill="currentColor" fill-opacity="0.08"/>' +
        '<circle cx="242" cy="40" r="24" stroke="currentColor" stroke-opacity="0.2" stroke-width="1.4"/>';
    }
    return '<svg class="bank-card-art" viewBox="0 0 280 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + art + curMotif + '</svg>';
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
    renderAccountCardArt: renderAccountCardArt,
    renderCardChipSVG: renderCardChipSVG,
    renderContactlessSVG: renderContactlessSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
