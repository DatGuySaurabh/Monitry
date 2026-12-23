(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  var WORD_NUMS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90
  };
  var PRONOUN_SKIP = /^(?:him|her|his|hers|them|their|someone|somebody|person|friend|guy|it|this|that|there)$/i;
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
    ['yes bank', ['yes bank']],
    ['karnataka bank', ['karnataka']]
  ];

  var CAT_KEYWORDS_E = [
    ['health', /\b(hospital|clinic|pharmacy|medical|medicine|tablets?|doctor|apollo|medplus|lab|dental|health)\b/i],
    ['groceries', /\b(grocer(?:y|ies)|veggies?|vegetables?|fruits?|milk|bread|eggs?|blinkit|zepto|instamart|bigbasket|dmart|supermarket)\b/i],
    ['coffee', /\b(coffee|chai|tea|cafe|starbucks|bakery|latte|espresso)\b/i],
    ['food', /\b(food|lunch|dinner|breakfast|snacks?|meal|meals|swiggy|zomato|restaurant|pizza|burger|biryani|dosa|eat|eating|tiffin)\b/i],
    ['fuel', /\b(fuel|petrol|diesel|gas|cng|hpcl|iocl|bpcl|shell)\b/i],
    ['transport', /\b(transport|uber|ola|rapido|auto|cab|taxi|bus|metro|train|irctc|ticket|commute|toll|parking)\b/i],
    ['shopping', /\b(shopping|clothes?|shirt|shoes?|amazon|flipkart|myntra|ajio|nykaa|meesho|mall|bought|purchase|electronics?)\b/i],
    ['rent', /\b(rent|landlord|society|maintenance)\b/i],
    ['subscriptions', /\b(subscription|netflix|spotify|youtube|prime|hotstar|icloud|domain|hosting)\b/i],
    ['bills', /\b(bills?|electricity|power|wifi|internet|broadband|mobile|recharge|phone\s+bill|water\s+bill|airtel|jio|bescom)\b/i],
    ['fitness', /\b(gym|fitness|workout|yoga|cult|supplements?|protein)\b/i],
    ['fun', /\b(movie|cinema|pvr|inox|bookmyshow|concert|game|gaming|party|fun|entertainment|outing)\b/i],
    ['travel', /\b(travel|trip|flight|indigo|hotel|airbnb|vacation|tour|goa|makemytrip|goibibo)\b/i],
    ['education', /\b(education|course|udemy|coursera|books?|tuition|fees?|school|college|exam)\b/i],
    ['gifts', /\b(gift|present|birthday|donation|charity|treat)\b/i]
  ];

  var CAT_KEYWORDS_I = [
    ['salary', /\b(salary|payroll|paycheck|stipend|wages?)\b/i],
    ['freelance', /\b(freelance|client|consulting|gig|project)\b/i],
    ['business', /\b(business|sales?|invoice|revenue|profit)\b/i],
    ['investments', /\b(dividend|interest|mutual\s+fund|stock|crypto|investment|returns?)\b/i],
    ['bonus', /\b(bonus|reward|prize|incentive|tip)\b/i],
    ['refund', /\b(refund|cashback|reimburs\w*|returned|reversal)\b/i]
  ];

  function getSpeechCtor() {
    return globalScope.SpeechRecognition || globalScope.webkitSpeechRecognition || null;
  }

  function isSupported() {
    return Boolean(getSpeechCtor());
  }

  function cleanPhrase(s) {
    return String(s || '')
      .replace(/\b(?:yesterday|today|day\s+before\s+yesterday|\d+\s+days?\s+ago)\b/gi, '')
      .replace(/\b(?:at\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi, '')
      .replace(/\b(?:my|the|account|acc|a\/c)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[,.\-–:\s]+|[,.\-–:\s]+$/g, '')
      .trim();
  }

  function parseSpokenWordsNumber(text) {
    var words = String(text || '').toLowerCase().replace(/-/g, ' ').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
    var best = NaN;
    var i = 0;
    while (i < words.length) {
      var total = 0;
      var cur = 0;
      var hit = false;
      var j = i;
      while (j < words.length) {
        var w = words[j];
        if (w === 'and' && hit) { j++; continue; }
        if (WORD_NUMS[w] !== undefined) { cur += WORD_NUMS[w]; hit = true; j++; }
        else if (w === 'hundred' && hit) { cur = (cur || 1) * 100; j++; }
        else if (w === 'thousand' && hit) { total += (cur || 1) * 1000; cur = 0; j++; }
        else if ((w === 'lakh' || w === 'lac' || w === 'lakhs') && hit) { total += (cur || 1) * 100000; cur = 0; j++; }
        else if ((w === 'crore' || w === 'crores') && hit) { total += (cur || 1) * 10000000; cur = 0; j++; }
        else break;
      }
      if (hit) {
        var val = total + cur;
        if (val > 0 && val < 100000000) {
          best = val;
          break;
        }
      }
      i++;
    }
    return best;
  }

  function extractAmount(text) {
    // 1. Shorthand like "5k", "1.5k", "2.5 lakh", "2 lac"
    var kM = /(?:₹|rs\.?|inr|usd|eur|\$|€|£)?\s*(\d+(?:\.\d{1,2})?)\s*(k|thousand|lakh|lakhs|lac|crore|crores)\b/i.exec(text);
    if (kM) {
      var mult = kM[2].toLowerCase().indexOf('c') === 0 ? 10000000
        : kM[2].toLowerCase().indexOf('l') === 0 ? 100000
          : 1000;
      var kv = Math.round(parseFloat(kM[1]) * mult * 100) / 100;
      if (kv > 0 && isFinite(kv)) return kv;
    }

    // 2. Currency-marked numbers
    var curM = /(?:₹|rs\.?|inr|usd|eur|\$|€|£)\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i.exec(text) ||
      /([0-9][0-9,]*(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|inr|dollars?|usd|euros?|eur|bucks?)\b/i.exec(text);
    if (curM) {
      var cv = Math.round(parseFloat(curM[1].replace(/,/g, '')) * 100) / 100;
      if (cv > 0 && isFinite(cv)) return cv;
    }

    // 3. Plain number (skip times like "10:30 am", "5 pm", and "2 days ago")
    var stripped = String(text || '')
      .replace(/\b\d{1,2}:\d{2}\s*(?:am|pm)?\b/gi, ' ')
      .replace(/\b\d{1,2}\s*(?:am|pm)\b/gi, ' ')
      .replace(/\b\d+\s+days?\s+ago\b/gi, ' ')
      .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
      .replace(/\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b/g, ' ');
    var numM = /\b([0-9][0-9,]*(?:\.\d{1,2})?)\b/.exec(stripped);
    if (numM) {
      var nv = Math.round(parseFloat(numM[1].replace(/,/g, '')) * 100) / 100;
      if (nv > 0 && isFinite(nv)) return nv;
    }

    // 4. Spoken number words ("five hundred", "fifteen hundred", "one thousand two hundred")
    return parseSpokenWordsNumber(text);
  }

  function extractDateTime(text) {
    var D = S.DATES;
    var today = D.todayStr();
    var low = String(text || '').toLowerCase();
    var dStr = today;
    var tmStr = D.nowTimeStr();
    var dateMatched = false;

    if (/\bday\s+before\s+yesterday\b/.test(low)) { dStr = D.addDays(today, -2); dateMatched = true; }
    else if (/\byesterday\b/.test(low)) { dStr = D.addDays(today, -1); dateMatched = true; }
    else if (/\btoday\b|\bjust\s+now\b|\bthis\s+(?:morning|afternoon|evening)\b/.test(low)) { dStr = today; dateMatched = true; }
    else {
      var agoM = /\b(\d{1,2})\s+days?\s+ago\b/.exec(low);
      if (agoM) { dStr = D.addDays(today, -parseInt(agoM[1], 10)); dateMatched = true; }
    }

    var tM = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(text);
    if (tM) {
      var cand = D.parseTime12To24(tM[1], tM[2] || '00', tM[3]);
      if (cand) tmStr = cand;
    }
    return { d: dStr, tm: tmStr, dateMatched: dateMatched };
  }

  function findAccountInPhrase(state, phrase) {
    var accs = (state && Array.isArray(state.acc)) ? state.acc : [];
    if (!phrase || !accs.length) return null;
    var clean = cleanPhrase(phrase).toLowerCase();
    if (!clean || PRONOUN_SKIP.test(clean)) return null;

    // 1. Exact account name match
    var exact = accs.filter(function (a) { return String(a.name || '').toLowerCase() === clean; })[0];
    if (exact) return exact;

    // 2. Account name substring match (longest match wins)
    var subs = accs.filter(function (a) {
      var an = String(a.name || '').toLowerCase();
      return an.length >= 3 && (clean.indexOf(an) > -1 || (clean.length >= 3 && an.indexOf(clean) > -1));
    }).sort(function (a, b) { return String(b.name).length - String(a.name).length; });
    if (subs.length) return subs[0];

    // 3. Bank alias match (SBI, BoB, HDFC, etc.)
    for (var i = 0; i < BANK_ALIASES.length; i++) {
      var group = BANK_ALIASES[i];
      var hitPhrase = clean.indexOf(group[0]) > -1 || group[1].some(function (al) { return new RegExp('\\b' + al + '\\b').test(clean); });
      if (!hitPhrase) continue;
      var aliasAcc = accs.filter(function (a) {
        var an = String(a.name || '').toLowerCase();
        return an.indexOf(group[0]) > -1 || group[1].some(function (al) { return new RegExp('\\b' + al + '\\b').test(an); });
      })[0];
      if (aliasAcc) return aliasAcc;
    }

    // 4. Generic type keywords ("cash", "bank", "current", "savings", "card", "credit", "wallet", "upi")
    var typeTarget = '';
    if (/\bcash\b|\bpocket\b/.test(clean)) typeTarget = 'cash';
    else if (/\bsavings?\b|\bvault\b/.test(clean)) typeTarget = 'savings';
    else if (/\bcredit\b|\bcard\b|\bcc\b/.test(clean)) typeTarget = 'credit';
    else if (/\bwallet\b|\bupi\b|\bgpay\b|\bphonepe\b|\bpaytm\b/.test(clean)) typeTarget = 'wallet';
    else if (/\bbank\b|\bcurrent\b|\bchecking\b/.test(clean)) typeTarget = 'bank';

    if (typeTarget) {
      var byType = accs.filter(function (a) { return a.type === typeTarget; })[0];
      if (byType) return byType;
      if (typeTarget === 'wallet') {
        return accs.filter(function (a) { return a.type === 'bank'; })[0] || null;
      }
    }
    return null;
  }

  function pickCategory(state, type, text, noteHint) {
    var ST = S.STORE;
    var learned = ST.guessMerchantMatch(state, noteHint || text);
    if (learned && learned.t === type) return learned.c;

    var catMap = (state && state.cats && (type === 'i' ? state.cats.i : state.cats.e)) || {};
    var keys = Object.keys(catMap);
    var findExact = function (target) {
      return keys.filter(function (k) { return k.toLowerCase() === target.toLowerCase(); })[0] || null;
    };

    var low = (String(noteHint || '') + ' ' + String(text || '')).toLowerCase();
    // 1. Direct match against user's own category names
    for (var i = 0; i < keys.length; i++) {
      var kn = keys[i].toLowerCase();
      if (kn.length >= 3 && kn !== 'other' && new RegExp('\\b' + kn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(low)) {
        return keys[i];
      }
    }

    // 2. Keyword match
    var list = type === 'i' ? CAT_KEYWORDS_I : CAT_KEYWORDS_E;
    for (var j = 0; j < list.length; j++) {
      if (list[j][1].test(low)) {
        var found = findExact(list[j][0]);
        if (found) return found;
      }
    }

    return findExact('Other') || keys[0] || 'Other';
  }

  function parseVoiceText(rawText, state) {
    var text = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!text) return null;
    var amt = extractAmount(text);
    if (!(amt > 0) || !isFinite(amt)) return null;

    var dt = extractDateTime(text);
    var low = text.toLowerCase();
    var accs = (state && Array.isArray(state.acc) && state.acc.length) ? state.acc : [{ id: 'a1', name: 'Cash', type: 'cash' }];

    // Extract clauses: "from X", "to Y", "using/via/by/in/into Z", "for W", "on W", "at M"
    var stopWord = '(?=\\s+(?:to|from|for|using|via|through|with|by|in|into|on|at|note|notes|remark|remarks|memo|yesterday|today|day\\s+before|\\d+\\s+days?\\s+ago)\\b|[.,;]|$)';
    var noteM = /(?:(?:\bwith|\badd)\s+(?:a\s+)?)?\b(?:note|notes|remark|remarks|memo)\s*(?:is|as|:|-|–)?\s+([^.,;]+?)(?=\s+(?:yesterday|today|day\s+before\s+yesterday|\d+\s+days?\s+ago|at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm))\b|[.,;]|$)/i.exec(text);
    var explicitNote = noteM ? noteM[1].replace(/\s+/g, ' ').replace(/^[,.\-–:\s]+|[,.\-–:\s]+$/g, '').trim() : '';
    var clauseText = noteM ? (text.slice(0, noteM.index) + ' ' + text.slice(noteM.index + noteM[0].length)).replace(/\s+/g, ' ').trim() : text;

    var fromM = new RegExp('\\bfrom\\s+([^.,;]+?)' + stopWord, 'i').exec(clauseText);
    var toM = new RegExp('\\b(?:to|into)\\s+([^.,;]+?)' + stopWord, 'i').exec(clauseText);
    var usingM = new RegExp('\\b(?:using|via|through|with|by)\\s+([^.,;]+?)' + stopWord, 'i').exec(clauseText);
    var inM = new RegExp('\\bin\\s+([^.,;]+?)' + stopWord, 'i').exec(clauseText);
    var forM = new RegExp('\\bfor\\s+([^.,;]+?)' + stopWord, 'i').exec(clauseText);
    var onM = new RegExp('\\bon\\s+([^.,;]+?)' + stopWord, 'i').exec(clauseText);
    var atM = new RegExp('\\bat\\s+([^.,;]+?)' + stopWord, 'i').exec(clauseText);

    var fromAcc = fromM ? findAccountInPhrase(state, fromM[1]) : null;
    var toAcc = toM ? findAccountInPhrase(state, toM[1]) : null;
    var viaAcc = usingM ? findAccountInPhrase(state, usingM[1]) : null;
    var inAcc = inM ? findAccountInPhrase(state, inM[1]) : null;

    var fromPerson = fromM && !fromAcc ? cleanPhrase(fromM[1]) : '';
    var toPerson = toM && !toAcc ? cleanPhrase(toM[1]) : '';
    if (PRONOUN_SKIP.test(toPerson)) toPerson = '';
    if (PRONOUN_SKIP.test(fromPerson)) fromPerson = '';

    var forText = forM ? cleanPhrase(forM[1]) : '';
    // Ignore amount phrases captured by "for 500" / "for 1000 rupees"
    if (/^(?:₹|rs\.?|inr|\$|€|£)?\s*[\d,.]+\s*(?:k|thousand|lakh|lac|rupees?|dollars?|euros?|bucks?)?$/i.test(forText)) {
      forText = '';
    }
    var onText = onM ? cleanPhrase(onM[1]) : '';
    var atText = atM ? cleanPhrase(atM[1]) : '';
    if (/^\d{1,2}(?::\d{2})?\s*(?:am|pm)?$/i.test(atText)) atText = '';

    var hasTransferVerb = /\b(transfer(?:red|ring|s)?|transfered|self\s*transfer|move(?:d|ing)?|shift(?:ed|ing)?|wire(?:d)?|deposit(?:ed)?)\b/.test(low);
    var hasSendVerb = /\b(send|sent)\b/.test(low);
    var hasIncomeVerb = /\b(receiv(?:e|ed)|credit(?:ed)?|earn(?:ed)?|got|income|salary|refund(?:ed)?|cashback|bonus)\b/.test(low);
    var hasExpenseVerb = /\b(paid|pay|spent|spend|bought|buy|purchase(?:d)?|ordered|debit(?:ed)?|gave|give|bill)\b/.test(low);
    var hasExpensePurpose = Boolean(forText && CAT_KEYWORDS_E.some(function (pair) { return pair[1].test(forText); }));
    var toPronoun = Boolean(toM && !toAcc && PRONOUN_SKIP.test(cleanPhrase(toM[1])));

    var t = 'e';
    var acId = accs[0].id;
    var toId = undefined;

    var pickOtherAcc = function (excludeId, preferTypes) {
      for (var pi = 0; pi < preferTypes.length; pi++) {
        var hit = accs.filter(function (a) { return a.id !== excludeId && a.type === preferTypes[pi]; })[0];
        if (hit) return hit;
      }
      return accs.filter(function (a) { return a.id !== excludeId; })[0] || null;
    };

    if (fromAcc && toAcc && fromAcc.id !== toAcc.id && (hasTransferVerb || hasSendVerb || !hasExpenseVerb)) {
      // Explicit account-to-account transfer ("transferred 500 from SBI to Savings")
      t = 't';
      acId = fromAcc.id;
      toId = toAcc.id;
    } else if (hasTransferVerb && !hasExpenseVerb && !toPerson && !(toPronoun && hasExpensePurpose)) {
      // Explicit transfer phrasing ("transfer money 500", "transferred 1000 to savings", "transfer 500 from bank")
      var srcAcc = fromAcc || (toAcc ? pickOtherAcc(toAcc.id, ['bank', 'cash', 'wallet']) : (accs.filter(function (a) { return a.type === 'bank'; })[0] || accs[0]));
      var dstAcc = (toAcc && srcAcc && toAcc.id !== srcAcc.id) ? toAcc : pickOtherAcc(srcAcc ? srcAcc.id : '', ['savings', 'bank', 'cash', 'wallet']);
      if (srcAcc && dstAcc && srcAcc.id !== dstAcc.id) {
        t = 't';
        acId = srcAcc.id;
        toId = dstAcc.id;
      } else {
        t = 't';
        acId = srcAcc ? srcAcc.id : accs[0].id;
        toId = dstAcc ? dstAcc.id : accs[0].id;
      }
    } else if (hasIncomeVerb && !hasExpenseVerb && !(fromAcc && toPerson)) {
      t = 'i';
      acId = (toAcc || inAcc || viaAcc || fromAcc || accs.filter(function (a) { return a.type === 'bank'; })[0] || accs[0]).id;
    } else {
      // Expense (including "transferred 500 from SBI to Rahul for food" / "transferred 120 to him for coffee")
      t = 'e';
      acId = (fromAcc || viaAcc || inAcc || accs[0]).id;
    }

    var noteParts = [];
    if (explicitNote) {
      noteParts.push(explicitNote);
      var lowExpNote = explicitNote.toLowerCase();
      if (t === 'e' && toPerson && lowExpNote.indexOf(toPerson.toLowerCase()) === -1) noteParts.unshift(toPerson);
      if (t === 'i' && fromPerson && lowExpNote.indexOf(fromPerson.toLowerCase()) === -1) noteParts.unshift(fromPerson);
    } else {
      if (t === 'e' && toPerson) noteParts.push(toPerson);
      if (t === 'i' && fromPerson && fromPerson.toLowerCase() !== forText.toLowerCase()) noteParts.push(fromPerson);
      if (atText && noteParts.indexOf(atText) === -1) noteParts.push(atText);
      if (forText) noteParts.push(forText);
      else if (onText) noteParts.push(onText);
    }

    var note = noteParts.join(' · ');
    var cat = t === 't' ? 'Transfer' : pickCategory(state, t, clauseText + ' ' + explicitNote, note || forText);

    return {
      t: t,
      a: amt,
      ac: acId,
      to: t === 't' ? toId : undefined,
      c: cat,
      n: note,
      d: dt.d,
      tm: dt.tm,
      raw: text
    };
  }

  function startListening(opts) {
    var o = opts || {};
    var Ctor = getSpeechCtor();
    if (!Ctor) {
      if (o.onError) o.onError('Voice input is not supported in this browser. Type or paste your sentence below instead.');
      return null;
    }

    var rec = new Ctor();
    rec.lang = o.lang || 'en-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    var finalTranscript = '';
    var hadError = false;

    rec.onresult = function (ev) {
      var interim = '';
      var builtFinal = '';
      for (var i = 0; i < ev.results.length; i++) {
        var r = ev.results[i];
        var chunk = r && r[0] && r[0].transcript ? r[0].transcript : '';
        if (r.isFinal) builtFinal += chunk + ' ';
        else interim += chunk;
      }
      finalTranscript = builtFinal.trim() || finalTranscript;
      var shown = (finalTranscript + ' ' + interim).trim();
      if (o.onInterim) o.onInterim(shown);
    };

    rec.onerror = function (ev) {
      hadError = true;
      var code = (ev && ev.error) || '';
      var msg = code === 'not-allowed' || code === 'service-not-allowed'
        ? 'Microphone permission denied. Allow mic access in browser settings or type below.'
        : code === 'no-speech'
          ? 'No speech detected. Tap the mic and try again.'
          : code === 'audio-capture'
            ? 'No microphone found on this device.'
            : code === 'network'
              ? 'Voice recognition needs an internet connection on this device.'
              : 'Could not capture voice. Try again or type below.';
      if (o.onError) o.onError(msg);
    };

    rec.onend = function () {
      if (!hadError && finalTranscript && o.onResult) o.onResult(finalTranscript);
      else if (!hadError && !finalTranscript && o.onEnd) o.onEnd();
    };

    try {
      rec.start();
    } catch (e) {
      if (o.onError) o.onError('Could not start microphone. Try again.');
      return null;
    }
    return rec;
  }

  S.VOICE = {
    isSupported: isSupported,
    parseVoiceText: parseVoiceText,
    startListening: startListening
  };
})(typeof window !== 'undefined' ? window : globalThis);
