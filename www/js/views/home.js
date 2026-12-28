(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});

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

  function txRowHTML(state, t, showDateBadge, isNew) {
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
    var hide = Boolean(state.set.hideBalances);
    var countAttrs = (isNew && !hide)
      ? ' data-count-amt="' + Number(t.a) + '" data-count-prefix="' + ST.esc(sign) + '"'
      : '';

    return '<button type="button" class="row ' + t.t + (isNew ? ' tx-new' : '') + '" data-action="edit-tx" data-id="' + ST.esc(t.id) + '">' +
      '<span class="dot" style="background:' + ST.esc(meta[0]) + '1a;color:' + ST.esc(meta[0]) + '" aria-hidden="true">' + iconHTML + '</span>' +
      '<span class="row-main">' +
      '<span class="row-title"><span>' + (isTr ? 'Transfer' : ST.esc(t.c)) + '</span>' + recBadge + '</span>' +
      '<span class="row-sub">' + sub + '</span>' +
      '</span>' +
      '<span class="row-amt ' + cls + '"' + countAttrs + '>' + (hide ? '••••••' : (sign + ST.formatMoney(t.a, state.set))) + '</span>' +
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
      grouped[d].sort(ST.sortTxDesc);
      var dLabel = D.localDateFromYMD(d).toLocaleDateString(loc, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: d.slice(0, 4) !== curYear ? 'numeric' : undefined
      });
      html += '<div class="day-head"><span>' + ST.esc(dLabel) + '</span></div>';
      html += '<div class="tx-group">' + grouped[d].map(function (t) {
        return txRowHTML(state, t, false, Boolean(ui && ui.newTxId && ui.newTxId === t.id));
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
    var isHome = title === (state.set.appTitle || C.APP_NAME) || title === 'Monitry' || title === 'TallyMint' || title === 'Spendly';
    var displayTitle = isHome ? (state.set.appTitle || C.APP_NAME) : title;
    var profileBtn = isHome
      ? '<button type="button" class="topbar-ghost-btn profile-ico-btn" data-action="open-profile" aria-label="View profile">' +
      G.renderAvatar(state.set.avatar, 32) + '</button>'
      : '';
    var settingsBtn = '<button type="button" class="topbar-ghost-btn topbar-settings-btn" data-action="nav" data-tab="more" aria-label="Settings">' +
      IC.svg('more', 24) + '</button>';

    var slideCls = ui.periodSlide ? (' slide-' + ui.periodSlide) : '';
    var navPager = ui.mode === 'all'
      ? '<div class="nav-pager"><button type="button" class="nav-label" data-action="open-period-picker" title="Choose month or year">All recorded history</button></div>'
      : ui.mode === 'c'
        ? '<div class="nav-pager"><button type="button" class="nav-label" data-action="pick-custom-range">' + ST.esc(D.formatPeriodLabel(ui.mode, ui.anchor, r, state.set.locale)) + ' ' + IC.svg('edit', 13) + '</button></div>'
        : '<div class="nav-pager">' +
        '<button type="button" class="icon-btn" data-action="move-period" data-dir="-1" aria-label="Previous period">' + IC.svg('chevLeft', 17) + '</button>' +
        '<button type="button" class="nav-label' + slideCls + '" data-action="open-period-picker" title="Pick month or year">' + ST.esc(D.formatPeriodLabel(ui.mode, ui.anchor, r, state.set.locale)) + '</button>' +
        '<button type="button" class="icon-btn" data-action="move-period" data-dir="1" aria-label="Next period">' + IC.svg('chevRight', 17) + '</button>' +
        '</div>';

    var periodPopover = ui.periodMenuOpen
      ? '<div class="popover-menu" id="period-menu-panel" role="menu" aria-label="Period selector"><div class="popover-grid">' +
      modes.map(function (x) {
        return '<button type="button" class="cat-opt' + (ui.mode === x[0] ? ' on' : '') + '" data-action="set-mode" data-mode="' + x[0] + '">' + x[1] + '</button>';
      }).join('') +
      '</div></div>'
      : '';

    var bub = buildBubContext(state, ui);
    return '<div class="topbar"><div class="heading-with-bub"><h1>' + ST.esc(displayTitle) + '</h1>' +
      G.renderBubBadge({ mood: bub.mood, waving: bub.isWaving, timePeriod: bub.timePeriod, greeting: (ui && ui.bubAwake && ui.bubGreeting) || '' }) + '</div>' +
      '<div style="display:flex;align-items:center;gap:6px">' +
      (showTodayJump ? '<button type="button" class="pill-btn" data-action="jump-today">Today</button>' : '') +
      profileBtn +
      settingsBtn +
      '</div></div>' +
      '<div class="nav-strip-wrap"><div class="nav-strip">' +
      navPager +
      '<button type="button" class="pill-dropdown' + (ui.periodMenuOpen ? ' open' : '') + '" data-action="toggle-period-menu" aria-expanded="' + (ui.periodMenuOpen ? 'true' : 'false') + '">' +
      '<span>' + ST.esc(modeLabels[ui.mode] || 'Month') + '</span>' + IC.svg('chevDown', 13) +
      '</button>' +
      '</div>' + periodPopover + '</div>';
  }

  function transferNetForAccount(list, accFilter) {
    if (!accFilter || !Array.isArray(list)) return 0;
    var net = 0;
    list.forEach(function (t) {
      if (t.t !== 't') return;
      if (t.ac === accFilter) net -= Number(t.a) || 0;
      if (t.to === accFilter) net += Number(t.a) || 0;
    });
    return Math.round(net * 100) / 100;
  }

  function summaryCardsHTML(state, E, I, r, accFilter, mode, scopedList) {
    var ST = S.STORE;
    var IC = S.ICONS;
    var useCarry = state.set.carry && mode !== 'all';
    var carried = useCarry ? ST.carryBalanceBefore(state, r[0], accFilter) : 0;
    var trNet = accFilter ? transferNetForAccount(scopedList, accFilter) : 0;
    var periodNet = ST.roundCents(I - E + trNet);
    var bal = ST.roundCents(carried + periodNet);
    var hide = Boolean(state.set.hideBalances);
    var msk = function (txt) { return hide ? '••••••' : txt; };

    return '<div class="hero-card hero-compact">' +
      '<div class="hero-top">' +
      '<div><div class="k">' + (useCarry ? 'Balance' : 'Period balance') + '</div>' +
      '<div class="hero-bal num ' + (!hide && bal < 0 ? 'sp' : '') + '">' + msk(ST.formatSigned(bal, state.set)) + '</div></div>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
      (useCarry
        ? '<div style="text-align:right"><div class="k">Period net</div><b class="num ' + (!hide && periodNet < 0 ? 'sp' : 'in') + '">' + msk((periodNet >= 0 ? '+' : '−') + ST.formatMoney(Math.abs(periodNet), state.set)) + '</b></div>'
        : '') +
      '<button type="button" class="neo-eye-btn" data-action="toggle-privacy" aria-pressed="' + (hide ? 'true' : 'false') + '" aria-label="' + (hide ? 'Show balances' : 'Hide balances') + '">' +
      IC.svg(hide ? 'eyeOff' : 'eye', 15) + '</button>' +
      '</div></div>' +
      '<div class="hero-split">' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--sp)"></span><div><div class="k">Spent</div><div class="v sp">' + msk('−' + ST.formatMoney(E, state.set)) + '</div></div></div>' +
      '<div class="stat-pill"><span class="stat-dot" style="background:var(--in)"></span><div><div class="k">Income</div><div class="v in">' + msk('+' + ST.formatMoney(I, state.set)) + '</div></div></div>' +
      '</div></div>';
  }

  function potHeroHTML(state, E, I, r, L, ui) {
    var ST = S.STORE;
    var D = S.DATES;
    var IC = S.ICONS;
    var G = S.GRAPHICS;
    var accFilter = ui.filterAcc;
    var mode = ui.mode;
    var useCarry = state.set.carry && mode !== 'all';
    var carried = useCarry ? ST.carryBalanceBefore(state, r[0], accFilter) : 0;
    var trNet = accFilter ? transferNetForAccount(L, accFilter) : 0;
    var periodNet = ST.roundCents(I - E + trNet);
    var bal = ST.roundCents(carried + periodNet);
    var hide = Boolean(state.set.hideBalances);
    var msk = function (txt) { return hide ? '••••••' : txt; };
    var expanded = Boolean(ui.potExpanded);
    var animDir = ui.potAnim || '';
    var animAmt = Number(ui.potAnimAmt) || 0;

    var fillPct = bal <= 0
      ? 16
      : Math.max(22, Math.min(88, Math.round((bal / Math.max(bal + E, 1)) * 88)));

    var today = D.todayStr();
    var isLivePeriod = mode !== 'all' && mode !== 'c' && r && today >= r[0] && today <= r[1];
    var todaySpend = isLivePeriod ? ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && t.d === today && (!accFilter || t.ac === accFilter); })) : 0;

    var cfTot = I + E;
    var incShare = cfTot > 0 ? Math.round((I / cfTot) * 100) : 0;
    if (I > 0 && E > 0) incShare = Math.max(1, Math.min(99, incShare));
    var spShare = cfTot > 0 ? (100 - incShare) : 0;
    var savRate = I > 0 ? Math.round(((I - E) / I) * 100) : null;
    var savLabel = savRate !== null
      ? (savRate >= 0 ? 'Saved ' + savRate + '%' : 'Overspent ' + Math.abs(savRate) + '%')
      : 'Outflow only';
    var savCls = savRate !== null && savRate >= 0 ? 'in' : 'sp';

    var burstTag = (animDir && animAmt > 0 && !hide)
      ? '<span class="pot-burst-tag ' + (animDir === 'in' ? 'in' : 'sp') + '">' +
      (animDir === 'in' ? '+' : '−') + ST.formatMoney(animAmt, state.set) + '</span>'
      : '';

    var balCountAttrs = (!hide && (ui.countHero || animDir))
      ? ' data-count-amt="' + Math.abs(bal) + '" data-count-prefix="' + (bal < 0 ? '−' : '') + '"'
      : '';

    var html = '<div class="hero-card pot-hero' + (expanded ? ' is-expanded' : '') + '">' +
      '<div class="pot-stage">' +
      '<button type="button" class="pot-trigger" data-action="toggle-pot-cards" aria-expanded="' + (expanded ? 'true' : 'false') + '" aria-controls="pot-stats-panel">' +
      '<span class="pot-visual">' +
      G.renderMoneyPotSVG({
        size: 82,
        fillPct: fillPct,
        anim: animDir,
        expanded: expanded,
        negative: !hide && bal < 0,
        currency: state.set.currency || '₹'
      }) +
      burstTag +
      '</span>' +
      '<span class="pot-summary">' +
      '<span class="k">' + (useCarry ? 'Balance' : 'Period balance') + '</span>' +
      '<span class="hero-bal num ' + (!hide && bal < 0 ? 'sp' : '') + '"' + balCountAttrs + '>' + msk(ST.formatSigned(bal, state.set)) + '</span>' +
      '<span class="pot-subline">' +
      (useCarry
        ? '<span>Period net <b class="num ' + (!hide && periodNet < 0 ? 'sp' : 'in') + '">' + msk((periodNet >= 0 ? '+' : '−') + ST.formatMoney(Math.abs(periodNet), state.set)) + '</b></span>'
        : '<span>' + L.length + ' entries</span>') +
      '<span class="pot-tap-hint">' + (expanded ? 'Hide stats ▴' : 'Tap pot for stats ▾') + '</span>' +
      '</span>' +
      '</span>' +
      '</button>' +
      '<button type="button" class="neo-eye-btn" data-action="toggle-privacy" aria-pressed="' + (hide ? 'true' : 'false') + '" aria-label="' + (hide ? 'Show balances' : 'Hide balances') + '">' +
      IC.svg(hide ? 'eyeOff' : 'eye', 15) + '</button>' +
      '</div>';

    if (!expanded) {
      html += '<div class="pot-glance">' +
        '<button type="button" class="pot-glance-btn' + (ui.filterType === 'e' ? ' active' : '') + '" data-action="set-ftype" data-val="' + (ui.filterType === 'e' ? '' : 'e') + '">' +
        '<span class="stat-dot" style="background:var(--sp)"></span>' +
        '<span class="k">Spent</span>' +
        '<b class="num sp">' + msk('−' + ST.formatMoney(E, state.set)) + '</b>' +
        '</button>' +
        '<span class="pot-glance-sep" aria-hidden="true"></span>' +
        '<button type="button" class="pot-glance-btn' + (ui.filterType === 'i' ? ' active' : '') + '" data-action="set-ftype" data-val="' + (ui.filterType === 'i' ? '' : 'i') + '">' +
        '<span class="stat-dot" style="background:var(--in)"></span>' +
        '<span class="k">Income</span>' +
        '<b class="num in">' + msk('+' + ST.formatMoney(I, state.set)) + '</b>' +
        '</button>' +
        '</div>';
    }

    if (expanded) {
      var expTx = L.filter(function (t) { return t.t === 'e' && (!accFilter || t.ac === accFilter); });
      var incTx = L.filter(function (t) { return t.t === 'i' && (!accFilter || t.ac === accFilter); });
      var startSpan = mode === 'all' ? (L.length ? L.reduce(function (m, t) { return t.d < m ? t.d : m; }, today) : today) : r[0];
      var endSpan = mode === 'all' ? (L.length ? L.reduce(function (m, t) { return t.d > m ? t.d : m; }, startSpan) : today) : (r[1] < today ? r[1] : today);
      if (endSpan < startSpan) endSpan = startSpan;
      var elapsedDays = D.daysBetweenInclusive(startSpan, endSpan);
      var dailyAvg = E / elapsedDays;

      var catMap = {};
      expTx.forEach(function (t) { catMap[t.c] = (catMap[t.c] || 0) + t.a; });
      var topCat = Object.keys(catMap).sort(function (a, b) { return catMap[b] - catMap[a]; })[0] || '';
      var topCatAmt = topCat ? catMap[topCat] : 0;
      var topCatPct = E > 0 && topCatAmt > 0 ? Math.round((topCatAmt / E) * 100) : 0;
      var topCatMeta = topCat ? catMeta(state, 'e', topCat) : null;
      var biggest = expTx.slice().sort(function (a, b) { return b.a - a.a; })[0] || null;

      html += '<div class="pot-stats-panel" id="pot-stats-panel">' +
        '<div class="pot-action-row">' +
        '<button type="button" class="pot-act-btn in" data-action="pot-deposit">' + IC.svg('plus', 13) + ' Deposit</button>' +
        '<button type="button" class="pot-act-btn sp" data-action="pot-withdraw">− Withdraw</button>' +
        '<button type="button" class="pot-act-btn tr" data-action="pot-transfer">' + IC.svg('transfer', 13) + ' Transfer</button>' +
        '</div>' +
        '<div class="pot-flow-stats">' +
        G.renderPotFlowGauge(hide ? null : savRate, I > 0, E > 0) +
        '<div class="pot-flow-lines">' +
        '<button type="button" class="pot-stat-line' + (ui.filterType === 'i' ? ' active' : '') + '" data-action="set-ftype" data-val="' + (ui.filterType === 'i' ? '' : 'i') + '">' +
        '<span class="pot-stat-k"><span class="stat-dot" style="background:var(--in)"></span>Deposited <small class="k">(' + incTx.length + ')</small></span>' +
        '<b class="num in">' + msk('+' + ST.formatMoney(I, state.set)) + '</b>' +
        '</button>' +
        '<button type="button" class="pot-stat-line' + (ui.filterType === 'e' ? ' active' : '') + '" data-action="set-ftype" data-val="' + (ui.filterType === 'e' ? '' : 'e') + '">' +
        '<span class="pot-stat-k"><span class="stat-dot" style="background:var(--sp)"></span>Withdrawn <small class="k">(' + expTx.length + ')</small></span>' +
        '<b class="num sp">' + msk('−' + ST.formatMoney(E, state.set)) + '</b>' +
        '</button>' +
        '<div class="pot-stat-line static">' +
        '<span class="pot-stat-k"><span class="stat-dot" style="background:var(--acc)"></span>Net flow</span>' +
        '<b class="num ' + (!hide && periodNet < 0 ? 'sp' : 'in') + '">' + msk((periodNet >= 0 ? '+' : '−') + ST.formatMoney(Math.abs(periodNet), state.set)) + '</b>' +
        '</div>' +
        '</div>' +
        '</div>';

      if (!hide && cfTot > 0) {
        html += '<div class="pot-flow-bar-wrap">' +
          '<div class="cashflow-bar" role="img" aria-label="Income vs spent ratio">' +
          (I > 0 ? '<i class="in" style="width:' + incShare + '%"></i>' : '') +
          (E > 0 ? '<i class="sp" style="width:' + spShare + '%"></i>' : '') +
          '</div>' +
          '<div class="cashflow-bar-meta"><span>Inflow vs Outflow</span><b class="' + savCls + '">' + ST.esc(savLabel) + '</b></div>' +
          '</div>';
      }

      html += '<div class="pot-pulse-list">' +
        (isLivePeriod
          ? '<div class="pot-pulse-item"><span class="k">Today</span><b class="num sp">' + msk('−' + ST.formatMoney(todaySpend, state.set)) + '</b></div>'
          : '<div class="pot-pulse-item"><span class="k">Entries</span><b class="num">' + L.length + '</b></div>') +
        '<div class="pot-pulse-item"><span class="k">Daily avg</span><b class="num">' + msk(ST.formatMoney(dailyAvg, state.set)) + '/d</b></div>' +
        (topCat
          ? '<div class="pot-pulse-item"><span class="k" style="display:inline-flex;align-items:center;gap:4px"><span style="color:' + ST.esc(topCatMeta[0]) + '">' + IC.renderCategoryIcon(topCatMeta[1], topCat, 12) + '</span>Top · ' + ST.esc(topCat) + '</span><b class="num">' + msk(ST.formatMoney(topCatAmt, state.set)) + ' <small class="k">(' + topCatPct + '%)</small></b></div>'
          : '<div class="pot-pulse-item"><span class="k">Top spend</span><b class="k">None</b></div>') +
        (biggest
          ? '<div class="pot-pulse-item"><span class="k">Biggest</span><b class="num sp">' + ST.esc(biggest.n || biggest.c) + ' · ' + msk('−' + ST.formatMoney(biggest.a, state.set)) + '</b></div>'
          : '<div class="pot-pulse-item"><span class="k">Span</span><b class="num">' + elapsedDays + 'd</b></div>') +
        '</div>';

      html += '</div>';
    }

    html += '</div>';
    return html;
  }

  function computeDailyUpdate(state, r, L, E, I, ui, today) {
    var ST = S.STORE;
    var D = S.DATES;
    var hide = Boolean(state.set.hideBalances);
    var accFilter = ui && ui.filterAcc;
    var mode = (ui && ui.mode) || 'd';
    var anchor = (ui && ui.anchor) || today;
    var prevR = (mode !== 'all' && mode !== 'c')
      ? D.rangeFor(mode, D.shiftAnchor(mode, anchor, -1), state.set.weekStart)
      : null;
    var prevE = prevR
      ? ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && txInScope(t, prevR, accFilter) && (!accFilter || t.ac === accFilter); }))
      : 0;
    var prevLabel = mode === 'd' ? 'yesterday' : mode === 'w' ? 'last week' : mode === 'y' ? 'last year' : 'last month';
    var curLabel = mode === 'd' ? 'today' : mode === 'w' ? 'this week' : mode === 'y' ? 'this year' : 'this month';

    var mAnchor = (mode === 'all' || mode === 'c') ? today : anchor;
    var mr = D.rangeFor('m', mAnchor, state.set.weekStart);
    var mSpent = ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && t.d >= mr[0] && t.d <= mr[1]; }));
    var effB = state.budget > 0 ? ST.effectiveMonthlyBudget(state, mAnchor, today)[0] : 0;
    var paceSentence = '';
    if (effB > 0) {
      if (mSpent > effB) {
        paceSentence = 'Currently over monthly budget by ' + (hide ? '••••' : ST.formatMoney(mSpent - effB, state.set)) + '.';
      } else if (mAnchor.slice(0, 7) === today.slice(0, 7)) {
        var elapsed = Math.max(1, D.daysBetweenInclusive(mr[0], today));
        var totalDays = D.daysBetweenInclusive(mr[0], mr[1]);
        var projected = (mSpent / elapsed) * totalDays;
        paceSentence = projected <= effB
          ? 'At your current pace, you\'re on track to stay within budget.'
          : 'At your current pace, you may overshoot budget by ' + (hide ? '••••' : ST.formatMoney(projected - effB, state.set)) + '.';
      } else {
        paceSentence = 'Finished ' + (hide ? '••••' : ST.formatMoney(effB - mSpent, state.set)) + ' under monthly budget.';
      }
    }

    var headline = '';
    var body = '';
    var tone = 'good';

    if (!L.length && !E && !I) {
      headline = 'Ready when you are';
      body = 'No entries recorded for ' + curLabel + ' yet. Tap + to log an expense or income.';
      tone = 'neutral';
    } else if (prevE > 0 && E < prevE) {
      var lowPct = Math.round(((prevE - E) / prevE) * 100);
      headline = 'You\'re doing great ' + curLabel + '!';
      body = 'Your spending is ' + lowPct + '% lower than ' + prevLabel + '.' + (paceSentence ? ' ' + paceSentence : '');
      tone = 'good';
    } else if (prevE > 0 && E > prevE) {
      var highPct = Math.round(((E - prevE) / prevE) * 100);
      headline = (effB > 0 && mSpent > effB) ? 'Watch your pace ' + curLabel : 'Spending is picking up';
      body = 'Your spending is ' + highPct + '% higher than ' + prevLabel + '.' + (paceSentence ? ' ' + paceSentence : '');
      tone = 'warn';
    } else if (I > 0) {
      var savRate = Math.round(((I - E) / I) * 100);
      headline = savRate >= 20 ? 'Strong savings buffer!' : savRate >= 0 ? 'Balanced cashflow ' + curLabel : 'Outflow exceeded income';
      body = (savRate >= 0 ? ('You\'ve saved ' + savRate + '% of your income ' + curLabel + '.') : ('Spending is ahead of income ' + curLabel + '.')) + (paceSentence ? ' ' + paceSentence : '');
      tone = savRate >= 0 ? 'good' : 'warn';
    } else {
      headline = effB > 0 && mSpent > effB ? 'Over monthly budget' : 'Tracking ' + curLabel + '\'s activity';
      body = paceSentence || ('You\'ve logged ' + L.length + ' ' + (L.length === 1 ? 'entry' : 'entries') + ' ' + curLabel + '.');
      tone = effB > 0 && mSpent > effB ? 'warn' : 'good';
    }

    return { headline: headline, body: body, tone: tone, curLabel: curLabel, mSpent: mSpent, effB: effB };
  }

  function buildBubContext(state, ui, scoped) {
    var ST = S.STORE;
    var D = S.DATES;
    var today = D.todayStr();
    var hr = new Date().getHours();
    var hide = Boolean(state.set.hideBalances);
    var msk = function (v) { return hide ? '••••' : v; };
    var name = state.set.userName ? (', ' + state.set.userName) : '';
    var timePeriod = hr >= 5 && hr < 12 ? 'morning'
      : hr >= 12 && hr < 17 ? 'afternoon'
        : hr >= 17 && hr < 21 ? 'evening'
          : 'night';
    var greetBase = timePeriod === 'morning' ? 'Good morning'
      : timePeriod === 'afternoon' ? 'Good afternoon'
        : timePeriod === 'evening' ? 'Good evening'
          : 'Cozy night';
    var greeting = greetBase + name + '!';
    var shortGreeting = greetBase + name;

    var homeMode = (ui && ui.mode) || 'd';
    var homeAnchor = (ui && ui.anchor) || today;
    var homeUi = { mode: homeMode, anchor: homeAnchor, filterAcc: (ui && ui.filterAcc) || '' };
    var r = (scoped && scoped.r) || D.rangeFor(homeUi.mode, homeUi.anchor, state.set.weekStart, ui && ui.customRange);
    var L = (scoped && scoped.L) || state.tx.filter(function (t) { return txInScope(t, r, homeUi.filterAcc); });
    var E = (scoped && scoped.E != null) ? scoped.E : ST.sumAmounts(L.filter(function (t) { return t.t === 'e' && (!homeUi.filterAcc || t.ac === homeUi.filterAcc); }));
    var I = (scoped && scoped.I != null) ? scoped.I : ST.sumAmounts(L.filter(function (t) { return t.t === 'i' && (!homeUi.filterAcc || t.ac === homeUi.filterAcc); }));
    var update = computeDailyUpdate(state, r, L, E, I, homeUi, today);

    var mr = D.rangeFor('m', today, state.set.weekStart);
    var mTx = state.tx.filter(function (t) { return t.d >= mr[0] && t.d <= mr[1]; });
    var mExp = mTx.filter(function (t) { return t.t === 'e'; });
    var mInc = ST.sumAmounts(mTx.filter(function (t) { return t.t === 'i'; }));
    var mSpent = ST.sumAmounts(mExp);
    var savRate = mInc > 0 ? Math.round(((mInc - mSpent) / mInc) * 100) : null;
    var catTotals = {};
    mExp.forEach(function (t) { catTotals[t.c] = (catTotals[t.c] || 0) + t.a; });
    var topCat = Object.keys(catTotals).sort(function (a, b) { return catTotals[b] - catTotals[a]; })[0] || '';
    var topCatAmt = topCat ? catTotals[topCat] : 0;

    var nw = ST.netWorthSummary(state);
    var dueAlerts = [];
    if (state.set.notifBillDue !== false) {
      state.acc.forEach(function (a) {
        if (a.type !== 'credit') return;
        var info = ST.creditCardDueInfo(a, nw.balances[a.id], today);
        if (info && info.dueSoon) {
          dueAlerts.push({ id: a.id, name: a.name, daysLeft: info.daysLeft, owed: info.owed, dueDate: info.dueDate });
        }
      });
    }

    var todayTx = state.tx.filter(function (t) { return t.d === today; });
    var todaySpent = ST.sumAmounts(todayTx.filter(function (t) { return t.t === 'e'; }));
    var todayInc = ST.sumAmounts(todayTx.filter(function (t) { return t.t === 'i'; }));

    var effB = state.budget > 0 ? ST.effectiveMonthlyBudget(state, today, today)[0] : 0;
    var elapsedDays = Math.max(1, D.daysBetweenInclusive(mr[0], today));
    var totalMonthDays = D.daysBetweenInclusive(mr[0], mr[1]);
    var remDays = Math.max(1, D.daysBetweenInclusive(today, mr[1]));
    var budgetLeft = effB > 0 ? (effB - mSpent) : 0;
    var safeDaily = effB > 0 && budgetLeft > 0 ? (budgetLeft / remDays) : 0;
    var projectedMonth = (mSpent / elapsedDays) * totalMonthDays;
    var budgetPct = effB > 0 ? Math.round((mSpent / effB) * 100) : 0;

    // Calculate consecutive logging streak up to today/yesterday
    var txDays = {};
    state.tx.forEach(function (t) { if (t.d) txDays[t.d] = 1; });
    var streakDays = 0;
    var cursor = txDays[today] ? today : (txDays[D.addDays(today, -1)] ? D.addDays(today, -1) : '');
    while (cursor && txDays[cursor]) {
      streakDays++;
      cursor = D.addDays(cursor, -1);
      if (streakDays > 366) break;
    }

    var biggestExp = mExp.slice().sort(function (a, b) { return b.a - a.a; })[0] || null;
    var merchTotals = {};
    var merchCounts = {};
    mExp.forEach(function (t) {
      var k = String(t.n || '').trim().toLowerCase();
      if (!k) return;
      merchTotals[k] = (merchTotals[k] || 0) + t.a;
      merchCounts[k] = (merchCounts[k] || 0) + 1;
    });
    var topMerchKey = Object.keys(merchTotals).sort(function (a, b) { return merchCounts[b] - merchCounts[a] || merchTotals[b] - merchTotals[a]; })[0] || '';
    var topMerchant = topMerchKey ? { name: topMerchKey, count: merchCounts[topMerchKey], total: merchTotals[topMerchKey] } : null;

    var goals = (state.goals || []).map(function (g) {
      var saved = g.accId && nw.balances[g.accId] !== undefined ? Math.max(0, nw.balances[g.accId]) : g.saved;
      var pct = g.target > 0 ? Math.min(100, Math.round((saved / g.target) * 100)) : 0;
      return { id: g.id, name: g.name, emoji: g.emoji, saved: saved, target: g.target, pct: pct };
    });

    var isAwake = Boolean(ui && ui.bubAwake && !ui.bubForceSleep);
    var isWaving = Boolean(isAwake && ui && ui.bubWaving);
    var mood = !isAwake
      ? 'sleep'
      : (update.tone === 'warn' ? 'warn' : (update.tone === 'good' ? 'happy' : 'awake'));
    var moodLabel = !isAwake
      ? 'Resting peacefully'
      : (isWaving ? 'Waving hello!' : (mood === 'warn' ? 'Heads up' : (mood === 'happy' ? 'Awake & cheering' : 'Awake & ready')));

    var introMsg = timePeriod === 'morning'
      ? 'Fresh day ahead! I\'m BUB — ready whenever you log your first spend or sip.'
      : timePeriod === 'afternoon'
        ? 'Hope your afternoon is flowing smoothly. Here\'s a quick check on your money!'
        : timePeriod === 'evening'
          ? 'Winding down the day? I kept your pot tidy and rounded up today\'s update.'
          : 'Late night? Everything is tucked in safely. I\'ll head back to rest after we chat!';

    var messages = [
      introMsg,
      update.headline + ' ' + update.body
    ];
    if (effB > 0 && budgetLeft > 0) {
      messages.push('Safe to spend today: about ' + msk(ST.formatMoney(safeDaily, state.set)) + '/day to stay within budget.');
    }
    if (topCat) {
      messages.push('Top spend this month is ' + topCat + ' at ' + msk(ST.formatMoney(topCatAmt, state.set)) + '.');
    }
    if (streakDays > 0) {
      messages.push('You\'re on a ' + streakDays + '-day logging streak. Keep it going!');
    }
    if (savRate !== null) {
      messages.push(savRate >= 0
        ? ('You\'ve kept ' + savRate + '% of this month\'s income so far — nice cushion!')
        : ('This month\'s spending is ahead of income right now. Let\'s pace lightly!'));
    }
    if (dueAlerts.length) {
      var firstDue = dueAlerts[0];
      messages.push(firstDue.name + ' bill is due ' + (firstDue.daysLeft === 0 ? 'today' : ('in ' + firstDue.daysLeft + ' day' + (firstDue.daysLeft === 1 ? '' : 's'))) + ' (' + msk(ST.formatMoney(firstDue.owed, state.set)) + ').');
    }
    messages.push('Quick tip: tap the amount field when adding an entry to use the built-in keypad with +50 / +100 buttons.');

    return {
      greeting: greeting,
      shortGreeting: shortGreeting,
      greetBase: greetBase,
      timePeriod: timePeriod,
      isAwake: isAwake,
      isWaving: isWaving,
      mood: mood,
      moodLabel: moodLabel,
      update: update,
      messages: messages,
      mSpent: mSpent,
      mInc: mInc,
      mTx: mTx,
      mExp: mExp,
      savRate: savRate,
      topCat: topCat,
      topCatAmt: topCatAmt,
      catTotals: catTotals,
      dueAlerts: dueAlerts,
      todaySpent: todaySpent,
      todayInc: todayInc,
      todayCount: todayTx.length,
      effB: effB,
      budgetLeft: budgetLeft,
      safeDaily: safeDaily,
      projectedMonth: projectedMonth,
      budgetPct: budgetPct,
      remDays: remDays,
      streakDays: streakDays,
      biggestExp: biggestExp,
      topMerchant: topMerchant,
      goals: goals
    };
  }

  function answerBubQuestion(state, bub, rawQuery) {
    var ST = S.STORE;
    var q = String(rawQuery || '').trim().toLowerCase();
    var hide = Boolean(state.set.hideBalances);
    var msk = function (v) { return hide ? '••••' : v; };
    if (!q) return { text: 'Ask me something like "today", "budget", "bills", "streak", or a category like "food".', action: '' };
    if (/^(sleep|nap|rest|goodnight|good night|zzz)$/.test(q) || q.indexOf('go to sleep') > -1) {
      return { text: 'Yawn… tucking in for a cozy rest! Tap me anytime to wake me up.', action: 'sleep' };
    }
    if (/^(wake|hi|hello|hey|yo|good morning|good afternoon|good evening|morning|evening)/.test(q)) {
      return { text: bub.greeting + ' I\'m wide awake! Ask about today, budget, bills, goals, streak, or any category.', action: 'wake' };
    }
    if (q.indexOf('today') > -1) {
      return {
        text: 'Today you\'ve logged ' + bub.todayCount + ' ' + (bub.todayCount === 1 ? 'entry' : 'entries') +
          ': spent ' + msk(ST.formatMoney(bub.todaySpent, state.set)) +
          ', income ' + msk(ST.formatMoney(bub.todayInc, state.set)) + '.',
        action: 'wake'
      };
    }
    if (q.indexOf('budget') > -1 || q.indexOf('safe') > -1 || q.indexOf('pace') > -1 || q.indexOf('left') > -1) {
      if (!(bub.effB > 0)) return { text: 'No monthly budget is set yet. Head to Settings → Budgets & carry over to set one!', action: 'wake' };
      if (bub.budgetLeft < 0) {
        return { text: 'You\'re over monthly budget by ' + msk(ST.formatMoney(Math.abs(bub.budgetLeft), state.set)) + ' (' + bub.budgetPct + '% used).', action: 'wake' };
      }
      return {
        text: 'Safe to spend today: ' + msk(ST.formatMoney(bub.safeDaily, state.set)) + '/day. You have ' +
          msk(ST.formatMoney(bub.budgetLeft, state.set)) + ' left across ' + bub.remDays + ' day' + (bub.remDays === 1 ? '' : 's') + '.',
        action: 'wake'
      };
    }
    if (q.indexOf('bill') > -1 || q.indexOf('credit') > -1 || q.indexOf('due') > -1 || q.indexOf('card') > -1) {
      if (!bub.dueAlerts.length) return { text: 'All clear! No credit card bills are due soon.', action: 'wake' };
      var d0 = bub.dueAlerts[0];
      return {
        text: bub.dueAlerts.length + ' bill' + (bub.dueAlerts.length === 1 ? '' : 's') + ' due soon: ' + d0.name + ' (' +
          msk(ST.formatMoney(d0.owed, state.set)) + ', due ' + (d0.daysLeft === 0 ? 'today' : ('in ' + d0.daysLeft + 'd')) + '). Open Bills & goals tab to pay!',
        action: 'wake'
      };
    }
    if (q.indexOf('goal') > -1 || q.indexOf('target') > -1) {
      if (!bub.goals.length) return { text: 'No savings goals yet. Add one on the Accounts tab!', action: 'wake' };
      var g0 = bub.goals[0];
      return {
        text: 'You have ' + bub.goals.length + ' goal' + (bub.goals.length === 1 ? '' : 's') + '. "' + g0.name + '" is at ' + g0.pct + '% (' +
          msk(ST.formatMoney(g0.saved, state.set)) + ' of ' + msk(ST.formatMoney(g0.target, state.set)) + ').',
        action: 'wake'
      };
    }
    if (q.indexOf('streak') > -1 || q.indexOf('habit') > -1) {
      return {
        text: bub.streakDays > 0
          ? ('You\'re on a ' + bub.streakDays + '-day logging streak with ' + state.tx.length + ' total entries!')
          : ('No active streak yet — log an entry today to start Day 1!'),
        action: 'wake'
      };
    }
    if (q.indexOf('top') > -1 || q.indexOf('biggest') > -1 || q.indexOf('most') > -1 || q.indexOf('merchant') > -1) {
      var parts = [];
      if (bub.topCat) parts.push('Top category: ' + bub.topCat + ' (' + msk(ST.formatMoney(bub.topCatAmt, state.set)) + ')');
      if (bub.biggestExp) parts.push('Biggest spend: ' + msk(ST.formatMoney(bub.biggestExp.a, state.set)) + ' on ' + bub.biggestExp.c);
      return { text: parts.length ? parts.join(' · ') + '.' : 'No expenses logged this month yet!', action: 'wake' };
    }
    if (q.indexOf('income') > -1 || q.indexOf('salary') > -1 || q.indexOf('saved') > -1 || q.indexOf('saving') > -1) {
      return {
        text: 'This month income: ' + msk(ST.formatMoney(bub.mInc, state.set)) +
          (bub.savRate !== null ? (' · Savings rate: ' + bub.savRate + '%.') : ' · Log expenses to compute savings rate.'),
        action: 'wake'
      };
    }
    if (q.indexOf('spent') > -1 || q.indexOf('spend') > -1 || q.indexOf('expense') > -1 || q.indexOf('month') > -1) {
      return {
        text: 'This month you\'ve spent ' + msk(ST.formatMoney(bub.mSpent, state.set)) + ' across ' + bub.mExp.length + ' expenses.',
        action: 'wake'
      };
    }

    // Match category name
    var allCats = Object.keys(state.cats.e || {}).concat(Object.keys(state.cats.i || {}));
    for (var ci = 0; ci < allCats.length; ci++) {
      var cn = allCats[ci];
      if (q.indexOf(cn.toLowerCase()) > -1) {
        var cTx = bub.mTx.filter(function (t) { return t.c === cn; });
        var cSum = ST.sumAmounts(cTx);
        return {
          text: cn + ' this month: ' + msk(ST.formatMoney(cSum, state.set)) + ' across ' + cTx.length + ' ' + (cTx.length === 1 ? 'entry' : 'entries') + '.',
          action: 'wake'
        };
      }
    }

    // Match merchant / note text across this month's entries
    var matchedNotes = bub.mTx.filter(function (t) { return String(t.n || '').toLowerCase().indexOf(q) > -1; });
    if (matchedNotes.length) {
      var nSum = ST.sumAmounts(matchedNotes);
      return {
        text: 'Found ' + matchedNotes.length + ' ' + (matchedNotes.length === 1 ? 'entry' : 'entries') + ' matching "' + rawQuery.trim() + '" this month totaling ' + msk(ST.formatMoney(nSum, state.set)) + '.',
        action: 'wake'
      };
    }

    return {
      text: 'Hmm, I didn\'t spot "' + rawQuery.trim() + '" this month. Try asking: "today", "budget", "bills", "streak", "food", or "sleep".',
      action: 'wake'
    };
  }

  function renderHome(state, r, L, E, I, ui) {
    var ST = S.STORE;
    var D = S.DATES;
    var IC = S.ICONS;
    var nw = ST.netWorthSummary(state);
    var html = potHeroHTML(state, E, I, r, L, ui);
    ui.potAnim = '';
    ui.potAnimAmt = 0;
    ui.countHero = false;
    var today = D.todayStr();
    var hide = Boolean(state.set.hideBalances);
    var msk = function (v) { return hide ? '••••••' : v; };
    if (state.set.notifBillDue !== false) {
      state.acc.forEach(function (a) {
        if (a.type !== 'credit') return;
        var info = ST.creditCardDueInfo(a, nw.balances[a.id], today);
        if (info && info.dueSoon) {
          var whenText = info.daysLeft === 0 ? 'due today' : ('due in ' + info.daysLeft + ' day' + (info.daysLeft === 1 ? '' : 's'));
          var dueShort = D.formatShortDate(info.dueDate, state.set.locale, info.dueDate.slice(0, 4) !== today.slice(0, 4));
          html += '<div class="alert-banner ' + (info.daysLeft > 2 ? 'soon' : '') + '">' +
            '<div style="display:flex;align-items:center;gap:10px">' + IC.svg('credit', 18) +
            '<div><b>' + ST.esc(a.name) + ' bill ' + whenText + '</b><div class="k">Owed ' + msk(ST.formatMoney(info.owed, state.set)) + ' · Due ' + ST.esc(dueShort) + '</div></div></div>' +
            '<button type="button" class="pill-btn primary" data-action="pay-card" data-id="' + ST.esc(a.id) + '" data-amt="' + Math.round(info.owed * 100) / 100 + '">Pay</button>' +
            '</div>';
        }
      });
    }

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
        dailyLeftText = ' · ' + msk(ST.formatMoney((effB - mSpent) / remDays, state.set)) + '/day left';
      }
      var statusText = mSpent > effB
        ? '<span class="sp">Over budget by ' + msk(ST.formatMoney(mSpent - effB, state.set)) + '</span>'
        : msk(ST.formatMoney(effB - mSpent, state.set)) + ' left' + dailyLeftText;
      var carryNote = carryAmt ? ' · incl. ' + msk(ST.formatSigned(carryAmt, state.set)) + ' carry' : '';

      html += '<div class="budget-strip">' +
        '<div class="budget-strip-top">' +
        '<span class="budget-strip-title">Monthly budget <span class="budget-pct ' + pctCls + '">' + pct + '%</span></span>' +
        '<span class="num budget-strip-amt">' + msk(ST.formatMoney(mSpent, state.set)) + ' / ' + msk(ST.formatMoney(effB, state.set)) + '</span>' +
        '</div>' +
        '<div class="bar" style="margin-top:6px"><i style="width:' + fillPct + '%;background:' + barColor + '"></i></div>' +
        '<div class="budget-strip-sub">' + statusText + ST.esc(carryNote) + '</div>' +
        '</div>';
    }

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

    var txSearchBar = (ui.searchOpen || ui.searchQuery)
      ? '<search><div class="search-wrap tx-search-bar">' +
      '<div class="search-box"><span class="search-ico">' + IC.svg('search', 16) + '</span>' +
      '<label for="qs" class="visually-hidden">Search transactions</label>' +
      '<input id="qs" type="search" placeholder="Search notes, categories, or >500…" value="' + ST.esc(ui.searchQuery) + '" autocomplete="off"></div>' +
      '<button type="button" class="scope-btn ' + (ui.searchAllDates ? 'on' : '') + '" data-action="toggle-search-scope" title="Search across all dates">' +
      (ui.searchAllDates ? 'All dates' : 'This period') + '</button>' +
      '</div></search>'
      : '';

    html += '<div class="tx-sec-bar"><div class="tx-sec-head">' +
      '<h2>Transactions' + (ui.dayFilter && !ui.searchAllDates ? ' <small class="k" style="font-weight:600">· ' + ST.esc(D.formatShortDate(ui.dayFilter, state.set.locale)) + '</small>' : '') + '</h2>' +
      '<div class="tx-filter-pills">' +
      '<button type="button" class="pill-dropdown' + (ui.filterType ? ' active' : '') + (ui.txFilterMenu === 'type' ? ' open' : '') + '" data-action="toggle-tx-type-menu" aria-expanded="' + (ui.txFilterMenu === 'type' ? 'true' : 'false') + '">' +
      '<span>' + ST.esc(typeNames[ui.filterType || '']) + '</span>' + IC.svg('chevDown', 13) + '</button>' +
      '<button type="button" class="pill-dropdown' + (ui.filterAcc ? ' active' : '') + (ui.txFilterMenu === 'acc' ? ' open' : '') + '" data-action="toggle-tx-acc-menu" aria-expanded="' + (ui.txFilterMenu === 'acc' ? 'true' : 'false') + '">' +
      '<span>' + (selAcc ? ST.esc(selAcc.name) : 'All accounts') + '</span>' + IC.svg('chevDown', 13) + '</button>' +
      '<button type="button" class="icon-btn tx-search-btn' + (ui.searchOpen || ui.searchQuery ? ' on' : '') + '" data-action="toggle-search" aria-expanded="' + (ui.searchOpen || ui.searchQuery ? 'true' : 'false') + '" aria-label="Search transactions">' +
      IC.svg('search', 15) + '</button>' +
      '</div></div>' + txSearchBar + filterPopover + '</div>';

    var listSource = ui.searchAllDates ? state.tx : L;
    html += '<div id="tx-list">' + txListHTML(state, listSource, ui, true) + '</div>';
    ui.newTxId = '';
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
    computeDailyUpdate: computeDailyUpdate,
    buildBubContext: buildBubContext,
    answerBubQuestion: answerBubQuestion,
    renderHome: renderHome
  };
})(typeof window !== 'undefined' ? window : globalThis);
