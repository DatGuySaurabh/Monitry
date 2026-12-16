(function (globalScope) {
  'use strict';

  var STORAGE_KEY = 'spendly';
  var THEME_KEY = 'spendly-theme';
  var UNLOCK_SESSION_KEY = 'spendly-unlocked';

  var DEFAULT_CAT_E = {
    Food: ['#e07a3f', '🍽️'],
    Transport: ['#3a5ba0', '🚌'],
    Shopping: ['#b5446e', '🛍️'],
    Bills: ['#6c5b7b', '🧾'],
    Health: ['#2a9d8f', '💊'],
    Fun: ['#d99b26', '🎬'],
    Travel: ['#4c9f70', '✈️'],
    Other: ['#6d7f7c', '📦']
  };

  var DEFAULT_CAT_I = {
    Salary: ['#14755d', '💼'],
    Freelance: ['#2a9d8f', '💻'],
    Bonus: ['#3a7bd5', '🎁'],
    Other: ['#4c9f70', '💰']
  };

  var NOTE_SUGGESTIONS = {
    Food: ['Lunch', 'Dinner', 'Coffee', 'Groceries', 'Snacks'],
    Transport: ['Metro card', 'Auto fare', 'Cab', 'Fuel', 'Parking'],
    Shopping: ['Amazon order', 'Clothes', 'Home items', 'Accessories'],
    Bills: ['Electricity', 'Wi-Fi', 'Mobile recharge', 'Water bill'],
    Health: ['Pharmacy', 'Doctor visit', 'Gym', 'Lab test'],
    Fun: ['Movie', 'Streaming', 'Dining out', 'Games'],
    Travel: ['Train ticket', 'Flight', 'Hotel', 'Cab to airport'],
    Other: ['Gift', 'Stationery', 'Misc'],
    Salary: ['Monthly salary', 'Stipend'],
    Freelance: ['Client project', 'Consulting'],
    Bonus: ['Performance bonus', 'Cashback', 'Refund']
  };

  var ACCOUNT_TYPES = {
    cash: { icon: '💵', label: 'Cash' },
    bank: { icon: '🏦', label: 'Current account' },
    savings: { icon: '🐖', label: 'Savings' },
    credit: { icon: '💳', label: 'Credit card' },
    wallet: { icon: '📱', label: 'UPI / Wallet' }
  };

  var PRESET_EMOJIS = ['🍽️', '🚌', '🛍️', '🧾', '💊', '🎬', '✈️', '📦', '☕', '🛒', '🏠', '📚', '🎮', '💼', '💰', '🎁', '🔧', '🐾'];
  var PRESET_COLORS = ['#e07a3f', '#3a5ba0', '#b5446e', '#6c5b7b', '#2a9d8f', '#d99b26', '#4c9f70', '#be2646', '#2563eb', '#6d7f7c'];

  /* ---------------- Pure Calendar Date Utilities ---------------- */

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

  function isValidYMD(s) {
    var p = parseYMD(s);
    if (!p || p.m < 1 || p.m > 12 || p.d < 1) return false;
    return p.d <= daysInMonth(p.y, p.m);
  }

  function daysInMonth(y, m) {
    return new Date(y, m, 0).getDate();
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
    var tm = (totalM % 12 + 12) % 12 + 1;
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
    if (mode === 'd') return [ymd(p.y, p.m, p.d), ymd(p.y, p.m, p.d)];
    if (mode === 'w') {
      var ws = weekStart === 0 ? 0 : 1;
      var dow = ws === 1 ? weekdayMon0(anchor) : weekdaySun0(anchor);
      var start = addDays(anchor, -dow);
      return [start, addDays(start, 6)];
    }
    if (mode === 'm') {
      return [ymd(p.y, p.m, 1), ymd(p.y, p.m, daysInMonth(p.y, p.m))];
    }
    if (mode === 'y') {
      return [ymd(p.y, 1, 1), ymd(p.y, 12, 31)];
    }
    if (mode === 'c' && customRange && isValidYMD(customRange[0]) && isValidYMD(customRange[1])) {
      return customRange[0] <= customRange[1]
        ? [customRange[0], customRange[1]]
        : [customRange[1], customRange[0]];
    }
    return ['0000-01-01', '9999-12-31'];
  }

  function shiftAnchor(mode, anchor, n) {
    if (mode === 'd') return addDays(anchor, n);
    if (mode === 'w') return addDays(anchor, n * 7);
    if (mode === 'm') {
      var p = parseYMD(anchor);
      var first = ymd(p.y, p.m, 1);
      return addMonths(first, n, 1);
    }
    if (mode === 'y') {
      var py = parseYMD(anchor);
      return ymd(py.y + n, 1, 1);
    }
    return anchor;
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
    if (mode === 'm') {
      return d.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
    }
    return String(d.getFullYear());
  }

  function daysBetweenInclusive(a, b) {
    var pa = parseYMD(a);
    var pb = parseYMD(b);
    if (!pa || !pb) return 1;
    var da = Date.UTC(pa.y, pa.m - 1, pa.d);
    var db = Date.UTC(pb.y, pb.m - 1, pb.d);
    return Math.max(1, Math.round((db - da) / 864e5) + 1);
  }

  /* ---------------- Safe Expression Parser & Formatting ---------------- */

  function evalAmountExpr(raw) {
    var s = String(raw == null ? '' : raw).replace(/[,\s₹$€£¥]/g, '');
    if (!s) return NaN;
    if (/^\d+(\.\d+)?$/.test(s)) return parseFloat(s);
    if (!/^[0-9+\-*/().]+$/.test(s)) return NaN;

    var tokens = [];
    var i = 0;
    while (i < s.length) {
      var ch = s[i];
      if ((ch >= '0' && ch <= '9') || ch === '.') {
        var j = i;
        var dots = 0;
        while (j < s.length && ((s[j] >= '0' && s[j] <= '9') || s[j] === '.')) {
          if (s[j] === '.') dots++;
          if (dots > 1) return NaN;
          j++;
        }
        var num = parseFloat(s.slice(i, j));
        if (!isFinite(num)) return NaN;
        tokens.push({ type: 'num', val: num });
        i = j;
      } else if ('+-*/()'.indexOf(ch) > -1) {
        if ((ch === '+' || ch === '-') && (!tokens.length || tokens[tokens.length - 1].type === 'op' || tokens[tokens.length - 1].val === '(')) {
          tokens.push({ type: 'num', val: 0 });
        }
        tokens.push({ type: ch === '(' || ch === ')' ? 'paren' : 'op', val: ch });
        i++;
      } else {
        return NaN;
      }
    }

    var out = [];
    var ops = [];
    var prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
    for (var k = 0; k < tokens.length; k++) {
      var tok = tokens[k];
      if (tok.type === 'num') {
        out.push(tok.val);
      } else if (tok.type === 'op') {
        while (ops.length && ops[ops.length - 1] !== '(' && prec[ops[ops.length - 1]] >= prec[tok.val]) {
          out.push(ops.pop());
        }
        ops.push(tok.val);
      } else if (tok.val === '(') {
        ops.push('(');
      } else {
        while (ops.length && ops[ops.length - 1] !== '(') out.push(ops.pop());
        if (!ops.length) return NaN;
        ops.pop();
      }
    }
    while (ops.length) {
      var op = ops.pop();
      if (op === '(') return NaN;
      out.push(op);
    }

    var stack = [];
    for (var m = 0; m < out.length; m++) {
      var item = out[m];
      if (typeof item === 'number') {
        stack.push(item);
      } else {
        if (stack.length < 2) return NaN;
        var b = stack.pop();
        var a = stack.pop();
        if (item === '+') stack.push(a + b);
        else if (item === '-') stack.push(a - b);
        else if (item === '*') stack.push(a * b);
        else if (item === '/') {
          if (b === 0) return NaN;
          stack.push(a / b);
        }
      }
    }
    if (stack.length !== 1 || !isFinite(stack[0])) return NaN;
    return Math.round(stack[0] * 100) / 100;
  }

  function formatMoney(n, set) {
    var cfg = set || {};
    var sym = cfg.currency || '₹';
    var loc = cfg.locale || (sym === '₹' ? 'en-IN' : 'en-US');
    var abs = Math.abs(Number(n) || 0);
    var rounded = Math.abs(abs - Math.round(abs)) < 0.005 ? Math.round(abs) : Math.round(abs * 100) / 100;
    return sym + rounded.toLocaleString(loc, { maximumFractionDigits: 2 });
  }

  function formatSigned(n, set) {
    var val = Number(n) || 0;
    return (val < -0.004 ? '−' : '') + formatMoney(val, set);
  }

  function formatCompact(n, set) {
    var sym = (set && set.currency) || '₹';
    var v = Math.abs(Number(n) || 0);
    if (sym === '₹') {
      if (v >= 10000000) return (v / 10000000).toFixed(1).replace(/\.0$/, '') + 'Cr';
      if (v >= 100000) return (v / 100000).toFixed(1).replace(/\.0$/, '') + 'L';
    }
    if (v >= 1000000) return (v / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (v >= 1000) return (v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k';
    return String(Math.round(v));
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- Crypto / PIN Hashing ---------------- */

  function sha256Fallback(str) {
    // Minimal pure-JS SHA-256 so PIN lock works even in non-HTTPS LAN preview contexts
    var rightRotate = function (value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    };
    var mathPow = Math.pow;
    var maxWord = mathPow(2, 32);
    var result = '';
    var words = [];
    var asciiBitLength = str.length * 8;
    var hash = [];
    var k = [];
    var primeCounter = 0;
    var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (var i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    str += '\x80';
    while ((str.length % 64) - 56) str += '\x00';
    for (var i2 = 0; i2 < str.length; i2++) {
      var j = str.charCodeAt(i2);
      if (j >> 8) return '';
      words[i2 >> 2] |= j << (((3 - i2) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (var j2 = 0; j2 < words.length;) {
      var w = words.slice(j2, (j2 += 16));
      var oldHash = hash.slice(0);
      for (var i3 = 0; i3 < 64; i3++) {
        var w15 = w[i3 - 15];
        var w2 = w[i3 - 2];
        var a = hash[0];
        var e = hash[4];
        var temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i3] +
          (w[i3] =
            i3 < 16
              ? w[i3]
              : (w[i3 - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i3 - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        var temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (var i4 = 0; i4 < 8; i4++) hash[i4] = (hash[i4] + oldHash[i4]) | 0;
    }
    for (var i5 = 0; i5 < 8; i5++) {
      for (var j3 = 3; j3 + 1; j3--) {
        var b = (hash[i5] >> (j3 * 8)) & 255;
        result += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function hashPinAsync(pin, salt) {
    var payload = salt + ':' + pin;
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload)).then(function (buf) {
        return Array.from(new Uint8Array(buf)).map(function (b) {
          return b.toString(16).padStart(2, '0');
        }).join('');
      });
    }
    return Promise.resolve(sha256Fallback(payload));
  }

  function randomSalt() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      var arr = new Uint8Array(8);
      crypto.getRandomValues(arr);
      return Array.from(arr).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }
    return String(Date.now()) + String(Math.floor(Math.random() * 1e6));
  }

  /* ---------------- State Normalization & Financial Logic ---------------- */

  function cloneObj(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function defaultAccounts() {
    return [
      { id: 'a1', name: 'Cash', type: 'cash', open: 0 },
      { id: 'a2', name: 'Current account', type: 'bank', open: 0 },
      { id: 'a3', name: 'Savings', type: 'savings', open: 0 },
      { id: 'a4', name: 'Credit card', type: 'credit', open: 0, limit: 0, billDay: 0, dueDay: 0 }
    ];
  }

  function normalizeState(raw) {
    var s = raw && typeof raw === 'object' ? raw : {};
    var out = {
      tx: Array.isArray(s.tx) ? s.tx.filter(function (t) {
        return t && (t.t === 'e' || t.t === 'i' || t.t === 't') && Number(t.a) > 0 && isValidYMD(t.d);
      }).map(function (t, idx) {
        return {
          id: String(t.id || ('tx_' + idx + '_' + t.d)),
          t: t.t,
          a: Math.round(Number(t.a) * 100) / 100,
          c: String(t.c || (t.t === 't' ? 'Transfer' : 'Other')),
          n: String(t.n || ''),
          d: t.d,
          ac: String(t.ac || ''),
          to: t.t === 't' ? String(t.to || '') : undefined,
          recId: t.recId ? String(t.recId) : undefined
        };
      }) : [],
      budget: Math.max(0, Number(s.budget) || 0),
      rec: Array.isArray(s.rec) ? s.rec.slice() : [],
      cb: s.cb && typeof s.cb === 'object' ? cloneObj(s.cb) : {},
      gen: s.gen && typeof s.gen === 'object' ? cloneObj(s.gen) : {},
      acc: Array.isArray(s.acc) && s.acc.length ? s.acc.map(function (a, i) {
        var tp = ACCOUNT_TYPES[a.type] ? a.type : 'bank';
        return {
          id: String(a.id || ('a' + (i + 1))),
          name: String(a.name || 'Account'),
          type: tp,
          open: Number(a.open) || 0,
          limit: tp === 'credit' ? Math.max(0, Number(a.limit) || 0) : 0,
          billDay: tp === 'credit' ? Math.min(28, Math.max(0, parseInt(a.billDay, 10) || 0)) : 0,
          dueDay: tp === 'credit' ? Math.min(28, Math.max(0, parseInt(a.dueDay, 10) || 0)) : 0
        };
      }) : defaultAccounts(),
      cats: {
        e: s.cats && s.cats.e && Object.keys(s.cats.e).length ? cloneObj(s.cats.e) : cloneObj(DEFAULT_CAT_E),
        i: s.cats && s.cats.i && Object.keys(s.cats.i).length ? cloneObj(s.cats.i) : cloneObj(DEFAULT_CAT_I)
      },
      set: {
        carry: s.set && typeof s.set.carry === 'boolean' ? s.set.carry : true,
        bcarry: s.set && typeof s.set.bcarry === 'boolean' ? s.set.bcarry : false,
        currency: (s.set && s.set.currency) || '₹',
        locale: (s.set && s.set.locale) || 'en-IN',
        theme: (s.set && (s.set.theme === 'light' || s.set.theme === 'dark')) ? s.set.theme : 'system',
        weekStart: s.set && s.set.weekStart === 0 ? 0 : 1,
        pinHash: (s.set && s.set.pinHash) || '',
        pinSalt: (s.set && s.set.pinSalt) || '',
        lockOnOpen: Boolean(s.set && s.set.lockOnOpen)
      },
      seeded: Boolean(s.seeded)
    };

    var defaultAccId = out.acc[0].id;
    out.tx.forEach(function (t) {
      if (!out.acc.some(function (a) { return a.id === t.ac; })) t.ac = defaultAccId;
      if (t.t === 't' && !out.acc.some(function (a) { return a.id === t.to; })) {
        t.to = (out.acc[1] || out.acc[0]).id;
      }
    });

    return out;
  }

  function materializeRecurring(state, refToday) {
    var today = refToday || todayStr();
    var nowYM = today.slice(0, 7);
    var defaultAccId = state.acc[0].id;
    var changed = false;

    state.rec.forEach(function (r) {
      if (!r || !(Number(r.a) > 0)) return;
      var freq = r.freq || 'm';
      var acId = state.acc.some(function (a) { return a.id === r.ac; }) ? r.ac : defaultAccId;

      if (freq === 'm' && /^\d{4}-\d{2}$/.test(String(r.from || ''))) {
        // Legacy monthly rule compatibility ('YYYY-MM' + day)
        var y = +r.from.slice(0, 4);
        var m = +r.from.slice(5, 7);
        for (var guard = 0; guard < 240; guard++) {
          m++;
          if (m > 12) { m = 1; y++; }
          var ym = y + '-' + pad2(m);
          if (ym > nowYM) break;
          var d = ym + '-' + pad2(Math.min(Number(r.day) || 1, daysInMonth(y, m)));
          var genId = 'r' + r.id + '-' + ym;
          if (d <= today && !state.gen[genId]) {
            state.gen[genId] = 1;
            state.tx.push({
              id: genId,
              t: r.t || 'e',
              ac: acId,
              to: r.t === 't' ? r.to : undefined,
              a: Number(r.a),
              c: r.c || 'Other',
              n: r.n || '',
              d: d,
              recId: String(r.id)
            });
            changed = true;
          }
        }
        return;
      }

      if (!isValidYMD(r.from)) return;
      var prefDay = Number(r.day) || parseYMD(r.from).d;
      var cursor = r.from;
      for (var step = 0; step < 1500; step++) {
        if (freq === 'd') cursor = addDays(cursor, 1);
        else if (freq === 'w') cursor = addDays(cursor, 7);
        else if (freq === 'y') cursor = addYears(cursor, 1);
        else cursor = addMonths(cursor, 1, prefDay);

        if (cursor > today) break;
        if (r.end && cursor > r.end) break;

        var idKey = freq === 'm' ? 'r' + r.id + '-' + cursor.slice(0, 7) : 'r' + r.id + '-' + cursor;
        if (!state.gen[idKey]) {
          state.gen[idKey] = 1;
          state.tx.push({
            id: idKey,
            t: r.t || 'e',
            ac: acId,
            to: r.t === 't' ? r.to : undefined,
            a: Number(r.a),
            c: r.c || 'Other',
            n: r.n || '',
            d: cursor,
            recId: String(r.id)
          });
          changed = true;
        }
      }
    });

    return changed;
  }

  function sumAmounts(list) {
    return list.reduce(function (acc, t) { return acc + (Number(t.a) || 0); }, 0);
  }

  function accountBalances(state) {
    var b = {};
    var fallback = state.acc[0].id;
    state.acc.forEach(function (a) { b[a.id] = Number(a.open) || 0; });
    state.tx.forEach(function (t) {
      var from = b[t.ac] !== undefined ? t.ac : fallback;
      if (t.t === 'e') b[from] -= t.a;
      else if (t.t === 'i') b[from] += t.a;
      else if (t.t === 't') {
        b[from] -= t.a;
        if (b[t.to] !== undefined) b[t.to] += t.a;
      }
    });
    return b;
  }

  function netWorthSummary(state) {
    var b = accountBalances(state);
    var assets = 0;
    var debt = 0;
    state.acc.forEach(function (a) {
      var v = b[a.id] || 0;
      if (v >= 0) assets += v;
      else debt += Math.abs(v);
    });
    return { balances: b, assets: assets, debt: debt, net: assets - debt };
  }

  function carryBalanceBefore(state, startDate, accId) {
    if (!startDate || startDate <= '0000-01-01') {
      if (accId) {
        var found = state.acc.filter(function (a) { return a.id === accId; })[0];
        return found ? (Number(found.open) || 0) : 0;
      }
      return state.acc.reduce(function (sum, a) { return sum + (Number(a.open) || 0); }, 0);
    }

    var n = 0;
    if (accId) {
      var acc = state.acc.filter(function (a) { return a.id === accId; })[0];
      n = acc ? (Number(acc.open) || 0) : 0;
      state.tx.forEach(function (t) {
        if (t.d < startDate) {
          if (t.ac === accId) {
            if (t.t === 'e' || t.t === 't') n -= t.a;
            else if (t.t === 'i') n += t.a;
          } else if (t.t === 't' && t.to === accId) {
            n += t.a;
          }
        }
      });
      return n;
    }

    state.acc.forEach(function (a) { n += Number(a.open) || 0; });
    state.tx.forEach(function (t) {
      if (t.d < startDate) {
        if (t.t === 'e') n -= t.a;
        else if (t.t === 'i') n += t.a;
      }
    });
    return n;
  }

  function effectiveMonthlyBudget(state, anchorDate, refToday) {
    if (!(state.budget > 0)) return [0, 0];
    if (!state.set || !state.set.bcarry || !state.tx.length) return [state.budget, 0];
    var today = refToday || todayStr();
    var earliestYM = state.tx.reduce(function (m, t) { return t.d < m ? t.d : m; }, today).slice(0, 7);
    var targetYM = anchorDate.slice(0, 7);
    if (earliestYM >= targetYM) return [state.budget, 0];

    var carry = 0;
    var ym = earliestYM;
    for (var guard = 0; guard < 240 && ym < targetYM; guard++) {
      var spent = 0;
      state.tx.forEach(function (t) {
        if (t.t === 'e' && t.d.slice(0, 7) === ym) spent += t.a;
      });
      carry = state.budget + carry - spent;
      var y = +ym.slice(0, 4);
      var m = +ym.slice(5, 7) + 1;
      if (m > 12) { m = 1; y++; }
      ym = y + '-' + pad2(m);
    }
    return [state.budget + carry, carry];
  }

  function creditCardDueInfo(acc, balance, refToday) {
    if (!acc || acc.type !== 'credit') return null;
    var owed = balance < 0 ? Math.abs(balance) : 0;
    var utilization = acc.limit > 0 ? Math.round((owed / acc.limit) * 100) : null;
    var available = acc.limit > 0 ? Math.max(0, acc.limit - owed) : null;
    if (!(acc.dueDay >= 1 && acc.dueDay <= 28)) {
      return { owed: owed, utilization: utilization, available: available, dueDate: null, daysLeft: null, dueSoon: false };
    }
    var today = refToday || todayStr();
    var p = parseYMD(today);
    var thisMonthDue = ymd(p.y, p.m, Math.min(acc.dueDay, daysInMonth(p.y, p.m)));
    var dueDate = thisMonthDue >= today ? thisMonthDue : addMonths(thisMonthDue, 1, acc.dueDay);
    var daysLeft = daysBetweenInclusive(today, dueDate) - 1;
    return {
      owed: owed,
      utilization: utilization,
      available: available,
      dueDate: dueDate,
      daysLeft: daysLeft,
      dueSoon: owed > 0.5 && daysLeft <= 7
    };
  }

  /* ---------------- CSV / TSV & Money Manager Importer ---------------- */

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

  function normalizeImportDate(raw, preferDMY) {
    var s = String(raw || '').trim();
    if (!s) return null;
    // Strip time component (e.g. "2026-12-16 14:20" or "16/12/2026 09:00 AM")
    var datePart = s.split(/[T\s]+/)[0];
    var iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(datePart);
    if (iso) {
      var candIso = ymd(+iso[1], +iso[2], +iso[3]);
      return isValidYMD(candIso) ? candIso : null;
    }
    var slash = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(datePart);
    if (slash) {
      var a = +slash[1];
      var b = +slash[2];
      var y = +slash[3];
      if (y < 100) y += 2000;
      var day, mon;
      if (a > 12) { day = a; mon = b; }
      else if (b > 12) { mon = a; day = b; }
      else if (preferDMY !== false) { day = a; mon = b; }
      else { mon = a; day = b; }
      var cand = ymd(y, mon, day);
      return isValidYMD(cand) ? cand : null;
    }
    return null;
  }

  function parseTransactionsCSV(text) {
    var rows = parseCSVRows(text);
    if (rows.length < 2) return { ok: false, error: 'Need a header row plus at least one transaction row.' };

    var headers = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    function findCol(names) {
      for (var i = 0; i < names.length; i++) {
        for (var j = 0; j < headers.length; j++) {
          if (headers[j] === names[i] || headers[j].indexOf(names[i]) === 0) return j;
        }
      }
      return -1;
    }

    var iDate = findCol(['date', 'period']);
    var iType = findCol(['income/expense', 'type']);
    var iCat = findCol(['category', 'cat']);
    var iSub = findCol(['subcategory', 'sub']);
    var iNote = findCol(['note', 'description', 'memo', 'title']);
    var iAmt = findCol(['amount', 'inr', 'usd', 'eur', 'gbp', 'value']);
    var iAcc = findCol(['account', 'wallet', 'from']);
    var iTo = findCol(['to_account', 'to account', 'to']);

    if (iAmt === -1) {
      // Fallback: pick first numeric column in sample row that isn't date
      for (var c = 0; c < headers.length; c++) {
        if (c !== iDate && /^\s*[₹$€£]?\s*-?\d/.test(rows[1][c] || '')) {
          iAmt = c;
          break;
        }
      }
    }
    if (iDate === -1 || iAmt === -1) {
      return { ok: false, error: 'Could not detect Date and Amount columns. Expected headers like Date, Type/Income/Expense, Category, Note, Amount, Account.' };
    }

    // Detect if dates lean MM/DD/YYYY across rows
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
      var d = normalizeImportDate(cols[iDate], preferDMY);
      var amtRaw = String(cols[iAmt] || '').replace(/[₹$€£¥,\s]/g, '');
      var amt = Math.abs(parseFloat(amtRaw));
      if (!d || !(amt > 0) || !isFinite(amt)) {
        skipped++;
        continue;
      }

      var rawType = iType > -1 ? String(cols[iType] || '').trim().toLowerCase() : '';
      var cat = iCat > -1 ? String(cols[iCat] || '').trim() : '';
      var sub = iSub > -1 ? String(cols[iSub] || '').trim() : '';
      var note = iNote > -1 ? String(cols[iNote] || '').trim() : '';
      var accName = iAcc > -1 ? String(cols[iAcc] || '').trim() : 'Cash';
      var toName = iTo > -1 ? String(cols[iTo] || '').trim() : '';

      if (sub && sub !== cat) note = note ? (sub + ' · ' + note) : sub;

      if (rawType === 'transfer-in') {
        transferIns.push({ d: d, a: amt, acc: accName, note: note, cat: cat, used: false });
        continue;
      }

      var t = 'e';
      if (rawType === 'income' || rawType === 'i') t = 'i';
      else if (rawType === 'transfer' || rawType === 'transfer-out' || rawType === 't') t = 't';
      else if (!rawType && parseFloat(amtRaw) > 0 && iType === -1 && cat.toLowerCase() === 'salary') t = 'i';

      parsed.push({
        d: d,
        t: t,
        a: Math.round(amt * 100) / 100,
        c: t === 't' ? 'Transfer' : (cat || 'Other'),
        n: note,
        accName: accName || 'Cash',
        toName: t === 't' ? toName : '',
        rawCat: cat
      });
    }

    // Match Money Manager Transfer-Out rows with corresponding Transfer-In rows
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

    return {
      ok: true,
      format: iType > -1 && headers[iType].indexOf('income/expense') > -1 ? 'Money Manager CSV' : 'CSV',
      items: parsed,
      skipped: skipped
    };
  }

  function applyImportedItems(state, items) {
    var existingAcc = {};
    state.acc.forEach(function (a) { existingAcc[a.name.toLowerCase()] = a; });

    function ensureAccount(name) {
      var clean = String(name || 'Cash').trim() || 'Cash';
      var key = clean.toLowerCase();
      if (existingAcc[key]) return existingAcc[key].id;
      var guessedType = /card|visa|master|amex/i.test(clean) ? 'credit'
        : /saving/i.test(clean) ? 'savings'
        : /upi|wallet|paytm|gpay|phonepe/i.test(clean) ? 'wallet'
        : /cash/i.test(clean) ? 'cash' : 'bank';
      var acc = { id: 'a' + Date.now() + '_' + state.acc.length, name: clean, type: guessedType, open: 0, limit: 0, billDay: 0, dueDay: 0 };
      state.acc.push(acc);
      existingAcc[key] = acc;
      return acc.id;
    }

    var added = 0;
    var newCats = 0;
    var beforeAccCount = state.acc.length;
    var stamp = Date.now();

    items.forEach(function (it, idx) {
      var acId = ensureAccount(it.accName);
      var toId;
      if (it.t === 't') {
        toId = ensureAccount(it.toName || (state.acc.find(function (a) { return a.id !== acId; }) || state.acc[0]).name);
        if (toId === acId) {
          var other = state.acc.filter(function (a) { return a.id !== acId; })[0];
          if (other) toId = other.id;
        }
      } else {
        var catMap = it.t === 'i' ? state.cats.i : state.cats.e;
        if (!catMap[it.c]) {
          catMap[it.c] = [PRESET_COLORS[Object.keys(catMap).length % PRESET_COLORS.length], '🏷️'];
          newCats++;
        }
      }

      state.tx.push({
        id: 'imp_' + stamp + '_' + idx,
        t: it.t,
        a: it.a,
        c: it.c,
        n: it.n,
        d: it.d,
        ac: acId,
        to: it.t === 't' ? toId : undefined
      });
      added++;
    });

    return {
      added: added,
      newAccounts: state.acc.length - beforeAccCount,
      newCats: newCats
    };
  }

  function exportCSV(state) {
    var accMap = {};
    state.acc.forEach(function (a) { accMap[a.id] = a.name; });
    var lines = ['date,type,category,note,amount,account,to_account'];
    state.tx.slice().sort(function (a, b) {
      return a.d < b.d ? 1 : a.d > b.d ? -1 : 0;
    }).forEach(function (t) {
      var typeName = ({ e: 'expense', i: 'income', t: 'transfer' })[t.t] || 'expense';
      var qNote = '"' + String(t.n || '').replace(/"/g, '""') + '"';
      var qCat = '"' + String(t.c || '').replace(/"/g, '""') + '"';
      var qAcc = '"' + String(accMap[t.ac] || '').replace(/"/g, '""') + '"';
      var qTo = t.t === 't' ? ('"' + String(accMap[t.to] || '').replace(/"/g, '""') + '"') : '';
      lines.push([t.d, typeName, qCat, qNote, t.a, qAcc, qTo].join(','));
    });
    return lines.join('\n');
  }

  function seedDemoData(state, refToday) {
    var today = refToday || todayStr();
    var p = parseYMD(today);
    state.acc = [
      { id: 'a1', name: 'Cash', type: 'cash', open: 3500, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a2', name: 'Current account', type: 'bank', open: 45000, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a3', name: 'Savings', type: 'savings', open: 120000, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a4', name: 'Credit card', type: 'credit', open: 0, limit: 100000, billDay: 20, dueDay: Math.min(28, Math.max(1, ((p.d + 3 - 1) % 28) + 1)) }
    ];
    state.cats = { e: cloneObj(DEFAULT_CAT_E), i: cloneObj(DEFAULT_CAT_I) };

    var cats = Object.keys(state.cats.e);
    var weights = [5, 3, 2, 3, 1, 2, 1, 1];
    var seq = 0;
    var baseStamp = Date.now();
    state.tx = [];
    state.gen = {};
    state.rec = [];

    for (var i = 0; i < 120; i++) {
      var dStr = addDays(today, -i);
      var dp = parseYMD(dStr);
      var count = 1 + (i % 3 === 0 ? 2 : i % 2);
      for (var k = 0; k < count; k++) {
        var r = ((i * 7 + k * 13) % 18);
        var ci = 0;
        var sumW = 0;
        for (ci = 0; ci < weights.length; ci++) {
          sumW += weights[ci];
          if (r < sumW) break;
        }
        ci = Math.min(ci, cats.length - 1);
        var catName = cats[ci];
        var notes = NOTE_SUGGESTIONS[catName] || ['Misc'];
        var accIdx = (catName === 'Shopping' || catName === 'Fun') ? 3 : ((i + k) % 3 === 0 ? 0 : 1);
        var amt = catName === 'Bills' ? (450 + ((i * 137) % 1800)) : (65 + ((i * 89 + k * 53) % 750));
        state.tx.push({
          id: 's' + baseStamp + '_' + (seq++),
          t: 'e',
          ac: state.acc[accIdx].id,
          a: Math.round(amt),
          c: catName,
          n: notes[(i + k) % notes.length],
          d: dStr
        });
      }
      if (dp.d === 1) {
        state.tx.push({
          id: 's' + baseStamp + '_' + (seq++),
          t: 'i',
          ac: 'a2',
          a: 65000,
          c: 'Salary',
          n: 'Monthly salary',
          d: dStr
        });
      }
      if (dp.d === 12) {
        state.tx.push({
          id: 's' + baseStamp + '_' + (seq++),
          t: 't',
          ac: 'a2',
          to: 'a3',
          a: 8000,
          c: 'Transfer',
          n: 'Monthly savings transfer',
          d: dStr
        });
      }
      if (dp.d === 18) {
        state.tx.push({
          id: 's' + baseStamp + '_' + (seq++),
          t: 't',
          ac: 'a2',
          to: 'a4',
          a: 6500,
          c: 'Transfer',
          n: 'Credit card bill payment',
          d: dStr
        });
      }
    }

    state.budget = 42000;
    state.cb = { Food: 9000, Shopping: 6000, Fun: 3500 };
    var startYM = addMonths(today, -4, 1).slice(0, 7);
    state.rec = [
      { id: 1, ac: 'a2', t: 'e', a: 14000, c: 'Bills', n: 'House rent', freq: 'm', day: 1, from: startYM },
      { id: 2, ac: 'a4', t: 'e', a: 499, c: 'Fun', n: 'Streaming plan', freq: 'm', day: 5, from: startYM }
    ];
    state.seeded = true;
    materializeRecurring(state, today);
  }

  /* ---------------- Browser / WebView UI Controller ---------------- */

  var SpendlyCore = {
    pad2: pad2,
    ymd: ymd,
    parseYMD: parseYMD,
    isValidYMD: isValidYMD,
    daysInMonth: daysInMonth,
    addDays: addDays,
    addMonths: addMonths,
    addYears: addYears,
    weekdayMon0: weekdayMon0,
    weekdaySun0: weekdaySun0,
    rangeFor: rangeFor,
    shiftAnchor: shiftAnchor,
    formatPeriodLabel: formatPeriodLabel,
    daysBetweenInclusive: daysBetweenInclusive,
    evalAmountExpr: evalAmountExpr,
    formatMoney: formatMoney,
    formatSigned: formatSigned,
    formatCompact: formatCompact,
    normalizeState: normalizeState,
    materializeRecurring: materializeRecurring,
    accountBalances: accountBalances,
    netWorthSummary: netWorthSummary,
    carryBalanceBefore: carryBalanceBefore,
    effectiveMonthlyBudget: effectiveMonthlyBudget,
    creditCardDueInfo: creditCardDueInfo,
    parseCSVRows: parseCSVRows,
    normalizeImportDate: normalizeImportDate,
    parseTransactionsCSV: parseTransactionsCSV,
    applyImportedItems: applyImportedItems,
    exportCSV: exportCSV,
    seedDemoData: seedDemoData,
    hashPinAsync: hashPinAsync,
    sha256Fallback: sha256Fallback
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SpendlyCore;
  }

  if (typeof document === 'undefined') return;

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return normalizeState(parsed);
      }
    } catch (e) {}
    return normalizeState({ tx: [], budget: 0 });
  }

  var S = loadState();
  var tab = 'home';
  var mode = 'm';
  var anchor = todayStr();
  var customRange = [addDays(todayStr(), -29), todayStr()];
  var calSelected = todayStr();
  var filterType = '';
  var filterAcc = '';
  var searchQuery = '';
  var searchAllDates = false;
  var insAccount = '';
  var chartFocus = { cashflow: null, balance: null, weekday: null, year: null };
  var sheetState = null;
  var importPreview = null;
  var toastTimer = null;
  var undoBackup = null;
  var pinBuffer = '';
  var pinSetupState = { step: 1, first: '', error: '' };
  var isUnlocked = false;

  try {
    isUnlocked = sessionStorage.getItem(UNLOCK_SESSION_KEY) === '1';
  } catch (e) {}

  function applyTheme(theme) {
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (theme === 'light' || theme === 'dark') {
      if (meta) meta.content = theme;
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    } else {
      if (meta) meta.content = 'light dark';
      delete document.documentElement.dataset.theme;
      try { localStorage.removeItem(THEME_KEY); } catch (e) {}
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
    } catch (e) {}
  }

  function showToast(message, canUndo) {
    var el = $('#toast');
    if (!el) return;
    if (toastTimer) clearTimeout(toastTimer);
    el.innerHTML = '<span>' + esc(message) + '</span>' +
      (canUndo ? '<button type="button" data-action="undo-delete">Undo</button>' : '');
    el.hidden = false;
    toastTimer = setTimeout(function () {
      el.hidden = true;
      undoBackup = null;
    }, canUndo ? 5500 : 2800);
  }

  function accById(id) {
    return S.acc.filter(function (a) { return a.id === id; })[0] || S.acc[0];
  }

  function catMeta(type, name) {
    if (type === 't') return ['#2563eb', '🔁'];
    var map = type === 'i' ? S.cats.i : S.cats.e;
    return map[name] || ['#6d7f7c', '•'];
  }

  function txInScope(t, r, accFilter) {
    if (t.d < r[0] || t.d > r[1]) return false;
    if (!accFilter) return true;
    return t.ac === accFilter || (t.t === 't' && t.to === accFilter);
  }

  function matchesSearchAndFilters(t, enforceTypeFilter) {
    if (enforceTypeFilter && filterType && t.t !== filterType) return false;
    if (filterAcc && t.ac !== filterAcc && !(t.t === 't' && t.to === filterAcc)) return false;
    if (!searchQuery) return true;
    var q = searchQuery.toLowerCase();
    var accName = accById(t.ac).name;
    var toName = t.t === 't' ? accById(t.to).name : '';
    var hay = (t.c + ' ' + t.n + ' ' + accName + ' ' + toName + ' ' + t.a).toLowerCase();
    return hay.indexOf(q) > -1;
  }

  function txRowHTML(t, showDateBadge) {
    var isTr = t.t === 't';
    var meta = catMeta(t.t, t.c);
    var acc = accById(t.ac);
    var sub = isTr
      ? esc(acc.name) + ' → ' + esc(accById(t.to).name) + (t.n ? ' · ' + esc(t.n) : '')
      : (t.n ? esc(t.n) + ' · ' : '') + esc(acc.name);
    if (showDateBadge) sub = t.d + ' · ' + sub;
    var sign = t.t === 'e' ? '−' : t.t === 'i' ? '+' : '⇄ ';
    var cls = t.t === 'e' ? 'sp' : t.t === 'i' ? 'in' : 'tr';
    var recBadge = t.recId ? '<span class="badge" title="Repeating">↻</span>' : '';
    return '<button type="button" class="row ' + t.t + '" data-action="edit-tx" data-id="' + esc(t.id) + '">' +
      '<span class="dot" style="background:' + esc(meta[0]) + '26" aria-hidden="true">' + esc(meta[1]) + '</span>' +
      '<span class="row-main">' +
      '<span class="row-title"><span>' + (isTr ? 'Transfer' : esc(t.c)) + '</span>' + recBadge + '</span>' +
      '<span class="row-sub">' + sub + '</span>' +
      '</span>' +
      '<span class="row-amt ' + cls + '">' + sign + formatMoney(t.a, S.set) + '</span>' +
      '</button>';
  }

  function txListHTML(list, enforceTypeFilter) {
    var filtered = list.filter(function (t) { return matchesSearchAndFilters(t, enforceTypeFilter); });
    if (!filtered.length) {
      return '<div class="empty">' + (searchQuery || filterType || filterAcc
        ? 'No matching transactions.'
        : 'No transactions in this period.<br>Tap <b>+</b> to add an expense, income, or transfer.') + '</div>';
    }
    var grouped = {};
    filtered.forEach(function (t) { (grouped[t.d] = grouped[t.d] || []).push(t); });
    var html = '';
    var loc = S.set.locale || 'en-IN';
    Object.keys(grouped).sort().reverse().forEach(function (d) {
      var ev = 0;
      var iv = 0;
      grouped[d].forEach(function (t) {
        if (t.t === 'e') ev += t.a;
        else if (t.t === 'i') iv += t.a;
      });
      var dLabel = localDateFromYMD(d).toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short', year: d.slice(0, 4) !== todayStr().slice(0, 4) ? 'numeric' : undefined });
      html += '<div class="day-head"><span>' + esc(dLabel) + '</span><span>' +
        (iv ? '<span class="in">+' + formatMoney(iv, S.set) + '</span> ' : '') +
        (ev ? '<span class="sp">−' + formatMoney(ev, S.set) + '</span>' : '') +
        '</span></div>';
      grouped[d].forEach(function (t) {
        html += txRowHTML(t, false);
      });
    });
    return html;
  }

  function renderHeader(title, r) {
    var modes = [['d', 'Day'], ['w', 'Week'], ['m', 'Month'], ['y', 'Year'], ['all', 'All'], ['c', 'Custom']];
    var tabs = modes.map(function (x) {
      return '<button type="button" class="' + (mode === x[0] ? 'on' : '') + '" data-action="set-mode" data-mode="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
    var today = todayStr();
    var showTodayJump = mode !== 'all' && mode !== 'c' && (today < r[0] || today > r[1]);
    var navHTML = mode === 'all'
      ? '<div class="nav"><span></span><button type="button" class="nav-label" data-action="jump-today">All recorded history</button><span></span></div>'
      : mode === 'c'
      ? '<div class="nav"><button type="button" class="pill-btn" data-action="pick-custom-range">Change dates</button><button type="button" class="nav-label" data-action="pick-custom-range">' + esc(formatPeriodLabel(mode, anchor, r, S.set.locale)) + '</button><span></span></div>'
      : '<div class="nav">' +
          '<button type="button" class="icon-btn" data-action="move-period" data-dir="-1" aria-label="Previous period">‹</button>' +
          '<button type="button" class="nav-label" data-action="jump-today" title="Jump to today">' + esc(formatPeriodLabel(mode, anchor, r, S.set.locale)) + '</button>' +
          '<button type="button" class="icon-btn" data-action="move-period" data-dir="1" aria-label="Next period">›</button>' +
        '</div>';
    return '<div class="topbar"><h1>' + esc(title) + '</h1>' +
      (showTodayJump ? '<button type="button" class="pill-btn" data-action="jump-today">Today</button>' : '') +
      '</div><div class="tabs" role="tablist" aria-label="Period">' + tabs + '</div>' + navHTML;
  }

  function summaryCardsHTML(E, I, r, accFilter) {
    var useCarry = S.set.carry && mode !== 'all';
    var carried = useCarry ? carryBalanceBefore(S, r[0], accFilter) : 0;
    var periodNet = I - E;
    var bal = carried + periodNet;
    var unit = ({ d: 'day', w: 'week', m: 'month', y: 'year', c: 'range' })[mode] || 'period';
    return '<div class="grid">' +
      '<div class="card sum-e"><div class="k">Spent</div><div class="v sp">−' + formatMoney(E, S.set) + '</div></div>' +
      '<div class="card sum-i"><div class="k">Income</div><div class="v in">+' + formatMoney(I, S.set) + '</div></div>' +
      '<div class="card sum-b"><div class="k">Balance</div><div class="v ' + (bal < 0 ? 'sp' : '') + '">' + formatSigned(bal, S.set) + '</div></div>' +
      '</div>' +
      (useCarry
        ? '<div class="carry-note"><span>Carried over: <b>' + formatSigned(carried, S.set) + '</b> (before this ' + unit + ')</span>' +
          '<span>Period net: <b class="' + (periodNet < 0 ? 'sp' : 'in') + '">' + (periodNet >= 0 ? '+' : '−') + formatMoney(Math.abs(periodNet), S.set) + '</b></span></div>'
        : '');
  }

  function renderHome(r, L, E, I) {
    var html = summaryCardsHTML(E, I, r, filterAcc);
    var today = todayStr();

    // Credit card due reminders
    var nw = netWorthSummary(S);
    S.acc.forEach(function (a) {
      if (a.type !== 'credit') return;
      var info = creditCardDueInfo(a, nw.balances[a.id], today);
      if (info && info.dueSoon) {
        var whenText = info.daysLeft === 0 ? 'due today' : ('due in ' + info.daysLeft + ' day' + (info.daysLeft === 1 ? '' : 's'));
        html += '<div class="alert-banner ' + (info.daysLeft > 2 ? 'soon' : '') + '">' +
          '<div><b>💳 ' + esc(a.name) + ' bill ' + whenText + '</b><div class="k">Owed: ' + formatMoney(info.owed, S.set) + ' · Due ' + esc(info.dueDate) + '</div></div>' +
          '<button type="button" class="pill-btn" data-action="pay-card" data-id="' + esc(a.id) + '" data-amt="' + Math.round(info.owed * 100) / 100 + '">Pay</button>' +
          '</div>';
      }
    });

    // Monthly budget progress bar
    if (S.budget > 0) {
      var mAnchor = mode === 'all' || mode === 'c' ? today : anchor;
      var mr = rangeFor('m', mAnchor, S.set.weekStart);
      var mSpent = sumAmounts(S.tx.filter(function (t) { return t.t === 'e' && t.d >= mr[0] && t.d <= mr[1]; }));
      var eb = effectiveMonthlyBudget(S, mAnchor, today);
      var effB = eb[0];
      var carryAmt = eb[1];
      var pct = effB > 0 ? Math.min(100, Math.round(mSpent / effB * 100)) : 100;
      var barColor = mSpent > effB ? 'var(--sp)' : pct >= 85 ? 'var(--warn)' : 'var(--acc)';
      var dailyLeftText = '';
      if (mAnchor.slice(0, 7) === today.slice(0, 7) && effB > mSpent) {
        var remDays = Math.max(1, daysBetweenInclusive(today, mr[1]));
        dailyLeftText = ' · ' + formatMoney((effB - mSpent) / remDays, S.set) + '/day safe';
      }
      html += '<div class="card" style="margin-top:8px">' +
        '<div class="card-head" style="margin-bottom:2px"><span class="k">Monthly budget · ' + formatMoney(mSpent, S.set) + ' of ' + formatMoney(effB, S.set) +
        (carryAmt ? ' (incl. ' + formatSigned(carryAmt, S.set) + ' carry)' : '') + '</span><b>' + pct + '%</b></div>' +
        '<div class="bar"><i style="width:' + pct + '%;background:' + barColor + '"></i></div>' +
        '<div class="k" style="margin-top:6px">' + (mSpent > effB
          ? '<span class="sp">Over budget by ' + formatMoney(mSpent - effB, S.set) + '</span>'
          : formatMoney(effB - mSpent, S.set) + ' left' + dailyLeftText) + '</div>' +
        '</div>';
    }

    // Search & Filters
    html += '<search><div class="search-wrap">' +
      '<label for="qs" class="visually-hidden">Search transactions</label>' +
      '<input id="qs" type="search" placeholder="Search notes, categories, accounts…" value="' + esc(searchQuery) + '" autocomplete="off">' +
      '<button type="button" class="scope-btn ' + (searchAllDates ? 'on' : '') + '" data-action="toggle-search-scope" title="Search across all dates">' +
      (searchAllDates ? 'All dates' : 'This period') + '</button>' +
      '</div></search>';

    html += '<div class="fl">' + [['', 'All'], ['e', 'Expense'], ['i', 'Income'], ['t', 'Transfer']].map(function (x) {
      return '<button type="button" class="' + (filterType === x[0] ? 'on ' : '') + (x[0] || 'a') + '" data-action="set-ftype" data-val="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>';

    html += '<div class="chip-scroll">' +
      '<button type="button" class="chip-btn ' + (!filterAcc ? 'on' : '') + '" data-action="set-facc" data-val="">All accounts</button>' +
      S.acc.map(function (a) {
        return '<button type="button" class="chip-btn ' + (filterAcc === a.id ? 'on' : '') + '" data-action="set-facc" data-val="' + esc(a.id) + '">' +
          ACCOUNT_TYPES[a.type].icon + ' ' + esc(a.name) + '</button>';
      }).join('') +
      '</div>';

    var listSource = searchAllDates ? S.tx : L;
    html += '<div id="tx-list">' + txListHTML(listSource, true) + '</div>';
    return html;
  }

  function renderCalendar() {
    var today = todayStr();
    var p = parseYMD(anchor);
    var y = p.y;
    var mo = p.m;
    var pre = y + '-' + pad2(mo);
    var firstDay = ymd(y, mo, 1);
    var ws = S.set.weekStart === 0 ? 0 : 1;
    var padCount = ws === 1 ? weekdayMon0(firstDay) : weekdaySun0(firstDay);
    var totalDays = daysInMonth(y, mo);

    var expMap = {};
    var incMap = {};
    var maxExp = 1;
    var totExp = 0;
    var totInc = 0;

    S.tx.forEach(function (t) {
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

    if (calSelected.slice(0, 7) !== pre) {
      calSelected = today.slice(0, 7) === pre ? today : firstDay;
    }

    var html = '<div class="topbar"><h1>Calendar</h1>' +
      (pre !== today.slice(0, 7) ? '<button type="button" class="pill-btn" data-action="cal-today">Today</button>' : '') +
      '</div>' +
      '<div class="nav">' +
      '<button type="button" class="icon-btn" data-action="move-cal" data-dir="-1" aria-label="Previous month">‹</button>' +
      '<b style="font-size:16px">' + esc(formatPeriodLabel('m', firstDay, null, S.set.locale)) + '</b>' +
      '<button type="button" class="icon-btn" data-action="move-cal" data-dir="1" aria-label="Next month">›</button>' +
      '</div>' +
      '<div class="grid" style="margin-bottom:10px">' +
      '<div class="card sum-e"><div class="k">Spent</div><div class="v sp">−' + formatMoney(totExp, S.set) + '</div></div>' +
      '<div class="card sum-i"><div class="k">Income</div><div class="v in">+' + formatMoney(totInc, S.set) + '</div></div>' +
      '<div class="card sum-b"><div class="k">Net</div><div class="v ' + (totInc < totExp ? 'sp' : 'in') + '">' + formatSigned(totInc - totExp, S.set) + '</div></div>' +
      '</div>';

    var dayHeaders = ws === 1 ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    html += '<div class="cal">' + dayHeaders.map(function (d) { return '<div class="cal-h">' + d + '</div>'; }).join('');
    for (var i = 0; i < padCount; i++) html += '<span class="cal-cell pad" aria-hidden="true"></span>';

    for (var day = 1; day <= totalDays; day++) {
      var ds = ymd(y, mo, day);
      var ev = expMap[ds] || 0;
      var iv = incMap[ds] || 0;
      var heatPct = ev > 0 ? Math.round(12 + (ev / maxExp) * 34) : 0;
      var bgStyle = heatPct ? 'background:color-mix(in oklab,var(--sp) ' + heatPct + '%,var(--card))' : '';
      var cls = 'cal-cell' + (ds === today ? ' today' : '') + (ds === calSelected ? ' sel' : '');
      html += '<button type="button" class="' + cls + '" style="' + bgStyle + '" data-action="select-cal-day" data-date="' + ds + '">' +
        '<span>' + day + '</span>' +
        '<span class="cal-vals">' +
        (iv ? '<small class="g">+' + formatCompact(iv, S.set) + '</small>' : '') +
        (ev ? '<small>−' + formatCompact(ev, S.set) + '</small>' : '') +
        '</span></button>';
    }
    html += '</div>';

    html += '<div class="cal-legend">' +
      '<span class="lg"><i style="background:var(--in)"></i>Income</span>' +
      '<span class="lg"><i style="background:var(--sp)"></i>Expense (darker = higher spend)</span>' +
      '</div>';

    // Selected-day drawer directly inside Calendar
    var dayTx = S.tx.filter(function (t) { return t.d === calSelected; });
    var dayE = sumAmounts(dayTx.filter(function (t) { return t.t === 'e'; }));
    var dayI = sumAmounts(dayTx.filter(function (t) { return t.t === 'i'; }));
    var selLabel = localDateFromYMD(calSelected).toLocaleDateString(S.set.locale || 'en-IN', { weekday: 'long', day: 'numeric', month: 'short' });

    html += '<div class="card">' +
      '<div class="cal-drawer-head">' +
      '<div><b>' + esc(selLabel) + '</b><div class="k">' +
      (dayI ? '<span class="in">+' + formatMoney(dayI, S.set) + '</span> · ' : '') +
      '<span class="sp">−' + formatMoney(dayE, S.set) + '</span>' +
      '</div></div>' +
      '<div style="display:flex;gap:6px">' +
      '<button type="button" class="pill-btn" data-action="open-day-home" data-date="' + calSelected + '">Day view</button>' +
      '<button type="button" class="pill-btn" style="background:var(--acc);color:var(--onacc);border-color:var(--acc)" data-action="add-on-date" data-date="' + calSelected + '">+ Add</button>' +
      '</div></div>' +
      (dayTx.length ? dayTx.map(function (t) { return txRowHTML(t, false); }).join('') : '<div class="k">No entries on this date. Tap + Add to log one.</div>') +
      '</div>';

    return html;
  }

  /* ---------------- Insights & Interactive SVG Charts ---------------- */

  function buildBuckets(r, m, accFilter) {
    var out = [];
    var sumBucket = function (pred) {
      var e = 0;
      var i = 0;
      S.tx.forEach(function (t) {
        if (!pred(t)) return;
        if (accFilter) {
          if (t.ac === accFilter) {
            if (t.t === 'e') e += t.a;
            else if (t.t === 'i') i += t.a;
            else if (t.t === 't') e += t.a;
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
      var yr = parseYMD(r[0]).y;
      var mn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      for (var mi = 0; mi < 12; mi++) {
        var key = yr + '-' + pad2(mi + 1);
        var vals = sumBucket(function (t) { return t.d.slice(0, 7) === key; });
        out.push({ label: mn[mi][0], full: mn[mi] + ' ' + yr, e: vals[0], i: vals[1], key: key });
      }
      return out;
    }

    if (m === 'all' || m === 'c') {
      var months = {};
      S.tx.forEach(function (t) {
        if (t.d >= r[0] && t.d <= r[1]) months[t.d.slice(0, 7)] = 1;
      });
      var keys = Object.keys(months).sort();
      if (keys.length > 1 || m === 'all') {
        if (!keys.length) keys = [todayStr().slice(0, 7)];
        keys.slice(-14).forEach(function (ym) {
          var v = sumBucket(function (t) { return t.d.slice(0, 7) === ym; });
          out.push({ label: ym.slice(2), full: ym, e: v[0], i: v[1], key: ym });
        });
        return out;
      }
    }

    var start = m === 'd' ? addDays(anchor, -6) : r[0];
    var count = m === 'd' ? 7 : m === 'w' ? 7 : daysBetweenInclusive(r[0], r[1]);
    count = Math.min(31, count);
    for (var di = 0; di < count; di++) {
      var ds = addDays(start, di);
      var dv = sumBucket(function (t) { return t.d === ds; });
      out.push({ label: String(parseYMD(ds).d), full: ds, e: dv[0], i: dv[1], key: ds });
    }
    return out;
  }

  function renderGroupedBars(buckets, chartId, avgLineVal) {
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

    var svg = '';
    // Horizontal gridlines
    [0, 0.5, 1].forEach(function (frac) {
      var y = padT + plotH * (1 - frac);
      svg += '<line x1="' + padL + '" x2="' + (W - 4) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--line)" stroke-dasharray="' + (frac === 0 ? '' : '3 3') + '"/>';
      svg += '<text x="' + (padL - 4) + '" y="' + (y + 3).toFixed(1) + '" font-size="9" text-anchor="end">' + esc(formatCompact(maxV * frac, S.set)) + '</text>';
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
      var isSel = selIdx === idx;
      if (isSel) {
        svg += '<rect x="' + x0.toFixed(1) + '" y="' + padT + '" width="' + bw.toFixed(1) + '" height="' + plotH + '" fill="var(--acc)" fill-opacity="0.12" rx="3"/>';
      }
      svg += '<rect x="' + (x0 + bw * 0.1).toFixed(1) + '" y="' + (padT + plotH - hi).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(hi, b.i > 0 ? 2 : 0).toFixed(1) + '" rx="2" fill="var(--in)"/>';
      svg += '<rect x="' + (x0 + bw * 0.14 + barW).toFixed(1) + '" y="' + (padT + plotH - he).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(he, b.e > 0 ? 2 : 0).toFixed(1) + '" rx="2" fill="var(--sp)"/>';
      if (buckets.length <= 14 || idx % 5 === 0 || idx === buckets.length - 1) {
        svg += '<text x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 5) + '" font-size="9" text-anchor="middle">' + esc(b.label) + '</text>';
      }
      svg += '<rect class="hit" x="' + x0.toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" fill="transparent" data-action="chart-hit" data-chart="' + chartId + '" data-idx="' + idx + '"/>';
    });

    var tip = '';
    if (selIdx != null && buckets[selIdx]) {
      var sb = buckets[selIdx];
      var net = sb.i - sb.e;
      tip = '<div class="chart-tip"><b>' + esc(sb.full) + '</b><span><span class="in">+' + formatMoney(sb.i, S.set) + '</span> · <span class="sp">−' + formatMoney(sb.e, S.set) + '</span> · Net <b>' + formatSigned(net, S.set) + '</b></span></div>';
    } else {
      tip = '<div class="k" style="margin-top:4px">Tap any bar to inspect exact figures.</div>';
    }

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Income and expense bar chart">' + svg + '</svg>' + tip;
  }

  function renderSingleBars(items, chartId, colorVar) {
    var W = 340;
    var H = 152;
    var padL = 34;
    var padB = 22;
    var padT = 12;
    var plotW = W - padL - 6;
    var plotH = H - padT - padB;
    var maxV = Math.max.apply(null, items.map(function (x) { return x.v; }).concat([1]));

    var svg = '';
    [0, 0.5, 1].forEach(function (frac) {
      var y = padT + plotH * (1 - frac);
      svg += '<line x1="' + padL + '" x2="' + (W - 4) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--line)" stroke-dasharray="' + (frac === 0 ? '' : '3 3') + '"/>';
      svg += '<text x="' + (padL - 4) + '" y="' + (y + 3).toFixed(1) + '" font-size="9" text-anchor="end">' + esc(formatCompact(maxV * frac, S.set)) + '</text>';
    });

    var bw = plotW / Math.max(1, items.length);
    var selIdx = chartFocus[chartId];
    items.forEach(function (it, idx) {
      var x0 = padL + idx * bw;
      var h = (it.v / maxV) * plotH;
      var w = bw * 0.58;
      var isMax = it.v === maxV && maxV > 0;
      svg += '<rect x="' + (x0 + (bw - w) / 2).toFixed(1) + '" y="' + (padT + plotH - h).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(h, it.v > 0 ? 2 : 0).toFixed(1) + '" rx="4" fill="' + colorVar + '" fill-opacity="' + (selIdx === idx || isMax ? '1' : '0.78') + '"/>';
      svg += '<text x="' + (x0 + bw / 2).toFixed(1) + '" y="' + (H - 5) + '" font-size="10" text-anchor="middle">' + esc(it.label) + '</text>';
      svg += '<rect class="hit" x="' + x0.toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" fill="transparent" data-action="chart-hit" data-chart="' + chartId + '" data-idx="' + idx + '"/>';
    });

    var tip = selIdx != null && items[selIdx]
      ? '<div class="chart-tip"><b>' + esc(items[selIdx].full) + '</b><span>Total: <b class="sp">' + formatMoney(items[selIdx].v, S.set) + '</b>' + (items[selIdx].extra ? ' · ' + esc(items[selIdx].extra) : '') + '</span></div>'
      : '<div class="k" style="margin-top:4px">Tap a weekday bar to see total & average spend.</div>';

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Weekday spending chart">' + svg + '</svg>' + tip;
  }

  function renderBalanceLine(points, chartId) {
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
    var coords = points.map(function (p, i) { return xOf(i).toFixed(1) + ',' + yOf(p.v).toFixed(1); });
    var svg = '';

    [minV, (minV + maxV) / 2, maxV].forEach(function (v) {
      var y = yOf(v).toFixed(1);
      svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)" stroke-dasharray="3 3"/>';
      svg += '<text x="' + (padL - 4) + '" y="' + (+y + 3) + '" font-size="9" text-anchor="end">' + esc((v < 0 ? '−' : '') + formatCompact(v, S.set)) + '</text>';
    });

    svg += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + zY + '" y2="' + zY + '" stroke="var(--mut)" stroke-opacity="0.45"/>';
    svg += '<polygon points="' + xOf(0).toFixed(1) + ',' + zY + ' ' + coords.join(' ') + ' ' + xOf(n - 1).toFixed(1) + ',' + zY + '" fill="var(--acc)" opacity="0.16"/>';
    svg += '<polyline points="' + coords.join(' ') + '" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';

    var selIdx = chartFocus[chartId];
    var stepW = plotW / Math.max(1, n);
    points.forEach(function (p, i) {
      var cx = xOf(i);
      var cy = yOf(p.v);
      if (selIdx === i || i === n - 1 || i === 0) {
        svg += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (selIdx === i ? 4.5 : 3) + '" fill="var(--acc)"/>';
      }
      if (n <= 14 || i % 5 === 0 || i === n - 1) {
        svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 5) + '" font-size="9" text-anchor="middle">' + esc(p.label) + '</text>';
      }
      svg += '<rect class="hit" x="' + (cx - stepW / 2).toFixed(1) + '" y="0" width="' + stepW.toFixed(1) + '" height="' + H + '" fill="transparent" data-action="chart-hit" data-chart="' + chartId + '" data-idx="' + i + '"/>';
    });

    var shown = selIdx != null && points[selIdx] ? points[selIdx] : points[n - 1];
    var tip = '<div class="chart-tip"><b>' + esc(shown.full) + '</b><span>Balance: <b class="' + (shown.v < 0 ? 'sp' : 'in') + '">' + formatSigned(shown.v, S.set) + '</b></span></div>';

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Running balance trend">' + svg + '</svg>' + tip;
  }

  function renderCategoryDonut(txList, total, type, catsMap) {
    var byCat = {};
    var cntCat = {};
    txList.forEach(function (t) {
      byCat[t.c] = (byCat[t.c] || 0) + t.a;
      cntCat[t.c] = (cntCat[t.c] || 0) + 1;
    });
    var keys = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    var C = 2 * Math.PI * 40;
    var acc = 0;
    var arcs = '';
    var legend = '';

    keys.forEach(function (cat) {
      var val = byCat[cat];
      var len = total > 0 ? (val / total) * C : 0;
      var meta = catsMap[cat] || ['#6d7f7c', '•'];
      arcs += '<circle class="hit" cx="60" cy="60" r="40" fill="none" stroke="' + esc(meta[0]) + '" stroke-width="18" stroke-dasharray="' + len.toFixed(2) + ' ' + Math.max(0, C - len).toFixed(2) + '" stroke-dashoffset="' + (-acc).toFixed(2) + '" transform="rotate(-90 60 60)" data-action="drill-cat" data-type="' + type + '" data-cat="' + esc(cat) + '"/>';
      acc += len;
      var pct = total > 0 ? Math.round((val / total) * 100) : 0;
      legend += '<button type="button" class="leg-btn" data-action="drill-cat" data-type="' + type + '" data-cat="' + esc(cat) + '">' +
        '<div class="leg" style="margin:0"><i style="background:' + esc(meta[0]) + '"></i>' +
        '<span class="leg-name">' + esc(meta[1]) + ' ' + esc(cat) + ' <small class="k">(' + cntCat[cat] + ')</small></span>' +
        '<b>' + pct + '%</b>' +
        '<span class="num" style="min-width:74px;text-align:right;color:var(--mut)">' + formatMoney(val, S.set) + '</span>' +
        '</div></button>';
    });

    return '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">' +
      '<svg viewBox="0 0 120 120" width="132" height="132" role="img" aria-label="Category breakdown donut">' + arcs +
      '<text x="60" y="58" font-size="8.5" text-anchor="middle">Total</text>' +
      '<text x="60" y="70" font-size="10.5" text-anchor="middle" style="fill:var(--ink);font-weight:800">' + esc(formatCompact(total, S.set)) + '</text>' +
      '</svg>' +
      '<div style="flex:1;min-width:190px">' + legend + '<div class="k" style="margin-top:4px">Tap a category to view its transactions.</div></div>' +
      '</div>';
  }

  function renderInsights(r, L, X, E, I) {
    var html = '<div class="chip-scroll" style="margin-bottom:8px">' +
      '<button type="button" class="chip-btn ' + (!insAccount ? 'on' : '') + '" data-action="set-ins-acc" data-val="">All accounts</button>' +
      S.acc.map(function (a) {
        return '<button type="button" class="chip-btn ' + (insAccount === a.id ? 'on' : '') + '" data-action="set-ins-acc" data-val="' + esc(a.id) + '">' +
          ACCOUNT_TYPES[a.type].icon + ' ' + esc(a.name) + '</button>';
      }).join('') +
      '</div>';

    var scoped = L.filter(function (t) { return !insAccount || t.ac === insAccount || (t.t === 't' && t.to === insAccount); });
    var expTx = scoped.filter(function (t) { return t.t === 'e' && (!insAccount || t.ac === insAccount); });
    var incTx = scoped.filter(function (t) { return t.t === 'i' && (!insAccount || t.ac === insAccount); });
    var E2 = sumAmounts(expTx);
    var I2 = sumAmounts(incTx);

    html += summaryCardsHTML(E2, I2, r, insAccount);

    if (!scoped.length) {
      return html + '<div class="empty">Add some transactions to unlock charts and insights for this selection.</div>';
    }

    var today = todayStr();
    var startSpan = mode === 'all'
      ? scoped.reduce(function (m, t) { return t.d < m ? t.d : m; }, today)
      : r[0];
    var endSpan = mode === 'all'
      ? scoped.reduce(function (m, t) { return t.d > m ? t.d : m; }, startSpan)
      : (r[1] < today ? r[1] : today);
    if (endSpan < startSpan) endSpan = startSpan;
    var elapsedDays = daysBetweenInclusive(startSpan, endSpan);
    var dailyAvg = E2 / elapsedDays;

    var prevR = (mode !== 'all' && mode !== 'c') ? rangeFor(mode, shiftAnchor(mode, anchor, -1), S.set.weekStart) : null;
    var pE = prevR ? sumAmounts(S.tx.filter(function (t) { return t.t === 'e' && txInScope(t, prevR, insAccount) && (!insAccount || t.ac === insAccount); })) : null;
    var pI = prevR ? sumAmounts(S.tx.filter(function (t) { return t.t === 'i' && txInScope(t, prevR, insAccount) && (!insAccount || t.ac === insAccount); })) : null;
    var pctDelta = function (curr, prev) { return prev > 0 ? Math.round(((curr - prev) / prev) * 100) : null; };
    var chE = pE !== null ? pctDelta(E2, pE) : null;
    var chI = pI !== null ? pctDelta(I2, pI) : null;
    var pctStr = function (v) { return v === null ? '–' : (v > 0 ? '+' : '') + v + '%'; };

    var biggest = expTx.slice().sort(function (a, b) { return b.a - a.a; })[0];
    var savRate = I2 > 0 ? Math.round(((I2 - E2) / I2) * 100) : null;
    var projText = '';
    if (mode === 'm' && r[1] >= today && r[0] <= today) {
      var totalMonthDays = daysBetweenInclusive(r[0], r[1]);
      projText = 'Est. month end: ' + formatMoney(dailyAvg * totalMonthDays, S.set);
    }

    var kpi = function (labelText, valText, cls, subText) {
      return '<div class="card"><div class="k">' + esc(labelText) + '</div><div class="v kpi-v ' + (cls || '') + '">' + esc(valText) + '</div>' +
        (subText ? '<div class="k">' + esc(subText) + '</div>' : '') + '</div>';
    };

    html += '<div class="grid-2" style="margin-top:10px">' +
      kpi('Daily average spend', formatMoney(dailyAvg, S.set), 'sp', projText || (elapsedDays + ' day' + (elapsedDays === 1 ? '' : 's') + ' tracked')) +
      kpi('Biggest expense', biggest ? formatMoney(biggest.a, S.set) : '–', 'sp', biggest ? (biggest.c + (biggest.n ? ' · ' + biggest.n : '')) : '') +
      kpi('Spending vs previous', pctStr(chE), chE > 0 ? 'sp' : 'in', pE > 0 ? ('Prev: ' + formatMoney(pE, S.set)) : '') +
      kpi('Income vs previous', pctStr(chI), chI >= 0 ? 'in' : 'sp', pI > 0 ? ('Prev: ' + formatMoney(pI, S.set)) : '') +
      kpi('Savings rate', savRate !== null ? savRate + '%' : '–', savRate >= 20 ? 'in' : savRate < 0 ? 'sp' : '', savRate !== null ? (savRate >= 20 ? 'Healthy buffer' : savRate >= 0 ? 'Tight margin' : 'Deficit') : 'No income recorded') +
      kpi('Transactions', String(scoped.length), '', expTx.length + ' exp · ' + incTx.length + ' inc') +
      '</div>';

    var buckets = buildBuckets(r, mode, insAccount);

    var startBal = S.set.carry
      ? carryBalanceBefore(S, mode === 'd' ? addDays(anchor, -6) : (mode === 'all' ? '0000-01-01' : r[0]), insAccount)
      : 0;
    var run = startBal;
    var balPoints = buckets.map(function (b) {
      run += b.i - b.e;
      return { label: b.label, full: b.full, v: run };
    });

    var avgSpendBucket = buckets.length ? sumAmounts(buckets.map(function (b) { return { a: b.e }; })) / buckets.length : 0;

    html += '<div class="card" style="margin-top:10px">' +
      '<div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>Cash flow (Income vs Expense)</span><span><span class="lg"><i style="background:var(--in)"></i>Income</span><span class="lg"><i style="background:var(--sp)"></i>Spent</span></span></div>' +
      renderGroupedBars(buckets, 'cashflow', avgSpendBucket) +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>Running balance' + (S.set.carry ? ' (with carry over)' : '') + '</span></div>' +
      renderBalanceLine(balPoints, 'balance') +
      '</div>';

    if (expTx.length) {
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--sp)"></i>Expenses by category</span></div>' +
        renderCategoryDonut(expTx, E2, 'e', S.cats.e) + '</div>';
    }

    if (incTx.length) {
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--in)"></i>Income by category</span></div>' +
        renderCategoryDonut(incTx, I2, 'i', S.cats.i) + '</div>';
    }

    if (expTx.length) {
      // Weekday analysis
      var wdSum = [0, 0, 0, 0, 0, 0, 0];
      var wdDays = [{}, {}, {}, {}, {}, {}, {}];
      expTx.forEach(function (t) {
        var idx = weekdayMon0(t.d);
        wdSum[idx] += t.a;
        wdDays[idx][t.d] = 1;
      });
      var wdFull = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      var wdItems = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (ch, idx) {
        var activeDays = Object.keys(wdDays[idx]).length;
        return {
          label: ch,
          full: wdFull[idx],
          v: wdSum[idx],
          extra: activeDays ? ('Avg ' + formatMoney(wdSum[idx] / activeDays, S.set) + '/day across ' + activeDays + 'd') : 'No spending'
        };
      });
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--sp)"></i>Spending by weekday</span></div>' +
        renderSingleBars(wdItems, 'weekday', 'var(--sp)') + '</div>';

      // Spending by account (when viewing All accounts)
      if (!insAccount) {
        var accTotals = {};
        expTx.forEach(function (t) { accTotals[t.ac] = (accTotals[t.ac] || 0) + t.a; });
        var accKeys = Object.keys(accTotals).sort(function (a, b) { return accTotals[b] - accTotals[a]; });
        var topAcc = accTotals[accKeys[0]] || 1;
        html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--sp)"></i>Spending by account</span></div>' +
          accKeys.map(function (aid) {
            var a = accById(aid);
            var amt = accTotals[aid];
            return '<div style="margin:8px 0"><div class="leg" style="margin:0"><span class="leg-name">' + ACCOUNT_TYPES[a.type].icon + ' ' + esc(a.name) + '</span><b>' + formatMoney(amt, S.set) + '</b></div>' +
              '<div class="bar" style="margin-top:4px"><i style="width:' + Math.round((amt / topAcc) * 100) + '%;background:var(--sp)"></i></div></div>';
          }).join('') + '</div>';
      }

      // Top 5 biggest expenses
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--sp)"></i>Top expenses</span></div>' +
        expTx.slice().sort(function (a, b) { return b.a - a.a; }).slice(0, 5).map(function (t) {
          var meta = catMeta('e', t.c);
          return '<button type="button" class="leg-btn" data-action="edit-tx" data-id="' + esc(t.id) + '"><div class="leg" style="margin:0">' +
            '<span class="leg-name">' + esc(meta[1]) + ' ' + esc(t.n || t.c) + '<br><small class="k">' + esc(t.d) + ' · ' + esc(accById(t.ac).name) + '</small></span>' +
            '<b class="sp">−' + formatMoney(t.a, S.set) + '</b></div></button>';
        }).join('') + '</div>';
    }

    // Category Budgets for current month
    var cbKeys = Object.keys(S.cb || {});
    if (cbKeys.length) {
      var mAnchor = mode === 'all' || mode === 'c' ? todayStr() : anchor;
      var mr = rangeFor('m', mAnchor, S.set.weekStart);
      var mExp = S.tx.filter(function (t) { return t.t === 'e' && t.d >= mr[0] && t.d <= mr[1]; });
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>Category budgets · ' + esc(formatPeriodLabel('m', mAnchor, null, S.set.locale)) + '</span></div>' +
        cbKeys.map(function (c) {
          var limit = S.cb[c];
          var spent = sumAmounts(mExp.filter(function (t) { return t.c === c; }));
          var pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 100;
          var meta = catMeta('e', c);
          var barCol = spent > limit ? 'var(--sp)' : pct >= 85 ? 'var(--warn)' : 'var(--acc)';
          return '<div style="margin:9px 0"><div class="leg" style="margin:0"><span class="leg-name">' + esc(meta[1]) + ' ' + esc(c) + '</span>' +
            '<b class="' + (spent > limit ? 'sp' : '') + '">' + formatMoney(spent, S.set) + ' / ' + formatMoney(limit, S.set) + '</b></div>' +
            '<div class="bar" style="margin-top:4px"><i style="width:' + pct + '%;background:' + barCol + '"></i></div></div>';
        }).join('') + '</div>';
    }

    // Year at a glance when not in Year mode
    if (mode !== 'y') {
      var yrAnchor = (mode === 'all' || mode === 'c') ? todayStr() : anchor;
      var yrRange = rangeFor('y', yrAnchor, S.set.weekStart);
      var yrBuckets = buildBuckets(yrRange, 'y', insAccount);
      html += '<div class="card"><div class="card-head"><span class="ttl"><i style="background:var(--acc)"></i>' + parseYMD(yrAnchor).y + ' at a glance</span></div>' +
        renderGroupedBars(yrBuckets, 'year', 0) + '</div>';
    }

    return html;
  }

  /* ---------------- Accounts View ---------------- */

  function renderAccounts() {
    var nw = netWorthSummary(S);
    var today = todayStr();
    var html = '<div class="topbar"><h1>Accounts</h1><button type="button" class="pill-btn" data-action="new-acc">+ Add account</button></div>' +
      '<div class="card">' +
      '<div class="k">Net worth</div>' +
      '<div class="v ' + (nw.net < 0 ? 'sp' : '') + '" style="font-size:28px;margin-bottom:8px">' + formatSigned(nw.net, S.set) + '</div>' +
      '<div class="grid-2">' +
      '<div><div class="k">Assets</div><b class="in num">+' + formatMoney(nw.assets, S.set) + '</b></div>' +
      '<div><div class="k">Liabilities / Dues</div><b class="' + (nw.debt > 0 ? 'sp' : '') + ' num">' + (nw.debt > 0 ? '−' : '') + formatMoney(nw.debt, S.set) + '</b></div>' +
      '</div></div>';

    S.acc.forEach(function (a) {
      var bal = nw.balances[a.id] || 0;
      var typeInfo = ACCOUNT_TYPES[a.type] || ACCOUNT_TYPES.bank;
      var extraHTML = '';
      if (a.type === 'credit') {
        var cc = creditCardDueInfo(a, bal, today);
        var utilBar = '';
        if (cc.utilization !== null) {
          var uPct = Math.min(100, cc.utilization);
          var uCol = cc.utilization >= 80 ? 'var(--sp)' : cc.utilization >= 50 ? 'var(--warn)' : 'var(--acc)';
          utilBar = '<div class="bar" style="margin-top:6px"><i style="width:' + uPct + '%;background:' + uCol + '"></i></div>' +
            '<div class="k" style="margin-top:4px">' + cc.utilization + '% of ' + formatMoney(a.limit, S.set) + ' limit · Avail ' + formatMoney(cc.available, S.set) + '</div>';
        }
        var dueLine = cc.dueDate
          ? ('Due ' + cc.dueDate + (cc.daysLeft === 0 ? ' (today)' : ' (' + cc.daysLeft + 'd)'))
          : 'Tap to set bill & due date';
        extraHTML = '<div class="k" style="margin-top:4px">' + (cc.owed > 0 ? '<span class="sp">You owe ' + formatMoney(cc.owed, S.set) + '</span> · ' : '') + esc(dueLine) + '</div>' + utilBar;
      }

      html += '<div class="card">' +
        '<button type="button" class="leg-btn" data-action="view-acc" data-id="' + esc(a.id) + '" style="padding:0">' +
        '<div style="display:flex;align-items:center;gap:12px">' +
        '<span class="dot" style="background:var(--card-2)">' + typeInfo.icon + '</span>' +
        '<span class="row-main"><span class="row-title">' + esc(a.name) + '</span><span class="row-sub">' + esc(typeInfo.label) + '</span></span>' +
        '<span class="row-amt ' + (bal < 0 ? 'sp' : '') + '" style="font-size:16px">' + formatSigned(bal, S.set) + '</span>' +
        '</div></button>' +
        extraHTML +
        '<div style="display:flex;gap:8px;margin-top:8px">' +
        '<button type="button" class="pill-btn" data-action="view-acc" data-id="' + esc(a.id) + '">Transactions</button>' +
        '<button type="button" class="pill-btn" data-action="edit-acc" data-id="' + esc(a.id) + '">Edit</button>' +
        (a.type === 'credit' && bal < -0.5 ? '<button type="button" class="pill-btn" style="background:var(--tr);color:#fff;border-color:var(--tr)" data-action="pay-card" data-id="' + esc(a.id) + '" data-amt="' + Math.round(Math.abs(bal) * 100) / 100 + '">Pay bill</button>' : '') +
        '</div></div>';
    });

    html += '<p class="k" style="text-align:center;margin-top:8px">Tap an account to inspect its ledger or transfer money to pay off credit card dues.</p>';
    return html;
  }

  /* ---------------- More / Settings / Import / PIN ---------------- */

  function renderMore() {
    var set = S.set;
    var freqName = { d: 'Daily', w: 'Weekly', m: 'Monthly', y: 'Yearly' };
    var catBudTotal = Object.keys(S.cb || {}).reduce(function (s, k) { return s + (Number(S.cb[k]) || 0); }, 0);

    var html = '<div class="topbar"><h1>More</h1>' +
      (set.pinHash ? '<button type="button" class="pill-btn" data-action="lock-now">🔒 Lock</button>' : '') +
      '</div>';

    // Monthly & Category Budgets
    html += '<div class="card"><h2>Budgets</h2>' +
      '<label for="bud">Monthly overall budget (' + esc(set.currency) + ')</label>' +
      '<input id="bud" type="number" inputmode="decimal" value="' + (S.budget || '') + '" placeholder="e.g. 40000">' +
      '<button type="button" class="btn" data-action="save-budget">Save monthly budget</button>' +
      '<details style="margin-top:12px"><summary style="font-weight:700;cursor:pointer;padding:6px 0">Per-category monthly budgets' +
      (catBudTotal > 0 ? ' <span class="k">(' + formatMoney(catBudTotal, set) + ' allocated)</span>' : '') + '</summary>' +
      '<div style="margin-top:10px">' +
      Object.keys(S.cats.e).map(function (c) {
        var meta = catMeta('e', c);
        return '<label for="cb_' + esc(c) + '">' + esc(meta[1]) + ' ' + esc(c) + '</label>' +
          '<input type="number" inputmode="decimal" data-cb-cat="' + esc(c) + '" id="cb_' + esc(c) + '" value="' + (S.cb[c] || '') + '" placeholder="No limit">';
      }).join('') +
      '<button type="button" class="btn alt" data-action="save-cat-budgets">Save category budgets</button>' +
      '</div></details></div>';

    // Carry over settings
    html += '<div class="card"><h2>Carry over</h2>' +
      '<label class="check-row"><input type="checkbox" id="set-carry" ' + (set.carry ? 'checked' : '') + '><span><b>Carry over balance</b><br><span class="k">Every day, week, month and year starts with the balance left from before (including opening balances).</span></span></label>' +
      '<label class="check-row"><input type="checkbox" id="set-bcarry" ' + (set.bcarry ? 'checked' : '') + '><span><b>Carry over monthly budget</b><br><span class="k">Unspent monthly budget rolls into next month; overspending reduces it.</span></span></label>' +
      '</div>';

    // Repeating rules
    html += '<div class="card"><h2>Repeating transactions</h2>' +
      (S.rec.length
        ? S.rec.map(function (r, idx) {
            var fn = freqName[r.freq || 'm'] || 'Monthly';
            return '<div class="leg">' +
              '<span class="leg-name"><b>' + esc(r.c) + '</b>' + (r.n ? ' · ' + esc(r.n) : '') + '<br><small class="k">' + esc(fn) + ' · ' + formatMoney(r.a, set) + ' · ' + esc(accById(r.ac).name) + '</small></span>' +
              '<button type="button" class="pill-btn sp" data-action="del-rec" data-idx="' + idx + '">Remove</button>' +
              '</div>';
          }).join('')
        : '<p class="k" style="margin:0">None yet. Pick a repeat interval when adding an expense or income.</p>') +
      '</div>';

    // Categories manager
    html += '<div class="card"><h2>Categories</h2>' +
      '<p class="k" style="margin-top:0">Tap a category to remove it (past entries keep their label).</p>' +
      [['e', 'Expense categories', S.cats.e], ['i', 'Income categories', S.cats.i]].map(function (grp) {
        return '<div class="k" style="margin:8px 0 5px">' + grp[1] + '</div><div class="chips">' +
          Object.keys(grp[2]).map(function (c) {
            var meta = grp[2][c];
            return '<button type="button" data-action="del-cat" data-kind="' + grp[0] + '" data-name="' + esc(c) + '" style="border-color:' + esc(meta[0]) + '66">' +
              esc(meta[1]) + ' ' + esc(c) + ' ✕</button>';
          }).join('') + '</div>';
      }).join('') +
      '<div style="border-top:1px solid var(--line);padding-top:10px;margin-top:6px">' +
      '<label for="cn">Add custom category</label>' +
      '<div class="chips" style="margin-bottom:6px">' + PRESET_EMOJIS.slice(0, 10).map(function (em) {
        return '<button type="button" data-action="pick-cat-emoji" data-emoji="' + em + '" style="padding:5px 9px;min-height:32px">' + em + '</button>';
      }).join('') + '</div>' +
      '<div style="display:flex;gap:6px">' +
      '<input id="ce" aria-label="Category emoji" style="width:66px;text-align:center" maxlength="4" value="🏷️">' +
      '<input id="cn" placeholder="Category name">' +
      '<input id="cc" aria-label="Category color" type="color" value="#3a5ba0" style="width:56px;padding:3px">' +
      '</div>' +
      '<div class="seg" style="margin-bottom:0">' +
      '<button type="button" data-action="add-cat" data-kind="e">Add expense</button>' +
      '<button type="button" data-action="add-cat" data-kind="i">Add income</button>' +
      '</div></div></div>';

    // Preferences & Theme
    html += '<div class="card"><h2>Appearance &amp; preferences</h2>' +
      '<label>Theme</label>' +
      '<div class="seg">' +
      [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(function (th) {
        return '<button type="button" class="' + (set.theme === th[0] ? 'on' : '') + '" data-action="set-theme" data-val="' + th[0] + '">' + th[1] + '</button>';
      }).join('') +
      '</div>' +
      '<div class="grid-2">' +
      '<div><label for="cur-sel">Currency</label><select id="cur-sel">' +
      [['₹', '₹ (INR)'], ['$', '$ (USD)'], ['€', '€ (EUR)'], ['£', '£ (GBP)'], ['¥', '¥ (JPY)']].map(function (c) {
        return '<option value="' + c[0] + '" ' + (set.currency === c[0] ? 'selected' : '') + '>' + c[1] + '</option>';
      }).join('') +
      '</select></div>' +
      '<div><label for="ws-sel">Week starts</label><select id="ws-sel">' +
      '<option value="1" ' + (set.weekStart === 1 ? 'selected' : '') + '>Monday</option>' +
      '<option value="0" ' + (set.weekStart === 0 ? 'selected' : '') + '>Sunday</option>' +
      '</select></div></div></div>';

    // Security / App PIN lock
    html += '<div class="card"><h2>App PIN lock</h2>' +
      '<p class="k" style="margin-top:0">Protect your balances on this device with a 4-digit PIN.</p>' +
      (set.pinHash
        ? '<label class="check-row"><input type="checkbox" id="set-lock-open" ' + (set.lockOnOpen ? 'checked' : '') + '><span>Require PIN every time Spendly opens</span></label>' +
          '<div class="btn-row"><button type="button" class="btn alt" data-action="setup-pin">Change PIN</button>' +
          '<button type="button" class="btn del" data-action="remove-pin">Remove PIN</button></div>'
        : '<button type="button" class="btn alt" data-action="setup-pin">Set 4-digit PIN</button>') +
      '</div>';

    // Money Manager CSV Import & Export
    html += '<div class="card"><h2>Import &amp; export</h2>' +
      '<p class="k" style="margin-top:0">Import your Money Manager CSV/TSV export or export Spendly data for spreadsheets.</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn" data-action="open-import">Import Money Manager CSV</button>' +
      '</div>' +
      '<div class="btn-row" style="margin-top:8px">' +
      '<button type="button" class="btn alt" data-action="copy-csv">Copy CSV</button>' +
      '<button type="button" class="btn alt" data-action="dl-csv">Download CSV</button>' +
      '</div></div>';

    // Backup & Restore JSON
    html += '<div class="card"><h2>Backup &amp; restore (JSON)</h2>' +
      '<p class="k" style="margin-top:0">Your data stays locally on this device. Back up regularly before uninstalling or switching phones.</p>' +
      '<div class="btn-row" style="margin-bottom:8px">' +
      '<button type="button" class="btn alt" data-action="copy-json">Copy backup</button>' +
      '<button type="button" class="btn alt" data-action="dl-json">Download .json</button>' +
      '</div>' +
      '<label for="json-file">Or restore from a .json backup file</label>' +
      '<input id="json-file" type="file" accept=".json,application/json">' +
      '<label for="bk">Or paste backup text</label>' +
      '<textarea id="bk" rows="3" placeholder="Paste Spendly JSON backup here…"></textarea>' +
      '<div class="err" id="bke"></div>' +
      '<button type="button" class="btn alt" data-action="restore-text">Restore from pasted text</button>' +
      '</div>';

    // Demo & Danger zone
    html += '<div class="card"><h2>Sample data &amp; reset</h2>' +
      '<p class="k" style="margin-top:0">Load 4 months of sample transactions, budgets, and accounts, or erase everything to start clean.</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn alt" data-action="load-demo">Load sample data</button>' +
      '<button type="button" class="btn del" data-action="confirm-wipe">Delete all data</button>' +
      '</div></div>';

    return html;
  }

  /* ---------------- Sheets & Native Dialogs ---------------- */

  function openSheetDialog() {
    var dlg = $('#sheet-dialog');
    if (dlg && !dlg.open) dlg.showModal();
  }

  function closeSheetDialog() {
    var dlg = $('#sheet-dialog');
    if (dlg && dlg.open) dlg.close();
    sheetState = null;
    importPreview = null;
  }

  function openTxSheet(id, preset) {
    var existing = id && S.tx.filter(function (x) { return x.id === id; })[0];
    if (existing) {
      sheetState = {
        kind: 'tx',
        id: existing.id,
        t: existing.t,
        a: String(existing.a),
        c: existing.c,
        n: existing.n || '',
        ac: existing.ac,
        to: existing.to || (S.acc[1] || S.acc[0]).id,
        d: existing.d,
        freq: '',
        calcOpen: false
      };
    } else {
      var defAcc = filterAcc || S.acc[0].id;
      var defTo = (S.acc.filter(function (a) { return a.id !== defAcc; })[0] || S.acc[0]).id;
      sheetState = {
        kind: 'tx',
        id: null,
        t: (preset && preset.t) || 'e',
        a: (preset && preset.a != null) ? String(preset.a) : '',
        c: (preset && preset.c) || Object.keys(S.cats.e)[0] || 'Other',
        n: (preset && preset.n) || '',
        ac: (preset && preset.ac) || defAcc,
        to: (preset && preset.to) || defTo,
        d: (preset && preset.d) || (tab === 'home' && mode === 'd' ? anchor : (tab === 'cal' ? calSelected : todayStr())),
        freq: '',
        calcOpen: false
      };
    }
    drawTxSheet();
    openSheetDialog();
    var amtEl = $('#amt');
    if (amtEl && !existing) setTimeout(function () { amtEl.focus(); }, 30);
  }

  function drawTxSheet() {
    var s = sheetState;
    var isTr = s.t === 't';
    var catsMap = s.t === 'e' ? S.cats.e : S.cats.i;
    if (!isTr && !catsMap[s.c]) s.c = Object.keys(catsMap)[0] || 'Other';

    var accChips = function (field, title) {
      return '<div class="field"><label>' + title + '</label><div class="chips">' +
        S.acc.map(function (a) {
          return '<button type="button" class="' + (s[field] === a.id ? 'on' : '') + '" data-action="tx-acc" data-field="' + field + '" data-val="' + esc(a.id) + '">' +
            ACCOUNT_TYPES[a.type].icon + ' ' + esc(a.name) + '</button>';
        }).join('') + '</div></div>';
    };

    var noteChips = !isTr && NOTE_SUGGESTIONS[s.c]
      ? '<div class="chips">' + NOTE_SUGGESTIONS[s.c].map(function (nt) {
          return '<button type="button" class="' + (s.n === nt ? 'on' : '') + '" data-action="tx-note-chip" data-val="' + esc(nt) + '">' + esc(nt) + '</button>';
        }).join('') + '</div>'
      : '';

    var calcPad = s.calcOpen
      ? '<div class="calc-grid">' +
        ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '.', '0', '⌫', '+'].map(function (k) {
          var isOp = '/*-+⌫'.indexOf(k) > -1;
          return '<button type="button" class="' + (isOp ? 'op' : '') + '" data-action="calc-key" data-key="' + k + '">' + k + '</button>';
        }).join('') +
        '<button type="button" class="op" data-action="calc-key" data-key="C" style="grid-column:span 2">Clear</button>' +
        '<button type="button" class="eq" data-action="calc-key" data-key="=" style="grid-column:span 2">=</button>' +
        '</div>'
      : '';

    var today = todayStr();
    var yest = addDays(today, -1);

    $('#shin').innerHTML =
      '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + (s.id ? 'Edit transaction' : 'New transaction') + '</h1>' +
      '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
      '<div class="seg">' +
      [['e', 'Expense'], ['i', 'Income'], ['t', 'Transfer']].map(function (x) {
        return '<button type="button" class="' + (s.t === x[0] ? 'on ' + x[0] : '') + '" data-action="tx-type" data-val="' + x[0] + '">' + x[1] + '</button>';
      }).join('') +
      '</div>' +
      '<label for="amt">Amount (' + esc(S.set.currency) + ' · supports 120+45)</label>' +
      '<div class="amt-row">' +
      '<input class="big" id="amt" type="text" inputmode="decimal" placeholder="0" value="' + esc(s.a) + '" autocomplete="off">' +
      '<button type="button" class="scope-btn ' + (s.calcOpen ? 'on' : '') + '" data-action="toggle-calc" aria-label="Toggle calculator">🧮</button>' +
      '</div>' +
      calcPad +
      (isTr ? '' : '<label>Category</label><div class="chips">' + Object.keys(catsMap).map(function (c) {
        var meta = catsMap[c];
        return '<button type="button" class="' + (s.c === c ? 'on' : '') + '" data-action="tx-cat" data-val="' + esc(c) + '">' +
          esc(meta[1]) + ' ' + esc(c) + '</button>';
      }).join('') + '</div>') +
      accChips('ac', isTr ? 'From account' : 'Account') +
      (isTr ? accChips('to', 'To account') : '') +
      '<label for="nt">Note (optional)</label>' +
      '<input id="nt" type="text" placeholder="e.g. Lunch, Metro card…" value="' + esc(s.n) + '">' +
      noteChips +
      '<div style="display:flex;gap:8px;align-items:flex-end">' +
      '<div style="flex:1"><label for="dt">Date</label><input type="date" id="dt" value="' + esc(s.d) + '" style="margin-bottom:0"></div>' +
      '<button type="button" class="scope-btn ' + (s.d === today ? 'on' : '') + '" data-action="tx-date-quick" data-val="' + today + '">Today</button>' +
      '<button type="button" class="scope-btn ' + (s.d === yest ? 'on' : '') + '" data-action="tx-date-quick" data-val="' + yest + '">Yesterday</button>' +
      '</div>' +
      (!s.id && !isTr
        ? '<div style="margin-top:10px"><label for="rec-freq">Repeat</label><select id="rec-freq">' +
          [['', 'Does not repeat'], ['d', 'Every day'], ['w', 'Every week'], ['m', 'Every month'], ['y', 'Every year']].map(function (opt) {
            return '<option value="' + opt[0] + '" ' + (s.freq === opt[0] ? 'selected' : '') + '>' + opt[1] + '</option>';
          }).join('') + '</select></div>'
        : '<div style="height:10px"></div>') +
      '<div class="err" id="she" role="alert"></div>' +
      '<button type="button" class="btn" data-action="save-tx">Save</button>' +
      (s.id
        ? '<div class="btn-row"><button type="button" class="btn alt" data-action="dup-tx">Duplicate</button>' +
          '<button type="button" class="btn del" data-action="del-tx">Delete</button></div>'
        : '');
  }

  function openAccountDetail(id) {
    var acc = accById(id);
    var nw = netWorthSummary(S);
    var bal = nw.balances[acc.id] || 0;
    var tx = S.tx.filter(function (t) { return t.ac === acc.id || (t.t === 't' && t.to === acc.id); })
      .sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });

    $('#shin').innerHTML =
      '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + ACCOUNT_TYPES[acc.type].icon + ' ' + esc(acc.name) + '</h1>' +
      '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
      '<div class="card"><div class="k">Current balance · ' + esc(ACCOUNT_TYPES[acc.type].label) + '</div>' +
      '<div class="v ' + (bal < 0 ? 'sp' : '') + '" style="font-size:24px">' + formatSigned(bal, S.set) + '</div>' +
      '<div class="k" style="margin-top:4px">Opening balance: ' + formatSigned(acc.open, S.set) + ' · ' + tx.length + ' transactions</div>' +
      '</div>' +
      '<div class="btn-row" style="margin-bottom:12px">' +
      '<button type="button" class="btn alt" data-action="add-for-acc" data-id="' + esc(acc.id) + '">+ Add entry</button>' +
      '<button type="button" class="btn alt" data-action="edit-acc" data-id="' + esc(acc.id) + '">Edit account</button>' +
      '</div>' +
      (tx.length ? tx.slice(0, 60).map(function (t) { return txRowHTML(t, true); }).join('') : '<div class="empty">No transactions in this account yet.</div>');
    openSheetDialog();
  }

  function openAccountEditor(id) {
    var existing = id && S.acc.filter(function (a) { return a.id === id; })[0];
    sheetState = existing
      ? cloneObj(existing)
      : { id: null, name: '', type: 'bank', open: '', limit: '', billDay: '', dueDay: '' };
    sheetState.kind = 'acc';
    drawAccountEditor();
    openSheetDialog();
  }

  function drawAccountEditor() {
    var a = sheetState;
    var isCC = a.type === 'credit';
    $('#shin').innerHTML =
      '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + (a.id ? 'Edit account' : 'New account') + '</h1>' +
      '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
      '<label for="acc-name">Account name</label>' +
      '<input id="acc-name" placeholder="e.g. HDFC savings, SBI Card" value="' + esc(a.name) + '">' +
      '<label>Account type</label>' +
      '<div class="chips">' + Object.keys(ACCOUNT_TYPES).map(function (k) {
        return '<button type="button" class="' + (a.type === k ? 'on' : '') + '" data-action="acc-type" data-val="' + k + '">' +
          ACCOUNT_TYPES[k].icon + ' ' + ACCOUNT_TYPES[k].label + '</button>';
      }).join('') + '</div>' +
      '<label for="acc-open">Opening balance (use negative e.g. -5000 for existing card dues)</label>' +
      '<input id="acc-open" type="number" inputmode="decimal" value="' + esc(a.open === 0 ? '' : a.open) + '" placeholder="0">' +
      (isCC
        ? '<label for="acc-limit">Credit limit (optional)</label>' +
          '<input id="acc-limit" type="number" inputmode="decimal" value="' + esc(a.limit || '') + '" placeholder="e.g. 100000">' +
          '<div class="grid-2">' +
          '<div><label for="acc-bill">Statement day (1–28)</label><input id="acc-bill" type="number" min="1" max="28" inputmode="numeric" value="' + esc(a.billDay || '') + '" placeholder="e.g. 20"></div>' +
          '<div><label for="acc-due">Due day (1–28)</label><input id="acc-due" type="number" min="1" max="28" inputmode="numeric" value="' + esc(a.dueDay || '') + '" placeholder="e.g. 5"></div>' +
          '</div>'
        : '') +
      '<div class="err" id="she" role="alert"></div>' +
      '<button type="button" class="btn" data-action="save-acc">Save account</button>' +
      (a.id ? '<button type="button" class="btn del" data-action="del-acc">Delete account</button>' : '');
  }

  function openCategoryDrilldown(type, catName) {
    var r = rangeFor(mode, anchor, S.set.weekStart, customRange);
    var list = S.tx.filter(function (t) {
      return t.t === type && t.c === catName && txInScope(t, r, insAccount) && (!insAccount || t.ac === insAccount);
    }).sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
    var total = sumAmounts(list);
    var meta = catMeta(type, catName);

    $('#shin').innerHTML =
      '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + esc(meta[1]) + ' ' + esc(catName) + '</h1>' +
      '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
      '<div class="card"><div class="k">' + esc(formatPeriodLabel(mode, anchor, r, S.set.locale)) + ' · ' + list.length + ' entries</div>' +
      '<div class="v ' + (type === 'e' ? 'sp' : 'in') + '">' + (type === 'e' ? '−' : '+') + formatMoney(total, S.set) + '</div></div>' +
      list.map(function (t) { return txRowHTML(t, true); }).join('');
    openSheetDialog();
  }

  function openImportSheet() {
    importPreview = null;
    $('#shin').innerHTML =
      '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Import CSV / Money Manager</h1>' +
      '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
      '<p class="k" style="margin-top:0">Export CSV/Excel-CSV from Money Manager (or Spendly), then choose the file or paste the CSV text below.</p>' +
      '<label for="csv-file">Pick a .csv or .tsv file</label>' +
      '<input id="csv-file" type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values">' +
      '<label for="csv-text">Or paste CSV / TSV text</label>' +
      '<textarea id="csv-text" rows="5" placeholder="Date,Account,Category,Note,INR,Income/Expense&#10;16/12/2026,Cash,Food,Lunch,180,Expense"></textarea>' +
      '<button type="button" class="btn alt" data-action="preview-csv">Preview import</button>' +
      '<div id="csv-preview" style="margin-top:10px"></div>';
    openSheetDialog();
  }

  function openCustomRangeSheet() {
    $('#shin').innerHTML =
      '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Custom date range</h1>' +
      '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
      '<label for="cr-start">Start date</label>' +
      '<input id="cr-start" type="date" value="' + esc(customRange[0]) + '">' +
      '<label for="cr-end">End date</label>' +
      '<input id="cr-end" type="date" value="' + esc(customRange[1]) + '">' +
      '<div class="err" id="she" role="alert"></div>' +
      '<button type="button" class="btn" data-action="apply-custom-range">Apply range</button>';
    openSheetDialog();
  }

  function openConfirmDialog(title, message, actionLabel, onConfirm) {
    var dlg = $('#confirm-dialog');
    $('#confirm-body').innerHTML =
      '<h1 id="confirm-title" style="font-size:18px;margin-bottom:8px">' + esc(title) + '</h1>' +
      '<p class="k" style="font-size:14px;margin:0 0 14px">' + esc(message) + '</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn alt" id="confirm-cancel" autofocus>Cancel</button>' +
      '<button type="button" class="btn del" id="confirm-ok" style="margin-top:8px">' + esc(actionLabel) + '</button>' +
      '</div>';
    $('#confirm-cancel').onclick = function () { dlg.close(); };
    $('#confirm-ok').onclick = function () { dlg.close(); onConfirm(); };
    dlg.showModal();
  }

  /* ---------------- PIN Lock Screen ---------------- */

  function openPinPrompt(modeName) {
    var dlg = $('#pin-dialog');
    pinBuffer = '';
    if (modeName === 'setup') {
      pinSetupState = { step: 1, first: '', error: '' };
    }
    drawPinPrompt(modeName);
    if (!dlg.open) dlg.showModal();
  }

  function drawPinPrompt(modeName) {
    var title = modeName === 'unlock'
      ? 'Enter Spendly PIN'
      : (pinSetupState.step === 1 ? 'Choose a 4-digit PIN' : 'Confirm your 4-digit PIN');
    var errText = modeName === 'unlock' ? (pinSetupState.error || '') : pinSetupState.error;
    var dots = [0, 1, 2, 3].map(function (i) {
      return '<span class="' + (i < pinBuffer.length ? 'filled' : '') + '"></span>';
    }).join('');
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', modeName === 'setup' ? 'Cancel' : '', '0', '⌫'];

    $('#pin-body').innerHTML =
      '<div style="font-size:32px;margin-bottom:6px">🔒</div>' +
      '<h1 id="pin-title" style="font-size:19px">' + esc(title) + '</h1>' +
      '<div class="pin-dots" aria-label="' + pinBuffer.length + ' of 4 digits entered">' + dots + '</div>' +
      '<div class="err" role="alert" style="min-height:20px">' + esc(errText) + '</div>' +
      '<div class="pin-pad">' +
      keys.map(function (k) {
        if (!k) return '<span></span>';
        return '<button type="button" data-action="pin-key" data-mode="' + modeName + '" data-key="' + esc(k) + '">' + esc(k) + '</button>';
      }).join('') +
      '</div>';
  }

  function handlePinKey(modeName, key) {
    if (key === 'Cancel') {
      $('#pin-dialog').close();
      return;
    }
    if (key === '⌫') {
      pinBuffer = pinBuffer.slice(0, -1);
      pinSetupState.error = '';
      drawPinPrompt(modeName);
      return;
    }
    if (!/^\d$/.test(key) || pinBuffer.length >= 4) return;
    pinBuffer += key;
    pinSetupState.error = '';
    drawPinPrompt(modeName);

    if (pinBuffer.length === 4) {
      if (modeName === 'unlock') {
        var attempt = pinBuffer;
        hashPinAsync(attempt, S.set.pinSalt).then(function (h) {
          if (h === S.set.pinHash) {
            isUnlocked = true;
            try { sessionStorage.setItem(UNLOCK_SESSION_KEY, '1'); } catch (e) {}
            $('#pin-dialog').close();
            render();
          } else {
            pinBuffer = '';
            pinSetupState.error = 'Incorrect PIN. Try again.';
            drawPinPrompt('unlock');
          }
        });
      } else {
        if (pinSetupState.step === 1) {
          pinSetupState.first = pinBuffer;
          pinSetupState.step = 2;
          pinBuffer = '';
          drawPinPrompt('setup');
        } else if (pinBuffer !== pinSetupState.first) {
          pinSetupState.step = 1;
          pinSetupState.first = '';
          pinSetupState.error = 'PINs did not match. Start over.';
          pinBuffer = '';
          drawPinPrompt('setup');
        } else {
          var newPin = pinBuffer;
          var salt = randomSalt();
          hashPinAsync(newPin, salt).then(function (h) {
            S.set.pinSalt = salt;
            S.set.pinHash = h;
            S.set.lockOnOpen = true;
            isUnlocked = true;
            try { sessionStorage.setItem(UNLOCK_SESSION_KEY, '1'); } catch (e) {}
            saveState();
            $('#pin-dialog').close();
            render();
            showToast('4-digit PIN enabled');
          });
        }
      }
    }
  }

  /* ---------------- Main Render ---------------- */

  function render() {
    var r = rangeFor(mode, anchor, S.set.weekStart, customRange);
    var periodTx = S.tx.filter(function (t) { return txInScope(t, r, filterAcc); });
    var E = sumAmounts(periodTx.filter(function (t) { return t.t === 'e' && (!filterAcc || t.ac === filterAcc); }));
    var I = sumAmounts(periodTx.filter(function (t) { return t.t === 'i' && (!filterAcc || t.ac === filterAcc); }));

    var html = '';
    if (tab === 'cal') html = renderCalendar();
    else if (tab === 'acc') html = renderAccounts();
    else if (tab === 'more') html = renderMore();
    else if (tab === 'ins') html = renderHeader('Insights', r) + renderInsights(r, periodTx, E, I);
    else html = renderHeader('Spendly', r) + renderHome(r, periodTx, E, I);

    $('#app').innerHTML = html;

    var navItems = [
      ['home', '🏠', 'Home'],
      ['cal', '📅', 'Calendar'],
      ['ins', '📊', 'Insights'],
      ['acc', '💳', 'Accounts'],
      ['more', '⚙️', 'More']
    ];
    $('#nav').innerHTML = navItems.map(function (item) {
      var active = tab === item[0];
      return '<button type="button" class="' + (active ? 'on' : '') + '"' + (active ? ' aria-current="page"' : '') +
        ' data-action="nav" data-tab="' + item[0] + '">' +
        '<span aria-hidden="true">' + item[1] + '</span>' + item[2] + '</button>';
    }).join('');

    $('#fab').style.display = tab === 'more' || tab === 'acc' ? 'none' : 'grid';
  }

  /* ---------------- Event Delegation & Light-Dismiss Fallback ---------------- */

  function setupDialogFallbacks() {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      document.querySelectorAll('dialog[closedby="any"]').forEach(function (dlg) {
        var downOut = false;
        var isOutside = function (e) {
          var rect = dlg.getBoundingClientRect();
          return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
        };
        dlg.addEventListener('pointerdown', function (e) { downOut = isOutside(e); });
        dlg.addEventListener('pointerup', function (e) { if (downOut && isOutside(e)) dlg.close(); });
      });
    }
    var sheetDlg = $('#sheet-dialog');
    sheetDlg.addEventListener('close', function () {
      sheetDlg.returnValue = '';
      sheetState = null;
      importPreview = null;
    });
    var confirmDlg = $('#confirm-dialog');
    confirmDlg.addEventListener('close', function () { confirmDlg.returnValue = ''; });
    var pinDlg = $('#pin-dialog');
    pinDlg.addEventListener('cancel', function (e) {
      if (S.set.pinHash && S.set.lockOnOpen && !isUnlocked) {
        e.preventDefault();
      }
    });
  }

  function downloadFile(filename, mime, text) {
    var blob = new Blob([text], { type: mime });
    if (navigator.share && typeof File !== 'undefined') {
      try {
        var f = new File([blob], filename, { type: mime });
        if (!navigator.canShare || navigator.canShare({ files: [f] })) {
          navigator.share({ files: [f], title: filename }).catch(function () {});
          return;
        }
      } catch (e) {}
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('Downloaded ' + filename);
  }

  function copyToClipboard(text, labelText) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(labelText + ' copied');
      }).catch(function () {
        showToast('Copy blocked — select and copy from the box');
      });
    } else {
      showToast('Select the text box to copy manually');
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var act = btn.getAttribute('data-action');

    if (act === 'nav') {
      tab = btn.getAttribute('data-tab');
      render();
      return;
    }
    if (act === 'set-mode') {
      var m = btn.getAttribute('data-mode');
      mode = m;
      chartFocus = { cashflow: null, balance: null, weekday: null, year: null };
      if (m === 'c') openCustomRangeSheet();
      render();
      return;
    }
    if (act === 'move-period') {
      anchor = shiftAnchor(mode, anchor, Number(btn.getAttribute('data-dir')) || 0);
      chartFocus = { cashflow: null, balance: null, weekday: null, year: null };
      render();
      return;
    }
    if (act === 'jump-today') {
      anchor = todayStr();
      render();
      return;
    }
    if (act === 'pick-custom-range') {
      openCustomRangeSheet();
      return;
    }
    if (act === 'apply-custom-range') {
      var sVal = $('#cr-start').value;
      var eVal = $('#cr-end').value;
      if (!isValidYMD(sVal) || !isValidYMD(eVal)) {
        $('#she').textContent = 'Pick valid start and end dates.';
        return;
      }
      customRange = sVal <= eVal ? [sVal, eVal] : [eVal, sVal];
      closeSheetDialog();
      render();
      return;
    }
    if (act === 'toggle-search-scope') {
      searchAllDates = !searchAllDates;
      render();
      return;
    }
    if (act === 'set-ftype') {
      filterType = btn.getAttribute('data-val') || '';
      render();
      return;
    }
    if (act === 'set-facc') {
      filterAcc = btn.getAttribute('data-val') || '';
      render();
      return;
    }
    if (act === 'set-ins-acc') {
      insAccount = btn.getAttribute('data-val') || '';
      chartFocus = { cashflow: null, balance: null, weekday: null, year: null };
      render();
      return;
    }
    if (act === 'edit-tx') {
      openTxSheet(btn.getAttribute('data-id'));
      return;
    }
    if (act === 'pay-card') {
      var cid = btn.getAttribute('data-id');
      var camt = btn.getAttribute('data-amt');
      var bank = S.acc.filter(function (a) { return a.id !== cid && a.type === 'bank'; })[0] ||
        S.acc.filter(function (a) { return a.id !== cid; })[0];
      openTxSheet(null, { t: 't', a: camt, ac: bank ? bank.id : S.acc[0].id, to: cid, n: 'Credit card bill payment' });
      return;
    }
    if (act === 'move-cal') {
      anchor = shiftAnchor('m', anchor, Number(btn.getAttribute('data-dir')) || 0);
      render();
      return;
    }
    if (act === 'cal-today') {
      anchor = todayStr();
      calSelected = todayStr();
      render();
      return;
    }
    if (act === 'select-cal-day') {
      calSelected = btn.getAttribute('data-date');
      render();
      return;
    }
    if (act === 'open-day-home') {
      anchor = btn.getAttribute('data-date');
      mode = 'd';
      tab = 'home';
      render();
      return;
    }
    if (act === 'add-on-date') {
      openTxSheet(null, { d: btn.getAttribute('data-date') });
      return;
    }
    if (act === 'chart-hit') {
      var chId = btn.getAttribute('data-chart');
      var idx = Number(btn.getAttribute('data-idx'));
      chartFocus[chId] = chartFocus[chId] === idx ? null : idx;
      render();
      return;
    }
    if (act === 'drill-cat') {
      openCategoryDrilldown(btn.getAttribute('data-type'), btn.getAttribute('data-cat'));
      return;
    }
    if (act === 'view-acc') {
      openAccountDetail(btn.getAttribute('data-id'));
      return;
    }
    if (act === 'add-for-acc') {
      openTxSheet(null, { ac: btn.getAttribute('data-id') });
      return;
    }
    if (act === 'new-acc') {
      openAccountEditor(null);
      return;
    }
    if (act === 'edit-acc') {
      openAccountEditor(btn.getAttribute('data-id'));
      return;
    }
    if (act === 'close-sheet') {
      closeSheetDialog();
      return;
    }

    // Transaction Sheet actions
    if (act === 'tx-type') {
      sheetState.t = btn.getAttribute('data-val');
      if (sheetState.t !== 't') {
        var cmap = sheetState.t === 'e' ? S.cats.e : S.cats.i;
        sheetState.c = Object.keys(cmap)[0] || 'Other';
      }
      drawTxSheet();
      return;
    }
    if (act === 'tx-cat') {
      sheetState.c = btn.getAttribute('data-val');
      drawTxSheet();
      return;
    }
    if (act === 'tx-acc') {
      sheetState[btn.getAttribute('data-field')] = btn.getAttribute('data-val');
      drawTxSheet();
      return;
    }
    if (act === 'tx-note-chip') {
      sheetState.n = btn.getAttribute('data-val');
      var ntEl = $('#nt');
      if (ntEl) ntEl.value = sheetState.n;
      drawTxSheet();
      return;
    }
    if (act === 'tx-date-quick') {
      sheetState.d = btn.getAttribute('data-val');
      drawTxSheet();
      return;
    }
    if (act === 'toggle-calc') {
      sheetState.calcOpen = !sheetState.calcOpen;
      drawTxSheet();
      return;
    }
    if (act === 'calc-key') {
      var k = btn.getAttribute('data-key');
      var cur = String(sheetState.a || '');
      if (k === 'C') sheetState.a = '';
      else if (k === '⌫') sheetState.a = cur.slice(0, -1);
      else if (k === '=') {
        var res = evalAmountExpr(cur);
        if (isFinite(res) && res > 0) sheetState.a = String(res);
      } else {
        sheetState.a = cur + k;
      }
      drawTxSheet();
      return;
    }
    if (act === 'save-tx') {
      if ($('#amt')) sheetState.a = $('#amt').value;
      if ($('#nt')) sheetState.n = $('#nt').value;
      if ($('#dt')) sheetState.d = $('#dt').value;
      if ($('#rec-freq')) sheetState.freq = $('#rec-freq').value;
      var parsedAmt = evalAmountExpr(sheetState.a);
      if (!(parsedAmt > 0)) {
        $('#she').textContent = 'Enter a valid amount greater than 0.';
        return;
      }
      if (!isValidYMD(sheetState.d)) {
        $('#she').textContent = 'Pick a valid date.';
        return;
      }
      if (sheetState.t === 't' && sheetState.ac === sheetState.to) {
        $('#she').textContent = 'Choose two different accounts for a transfer.';
        return;
      }
      var wasEdit = Boolean(sheetState.id);
      var obj = {
        id: sheetState.id || ('t' + Date.now()),
        t: sheetState.t,
        a: parsedAmt,
        c: sheetState.t === 't' ? 'Transfer' : sheetState.c,
        n: (sheetState.n || '').trim(),
        d: sheetState.d,
        ac: sheetState.ac,
        to: sheetState.t === 't' ? sheetState.to : undefined
      };
      if (sheetState.id) {
        S.tx = S.tx.map(function (x) { return x.id === sheetState.id ? obj : x; });
      } else {
        S.tx.push(obj);
        if (sheetState.freq && sheetState.t !== 't') {
          var pDate = parseYMD(obj.d);
          S.rec.push({
            id: Date.now(),
            t: obj.t,
            ac: obj.ac,
            a: obj.a,
            c: obj.c,
            n: obj.n,
            freq: sheetState.freq,
            day: pDate.d,
            from: sheetState.freq === 'm' ? obj.d.slice(0, 7) : obj.d
          });
          materializeRecurring(S);
        }
      }
      saveState();
      anchor = obj.d;
      calSelected = obj.d;
      closeSheetDialog();
      render();
      showToast(wasEdit ? 'Transaction updated' : 'Transaction saved');
      return;
    }
    if (act === 'dup-tx') {
      var dup = {
        id: 't' + Date.now(),
        t: sheetState.t,
        a: evalAmountExpr(sheetState.a) || 1,
        c: sheetState.t === 't' ? 'Transfer' : sheetState.c,
        n: (sheetState.n || '').trim(),
        d: todayStr(),
        ac: sheetState.ac,
        to: sheetState.t === 't' ? sheetState.to : undefined
      };
      S.tx.push(dup);
      saveState();
      anchor = dup.d;
      closeSheetDialog();
      render();
      showToast('Duplicated for today');
      return;
    }
    if (act === 'del-tx') {
      var delId = sheetState.id;
      var removed = S.tx.filter(function (x) { return x.id === delId; })[0];
      if (!removed) return;
      undoBackup = removed;
      S.tx = S.tx.filter(function (x) { return x.id !== delId; });
      saveState();
      closeSheetDialog();
      render();
      showToast('Transaction deleted', true);
      return;
    }
    if (act === 'undo-delete') {
      if (undoBackup) {
        S.tx.push(undoBackup);
        undoBackup = null;
        saveState();
        $('#toast').hidden = true;
        render();
        showToast('Restored transaction');
      }
      return;
    }

    // Account editor actions
    if (act === 'acc-type') {
      sheetState.type = btn.getAttribute('data-val');
      drawAccountEditor();
      return;
    }
    if (act === 'save-acc') {
      var nameVal = ($('#acc-name').value || '').trim();
      if (!nameVal) {
        $('#she').textContent = 'Enter an account name.';
        return;
      }
      var isCC = sheetState.type === 'credit';
      var openVal = parseFloat($('#acc-open').value) || 0;
      var limitVal = isCC ? Math.max(0, parseFloat($('#acc-limit').value) || 0) : 0;
      var billVal = isCC ? Math.min(28, Math.max(0, parseInt($('#acc-bill').value, 10) || 0)) : 0;
      var dueVal = isCC ? Math.min(28, Math.max(0, parseInt($('#acc-due').value, 10) || 0)) : 0;
      var accObj = {
        id: sheetState.id || ('a' + Date.now()),
        name: nameVal,
        type: sheetState.type,
        open: openVal,
        limit: limitVal,
        billDay: billVal,
        dueDay: dueVal
      };
      if (sheetState.id) S.acc = S.acc.map(function (a) { return a.id === sheetState.id ? accObj : a; });
      else S.acc.push(accObj);
      saveState();
      closeSheetDialog();
      render();
      showToast('Account saved');
      return;
    }
    if (act === 'del-acc') {
      if (S.acc.length < 2) {
        $('#she').textContent = 'Keep at least one account.';
        return;
      }
      var aid = sheetState.id;
      if (S.tx.some(function (t) { return t.ac === aid || t.to === aid; }) || S.rec.some(function (r) { return r.ac === aid || r.to === aid; })) {
        $('#she').textContent = 'This account has transactions or repeating rules. Delete or move them first.';
        return;
      }
      S.acc = S.acc.filter(function (a) { return a.id !== aid; });
      if (filterAcc === aid) filterAcc = '';
      if (insAccount === aid) insAccount = '';
      saveState();
      closeSheetDialog();
      render();
      showToast('Account removed');
      return;
    }

    // More settings actions
    if (act === 'save-budget') {
      S.budget = Math.max(0, parseFloat($('#bud').value) || 0);
      saveState();
      render();
      showToast('Monthly budget saved');
      return;
    }
    if (act === 'save-cat-budgets') {
      S.cb = {};
      document.querySelectorAll('[data-cb-cat]').forEach(function (inp) {
        var c = inp.getAttribute('data-cb-cat');
        var v = parseFloat(inp.value);
        if (v > 0) S.cb[c] = v;
      });
      saveState();
      render();
      showToast('Category budgets saved');
      return;
    }
    if (act === 'del-rec') {
      var ridx = Number(btn.getAttribute('data-idx'));
      S.rec.splice(ridx, 1);
      saveState();
      render();
      showToast('Repeating rule removed');
      return;
    }
    if (act === 'pick-cat-emoji') {
      var ce = $('#ce');
      if (ce) ce.value = btn.getAttribute('data-emoji');
      return;
    }
    if (act === 'add-cat') {
      var kind = btn.getAttribute('data-kind');
      var cname = ($('#cn').value || '').trim();
      var cemoji = ($('#ce').value || '').trim() || '🏷️';
      var ccolor = ($('#cc').value || '#3a5ba0');
      var cmap = kind === 'e' ? S.cats.e : S.cats.i;
      if (!cname) { showToast('Enter a category name'); return; }
      if (cmap[cname]) { showToast('Category already exists'); return; }
      cmap[cname] = [ccolor, cemoji];
      saveState();
      render();
      showToast('Category added');
      return;
    }
    if (act === 'del-cat') {
      var dk = btn.getAttribute('data-kind');
      var dn = btn.getAttribute('data-name');
      var map = dk === 'e' ? S.cats.e : S.cats.i;
      if (Object.keys(map).length < 2) { showToast('Keep at least one category'); return; }
      delete map[dn];
      if (dk === 'e') delete S.cb[dn];
      saveState();
      render();
      showToast('Category deleted');
      return;
    }
    if (act === 'set-theme') {
      S.set.theme = btn.getAttribute('data-val');
      applyTheme(S.set.theme);
      saveState();
      render();
      return;
    }
    if (act === 'setup-pin') {
      openPinPrompt('setup');
      return;
    }
    if (act === 'remove-pin') {
      openConfirmDialog('Remove PIN lock?', 'Anyone opening Spendly on this phone will be able to view your data without entering a PIN.', 'Remove PIN', function () {
        S.set.pinHash = '';
        S.set.pinSalt = '';
        S.set.lockOnOpen = false;
        saveState();
        render();
        showToast('PIN lock removed');
      });
      return;
    }
    if (act === 'lock-now') {
      isUnlocked = false;
      try { sessionStorage.removeItem(UNLOCK_SESSION_KEY); } catch (err) {}
      openPinPrompt('unlock');
      return;
    }
    if (act === 'pin-key') {
      handlePinKey(btn.getAttribute('data-mode'), btn.getAttribute('data-key'));
      return;
    }
    if (act === 'open-import') {
      openImportSheet();
      return;
    }
    if (act === 'preview-csv') {
      var txt = $('#csv-text').value;
      var parsed = parseTransactionsCSV(txt);
      var box = $('#csv-preview');
      if (!parsed.ok) {
        importPreview = null;
        box.innerHTML = '<div class="err">' + esc(parsed.error) + '</div>';
        return;
      }
      importPreview = parsed.items;
      var expC = parsed.items.filter(function (x) { return x.t === 'e'; }).length;
      var incC = parsed.items.filter(function (x) { return x.t === 'i'; }).length;
      var trC = parsed.items.filter(function (x) { return x.t === 't'; }).length;
      box.innerHTML = '<div class="card">' +
        '<b>Detected ' + esc(parsed.format) + '</b>' +
        '<div class="k" style="margin:4px 0 8px">' + parsed.items.length + ' ready (' + expC + ' expenses, ' + incC + ' income, ' + trC + ' transfers)' +
        (parsed.skipped ? ' · ' + parsed.skipped + ' skipped' : '') + '</div>' +
        parsed.items.slice(0, 4).map(function (it) {
          return '<div class="k">' + esc(it.d) + ' · ' + esc(it.accName) + ' · ' + esc(it.c) + ' · ' + formatMoney(it.a, S.set) + '</div>';
        }).join('') +
        '</div><button type="button" class="btn" data-action="confirm-import">Import ' + parsed.items.length + ' transactions</button>';
      return;
    }
    if (act === 'confirm-import') {
      if (!importPreview || !importPreview.length) return;
      var stats = applyImportedItems(S, importPreview);
      saveState();
      closeSheetDialog();
      tab = 'home';
      render();
      showToast('Imported ' + stats.added + ' entries (' + stats.newAccounts + ' new accounts)');
      return;
    }
    if (act === 'copy-csv') {
      copyToClipboard(exportCSV(S), 'CSV');
      return;
    }
    if (act === 'dl-csv') {
      downloadFile('spendly-' + todayStr() + '.csv', 'text/csv;charset=utf-8', exportCSV(S));
      return;
    }
    if (act === 'copy-json') {
      copyToClipboard(JSON.stringify(S), 'Backup JSON');
      return;
    }
    if (act === 'dl-json') {
      downloadFile('spendly-backup-' + todayStr() + '.json', 'application/json', JSON.stringify(S, null, 2));
      return;
    }
    if (act === 'restore-text') {
      var rawBk = $('#bk').value;
      try {
        var restored = JSON.parse(rawBk);
        if (!restored || !Array.isArray(restored.tx)) throw new Error('Invalid');
        S = normalizeState(restored);
        S.seeded = true;
        materializeRecurring(S);
        applyTheme(S.set.theme);
        saveState();
        tab = 'home';
        render();
        showToast('Backup restored (' + S.tx.length + ' entries)');
      } catch (err) {
        $('#bke').textContent = 'That text is not a valid Spendly JSON backup.';
      }
      return;
    }
    if (act === 'load-demo') {
      openConfirmDialog('Load sample data?', 'This replaces your current transactions and accounts with 4 months of sample data.', 'Load sample', function () {
        seedDemoData(S);
        saveState();
        anchor = todayStr();
        tab = 'home';
        render();
        showToast('Sample data loaded');
      });
      return;
    }
    if (act === 'confirm-wipe') {
      openConfirmDialog('Delete all data?', 'This permanently erases all transactions, budgets, recurring rules, and custom accounts on this device.', 'Delete everything', function () {
        var keepTheme = S.set.theme;
        var keepCur = S.set.currency;
        S = normalizeState({ tx: [], budget: 0, seeded: true, set: { theme: keepTheme, currency: keepCur } });
        saveState();
        anchor = todayStr();
        tab = 'home';
        render();
        showToast('All data deleted');
      });
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'qs') {
      searchQuery = t.value;
      var listEl = $('#tx-list');
      if (listEl) {
        var r = rangeFor(mode, anchor, S.set.weekStart, customRange);
        var src = searchAllDates ? S.tx : S.tx.filter(function (tx) { return txInScope(tx, r, filterAcc); });
        listEl.innerHTML = txListHTML(src, true);
      }
    } else if (t.id === 'amt' && sheetState) {
      sheetState.a = t.value;
    } else if (t.id === 'nt' && sheetState) {
      sheetState.n = t.value;
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'dt' && sheetState) {
      sheetState.d = t.value;
    } else if (t.id === 'rec-freq' && sheetState) {
      sheetState.freq = t.value;
    } else if (t.id === 'set-carry') {
      S.set.carry = t.checked;
      saveState();
      render();
    } else if (t.id === 'set-bcarry') {
      S.set.bcarry = t.checked;
      saveState();
      render();
    } else if (t.id === 'set-lock-open') {
      S.set.lockOnOpen = t.checked;
      saveState();
    } else if (t.id === 'cur-sel') {
      S.set.currency = t.value;
      S.set.locale = t.value === '₹' ? 'en-IN' : 'en-US';
      saveState();
      render();
    } else if (t.id === 'ws-sel') {
      S.set.weekStart = Number(t.value) === 0 ? 0 : 1;
      saveState();
      render();
    } else if (t.id === 'csv-file' && t.files && t.files[0]) {
      var reader = new FileReader();
      reader.onload = function () {
        var ta = $('#csv-text');
        if (ta) ta.value = String(reader.result || '');
      };
      reader.readAsText(t.files[0]);
    } else if (t.id === 'json-file' && t.files && t.files[0]) {
      var jr = new FileReader();
      jr.onload = function () {
        var ta = $('#bk');
        if (ta) ta.value = String(jr.result || '');
      };
      jr.readAsText(t.files[0]);
    }
  });

  window.addEventListener('storage', function (e) {
    if (e.key === THEME_KEY) {
      applyTheme(e.newValue || 'system');
    } else if (e.key === STORAGE_KEY) {
      S = loadState();
      applyTheme(S.set.theme);
      render();
    }
  });

  $('#fab').addEventListener('click', function () {
    openTxSheet(null);
  });

  // Boot sequence
  setupDialogFallbacks();
  if (!S.seeded && !S.tx.length) {
    seedDemoData(S);
  } else {
    materializeRecurring(S);
  }
  S.seeded = true;
  applyTheme(S.set.theme);
  saveState();
  render();

  if (S.set.pinHash && S.set.lockOnOpen && !isUnlocked) {
    openPinPrompt('unlock');
  }

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0 && !globalScope.Capacitor) {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }
})(typeof window !== 'undefined' ? window : globalThis);
