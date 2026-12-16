(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  function accById(state, id) {
    return state.acc.filter(function (a) { return a.id === id; })[0] || state.acc[0];
  }

  function catMeta(state, type, name) {
    if (type === 't') return ['#2563eb', 'transfer'];
    var map = type === 'i' ? state.cats.i : state.cats.e;
    return map[name] || ['#6d7f7c', 'tag'];
  }

  function txInScope(t, r, accFilter) {
    if (t.d < r[0] || t.d > r[1]) return false;
    if (!accFilter) return true;
    return t.ac === accFilter || (t.t === 't' && t.to === accFilter);
  }

  function matchesSearchAndFilters(state, t, ui, enforceTypeFilter) {
    if (enforceTypeFilter && ui.filterType && t.t !== ui.filterType) return false;
    if (ui.filterAcc && t.ac !== ui.filterAcc && !(t.t === 't' && t.to === ui.filterAcc)) return false;
    if (!ui.searchQuery) return true;

    var q = ui.searchQuery.trim().toLowerCase();
    var opMatch = /^(>=|<=|>|<)\s*(\d+(?:\.\d+)?)$/.exec(q);
    if (opMatch) {
      var thr = parseFloat(opMatch[2]);
      if (opMatch[1] === '>') return t.a > thr;
      if (opMatch[1] === '>=') return t.a >= thr;
      if (opMatch[1] === '<') return t.a < thr;
      if (opMatch[1] === '<=') return t.a <= thr;
    }

    var accName = accById(state, t.ac).name;
    var toName = t.t === 't' ? accById(state, t.to).name : '';
    var hay = (t.c + ' ' + t.n + ' ' + accName + ' ' + toName + ' ' + t.a).toLowerCase();
    return hay.indexOf(q) > -1;
  }

  function txRowHTML(state, t, showDateBadge) {
    var ST = S.STORE;
    var D = S.DATES;
    var IC = S.ICONS;
    var isTr = t.t === 't';
    var meta = catMeta(state, t.t, t.c);
    var acc = accById(state, t.ac);
    var tmText = t.tm ? D.formatTime12(t.tm) : '';
    var sub = isTr
      ? ST.esc(acc.name) + ' → ' + ST.esc(accById(state, t.to).name) + (t.n ? ' · ' + ST.esc(t.n) : '')
      : (t.n ? ST.esc(t.n) + ' · ' : '') + ST.esc(acc.name);
    if (showDateBadge) sub = t.d + (tmText ? ' ' + tmText : '') + ' · ' + sub;
    else if (tmText) sub = tmText + ' · ' + sub;

    var sign = t.t === 'e' ? '−' : t.t === 'i' ? '+' : '⇄ ';
    var cls = t.t === 'e' ? 'sp' : t.t === 'i' ? 'in' : 'tr';
    var recBadge = t.recId ? '<span class="badge" title="Repeating">' + IC.svg('repeat', 11) + '</span>' : '';
    var iconHTML = isTr ? IC.svg('transfer', 17) : IC.renderCategoryIcon(meta[1], t.c, 17);

    return '<button type="button" class="row ' + t.t + '" data-action="edit-tx" data-id="' + ST.esc(t.id) + '">' +
      '<span class="dot" style="background:' + ST.esc(meta[0]) + '1a;color:' + ST.esc(meta[0]) + '" aria-hidden="true">' + iconHTML + '</span>' +
      '<span class="row-main">' +
      '<span class="row-title"><span>' + (isTr ? 'Transfer' : ST.esc(t.c)) + '</span>' + recBadge + '</span>' +
      '<span class="row-sub">' + sub + '</span>' +
      '</span>' +
      '<span class="row-amt ' + cls + '">' + sign + ST.formatMoney(t.a, state.set) + '</span>' +
      '</button>';
  }

  function txListHTML(state, list, ui, enforceTypeFilter) {
    var ST = S.STORE;
    var D = S.DATES;
    var G = S.GRAPHICS;
    var filtered = list.filter(function (t) { return matchesSearchAndFilters(state, t, ui, enforceTypeFilter); });
    if (!filtered.length) {
      var isFiltered = Boolean(ui.searchQuery || ui.filterType || ui.filterAcc);
      return '<div class="empty-art">' + G.renderEmptyArt(isFiltered ? 'search' : 'ledger') +
        '<div>' + (isFiltered ? 'No matching transactions.' : 'Nothing recorded here yet.<br>Tap <b>+</b> to add an expense, income, or transfer.') + '</div></div>';
    }
    var grouped = {};
    filtered.forEach(function (t) { (grouped[t.d] = grouped[t.d] || []).push(t); });
    var html = '';
    var loc = state.set.locale || 'en-IN';
    var curYear = D.todayStr().slice(0, 4);

    Object.keys(grouped).sort().reverse().forEach(function (d) {
      var ev = 0;
      var iv = 0;
      grouped[d].sort(ST.sortTxDesc).forEach(function (t) {
        if (t.t === 'e') ev += t.a;
        else if (t.t === 'i') iv += t.a;
      });
      var dLabel = D.localDateFromYMD(d).toLocaleDateString(loc, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: d.slice(0, 4) !== curYear ? 'numeric' : undefined
      });
      html += '<div class="day-head"><span>' + ST.esc(dLabel) + '</span><span>' +
        (iv ? '<span class="in">+' + ST.formatMoney(iv, state.set) + '</span> ' : '') +
        (ev ? '<span class="sp">−' + ST.formatMoney(ev, state.set) + '</span>' : '') +
        '</span></div>';
      html += '<div class="tx-group">' + grouped[d].map(function (t) {
        return txRowHTML(state, t, false);
      }).join('') + '</div>';
    });
    return html;
  }

  function renderHeader(state, title, r, ui) {
    var ST = S.STORE;
    var D = S.DATES;
    var C = S.CONSTANTS;
    var IC = S.ICONS;
    var G = S.GRAPHICS;
    var modes = [['d', 'Day'], ['w', 'Week'], ['m', 'Month'], ['y', 'Year'], ['all', 'All'], ['c', 'Custom']];
    var tabs = modes.map(function (x) {
      return '<button type="button" class="' + (ui.mode === x[0] ? 'on' : '') + '" data-action="set-mode" data-mode="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
    var today = D.todayStr();
    var showTodayJump = ui.mode !== 'all' && ui.mode !== 'c' && (today < r[0] || today > r[1]);
    var displayTitle = title === 'TallyMint' || title === 'Spendly' ? (state.set.appTitle || C.APP_NAME) : title;
    var profileBtn = title === 'TallyMint' || title === 'Spendly'
      ? '<button type="button" class="avatar-btn" data-action="open-profile" aria-label="Profile and theme">' +
        G.renderAvatar(state.set.avatar, 24) +
        '<span>' + ST.esc(state.set.userName || 'Profile') + '</span></button>'
      : '';
    var navHTML = ui.mode === 'all'
      ? '<div class="nav"><span></span><button type="button" class="nav-label" data-action="jump-today">All recorded history</button><span></span></div>'
      : ui.mode === 'c'
      ? '<div class="nav"><button type="button" class="pill-btn" data-action="pick-custom-range">Change dates</button><button type="button" class="nav-label" data-action="pick-custom-range">' + ST.esc(D.formatPeriodLabel(ui.mode, ui.anchor, r, state.set.locale)) + '</button><span></span></div>'
      : '<div class="nav">' +
          '<button type="button" class="icon-btn" data-action="move-period" data-dir="-1" aria-label="Previous period">' + IC.svg('chevLeft', 18) + '</button>' +
          '<button type="button" class="nav-label" data-action="jump-today" title="Jump to today">' + ST.esc(D.formatPeriodLabel(ui.mode, ui.anchor, r, state.set.locale)) + '</button>' +
          '<button type="button" class="icon-btn" data-action="move-period" data-dir="1" aria-label="Next period">' + IC.svg('chevRight', 18) + '</button>' +
        '</div>';
    return '<div class="topbar"><h1>' + ST.esc(displayTitle) + '</h1>' +
      '<div style="display:flex;align-items:center;gap:6px">' +
      (showTodayJump ? '<button type="button" class="pill-btn" data-action="jump-today">Today</button>' : '') +
      profileBtn +
      '</div></div><div class="tabs" role="tablist" aria-label="Period">' + tabs + '</div>' + navHTML;
  }

  function summaryCardsHTML(state, E, I, r, accFilter, mode) {
    var ST = S.STORE;
    var D = S.DATES;
    var IC = S.ICONS;
    var useCarry = state.set.carry && mode !== 'all';
    var carried = useCarry ? ST.carryBalanceBefore(state, r[0], accFilter) : 0;
    var periodNet = I - E;
    var bal = carried + periodNet;
    var unit = ({ d: 'day', w: 'week', m: 'month', y: 'year', c: 'range' })[mode] || 'period';
    var today = D.todayStr();
    var monthPre = today.slice(0, 7);
    var todaySpend = ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && t.d === today && (!accFilter || t.ac === accFilter); }));
    var monthSpend = ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && t.d.slice(0, 7) === monthPre && (!accFilter || t.ac === accFilter); }));
    var hide = Boolean(state.set.hideBalances);
    var msk = function (txt) { return hide ? '••••••' : txt; };

    return '<div class="hero-card">' +
      '<div class="hero-top">' +
      '<div><div class="k">' + (useCarry ? 'Balance (incl. carry over)' : 'Period balance') + '</div>' +
      '<div class="hero-bal num ' + (!hide && bal < 0 ? 'sp' : '') + '">' + msk(ST.formatSigned(bal, state.set)) + '</div></div>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
      (useCarry
        ? '<div style="text-align:right"><div class="k">Period net</div><b class="num ' + (!hide && periodNet < 0 ? 'sp' : 'in') + '">' + msk((periodNet >= 0 ? '+' : '−') + ST.formatMoney(Math.abs(periodNet), state.set)) + '</b></div>'
        : '') +
      '<button type="button" class="neo-eye-btn" data-action="toggle-privacy" aria-pressed="' + (hide ? 'true' : 'false') + '" aria-label="' + (hide ? 'Show balances' : 'Hide balances') + '">' +
      IC.svg(hide ? 'eyeOff' : 'eye', 15) + '</button>' +
      '</div></div>' +
      (useCarry ? '<div class="k" style="margin-top:4px">Carried ' + msk(ST.formatSigned(carried, state.set)) + ' from before this ' + unit + '</div>' : '') +
      '<div class="hero-split">' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--sp)"></span><div><div class="k">Spent</div><div class="v sp">' + msk('−' + ST.formatMoney(E, state.set)) + '</div></div></div>' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--in)"></span><div><div class="k">Income</div><div class="v in">' + msk('+' + ST.formatMoney(I, state.set)) + '</div></div></div>' +
      '</div>' +
      '<div class="pulse-strip">' +
      '<span class="pulse-chip">Today <b class="num sp">' + msk('−' + ST.formatMoney(todaySpend, state.set)) + '</b></span>' +
      '<span class="pulse-chip">This month <b class="num sp">' + msk('−' + ST.formatMoney(monthSpend, state.set)) + '</b></span>' +
      '</div></div>';
  }

  function renderHome(state, r, L, E, I, ui) {
    var ST = S.STORE;
    var D = S.DATES;
    var IC = S.ICONS;
    var html = summaryCardsHTML(state, E, I, r, ui.filterAcc, ui.mode);
    var today = D.todayStr();

    var nw = ST.netWorthSummary(state);
    state.acc.forEach(function (a) {
      if (a.type !== 'credit') return;
      var info = ST.creditCardDueInfo(a, nw.balances[a.id], today);
      if (info && info.dueSoon) {
        var whenText = info.daysLeft === 0 ? 'due today' : ('due in ' + info.daysLeft + ' day' + (info.daysLeft === 1 ? '' : 's'));
        html += '<div class="alert-banner ' + (info.daysLeft > 2 ? 'soon' : '') + '">' +
          '<div style="display:flex;align-items:center;gap:10px">' + IC.svg('credit', 18) +
          '<div><b>' + ST.esc(a.name) + ' bill ' + whenText + '</b><div class="k">Owed ' + ST.formatMoney(info.owed, state.set) + ' · Due ' + ST.esc(info.dueDate) + '</div></div></div>' +
          '<button type="button" class="pill-btn primary" data-action="pay-card" data-id="' + ST.esc(a.id) + '" data-amt="' + Math.round(info.owed * 100) / 100 + '">Pay</button>' +
          '</div>';
      }
    });

    if (state.budget > 0) {
      var mAnchor = ui.mode === 'all' || ui.mode === 'c' ? today : ui.anchor;
      var mr = D.rangeFor('m', mAnchor, state.set.weekStart);
      var mSpent = ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && t.d >= mr[0] && t.d <= mr[1]; }));
      var eb = ST.effectiveMonthlyBudget(state, mAnchor, today);
      var effB = eb[0];
      var carryAmt = eb[1];
      var pct = effB > 0 ? Math.min(100, Math.round(mSpent / effB * 100)) : 100;
      var barColor = mSpent > effB ? 'var(--sp)' : pct >= 85 ? 'var(--warn)' : 'var(--acc)';
      var dailyLeftText = '';
      if (mAnchor.slice(0, 7) === today.slice(0, 7) && effB > mSpent) {
        var remDays = Math.max(1, D.daysBetweenInclusive(today, mr[1]));
        dailyLeftText = ' · ' + ST.formatMoney((effB - mSpent) / remDays, state.set) + '/day left';
      }
      html += '<div class="card"><div class="budget-ring-wrap">' +
        S.GRAPHICS.renderBudgetRing(pct, barColor, 58) +
        '<div style="flex:1;min-width:0">' +
        '<div class="k">Monthly budget' + (carryAmt ? ' (incl. ' + ST.formatSigned(carryAmt, state.set) + ' carry)' : '') + '</div>' +
        '<div class="v num" style="font-size:15.5px">' + ST.formatMoney(mSpent, state.set) + ' / ' + ST.formatMoney(effB, state.set) + '</div>' +
        '<div class="k" style="margin-top:3px">' + (mSpent > effB
          ? '<span class="sp">Over budget by ' + ST.formatMoney(mSpent - effB, state.set) + '</span>'
          : ST.formatMoney(effB - mSpent, state.set) + ' left' + dailyLeftText) + '</div>' +
        '</div></div></div>';
    }

    html += '<search><div class="search-wrap">' +
      '<div class="search-box"><span class="search-ico">' + IC.svg('search', 16) + '</span>' +
      '<label for="qs" class="visually-hidden">Search transactions</label>' +
      '<input id="qs" type="search" placeholder="Search notes, categories, or >500…" value="' + ST.esc(ui.searchQuery) + '" autocomplete="off"></div>' +
      '<button type="button" class="scope-btn ' + (ui.searchAllDates ? 'on' : '') + '" data-action="toggle-search-scope" title="Search across all dates">' +
      (ui.searchAllDates ? 'All dates' : 'This period') + '</button>' +
      '</div></search>';

    html += '<div class="fl">' + [['', 'All'], ['e', 'Expense'], ['i', 'Income'], ['t', 'Transfer']].map(function (x) {
      return '<button type="button" class="' + (ui.filterType === x[0] ? 'on ' : '') + (x[0] || 'a') + '" data-action="set-ftype" data-val="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>';

    html += '<div class="chip-scroll">' +
      '<button type="button" class="chip-btn ' + (!ui.filterAcc ? 'on' : '') + '" data-action="set-facc" data-val="">All accounts</button>' +
      state.acc.map(function (a) {
        return '<button type="button" class="chip-btn ' + (ui.filterAcc === a.id ? 'on' : '') + '" data-action="set-facc" data-val="' + ST.esc(a.id) + '">' +
          IC.renderAccountIcon(a.type, 14) + ' ' + ST.esc(a.name) + '</button>';
      }).join('') +
      '</div>';

    var listSource = ui.searchAllDates ? state.tx : L;
    html += '<div id="tx-list">' + txListHTML(state, listSource, ui, true) + '</div>';
    return html;
  }

  S.VIEWS = S.VIEWS || {};
  S.VIEWS.home = {
    accById: accById,
    catMeta: catMeta,
    txInScope: txInScope,
    txRowHTML: txRowHTML,
    txListHTML: txListHTML,
    renderHeader: renderHeader,
    summaryCardsHTML: summaryCardsHTML,
    renderHome: renderHome
  };
})(typeof window !== 'undefined' ? window : globalThis);
