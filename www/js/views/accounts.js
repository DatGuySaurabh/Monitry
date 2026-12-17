(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  function timeGreeting() {
    var hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function maskVal(formatted, hide) {
    return hide ? '••••••' : formatted;
  }

  function cardWatermarkSVG() {
    return '<svg class="bank-card-wm" viewBox="0 0 280 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<g transform="rotate(-14 140 80)" fill="currentColor" font-family="Sora, system-ui, sans-serif" font-weight="800" font-size="22" letter-spacing="2">' +
      '<text x="-10" y="26">TALLYMINT TALLYMINT</text>' +
      '<text x="-20" y="58">TALLYMINT TALLYMINT</text>' +
      '<text x="0" y="90">TALLYMINT TALLYMINT</text>' +
      '<text x="-25" y="122">TALLYMINT TALLYMINT</text>' +
      '<text x="-5" y="154">TALLYMINT TALLYMINT</text>' +
      '</g></svg>';
  }

  function cardSerialLabel(acc) {
    if (acc.type === 'cash') return 'CASH WALLET';
    if (acc.type === 'savings') return 'SAVINGS VAULT';
    if (acc.type === 'wallet') return 'UPI · DIGITAL';
    var sum = 0;
    var s = String(acc.id || acc.name || '0');
    for (var i = 0; i < s.length; i++) sum = (sum * 31 + s.charCodeAt(i)) % 9000;
    return '•••• ' + String(1000 + sum);
  }

  function cardNetworkMark(accType) {
    if (accType === 'credit' || accType === 'bank') {
      return '<svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true">' +
        '<circle cx="12" cy="11" r="8" fill="#ea4335" fill-opacity="0.9"/>' +
        '<circle cx="22" cy="11" r="8" fill="#fbbc04" fill-opacity="0.88"/>' +
        '</svg>';
    }
    return '<span class="bank-type-emblem">' + S.ICONS.renderAccountIcon(accType, 17) + '</span>';
  }

  function renderAccounts(state) {
    var ST = S.STORE;
    var D = S.DATES;
    var C = S.CONSTANTS;
    var IC = S.ICONS;
    var H = S.VIEWS.home;
    var nw = ST.netWorthSummary(state);
    var today = D.todayStr();
    var hide = Boolean(state.set.hideBalances);

    // Check active credit card due alerts for bell dot
    var dueAlerts = [];
    if (state.set.notifBillDue !== false) {
      state.acc.forEach(function (a) {
        if (a.type !== 'credit') return;
        var info = ST.creditCardDueInfo(a, nw.balances[a.id], today);
        if (info && info.dueSoon) dueAlerts.push({ acc: a, info: info });
      });
    }

    var greetName = state.set.userName ? (', ' + state.set.userName) : '';
    var html = '<div class="neo-header">' +
      '<div>' +
      '<h1 style="font-size:1.28rem">' + ST.esc(timeGreeting() + greetName) + '</h1>' +
      '<div class="k">Welcome to ' + ST.esc(state.set.appTitle || C.APP_NAME) + '</div>' +
      '</div>' +
      '<button type="button" class="neo-bell" data-action="open-alerts" aria-label="Account alerts">' +
      IC.svg('bell', 18) +
      (dueAlerts.length ? '<span class="neo-bell-dot" aria-hidden="true"></span>' : '') +
      '</button>' +
      '</div>';

    // Hero Net Worth / Your Balance Card
    html += '<div class="hero-card">' +
      '<div class="hero-top">' +
      '<div><div class="k">Your balance</div>' +
      '<div class="hero-bal num ' + (!hide && nw.net < 0 ? 'sp' : '') + '">' + maskVal(ST.formatSigned(nw.net, state.set), hide) + '</div></div>' +
      '<button type="button" class="neo-eye-btn" data-action="toggle-privacy" aria-pressed="' + (hide ? 'true' : 'false') + '" aria-label="' + (hide ? 'Show balances' : 'Hide balances') + '">' +
      IC.svg(hide ? 'eyeOff' : 'eye', 16) +
      '</button>' +
      '</div>' +
      '<div class="hero-split">' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--in)"></span><div><div class="k">Assets</div><div class="v in">' + maskVal('+' + ST.formatMoney(nw.assets, state.set), hide) + '</div></div></div>' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--sp)"></span><div><div class="k">Liabilities</div><div class="v ' + (!hide && nw.debt > 0 ? 'sp' : '') + '">' + maskVal((nw.debt > 0 ? '−' : '') + ST.formatMoney(nw.debt, state.set), hide) + '</div></div></div>' +
      '</div>' +
      '<div class="neo-cta-row">' +
      '<button type="button" class="neo-cta-primary" data-action="add-income-quick">Add money</button>' +
      '<button type="button" class="neo-cta-secondary" data-action="add-transfer-quick">Transfer</button>' +
      '</div></div>';

    // Horizontal Card Carousel ("Your cards")
    html += '<div class="sec-row"><h2>Your cards &amp; accounts</h2>' +
      '<button type="button" class="ghost-link" data-action="new-acc">+ New account</button></div>';

    var cur = state.set.currency || '₹';
    var curCls = cur === '$' ? 'cur-usd' : cur === '€' ? 'cur-eur' : 'cur-inr';
    var curCode = cur === '$' ? 'USD $' : cur === '€' ? 'EUR €' : 'INR ₹';

    html += '<div class="card-carousel" role="region" aria-label="Accounts carousel">';
    state.acc.forEach(function (a, idx) {
      var bal = nw.balances[a.id] || 0;
      var typeInfo = C.ACCOUNT_TYPES[a.type] || C.ACCOUNT_TYPES.bank;
      var isPrimary = idx === 0;
      var cc = a.type === 'credit' ? ST.creditCardDueInfo(a, bal, today) : null;
      var subLine = typeInfo.label;
      if (cc && cc.dueDate) subLine += ' · Due ' + D.formatShortDate(cc.dueDate, state.set.locale, cc.dueDate.slice(0, 4) !== today.slice(0, 4));
      else if (cc && cc.owed > 0) subLine += ' · Owed';
      var showChip = a.type === 'bank' || a.type === 'credit';

      html += '<article class="bank-card ' + (isPrimary ? 'primary' : 'secondary') + ' type-' + ST.esc(a.type) + ' ' + curCls + '">' +
        S.GRAPHICS.renderAccountCardArt(a.type, cur) +
        (isPrimary ? cardWatermarkSVG() : '') +
        '<div class="bank-card-top">' +
        '<span class="bank-card-top-left">' +
        '<span class="bank-brand">' + ST.esc((state.set.appTitle || C.APP_NAME).slice(0, 1).toUpperCase()) + '.</span>' +
        (showChip ? S.GRAPHICS.renderCardChipSVG() + S.GRAPHICS.renderContactlessSVG() : '<span class="bank-cur-pill">' + curCode + '</span>') +
        '</span>' +
        '<span class="bank-card-top-right">' +
        (showChip ? '<span class="bank-cur-pill">' + curCode + '</span>' : '') +
        '<span class="bank-serial num">' + ST.esc(cardSerialLabel(a)) + '</span>' +
        cardNetworkMark(a.type) +
        '</span>' +
        '</div>' +
        '<div class="bank-card-mid">' +
        '<div class="bank-card-name">' + ST.esc(a.name) + '</div>' +
        '<div class="bank-card-bal num">' + maskVal(ST.formatSigned(bal, state.set), hide) + '</div>' +
        (cc && cc.utilization !== null && !hide
          ? '<div class="bank-util-wrap">' +
            '<div class="bank-util-txt">' + cc.utilization + '% of ' + ST.formatMoney(a.limit, state.set) + '</div>' +
            '<div class="bank-util-bar"><i style="width:' + Math.min(100, cc.utilization) + '%"></i></div>' +
            '</div>'
          : '') +
        '</div>' +
        '<div class="bank-card-bot">' +
        '<span class="bank-card-meta">' + ST.esc(subLine) + '</span>' +
        '<div class="bank-card-actions">' +
        (a.type === 'credit' && bal < -0.5
          ? '<button type="button" class="card-detail-btn" data-action="pay-card" data-id="' + ST.esc(a.id) + '" data-amt="' + Math.round(Math.abs(bal) * 100) / 100 + '">Pay</button>'
          : '') +
        '<button type="button" class="card-detail-btn" data-action="edit-acc" data-id="' + ST.esc(a.id) + '" aria-label="Edit ' + ST.esc(a.name) + '">' + IC.svg('edit', 13) + '</button>' +
        '<button type="button" class="card-detail-btn" data-action="view-acc" data-id="' + ST.esc(a.id) + '">' + IC.svg('eye', 13) + ' Details</button>' +
        '</div></div></article>';
    });
    html += '</div>';

    // Recent Transactions section ("Transactions" + "See all")
    var recent = state.tx.slice().sort(ST.sortTxDesc).slice(0, 5);
    html += '<div class="sec-row"><h2>Transactions</h2>' +
      '<button type="button" class="ghost-link" data-action="nav" data-tab="home">See all</button></div>';

    if (recent.length) {
      html += '<div class="tx-group">' + recent.map(function (t) { return H.txRowHTML(state, t, true); }).join('') + '</div>';
    } else {
      html += '<div class="empty-art">' + S.GRAPHICS.renderEmptyArt('ledger') +
        '<div>No transactions yet. Tap Add money or Transfer above.</div></div>';
    }

    // Savings Goals section
    html += '<div class="sec-row" style="margin-top:16px"><h2>Savings goals</h2>' +
      '<button type="button" class="ghost-link" data-action="new-goal">+ Add goal</button></div>';

    if (state.goals && state.goals.length) {
      state.goals.forEach(function (g) {
        var linkedBal = g.accId && nw.balances[g.accId] !== undefined ? Math.max(0, nw.balances[g.accId]) : g.saved;
        var pct = g.target > 0 ? Math.min(100, Math.round((linkedBal / g.target) * 100)) : 0;
        html += '<div class="card">' +
          '<div class="card-head" style="margin-bottom:2px"><span style="display:flex;align-items:center;gap:7px"><b>' + IC.renderCategoryIcon(g.emoji, g.name, 16) + '</b><b>' + ST.esc(g.name) + '</b></span><b class="num">' + pct + '%</b></div>' +
          '<div class="k">' + maskVal(ST.formatMoney(linkedBal, state.set), hide) + ' of ' + maskVal(ST.formatMoney(g.target, state.set), hide) +
          (g.accId ? ' · Tracked via ' + ST.esc((state.acc.filter(function (a) { return a.id === g.accId; })[0] || {}).name || 'account') : '') + '</div>' +
          '<div class="bar"><i style="width:' + pct + '%;background:' + (pct >= 100 ? 'var(--in)' : 'var(--acc)') + '"></i></div>' +
          '<div style="display:flex;gap:8px;margin-top:10px">' +
          (!g.accId ? '<button type="button" class="pill-btn" data-action="add-goal-prog" data-id="' + ST.esc(g.id) + '">' + IC.svg('plus', 13) + ' Add progress</button>' : '') +
          '<button type="button" class="pill-btn" data-action="edit-goal" data-id="' + ST.esc(g.id) + '">Edit</button>' +
          '</div></div>';
      });
    } else {
      html += '<div class="card"><div class="k">Create savings goals (Emergency fund, Trip, Laptop) and track progress automatically.</div></div>';
    }

    return html;
  }

  S.VIEWS = S.VIEWS || {};
  S.VIEWS.accounts = { renderAccounts: renderAccounts };
})(typeof window !== 'undefined' ? window : globalThis);
