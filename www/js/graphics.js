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

  S.GRAPHICS = {
    renderAvatar: renderAvatar,
    renderBudgetRing: renderBudgetRing,
    renderEmptyArt: renderEmptyArt
  };
})(typeof window !== 'undefined' ? window : globalThis);
