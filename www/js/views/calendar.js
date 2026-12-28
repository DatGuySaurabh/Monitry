(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});

  function dayStrength(val, minVal, maxVal) {
    if (!(val > 0)) return 0;
    if (!(maxVal > minVal)) return 0.65;
    var lo = Math.log1p(minVal);
    var hi = Math.log1p(maxVal);
    var cur = Math.log1p(val);
    var norm = hi > lo ? (cur - lo) / (hi - lo) : 0.65;
    return Math.max(0.12, Math.min(1, 0.12 + norm * 0.88));
  }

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
    var maxExp = 0;
    var minExp = Infinity;
    var maxInc = 0;
    var minInc = Infinity;
    var totExp = 0;
    var totInc = 0;

    state.tx.forEach(function (t) {
      if (t.d.slice(0, 7) !== pre) return;
      if (t.t === 'e') {
        expMap[t.d] = (expMap[t.d] || 0) + t.a;
        totExp += t.a;
      } else if (t.t === 'i') {
        incMap[t.d] = (incMap[t.d] || 0) + t.a;
        totInc += t.a;
      }
    });

    Object.keys(expMap).forEach(function (k) {
      var v = expMap[k];
      if (v > maxExp) maxExp = v;
      if (v < minExp) minExp = v;
    });
    Object.keys(incMap).forEach(function (k) {
      var v = incMap[k];
      if (v > maxInc) maxInc = v;
      if (v < minInc) minInc = v;
    });

    if (ui.calSelected.slice(0, 7) !== pre) {
      ui.calSelected = today.slice(0, 7) === pre ? today : firstDay;
    }

    var hide = Boolean(state.set.hideBalances);
    var msk = function (v) { return hide ? '••••••' : v; };
    var bub = H.buildBubContext(state, ui);
    var html = '<div class="topbar"><div class="heading-with-bub"><h1>Calendar</h1>' +
      S.GRAPHICS.renderBubBadge({ mood: bub.mood, waving: bub.isWaving, timePeriod: bub.timePeriod, greeting: (ui && ui.bubAwake && ui.bubGreeting) || '' }) + '</div>' +
      '<div style="display:flex;align-items:center;gap:6px">' +
      (pre !== today.slice(0, 7) ? '<button type="button" class="pill-btn" data-action="cal-today">Today</button>' : '') +
      '<button type="button" class="topbar-ghost-btn topbar-settings-btn" data-action="nav" data-tab="more" aria-label="Settings">' +
      IC.svg('more', 24) + '</button>' +
      '</div></div>' +
      '<div class="nav">' +
      '<button type="button" class="icon-btn" data-action="move-cal" data-dir="-1" aria-label="Previous month">' + IC.svg('chevLeft', 18) + '</button>' +
      '<b style="font-family:var(--font-display);font-size:1rem;letter-spacing:-0.02em">' + ST.esc(D.formatPeriodLabel('m', firstDay, null, state.set.locale)) + '</b>' +
      '<button type="button" class="icon-btn" data-action="move-cal" data-dir="1" aria-label="Next month">' + IC.svg('chevRight', 18) + '</button>' +
      '</div>' +
      '<div class="grid" style="margin-bottom:10px">' +
      '<div class="card"><div class="k">Spent</div><div class="v sp">' + msk('−' + ST.formatMoney(totExp, state.set)) + '</div></div>' +
      '<div class="card"><div class="k">Income</div><div class="v in">' + msk('+' + ST.formatMoney(totInc, state.set)) + '</div></div>' +
      '<div class="card"><div class="k">Net</div><div class="v ' + (!hide && totInc < totExp ? 'sp' : 'in') + '">' + msk(ST.formatSigned(totInc - totExp, state.set)) + '</div></div>' +
      '</div>';

    var dayHeaders = ws === 1 ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    html += '<div class="cal">' + dayHeaders.map(function (d) { return '<div class="cal-h">' + d + '</div>'; }).join('');
    for (var i = 0; i < padCount; i++) html += '<span class="cal-cell pad" aria-hidden="true"></span>';

    for (var day = 1; day <= totalDays; day++) {
      var ds = D.ymd(y, mo, day);
      var ev = expMap[ds] || 0;
      var iv = incMap[ds] || 0;
      var spS = dayStrength(ev, minExp, maxExp);
      var inS = dayStrength(iv, minInc, maxInc);
      var bgStyle = '';
      var domCls = '';

      if (iv > 0 && ev > 0) {
        var inRatio = iv / (iv + ev);
        var inShare = Math.max(15, Math.min(85, Math.round(inRatio * 100)));
        var inPct = Math.round(20 + Math.max(inS, inRatio) * 58);
        var spPct = Math.round(16 + Math.max(spS * (1 - inRatio), 1 - inRatio) * 54);
        var cIn = 'color-mix(in oklab,var(--cal-in) ' + inPct + '%,var(--card))';
        var cSp = 'color-mix(in oklab,var(--cal-sp) ' + spPct + '%,var(--card))';
        var cMix = 'color-mix(in oklab,var(--cal-in) ' + inShare + '%,var(--cal-sp))';
        var midPct = Math.round((inPct + spPct) * 0.5);
        var cMid = 'color-mix(in oklab,' + cMix + ' ' + midPct + '%,var(--card))';
        bgStyle = 'background:linear-gradient(135deg,' + cIn + ' 0%,' + cMid + ' ' + inShare + '%,' + cSp + ' 100%);border-color:' + cMix;
        domCls = ' dom-mix' + (iv >= ev ? ' dom-in' : ' dom-sp') + (Math.max(inPct, spPct) >= 50 ? ' dom-high' : '');
      } else if (iv > 0) {
        var lowI = Math.round(6 + inS * 24);
        var highI = Math.round(16 + inS * 64);
        var brdI = Math.round(22 + inS * 58);
        bgStyle = 'background:linear-gradient(155deg,color-mix(in oklab,var(--cal-in) ' + lowI + '%,var(--card)) 0%,color-mix(in oklab,var(--cal-in) ' + highI + '%,var(--card)) 100%);border-color:color-mix(in oklab,var(--cal-in) ' + brdI + '%,var(--line))';
        domCls = ' dom-in' + (highI >= 50 ? ' dom-high' : '');
      } else if (ev > 0) {
        var lowE = Math.round(5 + spS * 24);
        var highE = Math.round(14 + spS * 66);
        var brdE = Math.round(20 + spS * 60);
        bgStyle = 'background:linear-gradient(155deg,color-mix(in oklab,var(--cal-sp) ' + lowE + '%,var(--card)) 0%,color-mix(in oklab,var(--cal-sp) ' + highE + '%,var(--card)) 100%);border-color:color-mix(in oklab,var(--cal-sp) ' + brdE + '%,var(--line))';
        domCls = ' dom-sp' + (highE >= 50 ? ' dom-high' : '');
      }

      var cls = 'cal-cell' + (ds === today ? ' today' : '') + (ds === ui.calSelected ? ' sel' : '') + domCls;
      html += '<button type="button" class="' + cls + '" style="' + bgStyle + '" data-action="select-cal-day" data-date="' + ds + '">' +
        '<span class="cal-day-num">' + day + '</span>' +
        '<span class="cal-vals">' +
        (iv ? '<small class="g">' + (hide ? '•••' : ('+' + ST.formatCompact(iv, state.set))) + '</small>' : '') +
        (ev ? '<small>' + (hide ? '•••' : ('−' + ST.formatCompact(ev, state.set))) + '</small>' : '') +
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
      (dayI ? '<span class="in">' + msk('+' + ST.formatMoney(dayI, state.set)) + '</span> · ' : '') +
      '<span class="sp">' + msk('−' + ST.formatMoney(dayE, state.set)) + '</span>' +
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
