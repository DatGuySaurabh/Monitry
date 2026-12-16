(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  function renderCalendar(state, ui) {
    var ST = S.STORE;
    var D = S.DATES;
    var IC = S.ICONS;
    var H = S.VIEWS.home;
    var today = D.todayStr();
    var p = D.parseYMD(ui.anchor);
    var y = p.y;
    var mo = p.m;
    var pre = y + '-' + D.pad2(mo);
    var firstDay = D.ymd(y, mo, 1);
    var ws = state.set.weekStart === 0 ? 0 : 1;
    var padCount = ws === 1 ? D.weekdayMon0(firstDay) : D.weekdaySun0(firstDay);
    var totalDays = D.daysInMonth(y, mo);

    var expMap = {};
    var incMap = {};
    var maxExp = 1;
    var totExp = 0;
    var totInc = 0;

    state.tx.forEach(function (t) {
      if (t.d.slice(0, 7) !== pre) return;
      if (t.t === 'e') {
        expMap[t.d] = (expMap[t.d] || 0) + t.a;
        totExp += t.a;
        if (expMap[t.d] > maxExp) maxExp = expMap[t.d];
      } else if (t.t === 'i') {
        incMap[t.d] = (incMap[t.d] || 0) + t.a;
        totInc += t.a;
      }
    });

    if (ui.calSelected.slice(0, 7) !== pre) {
      ui.calSelected = today.slice(0, 7) === pre ? today : firstDay;
    }

    var html = '<div class="topbar"><h1>Calendar</h1>' +
      (pre !== today.slice(0, 7) ? '<button type="button" class="pill-btn" data-action="cal-today">Today</button>' : '') +
      '</div>' +
      '<div class="nav">' +
      '<button type="button" class="icon-btn" data-action="move-cal" data-dir="-1" aria-label="Previous month">' + IC.svg('chevLeft', 18) + '</button>' +
      '<b style="font-family:var(--font-display);font-size:1rem;letter-spacing:-0.02em">' + ST.esc(D.formatPeriodLabel('m', firstDay, null, state.set.locale)) + '</b>' +
      '<button type="button" class="icon-btn" data-action="move-cal" data-dir="1" aria-label="Next month">' + IC.svg('chevRight', 18) + '</button>' +
      '</div>' +
      '<div class="grid" style="margin-bottom:10px">' +
      '<div class="card"><div class="k">Spent</div><div class="v sp">−' + ST.formatMoney(totExp, state.set) + '</div></div>' +
      '<div class="card"><div class="k">Income</div><div class="v in">+' + ST.formatMoney(totInc, state.set) + '</div></div>' +
      '<div class="card"><div class="k">Net</div><div class="v ' + (totInc < totExp ? 'sp' : 'in') + '">' + ST.formatSigned(totInc - totExp, state.set) + '</div></div>' +
      '</div>';

    var dayHeaders = ws === 1 ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    html += '<div class="cal">' + dayHeaders.map(function (d) { return '<div class="cal-h">' + d + '</div>'; }).join('');
    for (var i = 0; i < padCount; i++) html += '<span class="cal-cell pad" aria-hidden="true"></span>';

    for (var day = 1; day <= totalDays; day++) {
      var ds = D.ymd(y, mo, day);
      var ev = expMap[ds] || 0;
      var iv = incMap[ds] || 0;
      var heatPct = ev > 0 ? Math.round(10 + (ev / maxExp) * 28) : 0;
      var bgStyle = heatPct ? 'background:color-mix(in oklab,var(--sp) ' + heatPct + '%,var(--card))' : '';
      var cls = 'cal-cell' + (ds === today ? ' today' : '') + (ds === ui.calSelected ? ' sel' : '');
      html += '<button type="button" class="' + cls + '" style="' + bgStyle + '" data-action="select-cal-day" data-date="' + ds + '">' +
        '<span>' + day + '</span>' +
        '<span class="cal-vals">' +
        (iv ? '<small class="g">+' + ST.formatCompact(iv, state.set) + '</small>' : '') +
        (ev ? '<small>−' + ST.formatCompact(ev, state.set) + '</small>' : '') +
        '</span></button>';
    }
    html += '</div>';

    html += '<div class="cal-legend">' +
      '<span class="lg"><i style="background:var(--in)"></i>Income</span>' +
      '<span class="lg"><i style="background:var(--sp)"></i>Expense</span>' +
      '</div>';

    var dayTx = state.tx.filter(function (t) { return t.d === ui.calSelected; }).sort(ST.sortTxDesc);
    var dayE = ST.sumAmounts(dayTx.filter(function (t) { return t.t === 'e'; }));
    var dayI = ST.sumAmounts(dayTx.filter(function (t) { return t.t === 'i'; }));
    var selLabel = D.localDateFromYMD(ui.calSelected).toLocaleDateString(state.set.locale || 'en-IN', { weekday: 'long', day: 'numeric', month: 'short' });

    html += '<div class="card">' +
      '<div class="cal-drawer-head">' +
      '<div><b>' + ST.esc(selLabel) + '</b><div class="k">' +
      (dayI ? '<span class="in">+' + ST.formatMoney(dayI, state.set) + '</span> · ' : '') +
      '<span class="sp">−' + ST.formatMoney(dayE, state.set) + '</span>' +
      '</div></div>' +
      '<div style="display:flex;gap:6px">' +
      '<button type="button" class="pill-btn" data-action="open-day-home" data-date="' + ui.calSelected + '">Day view</button>' +
      '<button type="button" class="pill-btn primary" data-action="add-on-date" data-date="' + ui.calSelected + '">' + IC.svg('plus', 13) + ' Add</button>' +
      '</div></div>' +
      (dayTx.length
        ? '<div class="tx-group">' + dayTx.map(function (t) { return H.txRowHTML(state, t, false); }).join('') + '</div>'
        : '<div class="k">No entries on this date. Tap Add to log one.</div>') +
      '</div>';

    return html;
  }

  S.VIEWS = S.VIEWS || {};
  S.VIEWS.calendar = { renderCalendar: renderCalendar };
})(typeof window !== 'undefined' ? window : globalThis);
