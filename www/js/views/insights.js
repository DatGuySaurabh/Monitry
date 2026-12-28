(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});

  function buildBuckets(state, r, m, anchor, accFilter) {
    var D = S.DATES;
    var out = [];
    var sumBucket = function (pred) {
      var e = 0;
      var i = 0;
      state.tx.forEach(function (t) {
        if (!pred(t)) return;
        if (accFilter) {
          if (t.ac === accFilter) {
            if (t.t === 'e' || t.t === 't') e += t.a;
            else if (t.t === 'i') i += t.a;
          } else if (t.t === 't' && t.to === accFilter) {
            i += t.a;
          }
        } else {
          if (t.t === 'e') e += t.a;
          else if (t.t === 'i') i += t.a;
        }
      });
      return [e, i];
    };

    if (m === 'y') {
      var yr = D.parseYMD(r[0]).y;
      var mn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      for (var mi = 0; mi < 12; mi++) {
        var key = yr + '-' + D.pad2(mi + 1);
        var vals = sumBucket(function (t) { return t.d.slice(0, 7) === key; });
        out.push({ label: mn[mi][0], full: mn[mi] + ' ' + yr, e: vals[0], i: vals[1], key: key });
      }
      return out;
    }

    if (m === 'all' || m === 'c') {
      var months = {};
      state.tx.forEach(function (t) {
        if (t.d >= r[0] && t.d <= r[1]) months[t.d.slice(0, 7)] = 1;
      });
      var keys = Object.keys(months).sort();
      if (keys.length > 1 || m === 'all') {
        if (!keys.length) keys = [D.todayStr().slice(0, 7)];
        keys.slice(-14).forEach(function (ym) {
          var v = sumBucket(function (t) { return t.d.slice(0, 7) === ym; });
          out.push({ label: ym.slice(2), full: ym, e: v[0], i: v[1], key: ym });
        });
        return out;
      }
    }

    var start = m === 'd' ? D.addDays(anchor, -6) : r[0];
    var count = m === 'd' ? 7 : m === 'w' ? 7 : D.daysBetweenInclusive(r[0], r[1]);
    count = Math.min(31, count);
    for (var di = 0; di < count; di++) {
      var ds = D.addDays(start, di);
      var dv = sumBucket(function (t) { return t.d === ds; });
      out.push({ label: String(D.parseYMD(ds).d), full: ds, e: dv[0], i: dv[1], key: ds });
    }
    return out;
  }

  function renderInsights(state, r, L, ui) {
    var ST = S.STORE;
    var D = S.DATES;
    var IC = S.ICONS;
    var CH = S.CHARTS;
    var H = S.VIEWS.home;

    var html = '<div class="chip-scroll" style="margin-bottom:8px">' +
      '<button type="button" class="chip-btn ' + (!ui.insAccount ? 'on' : '') + '" data-action="set-ins-acc" data-val="">All accounts</button>' +
      state.acc.map(function (a) {
        return '<button type="button" class="chip-btn ' + (ui.insAccount === a.id ? 'on' : '') + '" data-action="set-ins-acc" data-val="' + ST.esc(a.id) + '">' +
          IC.renderAccountIcon(a.type, 14) + ' ' + ST.esc(a.name) + '</button>';
      }).join('') +
      '</div>';

    var scoped = L.filter(function (t) { return !ui.insAccount || t.ac === ui.insAccount || (t.t === 't' && t.to === ui.insAccount); });
    var expTx = scoped.filter(function (t) { return t.t === 'e' && (!ui.insAccount || t.ac === ui.insAccount); });
    var incTx = scoped.filter(function (t) { return t.t === 'i' && (!ui.insAccount || t.ac === ui.insAccount); });
    var E2 = ST.sumAmounts(expTx);
    var I2 = ST.sumAmounts(incTx);

    html += H.summaryCardsHTML(state, E2, I2, r, ui.insAccount, ui.mode, scoped);

    if (!scoped.length) {
      return html + '<div class="empty-art">' + S.GRAPHICS.renderEmptyArt('insights') +
        '<div>Add some transactions to unlock charts and insights for this selection.</div></div>';
    }

    var today = D.todayStr();
    var startSpan = ui.mode === 'all'
      ? scoped.reduce(function (m, t) { return t.d < m ? t.d : m; }, today)
      : r[0];
    var endSpan = ui.mode === 'all'
      ? scoped.reduce(function (m, t) { return t.d > m ? t.d : m; }, startSpan)
      : (r[1] < today ? r[1] : today);
    if (endSpan < startSpan) endSpan = startSpan;
    var elapsedDays = D.daysBetweenInclusive(startSpan, endSpan);
    var dailyAvg = E2 / elapsedDays;

    var prevR = (ui.mode !== 'all' && ui.mode !== 'c') ? D.rangeFor(ui.mode, D.shiftAnchor(ui.mode, ui.anchor, -1), state.set.weekStart) : null;
    var pE = prevR ? ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && H.txInScope(t, prevR, ui.insAccount) && (!ui.insAccount || t.ac === ui.insAccount); })) : null;
    var pI = prevR ? ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'i' && H.txInScope(t, prevR, ui.insAccount) && (!ui.insAccount || t.ac === ui.insAccount); })) : null;
    var pctDelta = function (curr, prev) { return prev > 0 ? Math.round(((curr - prev) / prev) * 100) : null; };
    var chE = pE !== null ? pctDelta(E2, pE) : null;
    var chI = pI !== null ? pctDelta(I2, pI) : null;
    var pctStr = function (v) { return v === null ? '–' : (v > 0 ? '+' : '') + v + '%'; };

    var hide = Boolean(state.set.hideBalances);
    var msk = function (v) { return hide ? '••••••' : v; };
    var biggest = expTx.slice().sort(function (a, b) { return b.a - a.a; })[0];
    var savRate = I2 > 0 ? Math.round(((I2 - E2) / I2) * 100) : null;
    var projText = '';
    if (ui.mode === 'm' && r[1] >= today && r[0] <= today) {
      var totalMonthDays = D.daysBetweenInclusive(r[0], r[1]);
      projText = 'Est. month end: ' + msk(ST.formatMoney(dailyAvg * totalMonthDays, state.set));
    }

    var kpi = function (labelText, valText, cls, subText) {
      return '<div class="card"><div class="k">' + ST.esc(labelText) + '</div><div class="v kpi-v ' + (cls || '') + '">' + ST.esc(valText) + '</div>' +
        (subText ? '<div class="k">' + ST.esc(subText) + '</div>' : '') + '</div>';
    };

    html += '<div class="grid-2" style="margin-top:10px">' +
      kpi('Daily average spend', msk(ST.formatMoney(dailyAvg, state.set)), 'sp', projText || (elapsedDays + ' day' + (elapsedDays === 1 ? '' : 's') + ' tracked')) +
      kpi('Biggest expense', biggest ? msk(ST.formatMoney(biggest.a, state.set)) : '–', 'sp', biggest ? (biggest.c + (biggest.n ? ' · ' + biggest.n : '')) : '') +
      kpi('Spending vs previous', pctStr(chE), chE > 0 ? 'sp' : 'in', pE > 0 ? ('Prev: ' + msk(ST.formatMoney(pE, state.set))) : '') +
      kpi('Income vs previous', pctStr(chI), chI >= 0 ? 'in' : 'sp', pI > 0 ? ('Prev: ' + msk(ST.formatMoney(pI, state.set))) : '') +
      kpi('Savings rate', savRate !== null ? savRate + '%' : '–', savRate >= 20 ? 'in' : savRate < 0 ? 'sp' : '', savRate !== null ? (savRate >= 20 ? 'Healthy buffer' : savRate >= 0 ? 'Tight margin' : 'Deficit') : 'No income recorded') +
      kpi('Transactions', String(scoped.length), '', expTx.length + ' exp · ' + incTx.length + ' inc') +
      '</div>';

    var buckets = buildBuckets(state, r, ui.mode, ui.anchor, ui.insAccount);
    var balStartDate = ui.mode === 'd'
      ? D.addDays(ui.anchor, -6)
      : ((ui.mode === 'all' || ui.mode === 'c') && buckets.length && /^\d{4}-\d{2}$/.test(buckets[0].key)
        ? (buckets[0].key + '-01')
        : (ui.mode === 'all' ? '0000-01-01' : r[0]));
    var startBal = state.set.carry
      ? ST.carryBalanceBefore(state, balStartDate, ui.insAccount)
      : 0;
    var run = startBal;
    var balPoints = buckets.map(function (b) {
      run += b.i - b.e;
      return { label: b.label, full: b.full, v: run };
    });
    var avgSpendBucket = buckets.length ? ST.sumAmounts(buckets.map(function (b) { return { a: b.e }; })) / buckets.length : 0;

    html += '<div class="card" style="margin-top:10px">' +
      '<div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>Cash flow (Income vs Expense)</span><span><span class="lg"><i style="background:var(--in)"></i>Income</span><span class="lg"><i style="background:var(--sp)"></i>Spent</span></span></div>' +
      CH.renderGroupedBars(buckets, 'cashflow', avgSpendBucket, ui.chartFocus, state.set) +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>Running balance' + (state.set.carry ? ' (with carry over)' : '') + '</span></div>' +
      CH.renderBalanceLine(balPoints, 'balance', ui.chartFocus, state.set) +
      '</div>';

    if (expTx.length) {
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--sp)"></i>Expenses by category</span></div>' +
        CH.renderCategoryDonut(expTx, E2, 'e', state.cats.e, state.set) + '</div>';
    }

    if (incTx.length) {
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--in)"></i>Income by category</span></div>' +
        CH.renderCategoryDonut(incTx, I2, 'i', state.cats.i, state.set) + '</div>';
    }

    if (expTx.length) {
      var wdSum = [0, 0, 0, 0, 0, 0, 0];
      var wdDays = [{}, {}, {}, {}, {}, {}, {}];
      expTx.forEach(function (t) {
        var idx = D.weekdayMon0(t.d);
        wdSum[idx] += t.a;
        wdDays[idx][t.d] = 1;
      });
      var wdFull = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      var wdItems = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (ch, idx) {
        var activeDays = Object.keys(wdDays[idx]).length;
        return { label: ch, full: wdFull[idx], v: wdSum[idx], extra: activeDays ? ('Avg ' + msk(ST.formatMoney(wdSum[idx] / activeDays, state.set)) + '/day across ' + activeDays + 'd') : 'No spending' };
      });
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--sp)"></i>Spending by weekday</span></div>' +
        CH.renderSingleBars(wdItems, 'weekday', 'var(--sp)', ui.chartFocus, state.set) + '</div>';

      var noteTotals = {};
      var noteCounts = {};
      expTx.forEach(function (t) {
        var key = (t.n || '').trim().toLowerCase();
        if (!key) return;
        noteTotals[key] = (noteTotals[key] || 0) + t.a;
        noteCounts[key] = (noteCounts[key] || 0) + 1;
      });
      var topNotes = Object.keys(noteTotals).sort(function (a, b) { return noteTotals[b] - noteTotals[a]; }).slice(0, 5);
      if (topNotes.length) {
        html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>Frequent items &amp; merchants</span></div>' +
          topNotes.map(function (nk) {
            return '<div class="leg"><span class="leg-name" style="text-transform:capitalize">' + ST.esc(nk) + ' <small class="k">(' + noteCounts[nk] + 'x)</small></span><b class="sp">' + msk('−' + ST.formatMoney(noteTotals[nk], state.set)) + '</b></div>';
          }).join('') + '</div>';
      }

      if (!ui.insAccount) {
        var accTotals = {};
        expTx.forEach(function (t) { accTotals[t.ac] = (accTotals[t.ac] || 0) + t.a; });
        var accKeys = Object.keys(accTotals).sort(function (a, b) { return accTotals[b] - accTotals[a]; });
        var topAcc = accTotals[accKeys[0]] || 1;
        html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--sp)"></i>Spending by account</span></div>' +
          accKeys.map(function (aid) {
            var a = H.accById(state, aid);
            var amt = accTotals[aid];
            return '<div style="margin:8px 0"><div class="leg" style="margin:0"><span class="leg-name" style="display:flex;align-items:center;gap:6px">' + IC.renderAccountIcon(a.type, 15) + ' ' + ST.esc(a.name) + '</span><b>' + msk(ST.formatMoney(amt, state.set)) + '</b></div>' +
              '<div class="bar" style="margin-top:4px"><i style="width:' + Math.round((amt / topAcc) * 100) + '%;background:var(--sp)"></i></div></div>';
          }).join('') + '</div>';
      }

      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--sp)"></i>Top expenses</span></div>' +
        expTx.slice().sort(function (a, b) { return b.a - a.a; }).slice(0, 5).map(function (t) {
          var meta = H.catMeta(state, 'e', t.c);
          return '<button type="button" class="leg-btn" data-action="edit-tx" data-id="' + ST.esc(t.id) + '"><div class="leg" style="margin:0">' +
            '<span class="leg-name" style="display:flex;align-items:center;gap:8px"><span style="color:' + ST.esc(meta[0]) + '">' + IC.renderCategoryIcon(meta[1], t.c, 16) + '</span><span>' + ST.esc(t.n || t.c) + '<br><small class="k">' + ST.esc(t.d) + ' · ' + ST.esc(H.accById(state, t.ac).name) + '</small></span></span>' +
            '<b class="sp">' + msk('−' + ST.formatMoney(t.a, state.set)) + '</b></div></button>';
        }).join('') + '</div>';
    }

    var cbKeys = Object.keys(state.cb || {});
    if (cbKeys.length) {
      var mAnchor = ui.mode === 'all' || ui.mode === 'c' ? today : ui.anchor;
      var mr = D.rangeFor('m', mAnchor, state.set.weekStart);
      var mExp = state.tx.filter(function (t) { return t.t === 'e' && t.d >= mr[0] && t.d <= mr[1]; });
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>Category budgets · ' + ST.esc(D.formatPeriodLabel('m', mAnchor, null, state.set.locale)) + '</span></div>' +
        cbKeys.map(function (c) {
          var limit = state.cb[c];
          var spent = ST.sumAmounts(mExp.filter(function (t) { return t.c === c; }));
          var rawPct = limit > 0 ? Math.round((spent / limit) * 100) : 100;
          var fillPct = Math.min(100, rawPct);
          var meta = H.catMeta(state, 'e', c);
          var barCol = spent > limit ? 'var(--sp)' : rawPct >= 85 ? 'var(--warn)' : 'var(--acc)';
          return '<div style="margin:9px 0"><div class="leg" style="margin:0"><span class="leg-name" style="display:flex;align-items:center;gap:6px"><span style="color:' + ST.esc(meta[0]) + '">' + IC.renderCategoryIcon(meta[1], c, 15) + '</span> ' + ST.esc(c) + '</span>' +
            '<b class="' + (spent > limit ? 'sp' : '') + '">' + msk(ST.formatMoney(spent, state.set)) + ' / ' + msk(ST.formatMoney(limit, state.set)) + ' <small class="k">(' + rawPct + '%)</small></b></div>' +
            '<div class="bar" style="margin-top:4px"><i style="width:' + fillPct + '%;background:' + barCol + '"></i></div></div>';
        }).join('') + '</div>';
    }

    if (ui.mode !== 'y') {
      var yrAnchor = (ui.mode === 'all' || ui.mode === 'c') ? today : ui.anchor;
      var yrRange = D.rangeFor('y', yrAnchor, state.set.weekStart);
      var yrBuckets = buildBuckets(state, yrRange, 'y', yrAnchor, ui.insAccount);
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>' + D.parseYMD(yrAnchor).y + ' at a glance</span></div>' +
        CH.renderGroupedBars(yrBuckets, 'year', 0, ui.chartFocus, state.set) + '</div>';
    }

    return html;
  }

  S.VIEWS = S.VIEWS || {};
  S.VIEWS.insights = {
    buildBuckets: buildBuckets,
    renderInsights: renderInsights
  };
})(typeof window !== 'undefined' ? window : globalThis);
