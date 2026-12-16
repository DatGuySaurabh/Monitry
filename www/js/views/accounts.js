(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  function renderAccounts(state) {
    var ST = S.STORE;
    var D = S.DATES;
    var C = S.CONSTANTS;
    var IC = S.ICONS;
    var nw = ST.netWorthSummary(state);
    var today = D.todayStr();

    var html = '<div class="topbar"><h1>Accounts</h1><button type="button" class="pill-btn primary" data-action="new-acc">' + IC.svg('plus', 13) + ' Add account</button></div>' +
      '<div class="hero-card">' +
      '<div class="k">Net worth</div>' +
      '<div class="hero-bal num ' + (nw.net < 0 ? 'sp' : '') + '">' + ST.formatSigned(nw.net, state.set) + '</div>' +
      '<div class="hero-split">' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--in)"></span><div><div class="k">Assets</div><div class="v in">+' + ST.formatMoney(nw.assets, state.set) + '</div></div></div>' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--sp)"></span><div><div class="k">Liabilities</div><div class="v ' + (nw.debt > 0 ? 'sp' : '') + '">' + (nw.debt > 0 ? '−' : '') + ST.formatMoney(nw.debt, state.set) + '</div></div></div>' +
      '</div></div>';

    state.acc.forEach(function (a) {
      var bal = nw.balances[a.id] || 0;
      var typeInfo = C.ACCOUNT_TYPES[a.type] || C.ACCOUNT_TYPES.bank;
      var extraHTML = '';
      if (a.type === 'credit') {
        var cc = ST.creditCardDueInfo(a, bal, today);
        var utilBar = '';
        if (cc.utilization !== null) {
          var uPct = Math.min(100, cc.utilization);
          var uCol = cc.utilization >= 80 ? 'var(--sp)' : cc.utilization >= 50 ? 'var(--warn)' : 'var(--acc)';
          utilBar = '<div class="bar" style="margin-top:6px"><i style="width:' + uPct + '%;background:' + uCol + '"></i></div>' +
            '<div class="k" style="margin-top:4px">' + cc.utilization + '% of ' + ST.formatMoney(a.limit, state.set) + ' limit · Avail ' + ST.formatMoney(cc.available, state.set) + '</div>';
        }
        var dueLine = cc.dueDate
          ? ('Due ' + cc.dueDate + (cc.daysLeft === 0 ? ' (today)' : ' (' + cc.daysLeft + 'd)'))
          : 'Tap Edit to set bill & due date';
        extraHTML = '<div class="k" style="margin-top:4px">' + (cc.owed > 0 ? '<span class="sp">You owe ' + ST.formatMoney(cc.owed, state.set) + '</span> · ' : '') + ST.esc(dueLine) + '</div>' + utilBar;
      }

      html += '<div class="card">' +
        '<button type="button" class="leg-btn" data-action="view-acc" data-id="' + ST.esc(a.id) + '" style="padding:0">' +
        '<div style="display:flex;align-items:center;gap:12px">' +
        '<span class="dot" style="background:var(--card-2);color:var(--ink)">' + IC.renderAccountIcon(a.type, 18) + '</span>' +
        '<span class="row-main"><span class="row-title">' + ST.esc(a.name) + '</span><span class="row-sub">' + ST.esc(typeInfo.label) + '</span></span>' +
        '<span class="row-amt ' + (bal < 0 ? 'sp' : '') + '" style="font-size:15.5px">' + ST.formatSigned(bal, state.set) + '</span>' +
        '</div></button>' +
        extraHTML +
        '<div style="display:flex;gap:8px;margin-top:10px">' +
        '<button type="button" class="pill-btn" data-action="view-acc" data-id="' + ST.esc(a.id) + '">Transactions</button>' +
        '<button type="button" class="pill-btn" data-action="edit-acc" data-id="' + ST.esc(a.id) + '">Edit</button>' +
        (a.type === 'credit' && bal < -0.5 ? '<button type="button" class="pill-btn primary" data-action="pay-card" data-id="' + ST.esc(a.id) + '" data-amt="' + Math.round(Math.abs(bal) * 100) / 100 + '">Pay bill</button>' : '') +
        '</div></div>';
    });

    html += '<div class="topbar" style="margin-top:16px"><h2>Savings goals</h2>' +
      '<button type="button" class="pill-btn" data-action="new-goal">' + IC.svg('plus', 13) + ' Add goal</button></div>';

    if (state.goals && state.goals.length) {
      state.goals.forEach(function (g) {
        var linkedBal = g.accId && nw.balances[g.accId] !== undefined ? Math.max(0, nw.balances[g.accId]) : g.saved;
        var pct = g.target > 0 ? Math.min(100, Math.round((linkedBal / g.target) * 100)) : 0;
        html += '<div class="card">' +
          '<div class="card-head" style="margin-bottom:2px"><span style="display:flex;align-items:center;gap:7px"><b>' + IC.renderCategoryIcon(g.emoji, g.name, 16) + '</b><b>' + ST.esc(g.name) + '</b></span><b class="num">' + pct + '%</b></div>' +
          '<div class="k">' + ST.formatMoney(linkedBal, state.set) + ' of ' + ST.formatMoney(g.target, state.set) +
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
