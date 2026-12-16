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
    if (enforceTypeFilter && ui.dayFilter && !ui.searchAllDates && t.d !== ui.dayFilter) return false;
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
      var isFiltered = Boolean(ui.searchQuery || ui.filterType || ui.filterAcc || ui.dayFilter);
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
    var modeLabels = { d: 'Day', w: 'Week', m: 'Month', y: 'Year', all: 'All', c: 'Custom' };
    var today = D.todayStr();
    var showTodayJump = ui.mode !== 'all' && ui.mode !== 'c' && (today < r[0] || today > r[1]);
    var isHome = title === 'TallyMint' || title === 'Spendly';
    var displayTitle = isHome ? (state.set.appTitle || C.APP_NAME) : title;
    var searchBtn = isHome
      ? '<button type="button" class="icon-btn' + (ui.searchOpen || ui.searchQuery ? ' on' : '') + '" data-action="toggle-search" aria-expanded="' + (ui.searchOpen || ui.searchQuery ? 'true' : 'false') + '" aria-label="Search transactions">' +
        IC.svg('search', 17) + '</button>'
      : '';
    var profileBtn = isHome
      ? '<button type="button" class="avatar-btn" data-action="open-profile" aria-label="Profile and theme">' +
        G.renderAvatar(state.set.avatar, 24) +
        '<span>' + ST.esc(state.set.userName || 'Profile') + '</span></button>'
      : '';

    var navPager = ui.mode === 'all'
      ? '<div class="nav-pager"><button type="button" class="nav-label" data-action="jump-today">All recorded history</button></div>'
      : ui.mode === 'c'
      ? '<div class="nav-pager"><button type="button" class="nav-label" data-action="pick-custom-range">' + ST.esc(D.formatPeriodLabel(ui.mode, ui.anchor, r, state.set.locale)) + ' ' + IC.svg('edit', 13) + '</button></div>'
      : '<div class="nav-pager">' +
          '<button type="button" class="icon-btn" data-action="move-period" data-dir="-1" aria-label="Previous period">' + IC.svg('chevLeft', 17) + '</button>' +
          '<button type="button" class="nav-label" data-action="jump-today" title="Jump to today">' + ST.esc(D.formatPeriodLabel(ui.mode, ui.anchor, r, state.set.locale)) + '</button>' +
          '<button type="button" class="icon-btn" data-action="move-period" data-dir="1" aria-label="Next period">' + IC.svg('chevRight', 17) + '</button>' +
        '</div>';

    var periodPopover = ui.periodMenuOpen
      ? '<div class="popover-menu" id="period-menu-panel" role="menu" aria-label="Period selector"><div class="popover-grid">' +
        modes.map(function (x) {
          return '<button type="button" class="cat-opt' + (ui.mode === x[0] ? ' on' : '') + '" data-action="set-mode" data-mode="' + x[0] + '">' + x[1] + '</button>';
        }).join('') +
        '</div></div>'
      : '';

    var searchBar = isHome && (ui.searchOpen || ui.searchQuery)
      ? '<search><div class="search-wrap" style="margin:8px 0 10px">' +
        '<div class="search-box"><span class="search-ico">' + IC.svg('search', 16) + '</span>' +
        '<label for="qs" class="visually-hidden">Search transactions</label>' +
        '<input id="qs" type="search" placeholder="Search notes, categories, or >500…" value="' + ST.esc(ui.searchQuery) + '" autocomplete="off"></div>' +
        '<button type="button" class="scope-btn ' + (ui.searchAllDates ? 'on' : '') + '" data-action="toggle-search-scope" title="Search across all dates">' +
        (ui.searchAllDates ? 'All dates' : 'This period') + '</button>' +
        '</div></search>'
      : '';

    return '<div class="topbar"><h1>' + ST.esc(displayTitle) + '</h1>' +
      '<div style="display:flex;align-items:center;gap:6px">' +
      (showTodayJump ? '<button type="button" class="pill-btn" data-action="jump-today">Today</button>' : '') +
      searchBtn +
      profileBtn +
      '</div></div>' +
      '<div class="nav-strip-wrap"><div class="nav-strip">' +
      navPager +
      '<button type="button" class="pill-dropdown' + (ui.periodMenuOpen ? ' open' : '') + '" data-action="toggle-period-menu" aria-expanded="' + (ui.periodMenuOpen ? 'true' : 'false') + '">' +
      '<span>' + ST.esc(modeLabels[ui.mode] || 'Month') + '</span>' + IC.svg('chevDown', 13) +
      '</button>' +
      '</div>' + periodPopover + '</div>' + searchBar;
  }

  function summaryCardsHTML(state, E, I, r, accFilter, mode) {
    var ST = S.STORE;
    var D = S.DATES;
    var IC = S.ICONS;
    var useCarry = state.set.carry && mode !== 'all';
    var carried = useCarry ? ST.carryBalanceBefore(state, r[0], accFilter) : 0;
    var periodNet = I - E;
    var bal = carried + periodNet;
    var today = D.todayStr();
    var monthPre = today.slice(0, 7);
    var isLivePeriod = mode !== 'all' && mode !== 'c' && r && today >= r[0] && today <= r[1];
    var todaySpend = isLivePeriod ? ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && t.d === today && (!accFilter || t.ac === accFilter); })) : 0;
    var monthSpend = isLivePeriod ? ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && t.d.slice(0, 7) === monthPre && (!accFilter || t.ac === accFilter); })) : 0;
    var hide = Boolean(state.set.hideBalances);
    var msk = function (txt) { return hide ? '••••••' : txt; };

    var cfTot = I + E;
    var incShare = cfTot > 0 ? Math.round((I / cfTot) * 100) : 0;
    var spShare = cfTot > 0 ? (100 - incShare) : 0;
    var savRate = I > 0 ? Math.round(((I - E) / I) * 100) : null;
    var savLabel = savRate !== null
      ? (savRate >= 0 ? 'Saved ' + savRate + '%' : 'Overspent ' + Math.abs(savRate) + '%')
      : 'Outflow only';
    var savCls = savRate !== null && savRate >= 0 ? 'in' : 'sp';

    return '<div class="hero-card">' +
      '<div class="hero-top">' +
      '<div><div class="k">' + (useCarry ? 'Balance (incl. opening)' : 'Period balance') + '</div>' +
      '<div class="hero-bal num ' + (!hide && bal < 0 ? 'sp' : '') + '">' + msk(ST.formatSigned(bal, state.set)) + '</div></div>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
      (useCarry
        ? '<div style="text-align:right"><div class="k">Period net</div><b class="num ' + (!hide && periodNet < 0 ? 'sp' : 'in') + '">' + msk((periodNet >= 0 ? '+' : '−') + ST.formatMoney(Math.abs(periodNet), state.set)) + '</b></div>'
        : '') +
      '<button type="button" class="neo-eye-btn" data-action="toggle-privacy" aria-pressed="' + (hide ? 'true' : 'false') + '" aria-label="' + (hide ? 'Show balances' : 'Hide balances') + '">' +
      IC.svg(hide ? 'eyeOff' : 'eye', 15) + '</button>' +
      '</div></div>' +
      (useCarry ? '<div class="k" style="margin-top:4px">Opening: ' + msk(ST.formatSigned(carried, state.set)) + '</div>' : '') +
      '<div class="hero-split">' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--sp)"></span><div><div class="k">Spent</div><div class="v sp">' + msk('−' + ST.formatMoney(E, state.set)) + '</div></div></div>' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--in)"></span><div><div class="k">Income</div><div class="v in">' + msk('+' + ST.formatMoney(I, state.set)) + '</div></div></div>' +
      '</div>' +
      (!hide && cfTot > 0
        ? '<div class="cashflow-bar-wrap">' +
          '<div class="cashflow-bar" role="img" aria-label="Income vs spent ratio">' +
          (I > 0 ? '<i class="in" style="width:' + incShare + '%"></i>' : '') +
          (E > 0 ? '<i class="sp" style="width:' + spShare + '%"></i>' : '') +
          '</div>' +
          '<div class="cashflow-bar-meta"><span>Income vs Spent</span><b class="' + savCls + '">' + ST.esc(savLabel) + '</b></div>' +
          '</div>'
        : '') +
      (isLivePeriod
        ? '<div class="pulse-strip">' +
          '<span class="pulse-chip">Today <b class="num sp">' + msk('−' + ST.formatMoney(todaySpend, state.set)) + '</b></span>' +
          '<span class="pulse-chip">This month <b class="num sp">' + msk('−' + ST.formatMoney(monthSpend, state.set)) + '</b></span>' +
          '</div>'
        : '') +
      '</div>';
  }

  function miniHeatmapHTML(state, r, L, ui, today) {
    var ST = S.STORE;
    var D = S.DATES;
    var loc = state.set.locale || 'en-IN';
    var stripAnchor = ui.anchor;
    if (ui.mode !== 'w') {
      if (ui.dayFilter && ui.dayFilter >= r[0] && ui.dayFilter <= r[1]) stripAnchor = ui.dayFilter;
      else if (today >= r[0] && today <= r[1]) stripAnchor = today;
      else if (L && L.length) {
        stripAnchor = L.reduce(function (m, t) { return t.d > m ? t.d : m; }, r[0]);
      } else {
        stripAnchor = r[1];
      }
    }
    var wr = D.rangeFor('w', stripAnchor, state.set.weekStart);
    var expMap = {};
    var maxE = 1;
    state.tx.forEach(function (t) {
      if (t.t !== 'e' || t.d < wr[0] || t.d > wr[1]) return;
      if (ui.filterAcc && t.ac !== ui.filterAcc) return;
      expMap[t.d] = (expMap[t.d] || 0) + t.a;
      if (expMap[t.d] > maxE) maxE = expMap[t.d];
    });

    var weekTitle = (today >= wr[0] && today <= wr[1])
      ? 'This week'
      : ('Week · ' + D.formatShortDate(wr[0], loc) + ' – ' + D.formatShortDate(wr[1], loc));

    var tiles = '';
    for (var i = 0; i < 7; i++) {
      var ds = D.addDays(wr[0], i);
      var ev = expMap[ds] || 0;
      var heatPct = ev > 0 ? Math.round(10 + (ev / maxE) * 28) : 0;
      var bgStyle = heatPct ? 'background:color-mix(in oklab,var(--sp) ' + heatPct + '%,var(--card))' : '';
      var dtObj = D.localDateFromYMD(ds);
      var wd = dtObj.toLocaleDateString(loc, { weekday: 'short' }).slice(0, 2);
      var dayNum = D.parseYMD(ds).d;
      var cls = 'mini-day' + (ds === today ? ' today' : '') + (ui.dayFilter === ds ? ' sel' : '');
      tiles += '<button type="button" class="' + cls + '" style="' + bgStyle + '" data-action="toggle-day-filter" data-date="' + ds + '" aria-pressed="' + (ui.dayFilter === ds ? 'true' : 'false') + '" aria-label="Filter ' + ds + '">' +
        '<span class="mini-wd">' + ST.esc(wd) + '</span>' +
        '<b class="mini-num">' + dayNum + '</b>' +
        '<small class="mini-amt num">' + (ev > 0 ? ST.formatCompact(ev, state.set) : '·') + '</small>' +
        '</button>';
    }

    return '<div class="mini-heat-wrap">' +
      '<div class="mini-heat-head">' +
      '<span class="k" style="font-weight:600">' + ST.esc(weekTitle) +
      (ui.dayFilter ? ' · <button type="button" class="inline-clear" data-action="clear-day-filter">Clear day</button>' : '') +
      '</span>' +
      '<button type="button" class="ghost-link" data-action="open-full-cal" data-date="' + ST.esc(stripAnchor) + '">Full Calendar →</button>' +
      '</div>' +
      '<div class="mini-heat">' + tiles + '</div></div>';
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
        var dueShort = D.formatShortDate(info.dueDate, state.set.locale, info.dueDate.slice(0, 4) !== today.slice(0, 4));
        html += '<div class="alert-banner ' + (info.daysLeft > 2 ? 'soon' : '') + '">' +
          '<div style="display:flex;align-items:center;gap:10px">' + IC.svg('credit', 18) +
          '<div><b>' + ST.esc(a.name) + ' bill ' + whenText + '</b><div class="k">Owed ' + ST.formatMoney(info.owed, state.set) + ' · Due ' + ST.esc(dueShort) + '</div></div></div>' +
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
      var pct = effB > 0 ? Math.round((mSpent / effB) * 100) : 100;
      var fillPct = Math.min(100, Math.max(0, pct));
      var barColor = mSpent > effB ? 'var(--sp)' : pct >= 85 ? 'var(--warn)' : 'var(--acc)';
      var pctCls = mSpent > effB ? 'sp' : pct >= 85 ? 'warn' : '';
      var dailyLeftText = '';
      if (mAnchor.slice(0, 7) === today.slice(0, 7) && effB > mSpent) {
        var remDays = Math.max(1, D.daysBetweenInclusive(today, mr[1]));
        dailyLeftText = ' · ' + ST.formatMoney((effB - mSpent) / remDays, state.set) + '/day left';
      }
      var statusText = mSpent > effB
        ? '<span class="sp">Over budget by ' + ST.formatMoney(mSpent - effB, state.set) + '</span>'
        : ST.formatMoney(effB - mSpent, state.set) + ' left' + dailyLeftText;
      var carryNote = carryAmt ? ' · incl. ' + ST.formatSigned(carryAmt, state.set) + ' carry' : '';

      html += '<div class="budget-strip">' +
        '<div class="budget-strip-top">' +
        '<span class="budget-strip-title">Monthly budget <span class="budget-pct ' + pctCls + '">' + pct + '%</span></span>' +
        '<span class="num budget-strip-amt">' + ST.formatMoney(mSpent, state.set) + ' / ' + ST.formatMoney(effB, state.set) + '</span>' +
        '</div>' +
        '<div class="bar" style="margin-top:6px"><i style="width:' + fillPct + '%;background:' + barColor + '"></i></div>' +
        '<div class="budget-strip-sub">' + statusText + ST.esc(carryNote) + '</div>' +
        '</div>';
    }

    html += miniHeatmapHTML(state, r, L, ui, today);

    var typeNames = { '': 'All types', e: 'Expense', i: 'Income', t: 'Transfer' };
    var selAcc = ui.filterAcc ? accById(state, ui.filterAcc) : null;
    var filterPopover = '';
    if (ui.txFilterMenu === 'type') {
      filterPopover = '<div class="popover-menu" id="tx-filter-panel"><div class="popover-grid">' +
        [['', 'All types'], ['e', 'Expense'], ['i', 'Income'], ['t', 'Transfer']].map(function (x) {
          return '<button type="button" class="cat-opt' + (ui.filterType === x[0] ? ' on' : '') + '" data-action="set-ftype" data-val="' + x[0] + '">' + x[1] + '</button>';
        }).join('') +
        '</div></div>';
    } else if (ui.txFilterMenu === 'acc') {
      filterPopover = '<div class="popover-menu" id="tx-filter-panel"><div class="cat-grid">' +
        '<button type="button" class="cat-opt' + (!ui.filterAcc ? ' on' : '') + '" data-action="set-facc" data-val="">All accounts</button>' +
        state.acc.map(function (a) {
          return '<button type="button" class="cat-opt' + (ui.filterAcc === a.id ? ' on' : '') + '" data-action="set-facc" data-val="' + ST.esc(a.id) + '">' +
            '<span class="cat-opt-ico">' + IC.renderAccountIcon(a.type, 14) + '</span><span>' + ST.esc(a.name) + '</span></button>';
        }).join('') +
        '</div></div>';
    }

    html += '<div class="tx-sec-bar"><div class="tx-sec-head">' +
      '<h2>Transactions' + (ui.dayFilter && !ui.searchAllDates ? ' <small class="k" style="font-weight:600">· ' + ST.esc(D.formatShortDate(ui.dayFilter, state.set.locale)) + '</small>' : '') + '</h2>' +
      '<div class="tx-filter-pills">' +
      '<button type="button" class="pill-dropdown' + (ui.filterType ? ' active' : '') + (ui.txFilterMenu === 'type' ? ' open' : '') + '" data-action="toggle-tx-type-menu" aria-expanded="' + (ui.txFilterMenu === 'type' ? 'true' : 'false') + '">' +
      '<span>' + ST.esc(typeNames[ui.filterType || '']) + '</span>' + IC.svg('chevDown', 13) + '</button>' +
      '<button type="button" class="pill-dropdown' + (ui.filterAcc ? ' active' : '') + (ui.txFilterMenu === 'acc' ? ' open' : '') + '" data-action="toggle-tx-acc-menu" aria-expanded="' + (ui.txFilterMenu === 'acc' ? 'true' : 'false') + '">' +
      '<span>' + (selAcc ? ST.esc(selAcc.name) : 'All accounts') + '</span>' + IC.svg('chevDown', 13) + '</button>' +
      '</div></div>' + filterPopover + '</div>';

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
