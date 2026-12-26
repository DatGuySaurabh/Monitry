(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});

  var TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  var tesseractLoadPromise = null;

  var WORD_NUMS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90
  };
  var WORD_SCALES = { hundred: 100, thousand: 1000, lakh: 100000, lac: 100000, crore: 10000000 };

  var BANK_ALIASES = [
    ['state bank of india', ['sbi', 'state bank']],
    ['bank of baroda', ['bob', 'baroda']],
    ['hdfc bank', ['hdfc']],
    ['icici bank', ['icici']],
    ['axis bank', ['axis']],
    ['kotak mahindra', ['kotak']],
    ['punjab national bank', ['pnb']],
    ['canara bank', ['canara']],
    ['union bank', ['union']],
    ['idfc first', ['idfc']],
    ['indusind bank', ['indusind']],
    ['yes bank', ['yes']],
    ['karnataka bank', ['karnataka']],
    ['federal bank', ['federal']],
    ['indian bank', ['indian bank']],
    ['bank of india', ['boi']],
    ['central bank', ['cbi']]
  ];

  var SKIP_NAME_RE = /^(?:no\s+remarks?|n\/a|na|nil|none|verified\s+name|copy|view\s+details|hide\s+details|paid\s+to|banking\s+name|transfer\s+details|process\s+details|payment\s+method|debited\s+from|debited\s+account|transaction\s+id|upi\s+transaction\s+id|upi\s+ref\s*no|date\s*&\s*time|remarks?|home|send\s+again|view\s+history|split\s+expense|share\s+receipt|powered\s+by|contact\s+phonepe)/i;

  function cleanLine(s) {
    return String(s || '')
      .replace(/[|•✓✔☑]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function titleCaseIfAllCaps(s) {
    var txt = String(s || '').trim();
    if (txt.length >= 4 && txt === txt.toUpperCase() && /[A-Z]/.test(txt)) {
      return txt.toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
    }
    return txt;
  }

  function parseWordsAmount(text) {
    var m = /(?:rupees?|inr)\s+([a-z\s-]+?)(?:\s+only\b|$)/i.exec(text);
    if (!m) return NaN;
    var tokens = m[1].toLowerCase().replace(/-/g, ' ').split(/\s+/).filter(Boolean);
    var total = 0;
    var current = 0;
    var matched = false;
    for (var i = 0; i < tokens.length; i++) {
      var w = tokens[i];
      if (w === 'and') continue;
      if (WORD_NUMS[w] !== undefined) {
        current += WORD_NUMS[w];
        matched = true;
      } else if (w === 'hundred') {
        current = (current || 1) * 100;
        matched = true;
      } else if (WORD_SCALES[w] && WORD_SCALES[w] > 100) {
        total += (current || 1) * WORD_SCALES[w];
        current = 0;
        matched = true;
      } else {
        break;
      }
    }
    if (!matched) return NaN;
    var val = total + current;
    return val > 0 && val < 100000000 ? val : NaN;
  }

  function detectApp(text) {
    var low = String(text || '').toLowerCase();
    if (/\bbhim\b|bharat'?s\s+own\s+payments/.test(low)) return 'BHIM';
    if (/\bphone\s*pe\b|phonepe\s+transaction\s+id|contact\s+phonepe|\bt\d{18,}\b|@ybl\b|@ibl\b|@axl\b/.test(low)) return 'PhonePe';
    if (/\bg\s*pay\b|google\s*pay|@okicici\b|@okaxis\b|@okhdfcbank\b|@oksbi\b|@okbizaxis\b/.test(low)) return 'G Pay';
    if (/\bpaytm\b(?!\.)|paid\s+successfully[\s\S]{0,180}upi\s*ref\s*no/.test(low)) return 'Paytm';
    return 'UPI';
  }

  function detectType(text) {
    var low = String(text || '').toLowerCase();
    var hasPaid = /\b(paid\s+successfully|paid\s+to|debited\s+from|debited\s+account|money\s+sent|sent\s+to|debited|paid|payment\s+initiated)\b/.test(low);
    var hasReceived = /\b(received\s+from|credited\s+to|money\s+received|you\s+received|cashback\s+received|refund\s+received|credited)\b/.test(low);
    if (hasReceived && !hasPaid) return 'i';
    return 'e';
  }

  function parseNumericToken(raw) {
    var cleaned = String(raw || '').replace(/,/g, '').trim();
    if (!cleaned || !/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return NaN;
    var val = parseFloat(cleaned);
    if (!(val > 0) || !isFinite(val)) return NaN;
    if (val >= 100000000) return NaN;
    return Math.round(val * 100) / 100;
  }

  function extractAmount(text, lines) {
    // 1. Explicit currency marker (₹, Rs., INR, $, €, £)
    var curRe = /(?:₹|rs\.?|inr|usd|eur|\$|€|£)\s*([0-9][0-9,]*(?:\.\d{1,2})?)/gi;
    var m;
    var curHits = [];
    while ((m = curRe.exec(text)) !== null) {
      var v = parseNumericToken(m[1]);
      if (isFinite(v)) curHits.push(v);
    }
    if (curHits.length) return curHits[0];

    // 2. Number words line ("Rupees One Thousand Five Hundred Only")
    var wordsAmt = parseWordsAmount(text);
    if (isFinite(wordsAmt)) return wordsAmt;

    // 3. Standalone amount right after status line (handles white-on-green BHIM ₹13400.00 or dropped ₹)
    for (var i = 0; i < lines.length; i++) {
      if (/\b(payment\s+successful|transaction\s+successful|paid\s+successfully|paid)\b/i.test(lines[i])) {
        var sameLine = /(?:^|\s)[FR]?([1-9][0-9,]*(?:\.\d{1,2})?)(?:\s|$)/.exec(lines[i].replace(/paid|successfully|successful|payment|transaction/gi, ' '));
        if (sameLine) {
          var sv = parseNumericToken(sameLine[1]);
          if (isFinite(sv) && sv < 10000000) return sv;
        }
        for (var j = i + 1; j <= Math.min(lines.length - 1, i + 2); j++) {
          var cand = lines[j].replace(/^[₹FfRrTt£]\s*/, '').replace(/\s+/g, '');
          if (/^[1-9][0-9,]*(?:\.\d{1,2})?$/.test(cand)) {
            var nv = parseNumericToken(cand);
            if (isFinite(nv) && nv < 10000000) return nv;
          }
        }
      }
    }

    // 4. Explicit decimal line like "13400.00" or "1,500.00"
    for (var k = 0; k < lines.length; k++) {
      if (/id|utr|ref|xxxx|\+91|\d{10,}/i.test(lines[k])) continue;
      var dec = /(?:^|\s)([1-9][0-9,]{0,9}\.\d{2})(?:\s|$)/.exec(lines[k]);
      if (dec) {
        var dv = parseNumericToken(dec[1]);
        if (isFinite(dv)) return dv;
      }
    }

    return NaN;
  }

  function extractDateTime(text) {
    var D = S.DATES;
    var months = D.MONTHS_SHORT;
    var dStr = '';
    var tmStr = '';

    var normYear = function (yrStr) {
      var yr = parseInt(yrStr, 10);
      if (yr < 100) yr += 2000;
      return yr;
    };

    var parseTm = function (h, mi, ap) {
      if (ap) return D.parseTime12To24(h, mi, ap);
      var hh = D.pad2(parseInt(h, 10));
      return D.isValidTime(hh + ':' + mi) ? (hh + ':' + mi) : '';
    };

    // Format A: PhonePe "01:20 PM on 25 Sep 2026"
    var phM = /\b(\d{1,2}):(\d{2})\s*(AM|PM)\s+on\s+(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9}),?\s+(\d{2,4})\b/i.exec(text);
    if (phM) {
      var monA = months[phM[5].slice(0, 3).toLowerCase()];
      if (monA) {
        var cA = D.ymd(normYear(phM[6]), monA, parseInt(phM[4], 10));
        if (D.isValidYMD(cA)) dStr = cA;
        tmStr = parseTm(phM[1], phM[2], phM[3]);
      }
    }

    // Format B: Paytm "11:44 PM, 14 Jun 2025"
    if (!dStr) {
      var ptM = /\b(\d{1,2}):(\d{2})\s*(AM|PM)[,\s]+(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9}),?\s+(\d{2,4})\b/i.exec(text);
      if (ptM) {
        var monB = months[ptM[5].slice(0, 3).toLowerCase()];
        if (monB) {
          var cB = D.ymd(normYear(ptM[6]), monB, parseInt(ptM[4], 10));
          if (D.isValidYMD(cB)) dStr = cB;
          tmStr = parseTm(ptM[1], ptM[2], ptM[3]);
        }
      }
    }

    // Format C: G Pay & BHIM "21 Nov 2026, 10:30 AM" or "16th Dec 26, 05:21 pm"
    if (!dStr) {
      var gbM = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9}),?\s+(\d{2,4})(?:[,\s]+(?:at\s+)?(\d{1,2}):(\d{2})\s*(AM|PM)?)?/i.exec(text);
      if (gbM) {
        var monC = months[gbM[2].slice(0, 3).toLowerCase()];
        if (monC) {
          var cC = D.ymd(normYear(gbM[3]), monC, parseInt(gbM[1], 10));
          if (D.isValidYMD(cC)) dStr = cC;
          if (gbM[4] && gbM[5]) tmStr = parseTm(gbM[4], gbM[5], gbM[6]);
        }
      }
    }

    // Format D: "Nov 21, 2026, 10:30 AM"
    if (!dStr) {
      var mdM = /\b([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{2,4})(?:[,\s]+(?:at\s+)?(\d{1,2}):(\d{2})\s*(AM|PM)?)?/i.exec(text);
      if (mdM) {
        var monD = months[mdM[1].slice(0, 3).toLowerCase()];
        if (monD) {
          var cD = D.ymd(normYear(mdM[3]), monD, parseInt(mdM[2], 10));
          if (D.isValidYMD(cD)) dStr = cD;
          if (mdM[4] && mdM[5]) tmStr = parseTm(mdM[4], mdM[5], mdM[6]);
        }
      }
    }

    // Format E: ISO or DD/MM/YYYY
    if (!dStr) {
      var isoM = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(text);
      var dmyM = /\b(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\b/.exec(text);
      if (isoM && D.isValidYMD(isoM[0])) dStr = isoM[0];
      else if (dmyM) {
        var cE = D.ymd(normYear(dmyM[3]), parseInt(dmyM[2], 10), parseInt(dmyM[1], 10));
        if (D.isValidYMD(cE)) dStr = cE;
      }
    }

    if (!tmStr) {
      var tOnly = /\b(\d{1,2}):(\d{2})\s*(AM|PM)\b/i.exec(text);
      if (tOnly) tmStr = parseTm(tOnly[1], tOnly[2], tOnly[3]);
    }

    return { d: dStr || D.todayStr(), tm: tmStr || D.nowTimeStr(), detectedDate: Boolean(dStr), detectedTime: Boolean(tmStr) };
  }

  function sanitizePartyName(raw) {
    var s = cleanLine(raw)
      .replace(/^(?:to|from|paid\s+to|banking\s+name|received\s+from|payment\s+received\s+by)\s*[:\-–]?\s*/i, '')
      .replace(/\s*(?:₹|rs\.?|inr)\s*[0-9,]+(?:\.\d{1,2})?.*$/i, '')
      .replace(/\s*\+?91[\s•*.\d-]{6,}.*$/, '')
      .replace(/\s*[a-z0-9._-]+@[a-z0-9.-]+\s*$/i, '')
      .replace(/\s*[:;,.-]+$/, '')
      .trim();
    if (!s || s.length < 2) return '';
    if (SKIP_NAME_RE.test(s)) return '';
    if (/^[xX•*\d\s-]{4,}$/.test(s)) return '';
    return titleCaseIfAllCaps(s);
  }

  function extractPayeeAndRemark(text, lines, type) {
    var payee = '';
    var remark = '';
    var upiId = '';

    // Extract destination UPI ID if visible
    var upiM = /(?:to\s+upi\s+id|upi\s+id)\s*[:\-]?\s*([a-z0-9._-]+@[a-z0-9.-]+)/i.exec(text) ||
      /\b([a-z0-9._-]+@(?:okicici|okaxis|okhdfcbank|oksbi|okbizaxis|ybl|ibl|axl|pty|ptaxis|pthdfc|sbi|paytm))\b/i.exec(text);
    if (upiM) upiId = upiM[1].toLowerCase();

    // 1. "Banking Name : Rishabh Kothari" (PhonePe) or next line after "Banking Name" (BHIM)
    var bnInline = /banking\s+name\s*[:\-]\s*([^\n\r]+)/i.exec(text);
    if (bnInline) payee = sanitizePartyName(bnInline[1]);

    // 2. "To: Mr Jahirul Islam" (Paytm)
    if (!payee) {
      var toInline = /(?:^|[\n\r])\s*(?:to|received\s+from)\s*[:\-]\s*([^\n\r]+)/i.exec(text);
      if (toInline) payee = sanitizePartyName(toInline[1]);
    }

    // 3. Line-after labels: "Banking Name", "Paid to", "Received from"
    if (!payee) {
      for (var i = 0; i < lines.length; i++) {
        if (/^(?:banking\s+name|paid\s+to|received\s+from)$/i.test(lines[i])) {
          for (var j = i + 1; j <= Math.min(lines.length - 1, i + 2); j++) {
            var cand = sanitizePartyName(lines[j]);
            if (cand && !/transaction\s+id|date\s*&\s*time/i.test(cand)) {
              payee = cand;
              break;
            }
          }
          if (payee) break;
        }
      }
    }

    // 4. BHIM process details: "Payment received by Manipal Hospitals"
    if (!payee && type === 'e') {
      var bhimRecv = /payment\s+received\s+by\s+([^\n\r]+)/i.exec(text);
      if (bhimRecv) payee = sanitizePartyName(bhimRecv[1]);
    }

    // 5. Remarks field (BHIM / generic)
    var remInline = /remarks?\s*[:\-]\s*([^\n\r]+)/i.exec(text);
    if (remInline) {
      var rCand = cleanLine(remInline[1]);
      if (rCand && !/^(?:no\s+remarks?|none|nil|n\/a|na|-)$/i.test(rCand) && !/debited\s+account|process\s+details/i.test(rCand)) {
        remark = rCand;
      }
    } else {
      for (var k = 0; k < lines.length; k++) {
        if (/^remarks?$/i.test(lines[k]) && lines[k + 1]) {
          var nextR = cleanLine(lines[k + 1]);
          if (nextR && !/^(?:no\s+remarks?|none|nil|n\/a|na|-|debited\s+account|process\s+details)$/i.test(nextR)) {
            remark = nextR;
          }
          break;
        }
      }
    }

    return { payee: payee, remark: remark, upiId: upiId };
  }

  function extractBankAndLast4(text, lines) {
    var bankName = '';
    var last4 = '';

    // G Pay: "Payment Method\nBank of Baroda - XXXX 1234"
    var pmM = /payment\s+method\s*[\n\r:]+([^\n\r]+)/i.exec(text);
    if (pmM) {
      var pmLine = cleanLine(pmM[1]);
      var pmParts = pmLine.split(/\s*[-–]\s*/);
      if (pmParts[0] && !/^[xX•*\d\s]+$/.test(pmParts[0])) bankName = pmParts[0].trim();
      var pmDigits = /([0-9]{4})\s*$/.exec(pmLine);
      if (pmDigits) last4 = pmDigits[1];
    }

    // Debited account / Debited from (BHIM & PhonePe)
    for (var i = 0; i < lines.length && (!bankName || !last4); i++) {
      if (/^(?:debited\s+from|debited\s+account|credited\s+to|from\s*:?)/i.test(lines[i])) {
        var span = lines.slice(i, i + 3).join(' ');
        if (!last4) {
          var dM = /(?:x|•|\*){2,}\s*(\d{4})\b/i.exec(span) || /[-–]\s*(\d{4})\b/.exec(span);
          if (dM) last4 = dM[1];
        }
        if (!bankName) {
          for (var j = i; j <= Math.min(lines.length - 1, i + 2); j++) {
            var ln = cleanLine(lines[j]);
            if (/bank|sbi|hdfc|icici|axis|kotak|bob|pnb|canara|federal|indusind|idfc|yes\b/i.test(ln)) {
              var bOnly = ln.split(/\s*[-–]\s*/)[0].replace(/(?:x|•|\*){2,}\s*\d{4}/i, '').replace(/^(?:debited\s+from|debited\s+account|credited\s+to|from)\s*[:\-]?\s*/i, '').trim();
              if (bOnly && bOnly.length >= 3) {
                bankName = bOnly;
                break;
              }
            }
          }
        }
      }
    }

    // Paytm: "Karnataka Bank - 6901"
    if (!bankName) {
      var bankLineM = /\b([A-Za-z ]{2,26}\bBank(?:\s+of\s+[A-Za-z]+)?)\s*(?:[-–]\s*(?:x{2,}\s*)?(\d{4}))?/i.exec(text);
      if (bankLineM) {
        var candB = bankLineM[1].trim();
        if (!/banking\s+name|yes\s+bank\s*$/i.test(candB)) {
          bankName = candB;
          if (!last4 && bankLineM[2]) last4 = bankLineM[2];
        }
      }
    }

    return { bankName: bankName, last4: last4 };
  }

  function extractRefId(text) {
    var m = /(?:phonepe\s+transaction\s+id|upi\s+transaction\s+id|upi\s+ref\s*no|transaction\s+id|utr)\s*[:\n\r ]+([A-Z0-9]{8,28})/i.exec(text);
    return m ? m[1].trim() : '';
  }

  function matchAccountId(state, bankName, last4) {
    var accs = (state && Array.isArray(state.acc) && state.acc.length) ? state.acc : [];
    if (!accs.length) return 'a1';

    var bankLow = String(bankName || '').toLowerCase();
    // 1. Match last 4 digits in account name
    if (last4) {
      var byDigits = accs.filter(function (a) { return String(a.name || '').indexOf(last4) > -1; })[0];
      if (byDigits) return byDigits.id;
    }

    // 2. Direct name or bank alias match
    if (bankLow) {
      var direct = accs.filter(function (a) {
        var an = String(a.name || '').toLowerCase();
        return an && (bankLow.indexOf(an) > -1 || an.indexOf(bankLow) > -1);
      })[0];
      if (direct) return direct.id;

      for (var i = 0; i < BANK_ALIASES.length; i++) {
        var group = BANK_ALIASES[i];
        var hitInText = bankLow.indexOf(group[0]) > -1 || group[1].some(function (al) { return new RegExp('\\b' + al + '\\b').test(bankLow); });
        if (!hitInText) continue;
        var matched = accs.filter(function (a) {
          var an = String(a.name || '').toLowerCase();
          return an.indexOf(group[0]) > -1 || group[1].some(function (al) { return new RegExp('\\b' + al + '\\b').test(an); });
        })[0];
        if (matched) return matched.id;
      }
    }

    // 3. Default UPI payment to bank or wallet account (instead of Cash)
    var preferred = accs.filter(function (a) { return a.type === 'bank' || a.type === 'wallet'; })[0];
    return preferred ? preferred.id : accs[0].id;
  }

  function pickCategory(state, type, payee, remark, upiId, fullText) {
    var ST = S.STORE;
    var learned = ST.guessMerchantMatch(state, payee || remark || '');
    if (learned && learned.t === type) return learned.c;

    var catMap = (state && state.cats && (type === 'i' ? state.cats.i : state.cats.e)) || {};
    var pickIfExists = function (names) {
      for (var i = 0; i < names.length; i++) {
        var found = Object.keys(catMap).filter(function (k) { return k.toLowerCase() === names[i]; })[0];
        if (found) return found;
      }
      return null;
    };

    var combined = [payee, remark, upiId, fullText].join(' ').toLowerCase();
    var cat = null;
    if (type === 'i') {
      if (/salary|payroll|stipend/.test(combined)) cat = pickIfExists(['salary']);
      else if (/dividend|interest|mutual/.test(combined)) cat = pickIfExists(['investments', 'bonus', 'other']);
      else if (/refund|reversal|cashback/.test(combined)) cat = pickIfExists(['refund', 'refunds', 'bonus', 'other']);
    } else {
      if (/hospital|clinic|pharmacy|medical|apollo|medplus|pharmeasy|doctor|lab|diagnostic/.test(combined)) cat = pickIfExists(['health']);
      else if (/blinkit|zepto|instamart|bigbasket|dmart|grocery|groceries|supermarket|mart/.test(combined)) cat = pickIfExists(['groceries', 'food']);
      else if (/coffee|chai|cafe|starbucks|bakery/.test(combined)) cat = pickIfExists(['coffee', 'food']);
      else if (/swiggy|zomato|food|restaurant|biryani|pizza|burger|kitchen|meals|lunch|dinner|hotel|sweet/.test(combined)) cat = pickIfExists(['food']);
      else if (/petrol|diesel|fuel|hpcl|iocl|bpcl|shell|indian\s+oil/.test(combined)) cat = pickIfExists(['fuel', 'transport', 'car']);
      else if (/uber|ola|rapido|metro|irctc|railway|rail|redbus|auto|cab/.test(combined)) cat = pickIfExists(['transport', 'transportation', 'car']);
      else if (/amazon|flipkart|myntra|ajio|nykaa|meesho|croma|store|shop|retail/.test(combined)) cat = pickIfExists(['shopping']);
      else if (/rent|landlord|society/.test(combined)) cat = pickIfExists(['rent', 'bills']);
      else if (/netflix|spotify|youtube|prime|hotstar|icloud|subscription/.test(combined)) cat = pickIfExists(['subscriptions', 'fun', 'entertainment']);
      else if (/electricity|bescom|airtel|jio|wifi|broadband|recharge|bill|water/.test(combined)) cat = pickIfExists(['bills', 'electricity']);
      else if (/gym|cult|fitness|yoga/.test(combined)) cat = pickIfExists(['fitness', 'health', 'gym']);
      else if (/bookmyshow|pvr|inox|movie|cinema/.test(combined)) cat = pickIfExists(['fun', 'entertainment']);
      else if (/udemy|coursera|college|school|tuition|books|exam/.test(combined)) cat = pickIfExists(['education']);
      else if (/flight|indigo|airline|makemytrip|goibibo|airbnb|trip/.test(combined)) cat = pickIfExists(['travel']);
    }
    return cat || pickIfExists(['other']) || Object.keys(catMap)[0] || 'Other';
  }

  function parsePaymentScreenshot(rawText, state) {
    var normalized = String(rawText || '').replace(/\r/g, '\n').replace(/\u00A0/g, ' ').trim();
    if (!normalized) return null;
    var lines = normalized.split('\n').map(cleanLine).filter(Boolean);
    if (!lines.length) return null;

    var app = detectApp(normalized);
    var type = detectType(normalized);
    var amount = extractAmount(normalized, lines);
    if (!(amount > 0) || !isFinite(amount)) return null;

    var dt = extractDateTime(normalized);
    var party = extractPayeeAndRemark(normalized, lines, type);
    var bankInfo = extractBankAndLast4(normalized, lines);
    var refId = extractRefId(normalized);
    var acId = matchAccountId(state, bankInfo.bankName, bankInfo.last4);
    var cat = pickCategory(state, type, party.payee, party.remark, party.upiId, normalized);

    var noteParts = [];
    if (party.payee) noteParts.push(party.payee);
    if (party.remark && party.remark.toLowerCase() !== party.payee.toLowerCase()) noteParts.push(party.remark);
    var note = noteParts.join(' · ');

    return {
      app: app,
      a: amount,
      t: type,
      ac: acId,
      c: cat,
      n: note,
      d: dt.d,
      tm: dt.tm,
      payee: party.payee,
      remark: party.remark,
      upiId: party.upiId,
      bankName: bankInfo.bankName,
      last4: bankInfo.last4,
      refId: refId
    };
  }

  function preprocessCanvas(img, opts) {
    var o = opts || {};
    var highContrast = Boolean(o.highContrast);
    var natW = img.naturalWidth || img.width || 800;
    var natH = img.naturalHeight || img.height || 1200;
    var scale = 1;
    if (natW < 720) scale = Math.min(2.2, 960 / Math.max(1, natW));
    else if (natW > 1600) scale = 1600 / natW;

    var w = Math.max(1, Math.round(natW * scale));
    var h = Math.max(1, Math.round(natH * scale));
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx2d = canvas.getContext('2d');
    ctx2d.drawImage(img, 0, 0, w, h);

    try {
      var imgData = ctx2d.getImageData(0, 0, w, h);
      var d = imgData.data;
      var lumSum = 0;
      var stride = 16;
      var samples = 0;
      for (var s = 0; s < d.length; s += 4 * stride) {
        lumSum += 0.299 * d[s] + 0.587 * d[s + 1] + 0.114 * d[s + 2];
        samples++;
      }
      var avgLum = samples ? (lumSum / samples) : 200;
      var invert = o.forceInvert ? true : (avgLum < 120);
      var contrast = highContrast ? 1.85 : 1.25;

      for (var i = 0; i < d.length; i += 4) {
        var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (invert) lum = 255 - lum;
        lum = ((lum - 128) * contrast) + 128;
        if (highContrast) lum = lum > 158 ? 255 : lum < 96 ? 0 : lum;
        var out = Math.max(0, Math.min(255, Math.round(lum)));
        d[i] = out;
        d[i + 1] = out;
        d[i + 2] = out;
      }
      ctx2d.putImageData(imgData, 0, 0);
    } catch (e) {}

    return canvas;
  }

  function loadTesseract() {
    if (globalScope.Tesseract && typeof globalScope.Tesseract.recognize === 'function') {
      return Promise.resolve(globalScope.Tesseract);
    }
    if (tesseractLoadPromise) return tesseractLoadPromise;
    if (typeof document === 'undefined') {
      return Promise.reject(new Error('OCR unavailable outside browser'));
    }
    tesseractLoadPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = TESSERACT_CDN;
      script.async = true;
      script.onload = function () {
        if (globalScope.Tesseract && typeof globalScope.Tesseract.recognize === 'function') {
          resolve(globalScope.Tesseract);
        } else {
          tesseractLoadPromise = null;
          reject(new Error('OCR library loaded incorrectly'));
        }
      };
      script.onerror = function () {
        tesseractLoadPromise = null;
        reject(new Error('Could not load on-device OCR engine. Check your internet connection for first-time setup, or paste screenshot text below.'));
      };
      document.head.appendChild(script);
    });
    return tesseractLoadPromise;
  }

  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = String(reader.result || '');
        var img = new Image();
        img.onload = function () { resolve({ img: img, dataUrl: dataUrl }); };
        img.onerror = function () { reject(new Error('Could not read that image file.')); };
        img.src = dataUrl;
      };
      reader.onerror = function () { reject(new Error('Could not open that image file.')); };
      reader.readAsDataURL(file);
    });
  }

  function scanScreenshotFile(file, state, onProgress) {
    var report = typeof onProgress === 'function' ? onProgress : function () {};
    var loadedDataUrl = '';
    var loadedImg = null;
    var tess = null;

    report('Loading screenshot…', 8);
    return loadImageFromFile(file)
      .then(function (loaded) {
        loadedDataUrl = loaded.dataUrl;
        loadedImg = loaded.img;
        report('Loading on-device scanner…', 18);
        return loadTesseract();
      })
      .then(function (lib) {
        tess = lib;
        report('Reading screenshot text…', 32);
        var c1 = preprocessCanvas(loadedImg, { highContrast: false });
        return tess.recognize(c1, 'eng', {
          logger: function (msg) {
            if (msg && msg.status === 'recognizing text' && typeof msg.progress === 'number') {
              report('Reading screenshot text…', Math.round(32 + msg.progress * 52));
            }
          }
        });
      })
      .then(function (res) {
        var text1 = (res && res.data && res.data.text) ? res.data.text : '';
        var parsed1 = parsePaymentScreenshot(text1, state);
        if (parsed1) {
          report('Done', 100);
          return { text: text1, parsed: parsed1, dataUrl: loadedDataUrl };
        }
        report('Enhancing colored banner and retrying…', 86);
        var c2 = preprocessCanvas(loadedImg, { highContrast: true, forceInvert: true });
        return tess.recognize(c2, 'eng').then(function (res2) {
          var text2 = (res2 && res2.data && res2.data.text) ? res2.data.text : '';
          var combined = (text2 + '\n' + text1).trim();
          var parsed2 = parsePaymentScreenshot(combined, state) || parsePaymentScreenshot(text2, state);
          report('Done', 100);
          return { text: text1 || text2, parsed: parsed2, dataUrl: loadedDataUrl };
        });
      });
  }

  S.RECEIPT = {
    detectApp: detectApp,
    parseWordsAmount: parseWordsAmount,
    parsePaymentScreenshot: parsePaymentScreenshot,
    scanScreenshotFile: scanScreenshotFile
  };
})(typeof window !== 'undefined' ? window : globalThis);
