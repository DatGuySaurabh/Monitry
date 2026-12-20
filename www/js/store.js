(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});
  var C = S.CONSTANTS;
  var D = S.DATES;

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
      if (tok.type === 'num') out.push(tok.val);
      else if (tok.type === 'op') {
        while (ops.length && ops[ops.length - 1] !== '(' && prec[ops[ops.length - 1]] >= prec[tok.val]) out.push(ops.pop());
        ops.push(tok.val);
      } else if (tok.val === '(') ops.push('(');
      else {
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
      if (typeof item === 'number') stack.push(item);
      else {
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

  function sha256Fallback(str) {
    var rightRotate = function (value, amount) { return (value >>> amount) | (value << (32 - amount)); };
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
          (w[i3] = i3 < 16 ? w[i3] : (w[i3 - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) + w[i3 - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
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
        return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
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

  function cloneObj(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function defaultAccounts() {
    return [
      { id: 'a1', name: 'Cash', type: 'cash', open: 0, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a2', name: 'Current account', type: 'bank', open: 0, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a3', name: 'Savings', type: 'savings', open: 0, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a4', name: 'Credit card', type: 'credit', open: 0, limit: 0, billDay: 0, dueDay: 0 }
    ];
  }

  function validPaletteId(id) {
    return C.THEMES.some(function (t) { return t.id === id; }) ? id : 'emerald';
  }

  function normalizeState(raw) {
    var s = raw && typeof raw === 'object' ? raw : {};
    var out = {
      tx: Array.isArray(s.tx) ? s.tx.filter(function (t) {
        return t && (t.t === 'e' || t.t === 'i' || t.t === 't') && Number(t.a) > 0 && D.isValidYMD(t.d);
      }).map(function (t, idx) {
        return {
          id: String(t.id || ('tx_' + idx + '_' + t.d)),
          t: t.t,
          a: Math.round(Number(t.a) * 100) / 100,
          c: String(t.c || (t.t === 't' ? 'Transfer' : 'Other')),
          n: String(t.n || ''),
          d: t.d,
          tm: D.isValidTime(t.tm) ? t.tm : '',
          ac: String(t.ac || ''),
          to: t.t === 't' ? String(t.to || '') : undefined,
          recId: t.recId ? String(t.recId) : undefined
        };
      }) : [],
      budget: Math.max(0, Number(s.budget) || 0),
      rec: Array.isArray(s.rec) ? s.rec.slice() : [],
      cb: s.cb && typeof s.cb === 'object' ? cloneObj(s.cb) : {},
      gen: s.gen && typeof s.gen === 'object' ? cloneObj(s.gen) : {},
      goals: Array.isArray(s.goals) ? s.goals.filter(function (g) {
        return g && g.name && Number(g.target) > 0;
      }).map(function (g, i) {
        return {
          id: String(g.id || ('g' + i)),
          name: String(g.name),
          emoji: String(g.emoji || 'target'),
          target: Math.round(Number(g.target) * 100) / 100,
          saved: Math.max(0, Math.round((Number(g.saved) || 0) * 100) / 100),
          accId: g.accId ? String(g.accId) : ''
        };
      }) : [],
      acc: Array.isArray(s.acc) && s.acc.length ? s.acc.map(function (a, i) {
        var tp = C.ACCOUNT_TYPES[a.type] ? a.type : 'bank';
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
        e: s.cats && s.cats.e && Object.keys(s.cats.e).length ? cloneObj(s.cats.e) : cloneObj(C.DEFAULT_CAT_E),
        i: s.cats && s.cats.i && Object.keys(s.cats.i).length ? cloneObj(s.cats.i) : cloneObj(C.DEFAULT_CAT_I)
      },
      set: {
        carry: s.set && typeof s.set.carry === 'boolean' ? s.set.carry : true,
        bcarry: s.set && typeof s.set.bcarry === 'boolean' ? s.set.bcarry : false,
        currency: (s.set && ['₹', '$', '€'].indexOf(s.set.currency) > -1) ? s.set.currency : '₹',
        locale: (s.set && s.set.locale) || 'en-IN',
        theme: (s.set && (s.set.theme === 'light' || s.set.theme === 'dark')) ? s.set.theme : 'system',
        palette: validPaletteId(s.set && s.set.palette),
        userName: (s.set && s.set.userName) ? String(s.set.userName).slice(0, 32) : '',
        avatar: (s.set && C.AVATARS.indexOf(s.set.avatar) > -1) ? s.set.avatar : 'orb',
        appTitle: (s.set && s.set.appTitle && s.set.appTitle !== 'Spendly' && s.set.appTitle !== 'TallyMint') ? String(s.set.appTitle).slice(0, 24) : C.APP_NAME,
        hideBalances: Boolean(s.set && s.set.hideBalances),
        weekStart: s.set && s.set.weekStart === 0 ? 0 : 1,
        notifBillDue: s.set && typeof s.set.notifBillDue === 'boolean' ? s.set.notifBillDue : true,
        notifBudget: s.set && typeof s.set.notifBudget === 'boolean' ? s.set.notifBudget : true,
        notifRecurring: s.set && typeof s.set.notifRecurring === 'boolean' ? s.set.notifRecurring : true,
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
    var today = refToday || D.todayStr();
    var nowYM = today.slice(0, 7);
    var defaultAccId = state.acc[0].id;
    var changed = false;

    state.rec.forEach(function (r) {
      if (!r || !(Number(r.a) > 0)) return;
      var freq = r.freq || 'm';
      var acId = state.acc.some(function (a) { return a.id === r.ac; }) ? r.ac : defaultAccId;

      if (freq === 'm' && /^\d{4}-\d{2}$/.test(String(r.from || ''))) {
        var y = +r.from.slice(0, 4);
        var m = +r.from.slice(5, 7);
        for (var guard = 0; guard < 240; guard++) {
          m++;
          if (m > 12) { m = 1; y++; }
          var ym = y + '-' + D.pad2(m);
          if (ym > nowYM) break;
          var d = ym + '-' + D.pad2(Math.min(Number(r.day) || 1, D.daysInMonth(y, m)));
          if (r.end && d > r.end) break;
          var genId = 'r' + r.id + '-' + ym;
          var toAccId = r.t === 't' ? (state.acc.some(function (a) { return a.id === r.to; }) ? r.to : (state.acc.filter(function (a) { return a.id !== acId; })[0] || state.acc[0]).id) : undefined;
          if (d <= today && !state.gen[genId]) {
            state.gen[genId] = 1;
            state.tx.push({ id: genId, t: r.t || 'e', ac: acId, to: toAccId, a: Math.round(Number(r.a) * 100) / 100, c: r.c || 'Other', n: r.n || '', d: d, tm: '09:00', recId: String(r.id) });
            changed = true;
          }
        }
        return;
      }

      if (!D.isValidYMD(r.from)) return;
      var prefDay = Number(r.day) || D.parseYMD(r.from).d;
      var cursor = r.from;
      for (var step = 0; step < 1500; step++) {
        if (freq === 'd') cursor = D.addDays(cursor, 1);
        else if (freq === 'w') cursor = D.addDays(cursor, 7);
        else if (freq === 'y') cursor = D.addYears(cursor, 1);
        else cursor = D.addMonths(cursor, 1, prefDay);

        if (cursor > today) break;
        if (r.end && cursor > r.end) break;

        var idKey = freq === 'm' ? 'r' + r.id + '-' + cursor.slice(0, 7) : 'r' + r.id + '-' + cursor;
        if (!state.gen[idKey]) {
          state.gen[idKey] = 1;
          state.tx.push({ id: idKey, t: r.t || 'e', ac: acId, to: r.t === 't' ? r.to : undefined, a: Number(r.a), c: r.c || 'Other', n: r.n || '', d: cursor, tm: '09:00', recId: String(r.id) });
          changed = true;
        }
      }
    });

    return changed;
  }

  function roundCents(n) {
    var r = Math.round((Number(n) || 0) * 100) / 100;
    return r === 0 ? 0 : r;
  }

  function sumAmounts(list) {
    return roundCents(list.reduce(function (acc, t) { return acc + (Number(t.a) || 0); }, 0));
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
    Object.keys(b).forEach(function (k) { b[k] = roundCents(b[k]); });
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
    assets = roundCents(assets);
    debt = roundCents(debt);
    return { balances: b, assets: assets, debt: debt, net: roundCents(assets - debt) };
  }

  function carryBalanceBefore(state, startDate, accId) {
    if (!startDate || startDate <= '0000-01-01') {
      if (accId) {
        var found = state.acc.filter(function (a) { return a.id === accId; })[0];
        return roundCents(found ? (Number(found.open) || 0) : 0);
      }
      return roundCents(state.acc.reduce(function (sum, a) { return sum + (Number(a.open) || 0); }, 0));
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
      return roundCents(n);
    }

    state.acc.forEach(function (a) { n += Number(a.open) || 0; });
    state.tx.forEach(function (t) {
      if (t.d < startDate) {
        if (t.t === 'e') n -= t.a;
        else if (t.t === 'i') n += t.a;
      }
    });
    return roundCents(n);
  }

  function effectiveMonthlyBudget(state, anchorDate, refToday) {
    if (!(state.budget > 0)) return [0, 0];
    if (!state.set || !state.set.bcarry || !state.tx.length) return [roundCents(state.budget), 0];
    var today = refToday || D.todayStr();
    var earliestYM = state.tx.reduce(function (m, t) { return t.d < m ? t.d : m; }, today).slice(0, 7);
    var targetYM = anchorDate.slice(0, 7);
    if (earliestYM >= targetYM) return [roundCents(state.budget), 0];

    var carry = 0;
    var ym = earliestYM;
    for (var guard = 0; guard < 240 && ym < targetYM; guard++) {
      var spent = 0;
      state.tx.forEach(function (t) {
        if (t.t === 'e' && t.d.slice(0, 7) === ym) spent += t.a;
      });
      carry = roundCents(state.budget + carry - spent);
      var y = +ym.slice(0, 4);
      var m = +ym.slice(5, 7) + 1;
      if (m > 12) { m = 1; y++; }
      ym = y + '-' + D.pad2(m);
    }
    return [roundCents(state.budget + carry), carry];
  }

  function creditCardDueInfo(acc, balance, refToday) {
    if (!acc || acc.type !== 'credit') return null;
    var owed = balance < 0 ? Math.abs(balance) : 0;
    var utilization = acc.limit > 0 ? Math.round((owed / acc.limit) * 100) : null;
    var available = acc.limit > 0 ? Math.max(0, acc.limit - owed) : null;
    if (!(acc.dueDay >= 1 && acc.dueDay <= 28)) {
      return { owed: owed, utilization: utilization, available: available, dueDate: null, daysLeft: null, dueSoon: false };
    }
    var today = refToday || D.todayStr();
    var p = D.parseYMD(today);
    var thisMonthDue = D.ymd(p.y, p.m, Math.min(acc.dueDay, D.daysInMonth(p.y, p.m)));
    var dueDate = thisMonthDue >= today ? thisMonthDue : D.addMonths(thisMonthDue, 1, acc.dueDay);
    var daysLeft = D.daysBetweenInclusive(today, dueDate) - 1;
    return { owed: owed, utilization: utilization, available: available, dueDate: dueDate, daysLeft: daysLeft, dueSoon: owed > 0.5 && daysLeft <= 7 };
  }

  function sortTxDesc(a, b) {
    if (a.d !== b.d) return a.d < b.d ? 1 : -1;
    var ta = a.tm || '00:00';
    var tb = b.tm || '00:00';
    if (ta !== tb) return ta < tb ? 1 : -1;
    return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
  }

  function guessMerchantMatch(state, noteText) {
    var q = String(noteText || '').trim().toLowerCase();
    if (q.length < 2 || !state || !Array.isArray(state.tx)) return null;
    var exact = null;
    var partial = null;
    for (var i = state.tx.length - 1; i >= 0; i--) {
      var tx = state.tx[i];
      if (!tx || tx.t === 't' || !tx.n) continue;
      var tn = tx.n.trim().toLowerCase();
      if (!tn) continue;
      if (tn === q) { exact = { t: tx.t, c: tx.c, ac: tx.ac }; break; }
      if (!partial && (tn.indexOf(q) > -1 || q.indexOf(tn) > -1) && Math.min(tn.length, q.length) >= 3) {
        partial = { t: tx.t, c: tx.c, ac: tx.ac };
      }
    }
    return exact || partial;
  }

  function parseAlertSMS(rawText, state) {
    var text = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!text) return null;

    var amtMatch = /(?:rs\.?|inr|usd|eur|₹|\$|€|£|amount(?:\s+of)?)\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i.exec(text) ||
      /([0-9][0-9,]*(?:\.\d{1,2})?)\s*(?:rs\.?|inr|usd|eur|debited|credited|spent|paid)/i.exec(text);
    if (!amtMatch) return null;
    var amt = parseFloat(amtMatch[1].replace(/,/g, ''));
    if (!(amt > 0) || !isFinite(amt)) return null;

    var isCredit = /\b(credited|received|deposited|refunded|cashback)\b/i.test(text) &&
      !/\b(debited|spent|paid|sent|withdrawn|purchase|deducted)\b/i.test(text);
    var t = isCredit ? 'i' : 'e';

    var dateVal = D.todayStr();
    var isoM = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(text);
    var dmyM = /\b(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\b/.exec(text);
    if (isoM && D.isValidYMD(isoM[0])) {
      dateVal = isoM[0];
    } else if (dmyM) {
      var yr = +dmyM[3];
      if (yr < 100) yr += 2000;
      var cand = D.ymd(yr, +dmyM[2], +dmyM[1]);
      if (D.isValidYMD(cand)) dateVal = cand;
    }

    var noteMatch = /\b(?:to|at|vpa|merchant|info[:\s]+)\s+([A-Za-z0-9 &._'-]{2,36}?)(?=\s+(?:on|ref|utr|avl|bal|from|using|via|dated)\b|[.,;]|$)/i.exec(text);
    var note = noteMatch ? noteMatch[1].replace(/^(?:upi[/:\s-]*)/i, '').trim() : '';

    // Match existing account names or credit card keywords
    var acId = state && state.acc && state.acc.length ? state.acc[0].id : 'a1';
    if (state && Array.isArray(state.acc)) {
      var low = text.toLowerCase();
      var accMatch = state.acc.filter(function (a) { return low.indexOf(a.name.toLowerCase()) > -1; })[0];
      if (!accMatch && /\bcredit\s*card\b|\bcc\b/.test(low)) {
        accMatch = state.acc.filter(function (a) { return a.type === 'credit'; })[0];
      }
      if (!accMatch && /\bupi\b|\bwallet\b|\bphonepe\b|\bgpay\b/.test(low)) {
        accMatch = state.acc.filter(function (a) { return a.type === 'wallet' || a.type === 'bank'; })[0];
      }
      if (accMatch) acId = accMatch.id;
    }

    var cat = null;
    var learned = guessMerchantMatch(state, note || text);
    if (learned && learned.t === t) cat = learned.c;

    if (!cat && state && state.cats) {
      var catMap = t === 'i' ? state.cats.i : state.cats.e;
      var pickIfExists = function (names) {
        for (var i = 0; i < names.length; i++) {
          var key = Object.keys(catMap).filter(function (k) { return k.toLowerCase() === names[i]; })[0];
          if (key) return key;
        }
        return null;
      };
      var combined = (note + ' ' + text).toLowerCase();
      if (t === 'i') {
        if (/salary|payroll|stipend/.test(combined)) cat = pickIfExists(['salary']);
        else if (/dividend|interest|mutual/.test(combined)) cat = pickIfExists(['investments', 'bonus', 'other']);
        else if (/refund|reversal|cashback/.test(combined)) cat = pickIfExists(['refund', 'refunds', 'bonus', 'other']);
      } else {
        if (/blinkit|zepto|instamart|bigbasket|grocery|supermarket/.test(combined)) cat = pickIfExists(['groceries', 'food']);
        else if (/coffee|chai|cafe|starbucks|bakery/.test(combined)) cat = pickIfExists(['coffee', 'food']);
        else if (/swiggy|zomato|food|restaurant|hotel|pizza|biryani|lunch|dinner/.test(combined)) cat = pickIfExists(['food']);
        else if (/petrol|diesel|fuel|hpcl|iocl|bpcl|shell/.test(combined)) cat = pickIfExists(['fuel', 'transport', 'car']);
        else if (/uber|ola|rapido|metro|irctc|auto|cab/.test(combined)) cat = pickIfExists(['transport', 'transportation', 'car']);
        else if (/amazon|flipkart|myntra|ajio|nykaa|store|shop/.test(combined)) cat = pickIfExists(['shopping']);
        else if (/rent|landlord|society/.test(combined)) cat = pickIfExists(['rent', 'bills']);
        else if (/netflix|spotify|youtube|prime|hotstar|icloud|subscription/.test(combined)) cat = pickIfExists(['subscriptions', 'fun', 'entertainment']);
        else if (/electricity|bescom|airtel|jio|vi|wifi|broadband|recharge|bill/.test(combined)) cat = pickIfExists(['bills', 'electricity']);
        else if (/gym|cult|fitness|yoga/.test(combined)) cat = pickIfExists(['fitness', 'health', 'gym']);
        else if (/pharmacy|medplus|apollo|pharmeasy|clinic|doctor/.test(combined)) cat = pickIfExists(['health']);
        else if (/bookmyshow|pvr|inox|movie/.test(combined)) cat = pickIfExists(['fun', 'entertainment']);
        else if (/udemy|coursera|tuition|books|exam/.test(combined)) cat = pickIfExists(['education']);
      }
      if (!cat) cat = Object.keys(catMap)[0] || 'Other';
    }

    return { a: Math.round(amt * 100) / 100, t: t, ac: acId, c: cat || 'Other', n: note, d: dateVal };
  }

  function seedDemoData(state, refToday) {
    var today = refToday || D.todayStr();
    var p = D.parseYMD(today);
    state.acc = [
      { id: 'a1', name: 'Cash', type: 'cash', open: 3500, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a2', name: 'Current account', type: 'bank', open: 45000, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a3', name: 'Savings', type: 'savings', open: 120000, limit: 0, billDay: 0, dueDay: 0 },
      { id: 'a4', name: 'Credit card', type: 'credit', open: 0, limit: 100000, billDay: 20, dueDay: Math.min(28, Math.max(1, ((p.d + 3 - 1) % 28) + 1)) }
    ];
    state.cats = { e: cloneObj(C.DEFAULT_CAT_E), i: cloneObj(C.DEFAULT_CAT_I) };

    var cats = Object.keys(state.cats.e);
    var weights = [5, 3, 2, 3, 1, 2, 1, 1];
    var seq = 0;
    var baseStamp = Date.now();
    state.tx = [];
    state.gen = {};
    state.rec = [];

    for (var i = 0; i < 120; i++) {
      var dStr = D.addDays(today, -i);
      var dp = D.parseYMD(dStr);
      var count = 1 + (i % 3 === 0 ? 2 : i % 2);
      for (var k = 0; k < count; k++) {
        var r = (i * 7 + k * 13) % 18;
        var ci = 0;
        var sumW = 0;
        for (ci = 0; ci < weights.length; ci++) {
          sumW += weights[ci];
          if (r < sumW) break;
        }
        ci = Math.min(ci, cats.length - 1);
        var catName = cats[ci];
        var notes = C.NOTE_SUGGESTIONS[catName] || ['Misc'];
        var accIdx = (catName === 'Shopping' || catName === 'Fun') ? 3 : ((i + k) % 3 === 0 ? 0 : 1);
        var amt = catName === 'Bills' ? (450 + ((i * 137) % 1800)) : (65 + ((i * 89 + k * 53) % 750));
        state.tx.push({
          id: 's' + baseStamp + '_' + (seq++),
          t: 'e',
          ac: state.acc[accIdx].id,
          a: Math.round(amt),
          c: catName,
          n: notes[(i + k) % notes.length],
          d: dStr,
          tm: D.pad2(9 + ((i + k * 4) % 12)) + ':' + D.pad2((i * 17 + k * 11) % 60)
        });
      }
      if (dp.d === 1) {
        state.tx.push({ id: 's' + baseStamp + '_' + (seq++), t: 'i', ac: 'a2', a: 65000, c: 'Salary', n: 'Monthly salary', d: dStr, tm: '10:00' });
      }
      if (dp.d === 12) {
        state.tx.push({ id: 's' + baseStamp + '_' + (seq++), t: 't', ac: 'a2', to: 'a3', a: 8000, c: 'Transfer', n: 'Monthly savings transfer', d: dStr, tm: '11:30' });
      }
      if (dp.d === 18) {
        state.tx.push({ id: 's' + baseStamp + '_' + (seq++), t: 't', ac: 'a2', to: 'a4', a: 6500, c: 'Transfer', n: 'Credit card bill payment', d: dStr, tm: '14:15' });
      }
    }

    state.budget = 42000;
    state.cb = { Food: 9000, Shopping: 6000, Fun: 3500 };
    state.goals = [
      { id: 'g1', name: 'Emergency fund', emoji: 'shield', target: 200000, saved: 120000, accId: 'a3' },
      { id: 'g2', name: 'Goa trip', emoji: 'plane', target: 35000, saved: 12000, accId: '' }
    ];
    var startYM = D.addMonths(today, -4, 1).slice(0, 7);
    state.rec = [
      { id: 1, ac: 'a2', t: 'e', a: 14000, c: 'Bills', n: 'House rent', freq: 'm', day: 1, from: startYM },
      { id: 2, ac: 'a4', t: 'e', a: 499, c: 'Fun', n: 'Streaming plan', freq: 'm', day: 5, from: startYM }
    ];
    state.seeded = true;
    materializeRecurring(state, today);
  }

  S.STORE = {
    cloneObj: cloneObj,
    roundCents: roundCents,
    evalAmountExpr: evalAmountExpr,
    formatMoney: formatMoney,
    formatSigned: formatSigned,
    formatCompact: formatCompact,
    esc: esc,
    sha256Fallback: sha256Fallback,
    hashPinAsync: hashPinAsync,
    randomSalt: randomSalt,
    defaultAccounts: defaultAccounts,
    normalizeState: normalizeState,
    materializeRecurring: materializeRecurring,
    sumAmounts: sumAmounts,
    accountBalances: accountBalances,
    netWorthSummary: netWorthSummary,
    carryBalanceBefore: carryBalanceBefore,
    effectiveMonthlyBudget: effectiveMonthlyBudget,
    creditCardDueInfo: creditCardDueInfo,
    sortTxDesc: sortTxDesc,
    guessMerchantMatch: guessMerchantMatch,
    parseAlertSMS: parseAlertSMS,
    seedDemoData: seedDemoData
  };
})(typeof window !== 'undefined' ? window : globalThis);
