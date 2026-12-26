(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});
  var C = S.CONSTANTS;
  var D = S.DATES;

  function detectDelimiter(text) {
    var firstLine = (String(text || '').split(/\r?\n/)[0]) || '';
    var tabs = (firstLine.match(/\t/g) || []).length;
    var semis = (firstLine.match(/;/g) || []).length;
    var commas = (firstLine.match(/,/g) || []).length;
    if (tabs >= commas && tabs >= semis && tabs > 0) return '\t';
    if (semis > commas && semis > 0) return ';';
    return ',';
  }

  function parseCSVRows(text, delimiter) {
    var sep = delimiter || detectDelimiter(text);
    var rows = [];
    var row = [];
    var cell = '';
    var inQuotes = false;
    var clean = String(text || '').replace(/^\uFEFF/, '');

    for (var i = 0; i < clean.length; i++) {
      var ch = clean[i];
      if (inQuotes) {
        if (ch === '"' && clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === sep) {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && clean[i + 1] === '\n') i++;
        row.push(cell);
        if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
    row.push(cell);
    if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row);
    return rows;
  }

  function normalizeImportDateTime(raw, preferDMY) {
    var s = String(raw || '').trim();
    if (!s) return { d: null, tm: '' };

    // Format 1: MyMoney "Jan 30, 2026 3:19 PM" or "Jan 30, 2026"
    var named = /^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?)?$/i.exec(s);
    if (named) {
      var mon = D.MONTHS_SHORT[named[1].slice(0, 3).toLowerCase()];
      var day = +named[2];
      var yr = +named[3];
      if (mon) {
        var dStr = D.ymd(yr, mon, day);
        var tmStr = '';
        if (named[4] && named[5]) {
          tmStr = named[6]
            ? D.parseTime12To24(named[4], named[5], named[6])
            : (D.isValidTime(D.pad2(+named[4]) + ':' + named[5]) ? D.pad2(+named[4]) + ':' + named[5] : '');
        }
        return { d: D.isValidYMD(dStr) ? dStr : null, tm: tmStr };
      }
    }

    // Format 2: ISO or slash dates, optionally followed by time
    var parts = s.split(/[T\s]+/);
    var datePart = parts[0];
    var tm = '';
    if (parts[1]) {
      var tmMatch = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(parts[1]);
      if (tmMatch) {
        var candTm = parts[2]
          ? D.parseTime12To24(tmMatch[1], tmMatch[2], parts[2])
          : D.pad2(+tmMatch[1]) + ':' + tmMatch[2];
        if (D.isValidTime(candTm)) tm = candTm;
      }
    }

    var iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(datePart);
    if (iso) {
      var candIso = D.ymd(+iso[1], +iso[2], +iso[3]);
      return { d: D.isValidYMD(candIso) ? candIso : null, tm: tm };
    }

    var slash = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(datePart);
    if (slash) {
      var a = +slash[1];
      var b = +slash[2];
      var y = +slash[3];
      if (y < 100) y += 2000;
      var dd, mm;
      if (a > 12) { dd = a; mm = b; }
      else if (b > 12) { mm = a; dd = b; }
      else if (preferDMY !== false) { dd = a; mm = b; }
      else { mm = a; dd = b; }
      var cand = D.ymd(y, mm, dd);
      return { d: D.isValidYMD(cand) ? cand : null, tm: tm };
    }

    return { d: null, tm: '' };
  }

  function normalizeImportDate(raw, preferDMY) {
    return normalizeImportDateTime(raw, preferDMY).d;
  }

  function parseTransactionsCSV(text) {
    var rows = parseCSVRows(text);
    if (rows.length < 2) {
      return { ok: false, error: 'Need a header row plus at least one transaction row.' };
    }

    var headers = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    function findCol(names) {
      for (var i = 0; i < names.length; i++) {
        for (var j = 0; j < headers.length; j++) {
          if (headers[j] === names[i] || headers[j].indexOf(names[i]) === 0) return j;
        }
      }
      return -1;
    }

    var iDate = findCol(['date', 'period', 'time']);
    var iTime = -1;
    for (var ti = 0; ti < headers.length; ti++) {
      if (ti !== iDate && (headers[ti] === 'time' || headers[ti] === 'clock' || headers[ti] === 'tm')) {
        iTime = ti;
        break;
      }
    }
    var iType = findCol(['income/expense', 'type']);
    var iCat = findCol(['category', 'cat']);
    var iSub = findCol(['subcategory', 'sub']);
    var iNote = findCol(['notes', 'note', 'description', 'memo', 'title']);
    var iAmt = findCol(['amount', 'inr', 'usd', 'eur', 'gbp', 'value']);
    var iAcc = findCol(['account', 'wallet', 'from']);
    var iTo = findCol(['to_account', 'to account', 'to']);

    if (iAmt === -1) {
      for (var c = 0; c < headers.length; c++) {
        if (c !== iDate && /^\s*[₹$€£]?\s*-?\d/.test(rows[1][c] || '')) {
          iAmt = c;
          break;
        }
      }
    }
    if (iDate === -1 || iAmt === -1) {
      return {
        ok: false,
        error: 'Could not detect Date/Time and Amount columns. Expected Monitry CSV or MyMoney export headers.'
      };
    }

    var isMyMoney = headers[iDate] === 'time' && iType > -1 && headers[iType] === 'type' && iAcc > -1;

    var dmyHits = 0;
    var mdyHits = 0;
    for (var r = 1; r < rows.length; r++) {
      var m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(String(rows[r][iDate] || '').trim());
      if (m) {
        if (+m[1] > 12) dmyHits++;
        if (+m[2] > 12) mdyHits++;
      }
    }
    var preferDMY = mdyHits > dmyHits ? false : true;

    var parsed = [];
    var transferIns = [];
    var skipped = 0;

    for (var idx = 1; idx < rows.length; idx++) {
      var cols = rows[idx];
      if (!cols || !cols.length) continue;
      var dt = normalizeImportDateTime(cols[iDate], preferDMY);
      var explicitTm = iTime > -1 && D.isValidTime(String(cols[iTime] || '').trim()) ? String(cols[iTime]).trim() : '';
      var d = dt.d;
      var tm = explicitTm || dt.tm || '';

      var amtRaw = String(cols[iAmt] || '').replace(/[₹$€£¥,\s]/g, '');
      var amt = Math.abs(parseFloat(amtRaw));
      if (!d || !(amt > 0) || !isFinite(amt)) {
        skipped++;
        continue;
      }

      var rawType = iType > -1 ? String(cols[iType] || '').trim().toLowerCase() : '';
      var cat = iCat > -1 ? String(cols[iCat] || '').trim() : '';
      var sub = iSub > -1 ? String(cols[iSub] || '').trim() : '';
      var note = iNote > -1 ? String(cols[iNote] || '').replace(/\s+/g, ' ').trim() : '';
      var accName = iAcc > -1 ? String(cols[iAcc] || '').trim() : 'Cash';
      var toName = iTo > -1 ? String(cols[iTo] || '').trim() : '';

      if (cat === '-' || cat === '–') cat = '';
      if (sub && sub !== cat) note = note ? (sub + ' · ' + note) : sub;

      if (rawType === 'transfer-in') {
        transferIns.push({ d: d, a: amt, acc: accName, note: note, cat: cat, used: false });
        continue;
      }

      var t = 'e';
      if (rawType.indexOf('income') > -1 || rawType === 'i' || rawType.indexOf('(+)') > -1) t = 'i';
      else if (rawType.indexOf('transfer') > -1 || rawType === 't' || rawType.indexOf('(*)') > -1) t = 't';

      // Handle MyMoney "From->To" account syntax in Transfers (e.g. "SBI->Savings")
      if (t === 't' && !toName && accName.indexOf('->') > -1) {
        var arrowParts = accName.split('->');
        accName = (arrowParts[0] || '').trim() || 'Cash';
        toName = (arrowParts[1] || '').trim();
      }

      parsed.push({
        d: d,
        tm: tm,
        t: t,
        a: Math.round(amt * 100) / 100,
        c: t === 't' ? 'Transfer' : (cat || 'Other'),
        n: note,
        accName: accName || 'Cash',
        toName: t === 't' ? toName : '',
        rawCat: cat
      });
    }

    // Match Realbyte Money Manager Transfer-Out rows with corresponding Transfer-In rows
    parsed.forEach(function (item) {
      if (item.t === 't' && !item.toName) {
        var match = transferIns.filter(function (ti) {
          return !ti.used && ti.d === item.d && Math.abs(ti.a - item.a) < 0.01 && ti.acc !== item.accName;
        })[0];
        if (match) {
          match.used = true;
          item.toName = match.acc;
          if (!item.n && match.note) item.n = match.note;
        } else if (item.rawCat && item.rawCat !== item.accName && !/^transfer/i.test(item.rawCat)) {
          item.toName = item.rawCat;
        }
      }
    });

    var detectedFmt = isMyMoney
      ? 'MyMoney CSV'
      : (iType > -1 && headers[iType].indexOf('income/expense') > -1 ? 'Money Manager CSV' : 'Monitry CSV');

    return { ok: true, format: detectedFmt, items: parsed, skipped: skipped };
  }

  function guessAccountType(name) {
    var clean = String(name || '').toLowerCase();
    if (/card|visa|master|amex|rupay/.test(clean)) return 'credit';
    if (/saving/.test(clean)) return 'savings';
    if (/upi|wallet|paytm|gpay|phonepe/.test(clean)) return 'wallet';
    if (/cash/.test(clean)) return 'cash';
    return 'bank';
  }

  function styleForCategory(name, idx) {
    var key = String(name || '').trim().toLowerCase();
    if (C.IMPORT_CATEGORY_STYLE[key]) return C.IMPORT_CATEGORY_STYLE[key].slice();
    return [C.PRESET_COLORS[idx % C.PRESET_COLORS.length], 'tag'];
  }

  function applyImportedItems(state, items, opts) {
    var options = opts || {};
    var replaceMode = options.mode === 'replace';
    var dedupe = options.dedupe !== false;

    if (replaceMode) {
      state.tx = [];
      state.rec = [];
      state.gen = {};
      state.acc = [];
    }

    var existingAcc = {};
    state.acc.forEach(function (a) { existingAcc[a.name.toLowerCase()] = a; });

    function ensureAccount(name) {
      var clean = String(name || 'Cash').trim() || 'Cash';
      var key = clean.toLowerCase();
      if (existingAcc[key]) return existingAcc[key].id;
      var acc = {
        id: 'a' + Date.now() + '_' + state.acc.length,
        name: clean,
        type: guessAccountType(clean),
        open: 0,
        limit: 0,
        billDay: 0,
        dueDay: 0
      };
      state.acc.push(acc);
      existingAcc[key] = acc;
      return acc.id;
    }

    var accNameById = {};
    state.acc.forEach(function (a) { accNameById[a.id] = a.name.toLowerCase(); });
    var seen = {};
    if (dedupe && !replaceMode) {
      state.tx.forEach(function (t) {
        var fp = [t.d, t.t, t.a, t.c.toLowerCase(), accNameById[t.ac] || '', t.to ? (accNameById[t.to] || '') : '', (t.n || '').toLowerCase()].join('|');
        seen[fp] = 1;
      });
    }

    var added = 0;
    var duplicates = 0;
    var newCats = 0;
    var beforeAccCount = state.acc.length;
    var stamp = Date.now();

    items.forEach(function (it, idx) {
      var acId = ensureAccount(it.accName);
      var toId;
      if (it.t === 't') {
        toId = ensureAccount(it.toName || (state.acc.filter(function (a) { return a.id !== acId; })[0] || state.acc[0]).name);
        if (toId === acId) {
          var other = state.acc.filter(function (a) { return a.id !== acId; })[0];
          if (other) toId = other.id;
        }
      } else {
        var catMap = it.t === 'i' ? state.cats.i : state.cats.e;
        if (!catMap[it.c]) {
          catMap[it.c] = styleForCategory(it.c, Object.keys(catMap).length);
          newCats++;
        }
      }

      var resolvedToName = it.t === 't' ? ((state.acc.filter(function (a) { return a.id === toId; })[0] || {}).name || it.toName || '') : '';
      var fp = [it.d, it.t, it.a, it.c.toLowerCase(), (it.accName || '').toLowerCase(), resolvedToName.toLowerCase(), (it.n || '').toLowerCase()].join('|');
      if (dedupe && !replaceMode && seen[fp]) {
        duplicates++;
        return;
      }
      seen[fp] = 1;

      state.tx.push({
        id: 'imp_' + stamp + '_' + idx,
        t: it.t,
        a: it.a,
        c: it.c,
        n: it.n,
        d: it.d,
        tm: it.tm || '',
        ac: acId,
        to: it.t === 't' ? toId : undefined
      });
      added++;
    });

    if (!state.acc.length) {
      state.acc = S.STORE.defaultAccounts();
    }

    return {
      added: added,
      duplicates: duplicates,
      newAccounts: state.acc.length - beforeAccCount,
      newCats: newCats
    };
  }

  function exportCSV(state) {
    var accMap = {};
    state.acc.forEach(function (a) { accMap[a.id] = a.name; });
    var lines = ['date,time,type,category,note,amount,account,to_account'];
    state.tx.slice().sort(S.STORE.sortTxDesc).forEach(function (t) {
      var typeName = ({ e: 'expense', i: 'income', t: 'transfer' })[t.t] || 'expense';
      var qNote = '"' + String(t.n || '').replace(/"/g, '""') + '"';
      var qCat = '"' + String(t.c || '').replace(/"/g, '""') + '"';
      var qAcc = '"' + String(accMap[t.ac] || '').replace(/"/g, '""') + '"';
      var qTo = t.t === 't' ? ('"' + String(accMap[t.to] || '').replace(/"/g, '""') + '"') : '';
      lines.push([t.d, t.tm || '', typeName, qCat, qNote, t.a, qAcc, qTo].join(','));
    });
    return lines.join('\n');
  }

  S.CSV = {
    detectDelimiter: detectDelimiter,
    parseCSVRows: parseCSVRows,
    normalizeImportDateTime: normalizeImportDateTime,
    normalizeImportDate: normalizeImportDate,
    parseTransactionsCSV: parseTransactionsCSV,
    applyImportedItems: applyImportedItems,
    exportCSV: exportCSV
  };
})(typeof window !== 'undefined' ? window : globalThis);
