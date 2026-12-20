(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  var MONTHS_SHORT = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
  };

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function ymd(y, m, d) {
    return y + '-' + pad2(m) + '-' + pad2(d);
  }

  function parseYMD(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }

  function daysInMonth(y, m) {
    return new Date(y, m, 0).getDate();
  }

  function isValidYMD(s) {
    var p = parseYMD(s);
    if (!p || p.m < 1 || p.m > 12 || p.d < 1) return false;
    return p.d <= daysInMonth(p.y, p.m);
  }

  function localDateFromYMD(s) {
    var p = parseYMD(s);
    if (!p) return new Date();
    return new Date(p.y, p.m - 1, p.d);
  }

  function dateToYMD(dt) {
    return ymd(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
  }

  function todayStr() {
    return dateToYMD(new Date());
  }

  function nowTimeStr() {
    var now = new Date();
    return pad2(now.getHours()) + ':' + pad2(now.getMinutes());
  }

  function isValidTime(tm) {
    return /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(tm || ''));
  }

  function formatTime12(tm) {
    if (!isValidTime(tm)) return '';
    var parts = tm.split(':');
    var h = parseInt(parts[0], 10);
    var m = parts[1];
    var ampm = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12 || 12;
    return h12 + ':' + m + ' ' + ampm;
  }

  function parseTime12To24(hourStr, minStr, ampm) {
    var h = parseInt(hourStr, 10);
    var m = parseInt(minStr, 10);
    if (isNaN(h) || isNaN(m) || m < 0 || m > 59) return '';
    var ap = String(ampm || '').toUpperCase();
    if (ap === 'PM' && h < 12) h += 12;
    else if (ap === 'AM' && h === 12) h = 0;
    if (h < 0 || h > 23) return '';
    return pad2(h) + ':' + pad2(m);
  }

  function addDays(s, n) {
    var p = parseYMD(s);
    if (!p) return s;
    return dateToYMD(new Date(p.y, p.m - 1, p.d + n));
  }

  function addMonths(s, n, preferredDay) {
    var p = parseYMD(s);
    if (!p) return s;
    var totalM = p.y * 12 + (p.m - 1) + n;
    var ty = Math.floor(totalM / 12);
    var tm = ((totalM % 12) + 12) % 12 + 1;
    var day = preferredDay || p.d;
    return ymd(ty, tm, Math.min(day, daysInMonth(ty, tm)));
  }

  function addYears(s, n) {
    var p = parseYMD(s);
    if (!p) return s;
    var ty = p.y + n;
    return ymd(ty, p.m, Math.min(p.d, daysInMonth(ty, p.m)));
  }

  function weekdaySun0(s) {
    return localDateFromYMD(s).getDay();
  }

  function weekdayMon0(s) {
    return (weekdaySun0(s) + 6) % 7;
  }

  function rangeFor(mode, anchor, weekStart, customRange) {
    var p = parseYMD(anchor) || parseYMD(todayStr());
    var safeAnchor = ymd(p.y, p.m, p.d);
    if (mode === 'd') return [safeAnchor, safeAnchor];
    if (mode === 'w') {
      var ws = weekStart === 0 ? 0 : 1;
      var dow = ws === 1 ? weekdayMon0(safeAnchor) : weekdaySun0(safeAnchor);
      var start = addDays(safeAnchor, -dow);
      return [start, addDays(start, 6)];
    }
    if (mode === 'm') return [ymd(p.y, p.m, 1), ymd(p.y, p.m, daysInMonth(p.y, p.m))];
    if (mode === 'y') return [ymd(p.y, 1, 1), ymd(p.y, 12, 31)];
    if (mode === 'c' && customRange && isValidYMD(customRange[0]) && isValidYMD(customRange[1])) {
      return customRange[0] <= customRange[1]
        ? [customRange[0], customRange[1]]
        : [customRange[1], customRange[0]];
    }
    return ['0000-01-01', '9999-12-31'];
  }

  function shiftAnchor(mode, anchor, n) {
    var p = parseYMD(anchor) || parseYMD(todayStr());
    var safeAnchor = ymd(p.y, p.m, p.d);
    if (mode === 'd') return addDays(safeAnchor, n);
    if (mode === 'w') return addDays(safeAnchor, n * 7);
    if (mode === 'm') return addMonths(ymd(p.y, p.m, 1), n, 1);
    if (mode === 'y') return ymd(p.y + n, 1, 1);
    return safeAnchor;
  }

  function formatPeriodLabel(mode, anchor, r, locale) {
    var loc = locale || 'en-IN';
    if (mode === 'all') return 'All time';
    if (mode === 'c') {
      return localDateFromYMD(r[0]).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: '2-digit' }) +
        ' – ' +
        localDateFromYMD(r[1]).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: '2-digit' });
    }
    var d = localDateFromYMD(anchor);
    if (mode === 'd') {
      return d.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    }
    if (mode === 'w') {
      return localDateFromYMD(r[0]).toLocaleDateString(loc, { day: 'numeric', month: 'short' }) +
        ' – ' +
        localDateFromYMD(r[1]).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
    }
    if (mode === 'm') return d.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
    return String(d.getFullYear());
  }

  function formatShortDate(s, locale, includeYear) {
    var d = localDateFromYMD(s);
    var opts = { day: 'numeric', month: 'short' };
    if (includeYear) opts.year = 'numeric';
    return d.toLocaleDateString(locale || 'en-IN', opts);
  }

  function daysBetweenInclusive(a, b) {
    var pa = parseYMD(a);
    var pb = parseYMD(b);
    if (!pa || !pb) return 1;
    var da = Date.UTC(pa.y, pa.m - 1, pa.d);
    var db = Date.UTC(pb.y, pb.m - 1, pb.d);
    return Math.max(1, Math.round((db - da) / 864e5) + 1);
  }

  S.DATES = {
    MONTHS_SHORT: MONTHS_SHORT,
    pad2: pad2,
    ymd: ymd,
    parseYMD: parseYMD,
    daysInMonth: daysInMonth,
    isValidYMD: isValidYMD,
    localDateFromYMD: localDateFromYMD,
    dateToYMD: dateToYMD,
    todayStr: todayStr,
    nowTimeStr: nowTimeStr,
    isValidTime: isValidTime,
    formatTime12: formatTime12,
    parseTime12To24: parseTime12To24,
    addDays: addDays,
    addMonths: addMonths,
    addYears: addYears,
    weekdaySun0: weekdaySun0,
    weekdayMon0: weekdayMon0,
    rangeFor: rangeFor,
    shiftAnchor: shiftAnchor,
    formatPeriodLabel: formatPeriodLabel,
    formatShortDate: formatShortDate,
    daysBetweenInclusive: daysBetweenInclusive
  };
})(typeof window !== 'undefined' ? window : globalThis);
