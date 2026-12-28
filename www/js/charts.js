(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});

  function renderGroupedBars(buckets, chartId, avgLineVal, chartFocus, set) {
    var ST = S.STORE;
    var W = 340;
    var H = 164;
    var padL = 34;
    var padB = 22;
    var padT = 12;
    var plotW = W - padL - 6;
    var plotH = H - padT - padB;

    var maxV = 1;
    buckets.forEach(function (b) { maxV = Math.max(maxV, b.e, b.i); });
    if (avgLineVal > 0) maxV = Math.max(maxV, avgLineVal);

    var hide = Boolean(set && set.hideBalances);
    var msk = function (v) { return hide ? '••••••' : v; };
    var svg = '';
    [0, 0.5, 1].forEach(function (frac) {
      var y = padT + plotH * (1 - frac);
      svg += '<line x1="' + padL + '" x2="' + (W - 4) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--line)" stroke-dasharray="' + (frac === 0 ? '' : '3 3') + '"/>';
      svg += '<text x="' + (padL - 4) + '" y="' + (y + 3).toFixed(1) + '" font-size="9" text-anchor="end">' + (hide ? '•••' : ST.esc(ST.formatCompact(maxV * frac, set))) + '</text>';
    });

    if (avgLineVal > 0 && avgLineVal <= maxV) {
      var ay = padT + plotH * (1 - avgLineVal / maxV);
      svg += '<line x1="' + padL + '" x2="' + (W - 4) + '" y1="' + ay.toFixed(1) + '" y2="' + ay.toFixed(1) + '" stroke="var(--sp)" stroke-opacity="0.55" stroke-dasharray="4 3"/>';
    }

    var bw = plotW / Math.max(1, buckets.length);
    var selIdx = chartFocus[chartId];
    buckets.forEach(function (b, idx) {
      var x0 = padL + idx * bw;
      var hi = (b.i / maxV) * plotH;
      var he = (b.e / maxV) * plotH;
      var barW = Math.max(2, bw * 0.36);
      if (selIdx === idx) {
        svg += '<rect x="' + x0.toFixed(1) + '" y="' + padT + '" width="' + bw.toFixed(1) + '" height="' + plotH + '" fill="var(--acc)" fill-opacity="0.12" rx="3"/>';
      }
      svg += '<rect x="' + (x0 + bw * 0.1).toFixed(1) + '" y="' + (padT + plotH - hi).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(hi, b.i > 0 ? 2 : 0).toFixed(1) + '" rx="2" fill="var(--in)"/>';
      svg += '<rect x="' + (x0 + bw * 0.14 + barW).toFixed(1) + '" y="' + (padT + plotH - he).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(he, b.e > 0 ? 2 : 0).toFixed(1) + '" rx="2" fill="var(--sp)"/>';
      if (buckets.length <= 14 || idx % 5 === 0 || idx === buckets.length - 1) {
        svg += '<text x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 5) + '" font-size="9" text-anchor="middle">' + ST.esc(b.label) + '</text>';
      }
      svg += '<rect class="hit" x="' + x0.toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" fill="transparent" data-action="chart-hit" data-chart="' + chartId + '" data-idx="' + idx + '"/>';
    });

    var tip = '';
    if (selIdx != null && buckets[selIdx]) {
      var sb = buckets[selIdx];
      var net = sb.i - sb.e;
      tip = '<div class="chart-tip"><b>' + ST.esc(sb.full) + '</b><span><span class="in">' + msk('+' + ST.formatMoney(sb.i, set)) + '</span> · <span class="sp">' + msk('−' + ST.formatMoney(sb.e, set)) + '</span> · Net <b>' + msk(ST.formatSigned(net, set)) + '</b></span></div>';
    } else {
      tip = '<div class="k" style="margin-top:4px">Tap any bar to inspect exact figures.</div>';
    }

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Income and expense bar chart">' + svg + '</svg>' + tip;
  }

  function renderSingleBars(items, chartId, colorVar, chartFocus, set) {
    var ST = S.STORE;
    var W = 340;
    var H = 152;
    var padL = 34;
    var padB = 22;
    var padT = 12;
    var plotW = W - padL - 6;
    var plotH = H - padT - padB;
    var maxV = Math.max.apply(null, items.map(function (x) { return x.v; }).concat([1]));

    var hide = Boolean(set && set.hideBalances);
    var msk = function (v) { return hide ? '••••••' : v; };
    var svg = '';
    [0, 0.5, 1].forEach(function (frac) {
      var y = padT + plotH * (1 - frac);
      svg += '<line x1="' + padL + '" x2="' + (W - 4) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--line)" stroke-dasharray="' + (frac === 0 ? '' : '3 3') + '"/>';
      svg += '<text x="' + (padL - 4) + '" y="' + (y + 3).toFixed(1) + '" font-size="9" text-anchor="end">' + (hide ? '•••' : ST.esc(ST.formatCompact(maxV * frac, set))) + '</text>';
    });

    var bw = plotW / Math.max(1, items.length);
    var selIdx = chartFocus[chartId];
    items.forEach(function (it, idx) {
      var x0 = padL + idx * bw;
      var h = (it.v / maxV) * plotH;
      var w = bw * 0.58;
      var isMax = it.v === maxV && maxV > 0;
      svg += '<rect x="' + (x0 + (bw - w) / 2).toFixed(1) + '" y="' + (padT + plotH - h).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(h, it.v > 0 ? 2 : 0).toFixed(1) + '" rx="4" fill="' + colorVar + '" fill-opacity="' + (selIdx === idx || isMax ? '1' : '0.78') + '"/>';
      svg += '<text x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 5) + '" font-size="10" text-anchor="middle">' + ST.esc(it.label) + '</text>';
      svg += '<rect class="hit" x="' + x0.toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" fill="transparent" data-action="chart-hit" data-chart="' + chartId + '" data-idx="' + idx + '"/>';
    });

    var tip = selIdx != null && items[selIdx]
      ? '<div class="chart-tip"><b>' + ST.esc(items[selIdx].full) + '</b><span>Total: <b class="sp">' + msk(ST.formatMoney(items[selIdx].v, set)) + '</b>' + (items[selIdx].extra ? ' · ' + ST.esc(items[selIdx].extra) : '') + '</span></div>'
      : '<div class="k" style="margin-top:4px">Tap a bar to see exact totals & averages.</div>';

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Weekday spending chart">' + svg + '</svg>' + tip;
  }

  function smoothSvgPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    var d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i];
      var p1 = pts[i];
      var p2 = pts[i + 1];
      var p3 = pts[i + 2] || p2;
      var cp1x = p1[0] + (p2[0] - p0[0]) / 6;
      var cp1y = p1[1] + (p2[1] - p0[1]) / 6;
      var cp2x = p2[0] - (p3[0] - p1[0]) / 6;
      var cp2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + cp1x.toFixed(1) + ',' + cp1y.toFixed(1) + ' ' + cp2x.toFixed(1) + ',' + cp2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }

  function renderBalanceLine(points, chartId, chartFocus, set) {
    if (!points || !points.length) return '';
    var ST = S.STORE;
    var W = 340;
    var H = 148;
    var padL = 42;
    var padR = 10;
    var padT = 16;
    var padB = 22;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var vals = points.map(function (p) { return p.v; });
    var minV = Math.min.apply(null, vals.concat([0]));
    var maxV = Math.max.apply(null, vals.concat([0]));
    var span = (maxV - minV) || 1;
    var n = points.length;
    var yOf = function (v) { return padT + ((maxV - v) / span) * plotH; };
    var xOf = function (i) { return n > 1 ? padL + (i * plotW) / (n - 1) : padL + plotW / 2; };

    var zY = yOf(0).toFixed(1);
    var numPts = points.map(function (p, i) { return [xOf(i), yOf(p.v)]; });
    var linePath = smoothSvgPath(numPts);
    var areaPath = linePath + ' L' + xOf(n - 1).toFixed(1) + ',' + zY + ' L' + xOf(0).toFixed(1) + ',' + zY + ' Z';
    var svg = '';

    var hide = Boolean(set && set.hideBalances);
    [minV, (minV + maxV) / 2, maxV].forEach(function (v) {
      var y = yOf(v).toFixed(1);
      svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)" stroke-dasharray="3 3"/>';
      svg += '<text x="' + (padL - 4) + '" y="' + (+y + 3) + '" font-size="9" text-anchor="end">' + (hide ? '•••' : ST.esc((v < 0 ? '−' : '') + ST.formatCompact(v, set))) + '</text>';
    });

    svg += '<defs><linearGradient id="balFill_' + chartId + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--acc)" stop-opacity="0.26"/><stop offset="100%" stop-color="var(--acc)" stop-opacity="0.02"/></linearGradient></defs>';
    svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + zY + '" y2="' + zY + '" stroke="var(--mut)" stroke-opacity="0.35"/>';
    svg += '<path d="' + areaPath + '" fill="url(#balFill_' + chartId + ')"/>';
    svg += '<path d="' + linePath + '" fill="none" stroke="var(--acc)" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/>';

    var selIdx = chartFocus[chartId];
    var stepW = plotW / Math.max(1, n);
    points.forEach(function (p, i) {
      var cx = xOf(i);
      var cy = yOf(p.v);
      if (selIdx === i || i === n - 1 || i === 0) {
        svg += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (selIdx === i ? 4.5 : 3) + '" fill="var(--acc)"/>';
      }
      if (n <= 14 || i % 5 === 0 || i === n - 1) {
        svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 5) + '" font-size="9" text-anchor="middle">' + ST.esc(p.label) + '</text>';
      }
      svg += '<rect class="hit" x="' + (cx - stepW / 2).toFixed(1) + '" y="0" width="' + stepW.toFixed(1) + '" height="' + H + '" fill="transparent" data-action="chart-hit" data-chart="' + chartId + '" data-idx="' + i + '"/>';
    });

    var shown = selIdx != null && points[selIdx] ? points[selIdx] : points[n - 1];
    var tip = '<div class="chart-tip"><b>' + ST.esc(shown.full) + '</b><span>Balance: <b class="' + (!hide && shown.v < 0 ? 'sp' : 'in') + '">' + (hide ? '••••••' : ST.formatSigned(shown.v, set)) + '</b></span></div>';

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Running balance trend">' + svg + '</svg>' + tip;
  }

  function renderCategoryDonut(txList, total, type, catsMap, set) {
    var ST = S.STORE;
    var byCat = {};
    var cntCat = {};
    txList.forEach(function (t) {
      byCat[t.c] = (byCat[t.c] || 0) + t.a;
      cntCat[t.c] = (cntCat[t.c] || 0) + 1;
    });
    var hide = Boolean(set && set.hideBalances);
    var keys = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    var C = 2 * Math.PI * 40;
    var acc = 0;
    var arcs = '';
    var legend = '';

    keys.forEach(function (cat) {
      var val = byCat[cat];
      var len = total > 0 ? (val / total) * C : 0;
      var meta = catsMap[cat] || ['#6d7f7c', '•'];
      arcs += '<circle class="hit" cx="60" cy="60" r="40" fill="none" stroke="' + ST.esc(meta[0]) + '" stroke-width="18" stroke-dasharray="' + len.toFixed(2) + ' ' + Math.max(0, C - len).toFixed(2) + '" stroke-dashoffset="' + (-acc).toFixed(2) + '" transform="rotate(-90 60 60)" data-action="drill-cat" data-type="' + type + '" data-cat="' + ST.esc(cat) + '"/>';
      acc += len;
      var pct = total > 0 ? Math.round((val / total) * 100) : 0;
      legend += '<button type="button" class="leg-btn" data-action="drill-cat" data-type="' + type + '" data-cat="' + ST.esc(cat) + '">' +
        '<div class="leg" style="margin:0"><i style="background:' + ST.esc(meta[0]) + '"></i>' +
        '<span class="leg-name" style="display:flex;align-items:center;gap:6px"><span style="color:' + ST.esc(meta[0]) + '">' + S.ICONS.renderCategoryIcon(meta[1], cat, 14) + '</span><span>' + ST.esc(cat) + '</span> <small class="k">(' + cntCat[cat] + ')</small></span>' +
        '<b>' + pct + '%</b>' +
        '<span class="num" style="min-width:70px;text-align:right;color:var(--mut)">' + (hide ? '••••••' : ST.formatMoney(val, set)) + '</span>' +
        '</div></button>';
    });

    return '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">' +
      '<svg viewBox="0 0 120 120" width="132" height="132" role="img" aria-label="Category breakdown donut">' + arcs +
      '<text x="60" y="58" font-size="8.5" text-anchor="middle">Total</text>' +
      '<text x="60" y="70" font-size="10.5" text-anchor="middle" style="fill:var(--ink);font-family:var(--font-display);font-weight:800">' + (hide ? '••••' : ST.esc(ST.formatCompact(total, set))) + '</text>' +
      '</svg>' +
      '<div style="flex:1;min-width:190px">' + legend + '<div class="k" style="margin-top:4px">Tap a category to view its transactions.</div></div>' +
      '</div>';
  }

  S.CHARTS = {
    renderGroupedBars: renderGroupedBars,
    renderSingleBars: renderSingleBars,
    renderBalanceLine: renderBalanceLine,
    renderCategoryDonut: renderCategoryDonut
  };
})(typeof window !== 'undefined' ? window : globalThis);
