(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  function createDialogs(ctx) {
    var ST = S.STORE;
    var D = S.DATES;
    var C = S.CONSTANTS;
    var IC = S.ICONS;
    var H = S.VIEWS.home;

    function $(sel, root) {
      return (root || document).querySelector(sel);
    }

    function openSheetDialog() {
      var dlg = $('#sheet-dialog');
      if (dlg && !dlg.open) dlg.showModal();
    }

    function closeSheetDialog() {
      var dlg = $('#sheet-dialog');
      if (ctx.stopVoice) ctx.stopVoice();
      if (ctx.finalizeBubClose) ctx.finalizeBubClose();
      ctx.sheetState = null;
      ctx.importPreview = null;
      if (dlg && dlg.open) dlg.close();
    }

    function openTxSheet(id, preset) {
      var state = ctx.state;
      var existing = id && state.tx.filter(function (x) { return x.id === id; })[0];
      if (existing) {
        ctx.sheetState = {
          kind: 'tx',
          id: existing.id,
          t: existing.t,
          a: String(existing.a),
          c: existing.c,
          n: existing.n || '',
          ac: existing.ac,
          to: existing.to || (state.acc[1] || state.acc[0]).id,
          d: existing.d,
          tm: existing.tm || '',
          freq: '',
          calcOpen: false,
          scanOpen: false,
          scanBusy: false,
          scanStatus: '',
          scanProgress: 0,
          scanError: '',
          scanText: '',
          scanImgUrl: '',
          scanParsed: null,
          voiceOpen: Boolean(preset && preset.voiceOpen),
          voiceListening: false,
          voiceText: '',
          voiceError: '',
          voiceParsed: null,
          splitOpen: false,
          splitAmt: '',
          splitCat: Object.keys(state.cats.e)[1] || Object.keys(state.cats.e)[0] || 'Other',
          splitNote: '',
          catMenuOpen: false,
          accMenuOpen: false,
          toMenuOpen: false,
          catSearch: ''
        };
      } else {
        var defAcc = ctx.ui.filterAcc || state.acc[0].id;
        var defTo = (state.acc.filter(function (a) { return a.id !== defAcc; })[0] || state.acc[0]).id;
        ctx.sheetState = {
          kind: 'tx',
          id: null,
          t: (preset && preset.t) || 'e',
          a: (preset && preset.a != null) ? String(preset.a) : '',
          c: (preset && preset.c) || Object.keys(state.cats.e)[0] || 'Other',
          n: (preset && preset.n) || '',
          ac: (preset && preset.ac) || defAcc,
          to: (preset && preset.to) || defTo,
          d: (preset && preset.d) || (ctx.ui.tab === 'home' && ctx.ui.mode === 'd' ? ctx.ui.anchor : (ctx.ui.tab === 'cal' ? ctx.ui.calSelected : D.todayStr())),
          tm: (preset && preset.tm != null) ? preset.tm : D.nowTimeStr(),
          freq: '',
          calcOpen: false,
          scanOpen: false,
          scanBusy: false,
          scanStatus: '',
          scanProgress: 0,
          scanError: '',
          scanText: '',
          scanImgUrl: '',
          scanParsed: null,
          voiceOpen: Boolean(preset && preset.voiceOpen),
          voiceListening: false,
          voiceText: '',
          voiceError: '',
          voiceParsed: null,
          splitOpen: false,
          splitAmt: '',
          splitCat: Object.keys(state.cats.e)[1] || Object.keys(state.cats.e)[0] || 'Other',
          splitNote: '',
          catMenuOpen: false,
          accMenuOpen: false,
          toMenuOpen: false,
          catSearch: ''
        };
      }
      drawTxSheet();
      openSheetDialog();
    }

    function amountEvalText(raw, set) {
      var s = String(raw || '').trim();
      if (!s || !/[+\-*/]/.test(s)) return '';
      var val = ST.evalAmountExpr(s);
      if (!(val >= 0) || !isFinite(val)) return '';
      return '= ' + ST.formatMoney(val, set);
    }

    function syncTxDraftInputs() {
      var s = ctx.sheetState;
      if (!s || s.kind !== 'tx') return;
      if ($('#nt')) s.n = $('#nt').value;
      if ($('#dt')) s.d = $('#dt').value;
      if ($('#tm')) s.tm = $('#tm').value;
      if ($('#rec-freq')) s.freq = $('#rec-freq').value;
      if ($('#sp-amt')) s.splitAmt = $('#sp-amt').value;
      if ($('#sp-cat')) s.splitCat = $('#sp-cat').value;
      if ($('#sp-note')) s.splitNote = $('#sp-note').value;
      if ($('#scan-text')) s.scanText = $('#scan-text').value;
      if ($('#voice-text')) s.voiceText = $('#voice-text').value;
    }

    function renderCatGridHTML(catsMap, selectedCat, query) {
      var q = String(query || '').trim().toLowerCase();
      var names = Object.keys(catsMap).filter(function (c) {
        return !q || c.toLowerCase().indexOf(q) > -1;
      });
      if (!names.length) return '<div class="k" style="padding:8px 4px">No matching category.</div>';
      return names.map(function (c) {
        var meta = catsMap[c];
        return '<button type="button" class="cat-opt' + (selectedCat === c ? ' on' : '') + '" data-action="tx-cat" data-val="' + ST.esc(c) + '">' +
          '<span class="cat-opt-ico" style="color:' + ST.esc(meta[0]) + '">' + IC.renderCategoryIcon(meta[1], c, 15) + '</span>' +
          '<span>' + ST.esc(c) + '</span></button>';
      }).join('');
    }

    function filterCatMenu(query) {
      if (!ctx.sheetState) return;
      ctx.sheetState.catSearch = query;
      var grid = $('#cat-dropdown-grid');
      if (!grid) return;
      var catsMap = ctx.sheetState.t === 'e' ? ctx.state.cats.e : ctx.state.cats.i;
      grid.innerHTML = renderCatGridHTML(catsMap, ctx.sheetState.c, query);
    }

    function drawTxSheet() {
      var state = ctx.state;
      var s = ctx.sheetState;
      var isTr = s.t === 't';
      var catsMap = s.t === 'e' ? state.cats.e : state.cats.i;
      if (!isTr && !catsMap[s.c]) s.c = Object.keys(catsMap)[0] || 'Other';

      var accDropdown = function (field, menuKey, toggleAct, title) {
        var selAcc = H.accById(state, s[field]);
        var isOpen = Boolean(s[menuKey]);
        return '<div class="field dropdown-wrap">' +
          '<label>' + title + '</label>' +
          '<button type="button" class="dropdown-trigger' + (isOpen ? ' open' : '') + '" data-action="' + toggleAct + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
          '<span class="dropdown-val">' + IC.renderAccountIcon(selAcc.type, 16) + '<span>' + ST.esc(selAcc.name) + '</span></span>' +
          '<span class="dropdown-chev">' + IC.svg('chevDown', 16) + '</span>' +
          '</button>' +
          (isOpen
            ? '<div class="dropdown-panel"><div class="cat-grid">' +
              state.acc.map(function (a) {
                return '<button type="button" class="cat-opt' + (s[field] === a.id ? ' on' : '') + '" data-action="tx-acc" data-field="' + field + '" data-val="' + ST.esc(a.id) + '">' +
                  '<span class="cat-opt-ico">' + IC.renderAccountIcon(a.type, 15) + '</span>' +
                  '<span>' + ST.esc(a.name) + '</span></button>';
              }).join('') +
              '</div></div>'
            : '') +
          '</div>';
      };

      var catDropdown = '';
      if (!isTr) {
        var selMeta = catsMap[s.c] || ['#6d7f7c', 'tag'];
        var catOpen = Boolean(s.catMenuOpen);
        catDropdown = '<div class="field dropdown-wrap">' +
          '<label>Category</label>' +
          '<button type="button" class="dropdown-trigger' + (catOpen ? ' open' : '') + '" data-action="toggle-cat-menu" aria-expanded="' + (catOpen ? 'true' : 'false') + '">' +
          '<span class="dropdown-val"><span class="cat-opt-ico" style="color:' + ST.esc(selMeta[0]) + '">' + IC.renderCategoryIcon(selMeta[1], s.c, 16) + '</span><span>' + ST.esc(s.c) + '</span></span>' +
          '<span class="dropdown-chev">' + IC.svg('chevDown', 16) + '</span>' +
          '</button>' +
          (catOpen
            ? '<div class="dropdown-panel" id="cat-dropdown-panel">' +
              '<input id="cat-q" type="search" placeholder="Search categories…" value="' + ST.esc(s.catSearch || '') + '" style="margin-bottom:8px">' +
              '<div class="cat-grid" id="cat-dropdown-grid">' + renderCatGridHTML(catsMap, s.c, s.catSearch) + '</div>' +
              '</div>'
            : '') +
          '</div>';
      }

      var noteChips = !isTr && C.NOTE_SUGGESTIONS[s.c]
        ? '<div class="chips">' + C.NOTE_SUGGESTIONS[s.c].map(function (nt) {
            return '<button type="button" class="' + (s.n === nt ? 'on' : '') + '" data-action="tx-note-chip" data-val="' + ST.esc(nt) + '">' + ST.esc(nt) + '</button>';
          }).join('') + '</div>'
        : '';

      var curSym = state.set.currency || '₹';
      var calcKeys = [
        ['C', 'C', 'op'], ['⌫', '⌫', 'op'], ['÷', '/', 'op'], ['×', '*', 'op'],
        ['7', '7', ''], ['8', '8', ''], ['9', '9', ''], ['−', '-', 'op'],
        ['4', '4', ''], ['5', '5', ''], ['6', '6', ''], ['+', '+', 'op'],
        ['1', '1', ''], ['2', '2', ''], ['3', '3', ''], ['=', '=', 'eq'],
        ['00', '00', ''], ['0', '0', ''], ['.', '.', ''], ['Done', 'done', 'done']
      ];
      var quickAdds = [50, 100, 500, 1000];
      var calcPad = s.calcOpen
        ? '<div class="calc-pad" id="calc-pad" role="group" aria-label="In-app amount keypad">' +
          '<div class="calc-quick">' +
          quickAdds.map(function (q) {
            var qLabel = q >= 1000 ? '1,000' : String(q);
            return '<button type="button" class="calc-qbtn" data-action="calc-key" data-key="add:' + q + '">+' + ST.esc(curSym) + qLabel + '</button>';
          }).join('') +
          '</div>' +
          '<div class="calc-grid">' +
          calcKeys.map(function (item) {
            return '<button type="button" class="' + item[2] + '" data-action="calc-key" data-key="' + item[1] + '"' +
              (item[1] === '⌫' ? ' aria-label="Backspace"' : item[1] === 'C' ? ' aria-label="Clear"' : '') + '>' + item[0] + '</button>';
          }).join('') +
          '</div></div>'
        : '';

      var splitBox = !isTr && !s.id && s.t === 'e' && s.splitOpen
        ? '<div class="card" style="margin-top:10px">' +
          '<div class="card-head" style="margin-bottom:4px"><b>Split second part</b><span class="k">Deducted from total above</span></div>' +
          '<label for="sp-amt">Second part amount</label>' +
          '<input id="sp-amt" type="number" inputmode="decimal" value="' + ST.esc(s.splitAmt) + '" placeholder="e.g. 300">' +
          '<label for="sp-cat">Second category</label>' +
          '<select id="sp-cat">' + Object.keys(state.cats.e).map(function (c) {
            return '<option value="' + ST.esc(c) + '" ' + (s.splitCat === c ? 'selected' : '') + '>' + ST.esc(c) + '</option>';
          }).join('') + '</select>' +
          '<label for="sp-note">Second part note (optional)</label>' +
          '<input id="sp-note" type="text" value="' + ST.esc(s.splitNote) + '" placeholder="e.g. Household supplies" style="margin-bottom:0">' +
          '</div>'
        : '';

      var today = D.todayStr();
      var yest = D.addDays(today, -1);

      var scanBox = '';
      if (!s.id && s.scanOpen) {
        var pInfo = s.scanParsed;
        var summaryHTML = '';
        if (pInfo) {
          var pAcc = H.accById(state, pInfo.ac);
          summaryHTML = '<div class="scan-summary">' +
            '<div class="scan-summary-head">' +
            '<span class="scan-app-pill">' + ST.esc(pInfo.app || 'UPI') + '</span>' +
            '<b class="num ' + (pInfo.t === 'i' ? 'in' : 'sp') + '">' + (pInfo.t === 'i' ? '+' : '−') + ST.formatMoney(pInfo.a, state.set) + '</b>' +
            '</div>' +
            '<div class="scan-grid">' +
            '<div><span class="k">' + (pInfo.t === 'i' ? 'From' : 'Paid to') + '</span><b>' + ST.esc(pInfo.payee || pInfo.n || '—') + '</b></div>' +
            '<div><span class="k">Date &amp; time</span><b>' + ST.esc(pInfo.d + (pInfo.tm ? (' ' + D.formatTime12(pInfo.tm)) : '')) + '</b></div>' +
            '<div><span class="k">Account</span><b>' + ST.esc(pAcc.name + (pInfo.last4 ? (' · ' + pInfo.last4) : '')) + '</b></div>' +
            '<div><span class="k">Category</span><b>' + ST.esc(pInfo.c) + '</b></div>' +
            (pInfo.refId ? '<div style="grid-column:span 2"><span class="k">Ref / UTR</span><b class="num" style="font-size:0.78rem">' + ST.esc(pInfo.refId) + '</b></div>' : '') +
            '</div>' +
            '<button type="button" class="btn alt" data-action="apply-receipt" style="margin-top:8px;min-height:38px;padding:8px">Apply to form</button>' +
            '</div>';
        }
        scanBox = '<div class="card scan-panel" id="scan-panel">' +
          '<div class="scan-head"><b>Scan payment screenshot</b>' +
          (s.scanImgUrl || s.scanText || pInfo ? '<button type="button" class="pill-btn" data-action="clear-scan">Clear</button>' : '') +
          '</div>' +
          '<div class="k" style="margin:2px 0 8px">Supports G Pay, PhonePe, BHIM &amp; Paytm screenshots. Processed locally in your browser.</div>' +
          '<label class="scan-drop" for="scan-file">' +
          IC.svg('scan', 18) +
          '<span>' + (s.scanBusy ? 'Scanning…' : 'Choose payment screenshot') + '</span>' +
          '<input id="scan-file" type="file" accept="image/*" style="display:none"' + (s.scanBusy ? ' disabled' : '') + '>' +
          '</label>' +
          (s.scanImgUrl ? '<div class="scan-thumb-wrap"><img class="scan-thumb" src="' + s.scanImgUrl + '" alt="Selected payment screenshot"></div>' : '') +
          (s.scanBusy
            ? '<div class="scan-progress" role="status"><div class="scan-progress-txt">' + ST.esc(s.scanStatus || 'Scanning screenshot…') + ' <b class="num">' + Math.min(100, Math.max(0, s.scanProgress || 0)) + '%</b></div>' +
              '<div class="bar"><i style="width:' + Math.min(100, Math.max(4, s.scanProgress || 0)) + '%;background:var(--acc)"></i></div></div>'
            : '') +
          (s.scanError ? '<div class="err" role="alert" style="margin-top:6px">' + ST.esc(s.scanError) + '</div>' : '') +
          summaryHTML +
          '<details class="scan-text-details"' + (s.scanError || (s.scanText && !pInfo) ? ' open' : '') + '>' +
          '<summary>Edit scanned text / paste from Google Lens</summary>' +
          '<textarea id="scan-text" rows="3" placeholder="Paste extracted text from a G Pay, PhonePe, BHIM, or Paytm screenshot…">' + ST.esc(s.scanText || '') + '</textarea>' +
          '<button type="button" class="btn alt" data-action="parse-receipt-text" style="margin-top:0;min-height:38px;padding:8px">Extract details</button>' +
          '</details>' +
          '</div>';
      }

      var voiceBox = '';
      if (!s.id && s.voiceOpen) {
        var vp = s.voiceParsed;
        var vSummary = '';
        if (vp) {
          var vAcc = H.accById(state, vp.ac);
          var vTo = vp.t === 't' && vp.to ? H.accById(state, vp.to) : null;
          var vTypeLbl = vp.t === 't' ? 'Transfer' : vp.t === 'i' ? 'Income' : 'Expense';
          vSummary = '<div class="scan-summary">' +
            '<div class="scan-summary-head">' +
            '<span class="scan-app-pill">' + vTypeLbl + '</span>' +
            '<b class="num ' + (vp.t === 'i' ? 'in' : vp.t === 't' ? 'tr' : 'sp') + '">' + (vp.t === 'i' ? '+' : vp.t === 't' ? '⇄ ' : '−') + ST.formatMoney(vp.a, state.set) + '</b>' +
            '</div>' +
            '<div class="scan-grid">' +
            '<div><span class="k">' + (vp.t === 't' ? 'From → To' : 'Account') + '</span><b>' + ST.esc(vTo ? (vAcc.name + ' → ' + vTo.name) : vAcc.name) + '</b></div>' +
            '<div><span class="k">Category</span><b>' + ST.esc(vp.c) + '</b></div>' +
            '<div><span class="k">Date &amp; time</span><b>' + ST.esc(vp.d + (vp.tm ? (' ' + D.formatTime12(vp.tm)) : '')) + '</b></div>' +
            '<div><span class="k">Note</span><b>' + ST.esc(vp.n || '—') + '</b></div>' +
            '</div>' +
            '<button type="button" class="btn alt" data-action="apply-voice" style="margin-top:8px;min-height:38px;padding:8px">Apply to form</button>' +
            '</div>';
        }
        voiceBox = '<div class="card voice-panel" id="voice-panel">' +
          '<div class="scan-head"><b>Voice entry</b>' +
          (s.voiceText || vp ? '<button type="button" class="pill-btn" data-action="clear-voice">Clear</button>' : '') +
          '</div>' +
          '<div class="k" style="margin:2px 0 8px">Say e.g. &ldquo;Transferred 500 from Bank to Savings&rdquo; or &ldquo;Paid 250 for food from Cash&rdquo;.</div>' +
          '<button type="button" class="voice-mic-btn' + (s.voiceListening ? ' is-listening' : '') + '" data-action="voice-listen" aria-pressed="' + (s.voiceListening ? 'true' : 'false') + '">' +
          IC.svg('mic', 19) +
          '<span>' + (s.voiceListening ? 'Listening… Tap to stop' : 'Tap to speak') + '</span>' +
          '</button>' +
          (s.voiceError ? '<div class="err" role="alert" style="margin-top:6px">' + ST.esc(s.voiceError) + '</div>' : '') +
          '<label for="voice-text" style="margin-top:8px">Transcript (editable)</label>' +
          '<div class="voice-text-row">' +
          '<input id="voice-text" type="text" value="' + ST.esc(s.voiceText || '') + '" placeholder="e.g. Transferred 500 from Cash to Savings" autocomplete="off">' +
          '<button type="button" class="pill-btn primary" data-action="parse-voice-text">Fill</button>' +
          '</div>' +
          vSummary +
          '</div>';
      }

      var merchantGuess = !isTr && !s.id && s.n ? ST.guessMerchantMatch(state, s.n) : null;
      var guessPill = (merchantGuess && (merchantGuess.c !== s.c || merchantGuess.ac !== s.ac))
        ? '<div style="margin:-4px 0 8px"><button type="button" class="pill-btn" data-action="apply-merchant-guess" data-cat="' + ST.esc(merchantGuess.c) + '" data-acc="' + ST.esc(merchantGuess.ac) + '" data-t="' + ST.esc(merchantGuess.t) + '">Remembered: ' + ST.esc(merchantGuess.c) + ' · ' + ST.esc(H.accById(state, merchantGuess.ac).name) + '</button></div>'
        : '';

      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + (s.id ? 'Edit transaction' : 'New transaction') + '</h1>' +
        '<div style="display:flex;gap:5px;flex-wrap:nowrap">' +
        (!s.id ? '<button type="button" class="pill-btn ' + (s.voiceOpen ? 'primary' : '') + '" data-action="toggle-voice" aria-label="Voice entry">' + IC.svg('mic', 14) + ' Voice</button>' : '') +
        (!s.id ? '<button type="button" class="pill-btn ' + (s.scanOpen ? 'primary' : '') + '" data-action="toggle-scan" aria-label="Scan receipt">' + IC.svg('scan', 14) + ' Scan</button>' : '') +
        '<button type="button" class="pill-btn" data-action="close-sheet" aria-label="Close">' + IC.svg('close', 14) + '</button></div></div>' +
        voiceBox +
        scanBox +
        '<div class="seg">' +
        [['e', 'Expense'], ['i', 'Income'], ['t', 'Transfer']].map(function (x) {
          return '<button type="button" class="' + (s.t === x[0] ? 'on ' + x[0] : '') + '" data-action="tx-type" data-val="' + x[0] + '">' + x[1] + '</button>';
        }).join('') +
        '</div>' +
        '<label for="amt">Amount (' + ST.esc(curSym) + ' · tap to use keypad)</label>' +
        '<div class="amt-row">' +
        '<div class="amt-field-wrap' + (s.calcOpen ? ' open' : '') + '" data-action="open-calc">' +
        '<input class="big" id="amt" type="text" inputmode="none" readonly placeholder="0" value="' + ST.esc(s.a) + '" autocomplete="off" aria-label="Amount — tap to open in-app keypad" data-action="open-calc">' +
        '<span class="amt-eval num" id="amt-eval" aria-live="polite">' + ST.esc(amountEvalText(s.a, state.set)) + '</span>' +
        '</div>' +
        '<button type="button" class="scope-btn ' + (s.calcOpen ? 'on' : '') + '" data-action="toggle-calc" aria-label="Toggle in-app keypad" aria-expanded="' + (s.calcOpen ? 'true' : 'false') + '">' + IC.svg('calc', 17) + '</button>' +
        '</div>' +
        calcPad +
        catDropdown +
        accDropdown('ac', 'accMenuOpen', 'toggle-acc-menu', isTr ? 'From account' : 'Account') +
        (isTr ? accDropdown('to', 'toMenuOpen', 'toggle-to-menu', 'To account') : '') +
        '<label for="nt">Note (optional)</label>' +
        '<input id="nt" type="text" placeholder="e.g. Lunch, Metro card…" value="' + ST.esc(s.n) + '">' +
        '<div id="merchant-guess">' + guessPill + '</div>' +
        noteChips +
        '<div class="grid-2">' +
        '<div><label for="dt">Date</label><input type="date" id="dt" value="' + ST.esc(s.d) + '" style="margin-bottom:0"></div>' +
        '<div><label for="tm">Time</label><input type="time" id="tm" value="' + ST.esc(s.tm) + '" style="margin-bottom:0"></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-top:8px">' +
        '<button type="button" class="pill-btn ' + (s.d === today ? 'on' : '') + '" data-action="tx-date-quick" data-val="' + today + '">Today</button>' +
        '<button type="button" class="pill-btn ' + (s.d === yest ? 'on' : '') + '" data-action="tx-date-quick" data-val="' + yest + '">Yesterday</button>' +
        (!s.id && s.t === 'e' ? '<button type="button" class="pill-btn" data-action="toggle-split">' + IC.svg('split', 13) + ' ' + (s.splitOpen ? 'Cancel split' : 'Split bill') + '</button>' : '') +
        '</div>' +
        splitBox +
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

    function openProfileSheet() {
      ctx.sheetState = {
        kind: 'profile-view',
        editing: false,
        draftAvatar: ctx.state.set.avatar || 'orb',
        draftName: ctx.state.set.userName || '',
        draftTitle: ctx.state.set.appTitle || C.APP_NAME
      };
      drawProfileSheet();
      openSheetDialog();
    }

    function drawProfileSheet() {
      var state = ctx.state;
      var s = ctx.sheetState || {
        kind: 'profile-view',
        editing: false,
        draftAvatar: state.set.avatar || 'orb',
        draftName: state.set.userName || '',
        draftTitle: state.set.appTitle || C.APP_NAME
      };
      var curPal = C.THEMES.filter(function (t) { return t.id === state.set.palette; })[0] || C.THEMES[0];
      var palSw = (state.set.theme === 'light' ? curPal.light : curPal.dark) || { accent: 'var(--acc)' };
      var curName = state.set.currency === '$' ? 'USD ($)' : state.set.currency === '€' ? 'EUR (€)' : 'INR (₹)';
      var bub = H.buildBubContext(state, ctx.ui);
      var appTitle = state.set.appTitle || C.APP_NAME;
      var displayName = state.set.userName || 'Your Profile';

      if (s.editing) {
        var avLabels = S.GRAPHICS.AVATAR_LABELS || {};
        var draftAv = s.draftAvatar || state.set.avatar || 'orb';
        var draftTitle = s.draftTitle !== undefined ? s.draftTitle : appTitle;
        var draftName = s.draftName !== undefined ? s.draftName : (state.set.userName || '');
        $('#shin').innerHTML =
          '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Edit profile</h1>' +
          '<button type="button" class="pill-btn" data-action="toggle-profile-edit">Cancel</button></div>' +
          '<div class="profile-hero profile-hero-compact">' +
          '<div class="profile-avatar-ring">' + S.GRAPHICS.renderAvatar(draftAv, 68) + '</div>' +
          '<div class="profile-hero-name">' + ST.esc(draftName || 'Your Profile') + '</div>' +
          '<div class="profile-hero-sub">' + ST.esc(draftTitle || C.APP_NAME) + '</div>' +
          '</div>' +
          '<label>Choose avatar <span class="k" style="font-weight:500">(' + C.AVATARS.length + ' styles)</span></label>' +
          '<div class="avatar-picker-grid in-sheet">' + C.AVATARS.map(function (av) {
            var isOn = draftAv === av;
            return '<button type="button" class="avatar-tile' + (isOn ? ' on' : '') + '" data-action="pick-profile-avatar" data-val="' + av + '" aria-pressed="' + (isOn ? 'true' : 'false') + '">' +
              S.GRAPHICS.renderAvatar(av, 38) +
              '<span>' + ST.esc(avLabels[av] || av) + '</span></button>';
          }).join('') + '</div>' +
          '<label for="pf-modal-name">Display name (optional)</label>' +
          '<input id="pf-modal-name" placeholder="e.g. Saurabh" value="' + ST.esc(draftName) + '">' +
          '<label for="pf-modal-title">App / ledger title</label>' +
          '<input id="pf-modal-title" placeholder="' + ST.esc(C.APP_NAME) + '" value="' + ST.esc(draftTitle) + '">' +
          '<div class="profile-edit-actions">' +
          '<button type="button" class="btn" data-action="save-profile-modal">Save profile</button>' +
          '<button type="button" class="btn alt" data-action="toggle-profile-edit">Cancel</button>' +
          '</div>';
        return;
      }

      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Profile</h1>' +
        '<div style="display:flex;align-items:center;gap:6px">' +
        '<button type="button" class="pill-btn primary" data-action="toggle-profile-edit">' + IC.svg('edit', 13) + ' Edit</button>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button>' +
        '</div></div>' +
        '<div class="profile-hero">' +
        '<div class="profile-avatar-ring">' + S.GRAPHICS.renderAvatar(state.set.avatar, 78) + '</div>' +
        '<div class="profile-hero-name">' + ST.esc(displayName) + '</div>' +
        '<div class="profile-hero-sub">' + ST.esc(appTitle) + ' · Local &amp; Private</div>' +
        '</div>' +
        '<div class="profile-kpi-row">' +
        '<div class="profile-kpi"><b class="num">' + state.acc.length + '</b><span>Accounts</span></div>' +
        '<div class="profile-kpi"><b class="num">' + state.tx.length + '</b><span>Entries</span></div>' +
        '<div class="profile-kpi"><b class="num">' + bub.streakDays + 'd</b><span>Streak</span></div>' +
        '</div>' +
        '<div class="profile-meta-list">' +
        '<div class="profile-meta-row"><span class="k">Currency</span><b>' + ST.esc(curName) + '</b></div>' +
        '<div class="profile-meta-row"><span class="k">Palette</span><b class="profile-pal-badge"><i style="background:' + ST.esc(palSw.accent) + '"></i>' + ST.esc(curPal.name) + '</b></div>' +
        '<div class="profile-meta-row"><span class="k">Storage</span><b>On-device only</b></div>' +
        '</div>' +
        '<div class="profile-action-row">' +
        '<button type="button" class="btn alt" data-action="open-settings-from-profile">' + IC.svg('more', 15) + ' Go to Settings</button>' +
        '<button type="button" class="btn alt" data-action="open-tour">' + IC.svg('sparkles', 15) + ' View welcome card</button>' +
        '</div>';
    }

    function openBubSheet() {
      ctx.bubSheetOpen = true;
      ctx.sheetState = { kind: 'bub', msgIdx: 0, tab: 'overview', reply: '', query: '' };
      drawBubSheet();
      openSheetDialog();
    }

    function drawBubSheet() {
      var state = ctx.state;
      var s = ctx.sheetState || { kind: 'bub', msgIdx: 0, tab: 'overview', reply: '', query: '' };
      var bub = H.buildBubContext(state, ctx.ui);
      var msgs = bub.messages && bub.messages.length ? bub.messages : [bub.greeting];
      var idx = (s.msgIdx || 0) % msgs.length;
      var tab = s.tab || 'overview';
      var hide = Boolean(state.set.hideBalances);
      var msk = function (v) { return hide ? '••••••' : v; };
      var upd = bub.update;

      var tabBar = '<div class="bub-tabs" role="tablist" aria-label="BUB sections">' +
        [['overview', 'Overview'], ['budget', 'Safe spend'], ['bills', 'Bills & goals'], ['tips', 'Streak']].map(function (it) {
          return '<button type="button" role="tab" aria-selected="' + (tab === it[0] ? 'true' : 'false') + '" class="bub-tab' + (tab === it[0] ? ' on' : '') + '" data-action="bub-tab" data-val="' + it[0] + '">' + it[1] + '</button>';
        }).join('') +
        '</div>';

      var replyHTML = s.reply
        ? '<div class="bub-reply-box" role="status">' +
          '<span class="bub-reply-tag">BUB</span>' +
          '<span>' + ST.esc(s.reply) + '</span>' +
          '</div>'
        : '';

      var bodyHTML = '';
      if (tab === 'budget') {
        var bFill = bub.effB > 0 ? Math.min(100, Math.max(0, bub.budgetPct)) : 0;
        var bCol = bub.budgetLeft < 0 ? 'var(--sp)' : bub.budgetPct >= 85 ? 'var(--warn)' : 'var(--in)';
        bodyHTML =
          '<div class="bub-hero-stat">' +
          '<span class="k">' + (bub.effB > 0 ? (bub.budgetLeft < 0 ? 'Over monthly budget' : 'Safe to spend today') : 'Monthly budget not set') + '</span>' +
          '<b class="num ' + (bub.budgetLeft < 0 ? 'sp' : 'in') + '">' +
          (bub.effB > 0 ? (bub.budgetLeft < 0 ? msk('−' + ST.formatMoney(Math.abs(bub.budgetLeft), state.set)) : msk(ST.formatMoney(bub.safeDaily, state.set))) : '–') +
          '</b>' +
          (bub.effB > 0
            ? '<div class="bar" style="margin-top:8px"><i style="width:' + bFill + '%;background:' + bCol + '"></i></div>' +
              '<div class="k" style="margin-top:5px">' + msk(ST.formatMoney(bub.mSpent, state.set)) + ' / ' + msk(ST.formatMoney(bub.effB, state.set)) + ' (' + bub.budgetPct + '%) · ' + bub.remDays + ' day' + (bub.remDays === 1 ? '' : 's') + ' left</div>'
            : '<div class="k" style="margin-top:4px">Set a limit in Settings → Budgets &amp; carry over.</div>') +
          '</div>' +
          '<div class="bub-stats-grid">' +
          '<div><span class="k">Today spent</span><b class="num sp">' + msk('−' + ST.formatMoney(bub.todaySpent, state.set)) + '</b></div>' +
          '<div><span class="k">Today income</span><b class="num in">' + msk('+' + ST.formatMoney(bub.todayInc, state.set)) + '</b></div>' +
          '<div><span class="k">Est. month end</span><b class="num">' + msk(ST.formatMoney(bub.projectedMonth, state.set)) + '</b></div>' +
          '<div><span class="k">' + (bub.budgetLeft < 0 ? 'Deficit' : 'Remaining') + '</span><b class="num ' + (bub.budgetLeft < 0 ? 'sp' : 'in') + '">' + (bub.effB > 0 ? msk(ST.formatMoney(Math.abs(bub.budgetLeft), state.set)) : '–') + '</b></div>' +
          '</div>';
      } else if (tab === 'bills') {
        var billsHTML = bub.dueAlerts.length
          ? bub.dueAlerts.map(function (al) {
            return '<div class="bub-list-row">' +
              '<div><b>' + ST.esc(al.name) + '</b><div class="k">Due ' + (al.daysLeft === 0 ? 'today' : ('in ' + al.daysLeft + ' day' + (al.daysLeft === 1 ? '' : 's'))) + ' · ' + msk(ST.formatMoney(al.owed, state.set)) + '</div></div>' +
              '<button type="button" class="pill-btn primary" data-action="bub-pay-bill" data-id="' + ST.esc(al.id) + '" data-amt="' + Math.round(al.owed * 100) / 100 + '">Pay</button>' +
              '</div>';
          }).join('')
          : '<div class="bub-empty-line">All clear — no credit bills due soon!</div>';
        var goalsHTML = bub.goals.length
          ? bub.goals.map(function (g) {
            return '<div class="bub-goal-row">' +
              '<div class="bub-goal-top"><b>' + IC.renderCategoryIcon(g.emoji, g.name, 14) + ' ' + ST.esc(g.name) + '</b><b class="num">' + g.pct + '%</b></div>' +
              '<div class="bar" style="margin-top:4px"><i style="width:' + g.pct + '%;background:' + (g.pct >= 100 ? 'var(--in)' : 'var(--acc)') + '"></i></div>' +
              '<div class="k" style="margin-top:3px">' + msk(ST.formatMoney(g.saved, state.set)) + ' of ' + msk(ST.formatMoney(g.target, state.set)) + '</div>' +
              '</div>';
          }).join('')
          : '<div class="bub-empty-line">No savings goals yet. Create one in Accounts!</div>';
        bodyHTML =
          '<div class="bub-sec-title">Upcoming bills</div>' + billsHTML +
          '<div class="bub-sec-title" style="margin-top:10px">Savings goals</div>' + goalsHTML;
      } else if (tab === 'tips') {
        bodyHTML =
          '<div class="bub-stats-grid">' +
          '<div><span class="k">Logging streak</span><b class="num in">' + bub.streakDays + ' day' + (bub.streakDays === 1 ? '' : 's') + '</b></div>' +
          '<div><span class="k">Total entries</span><b class="num">' + state.tx.length + '</b></div>' +
          '<div><span class="k">Biggest this month</span><b class="num sp">' + (bub.biggestExp ? msk(ST.formatMoney(bub.biggestExp.a, state.set)) : '–') + '</b>' +
          (bub.biggestExp ? '<small class="k">' + ST.esc(bub.biggestExp.c) + '</small>' : '') + '</div>' +
          '<div><span class="k">Top merchant</span><b style="text-transform:capitalize">' + (bub.topMerchant ? ST.esc(bub.topMerchant.name) : '–') + '</b>' +
          (bub.topMerchant ? '<small class="k">' + bub.topMerchant.count + 'x · ' + msk(ST.formatMoney(bub.topMerchant.total, state.set)) + '</small>' : '') + '</div>' +
          '</div>' +
          '<div class="bub-say-box" style="margin-top:10px;margin-bottom:0">' +
          '<div class="bub-say-greet">BUB\'s note #' + (idx + 1) + '</div>' +
          '<p class="bub-say-text">' + ST.esc(msgs[idx]) + '</p>' +
          '<div class="bub-say-foot"><span class="k">' + (idx + 1) + ' / ' + msgs.length + '</span>' +
          '<button type="button" class="pill-btn" data-action="bub-next-msg">Next tip →</button></div></div>';
      } else {
        var dueHTML = bub.dueAlerts.length
          ? '<div class="bub-alert-strip">' +
            IC.svg('bell', 14) +
            '<span>' + ST.esc(bub.dueAlerts[0].name) + ' bill due ' +
            (bub.dueAlerts[0].daysLeft === 0 ? 'today' : ('in ' + bub.dueAlerts[0].daysLeft + 'd')) +
            ' · ' + msk(ST.formatMoney(bub.dueAlerts[0].owed, state.set)) + '</span></div>'
          : '';
        bodyHTML =
          '<div class="bub-say-box">' +
          '<div class="bub-say-greet">' + ST.esc(bub.greeting) + '</div>' +
          '<p class="bub-say-text">' + ST.esc(msgs[idx]) + '</p>' +
          '<div class="bub-say-foot">' +
          '<span class="k">' + (idx + 1) + ' / ' + msgs.length + '</span>' +
          '<button type="button" class="pill-btn" data-action="bub-next-msg">Next note →</button>' +
          '</div></div>' +
          '<div class="daily-update-card bub-sheet-insight ' + upd.tone + '">' +
          '<div class="daily-kicker">' + IC.svg('sparkles', 12) + '<span>Your money update</span></div>' +
          '<div class="daily-headline">' + ST.esc(upd.headline) + '</div>' +
          '<p class="daily-msg">' + ST.esc(upd.body) + '</p>' +
          '</div>' +
          dueHTML +
          '<div class="bub-stats-grid">' +
          '<div><span class="k">This month spent</span><b class="num sp">' + msk('−' + ST.formatMoney(bub.mSpent, state.set)) + '</b></div>' +
          '<div><span class="k">This month income</span><b class="num in">' + msk('+' + ST.formatMoney(bub.mInc, state.set)) + '</b></div>' +
          '<div><span class="k">Savings rate</span><b class="num ' + (bub.savRate !== null && bub.savRate < 0 ? 'sp' : 'in') + '">' + (bub.savRate !== null ? bub.savRate + '%' : '–') + '</b></div>' +
          '<div><span class="k">Top spend</span><b>' + (bub.topCat ? ST.esc(bub.topCat) : '–') + '</b></div>' +
          '</div>';
      }

      $('#shin').innerHTML =
        '<div class="sheet-head">' +
        '<h1 id="sheet-title" style="font-size:18px;display:flex;align-items:center;gap:8px">BUB <span class="bub-mood-pill">' + ST.esc(bub.moodLabel) + '</span></h1>' +
        '<div style="display:flex;align-items:center;gap:6px">' +
        '<button type="button" class="pill-btn" data-action="bub-toggle-sleep">' + (bub.isAwake ? 'Nap' : 'Wake') + '</button>' +
        '<button type="button" class="neo-eye-btn" style="width:32px;height:32px" data-action="bub-toggle-privacy" aria-label="' + (hide ? 'Show balances' : 'Hide balances') + '">' + IC.svg(hide ? 'eyeOff' : 'eye', 14) + '</button>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button>' +
        '</div></div>' +
        '<button type="button" class="bub-stage bub-stage-' + ST.esc(bub.mood) + ' bub-sky-' + ST.esc(bub.timePeriod) + '" data-action="bub-next-msg" aria-label="Tap BUB for next message">' +
        '<span class="bub-stage-sky" aria-hidden="true">' + S.GRAPHICS.renderTimeDotSVG(bub.timePeriod) + '</span>' +
        S.GRAPHICS.renderBubSVG({ width: bub.isAwake ? 128 : 158, height: bub.isAwake ? 124 : 113, mood: bub.mood, waving: bub.isWaving, compact: false }) +
        '<span class="bub-tap-label">' + (bub.isAwake ? 'Tap BUB for another note' : 'Shh… tap BUB to wake him') + '</span>' +
        '</button>' +
        '<div class="bub-ask-row">' +
        '<input id="bub-q" type="text" placeholder="Ask BUB: today, food, budget, bills, streak…" value="' + ST.esc(s.query || '') + '" autocomplete="off">' +
        '<button type="button" class="pill-btn primary" data-action="bub-ask">Ask</button>' +
        '</div>' +
        '<div class="bub-quick-chips">' +
        [['today', 'Today'], ['budget', 'Safe spend'], ['bills', 'Bills'], ['streak', 'Streak']].map(function (c) {
          return '<button type="button" class="bub-qchip" data-action="bub-quick-ask" data-val="' + c[0] + '">' + c[1] + '</button>';
        }).join('') +
        '</div>' +
        replyHTML +
        tabBar +
        bodyHTML +
        '<div class="bub-action-grid">' +
        '<button type="button" class="bub-act-btn sp" data-action="bub-add-tx" data-type="e">− Expense</button>' +
        '<button type="button" class="bub-act-btn in" data-action="bub-add-tx" data-type="i">+ Income</button>' +
        '<button type="button" class="bub-act-btn tr" data-action="bub-add-tx" data-type="t">⇄ Transfer</button>' +
        '</div>' +
        '<div class="btn-row" style="margin-top:8px">' +
        '<button type="button" class="btn alt" data-action="bub-open-cal">Calendar</button>' +
        '<button type="button" class="btn alt" data-action="bub-open-insights">View financial insights →</button>' +
        '</div>';
    }

    function openPeriodPicker() {
      var curAnchor = ctx.ui.tab === 'ins' ? (ctx.ui.insAnchor || ctx.ui.anchor) : ctx.ui.anchor;
      var p = D.parseYMD(curAnchor);
      ctx.sheetState = { kind: 'period-picker', year: p.y };
      drawPeriodPicker();
      openSheetDialog();
    }

    function drawPeriodPicker() {
      var curMode = ctx.ui.tab === 'ins' ? (ctx.ui.insMode || 'm') : ctx.ui.mode;
      var curAnchor = ctx.ui.tab === 'ins' ? (ctx.ui.insAnchor || ctx.ui.anchor) : ctx.ui.anchor;
      var yr = (ctx.sheetState && ctx.sheetState.year) || D.parseYMD(curAnchor).y;
      var activeYM = curAnchor.slice(0, 7);
      var todayYM = D.todayStr().slice(0, 7);
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Jump to month &amp; year</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<div class="nav" style="margin:4px 0 12px">' +
        '<button type="button" class="icon-btn" data-action="picker-year" data-dir="-1" aria-label="Previous year">' + IC.svg('chevLeft', 18) + '</button>' +
        '<b class="num" style="font-family:var(--font-display);font-size:1.15rem">' + yr + '</b>' +
        '<button type="button" class="icon-btn" data-action="picker-year" data-dir="1" aria-label="Next year">' + IC.svg('chevRight', 18) + '</button>' +
        '</div>' +
        '<div class="popover-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' +
        months.map(function (mn, idx) {
          var ym = yr + '-' + D.pad2(idx + 1);
          var isOn = ym === activeYM && curMode !== 'all';
          var isNow = ym === todayYM;
          return '<button type="button" class="cat-opt' + (isOn ? ' on' : '') + (isNow && !isOn ? ' is-today-ym' : '') + '" data-action="pick-month" data-ym="' + ym + '" style="justify-content:center">' + mn + '</button>';
        }).join('') +
        '</div>' +
        '<div class="btn-row" style="margin-top:12px">' +
        '<button type="button" class="btn alt" data-action="pick-today-close">Jump to today</button>' +
        '</div>';
    }

    function openAlertsSheet() {
      var state = ctx.state;
      var nw = ST.netWorthSummary(state);
      var today = D.todayStr();
      var alerts = [];
      if (state.set.notifBillDue !== false) {
        state.acc.forEach(function (a) {
          if (a.type !== 'credit') return;
          var info = ST.creditCardDueInfo(a, nw.balances[a.id], today);
          if (info && info.dueSoon) {
            alerts.push('<div class="alert-banner ' + (info.daysLeft > 2 ? 'soon' : '') + '">' +
              '<div><b>' + ST.esc(a.name) + ' bill due ' + (info.daysLeft === 0 ? 'today' : 'in ' + info.daysLeft + 'd') + '</b>' +
              '<div class="k">Owed ' + ST.formatMoney(info.owed, state.set) + ' · Due ' + ST.esc(D.formatShortDate(info.dueDate, state.set.locale, info.dueDate.slice(0, 4) !== today.slice(0, 4))) + '</div></div>' +
              '<button type="button" class="pill-btn primary" data-action="pay-card" data-id="' + ST.esc(a.id) + '" data-amt="' + Math.round(info.owed * 100) / 100 + '">Pay</button>' +
              '</div>');
          }
        });
      }
      if (state.budget > 0 && state.set.notifBudget !== false) {
        var mr = D.rangeFor('m', today, state.set.weekStart);
        var mSpent = ST.sumAmounts(state.tx.filter(function (t) { return t.t === 'e' && t.d >= mr[0] && t.d <= mr[1]; }));
        var eb = ST.effectiveMonthlyBudget(state, today, today);
        if (eb[0] > 0 && mSpent >= eb[0] * 0.85) {
          var over = mSpent > eb[0];
          alerts.push('<div class="alert-banner ' + (over ? '' : 'soon') + '">' +
            '<div><b>Monthly budget ' + (over ? 'exceeded' : 'at ' + Math.round((mSpent / eb[0]) * 100) + '%') + '</b>' +
            '<div class="k">' + ST.formatMoney(mSpent, state.set) + ' of ' + ST.formatMoney(eb[0], state.set) + '</div></div>' +
            '</div>');
        }
      }
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Alerts &amp; reminders</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        (alerts.length ? alerts.join('') : '<div class="empty-art">' + S.GRAPHICS.renderEmptyArt('ledger') + '<div>All caught up. No upcoming card dues or budget warnings.</div></div>');
      openSheetDialog();
    }

    function openTourSheet() {
      var title = ctx.state.set.appTitle || C.APP_NAME;
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + ST.esc(title) + '</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<div style="text-align:center;padding:8px 4px">' +
        '<svg width="210" height="170" viewBox="0 0 210 170" fill="none" aria-hidden="true">' +
        '<path d="M22 135c36-8 128-8 166 0" stroke="var(--line-strong)" stroke-width="2" stroke-linecap="round"/>' +
        '<rect x="64" y="122" width="82" height="10" rx="5" stroke="var(--ink)" stroke-width="2.2" fill="var(--card-2)"/>' +
        '<circle cx="78" cy="136" r="5" fill="var(--ink)"/><circle cx="132" cy="136" r="5" fill="var(--ink)"/>' +
        '<path d="M92 122l12-30 18 8-6 22" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="110" cy="64" r="10" stroke="var(--ink)" stroke-width="2.2" fill="var(--card)"/>' +
        '<path d="M104 75l-10 18 16 6" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<rect x="118" y="28" width="66" height="44" rx="8" transform="rotate(-10 118 28)" fill="var(--acc)" stroke="var(--ink)" stroke-width="2"/>' +
        '<circle cx="168" cy="39" r="5" fill="#ea4335"/><circle cx="174" cy="38" r="5" fill="#fbbc04" fill-opacity="0.9"/>' +
        '</svg>' +
        '<h2 style="font-size:1.25rem;margin:6px 0"><span style="color:var(--acc)">' + ST.esc(title) + '</span> is always nearby</h2>' +
        '<p class="k" style="font-size:0.86rem;max-width:30ch;margin:0 auto 14px">All your accounts, cards, budgets, and insights — fast, private, and offline on your device.</p>' +
        '<button type="button" class="btn" data-action="close-sheet">Get Started</button>' +
        '</div>';
      openSheetDialog();
    }

    function openThemeStudio() {
      ctx.sheetState = { kind: 'themes' };
      drawThemeStudio();
      openSheetDialog();
    }

    function drawThemeStudio() {
      var state = ctx.state;
      var curMode = state.set.theme;
      var previewMode = curMode === 'light' ? 'light' : 'dark';
      var curPal = state.set.palette;

      var cardsHTML = C.THEMES.map(function (th) {
        var p = th[previewMode];
        var isActive = curPal === th.id;
        return '<div class="theme-card ' + (isActive ? 'active' : '') + '">' +
          '<div class="theme-card-head"><b>' + ST.esc(th.name) + '</b><span class="k">' + ST.esc(th.tagline) + '</span></div>' +
          '<div class="theme-preview" style="background:' + p.bg + ';color:' + p.text + '">' +
          '<div class="theme-preview-box" style="background:' + p.surface + '">' +
          '<div style="font-weight:800;font-size:14px">Monthly balance · ' + ST.formatMoney(42800, state.set) + '</div>' +
          '<div style="font-size:12px;color:' + p.muted + ';margin-top:2px">Spent ' + ST.formatMoney(18450, state.set) + ' · Saved 38%</div>' +
          '<div class="theme-preview-actions">' +
          '<span class="theme-preview-pill" style="background:' + p.accent + ';color:' + p.onAccent + '">Add expense</span>' +
          '<span style="font-size:12px;font-weight:700;color:' + p.accent + '">View insights</span>' +
          '</div></div></div>' +
          '<div class="swatch-row">' +
          [['Background', p.bg], ['Surface', p.surface], ['Text', p.text], ['Muted', p.muted], ['Accent', p.accent]].map(function (sw) {
            return '<div class="swatch-item"><div class="swatch-chip" style="background:' + sw[1] + '"></div><div>' + sw[0] + '</div><div class="k" style="font-size:9.5px">' + sw[1] + '</div></div>';
          }).join('') +
          '</div>' +
          '<button type="button" class="btn ' + (isActive ? '' : 'alt') + '" data-action="use-palette" data-val="' + th.id + '" style="margin-top:2px;min-height:42px;padding:10px">' +
          (isActive ? '✓ Active theme' : 'Use this ↗') + '</button>' +
          '</div>';
      }).join('');

      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Theme Studio</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Done</button></div>' +
        '<div class="seg" style="margin-bottom:4px">' +
        [['system', 'System'], ['dark', 'Dark'], ['light', 'Light']].map(function (m) {
          return '<button type="button" class="' + (curMode === m[0] ? 'on' : '') + '" data-action="studio-mode" data-val="' + m[0] + '">' + m[1] + '</button>';
        }).join('') +
        '</div>' +
        '<div class="k" style="text-align:center;margin-bottom:8px">Previewing ' + previewMode + ' palettes · switches cleanly between Light &amp; Dark</div>' +
        '<div class="theme-grid">' + cardsHTML + '</div>';
    }

    function openAccountDetail(id) {
      var state = ctx.state;
      var acc = H.accById(state, id);
      if (!acc) return;
      var nw = ST.netWorthSummary(state);
      var bal = nw.balances[acc.id] || 0;
      var today = D.todayStr();
      var hide = Boolean(state.set.hideBalances);
      var mask = function (v) { return hide ? '••••••' : v; };
      var tx = state.tx.filter(function (t) { return t.ac === acc.id || (t.t === 't' && t.to === acc.id); })
        .sort(ST.sortTxDesc);
      var inflow = 0;
      var outflow = 0;
      tx.forEach(function (t) {
        var amt = Number(t.a) || 0;
        if (t.t === 'i') inflow += amt;
        else if (t.t === 'e') outflow += amt;
        else if (t.t === 't') {
          if (t.to === acc.id) inflow += amt;
          if (t.ac === acc.id) outflow += amt;
        }
      });
      var typeLabel = (C.ACCOUNT_TYPES[acc.type] || C.ACCOUNT_TYPES.bank).label;
      var cc = acc.type === 'credit' ? ST.creditCardDueInfo(acc, bal, today) : null;
      var cardTopHTML = (S.VIEWS.accounts && S.VIEWS.accounts.renderBankCardHTML)
        ? '<div class="bank-card-detail-wrap">' + S.VIEWS.accounts.renderBankCardHTML(state, acc, {
          isPrimary: state.acc[0] && state.acc[0].id === acc.id,
          nw: nw,
          today: today,
          inDetail: true
        }) + '</div>'
        : '';
      var infoItems =
        '<div class="acc-info-item"><span class="k">Account type</span><b>' + ST.esc(typeLabel) + '</b></div>' +
        '<div class="acc-info-item"><span class="k">Opening balance</span><b class="num">' + mask(ST.formatSigned(acc.open, state.set)) + '</b></div>' +
        '<div class="acc-info-item"><span class="k">Total inflow</span><b class="num in">' + mask('+' + ST.formatMoney(inflow, state.set)) + '</b></div>' +
        '<div class="acc-info-item"><span class="k">Total outflow</span><b class="num sp">' + mask('−' + ST.formatMoney(outflow, state.set)) + '</b></div>';
      if (acc.type === 'credit') {
        infoItems +=
          '<div class="acc-info-item"><span class="k">Credit limit</span><b class="num">' + (acc.limit > 0 ? mask(ST.formatMoney(acc.limit, state.set)) : 'Not set') + '</b></div>' +
          '<div class="acc-info-item"><span class="k">Available credit</span><b class="num">' + (acc.limit > 0 && cc && cc.available !== null ? mask(ST.formatMoney(cc.available, state.set)) : '—') + '</b></div>';
        if (cc && cc.dueDate) {
          infoItems += '<div class="acc-info-item"><span class="k">Next due date</span><b>' + ST.esc(D.formatShortDate(cc.dueDate, state.set.locale, cc.dueDate.slice(0, 4) !== today.slice(0, 4))) + '</b></div>';
        }
        if (acc.billDay || acc.dueDay) {
          infoItems += '<div class="acc-info-item"><span class="k">Cycle (Bill / Due)</span><b>Day ' + (acc.billDay || '—') + ' / Day ' + (acc.dueDay || '—') + '</b></div>';
        }
      }

      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px;display:flex;align-items:center;gap:8px">' + IC.renderAccountIcon(acc.type, 18) + ' ' + ST.esc(acc.name) + '</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        cardTopHTML +
        '<div class="card acc-info-card"><div class="acc-info-grid">' + infoItems + '</div></div>' +
        '<div class="btn-row" style="margin-bottom:12px">' +
        '<button type="button" class="btn alt" data-action="add-for-acc" data-id="' + ST.esc(acc.id) + '">+ Add entry</button>' +
        (acc.type === 'credit' && bal < -0.5
          ? '<button type="button" class="btn alt" data-action="pay-card" data-id="' + ST.esc(acc.id) + '" data-amt="' + Math.round(Math.abs(bal) * 100) / 100 + '">Pay bill</button>'
          : '') +
        '<button type="button" class="btn alt" data-action="edit-acc" data-id="' + ST.esc(acc.id) + '">Edit account</button>' +
        '</div>' +
        '<div class="sec-row" style="margin-top:4px"><h2>All transactions</h2><span class="k">' + tx.length + (tx.length === 1 ? ' entry' : ' entries') + '</span></div>' +
        (tx.length ? '<div class="tx-group">' + tx.map(function (t) { return H.txRowHTML(state, t, true); }).join('') + '</div>' : '<div class="empty">No transactions in this account yet.</div>');
      openSheetDialog();
    }

    function openAccountEditor(id) {
      var state = ctx.state;
      var existing = id && state.acc.filter(function (a) { return a.id === id; })[0];
      ctx.sheetState = existing
        ? ST.cloneObj(existing)
        : { id: null, name: '', type: 'bank', open: '', limit: '', billDay: '', dueDay: '' };
      ctx.sheetState.kind = 'acc';
      drawAccountEditor();
      openSheetDialog();
    }

    function drawAccountEditor() {
      var a = ctx.sheetState;
      var isCC = a.type === 'credit';
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + (a.id ? 'Edit account' : 'New account') + '</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<label for="acc-name">Account name</label>' +
        '<input id="acc-name" placeholder="e.g. HDFC savings, SBI Card" value="' + ST.esc(a.name) + '">' +
        '<label>Account type</label>' +
        '<div class="chips">' + Object.keys(C.ACCOUNT_TYPES).map(function (k) {
          return '<button type="button" class="' + (a.type === k ? 'on' : '') + '" data-action="acc-type" data-val="' + k + '">' +
            IC.renderAccountIcon(k, 14) + ' ' + C.ACCOUNT_TYPES[k].label + '</button>';
        }).join('') + '</div>' +
        '<label for="acc-open">Opening balance (use negative e.g. -5000 for existing card dues)</label>' +
        '<input id="acc-open" type="number" inputmode="decimal" value="' + ST.esc(a.open === 0 ? '' : a.open) + '" placeholder="0">' +
        (isCC
          ? '<label for="acc-limit">Credit limit (optional)</label>' +
            '<input id="acc-limit" type="number" inputmode="decimal" value="' + ST.esc(a.limit || '') + '" placeholder="e.g. 100000">' +
            '<div class="grid-2">' +
            '<div><label for="acc-bill">Statement day (1–28)</label><input id="acc-bill" type="number" min="1" max="28" inputmode="numeric" value="' + ST.esc(a.billDay || '') + '" placeholder="e.g. 20"></div>' +
            '<div><label for="acc-due">Due day (1–28)</label><input id="acc-due" type="number" min="1" max="28" inputmode="numeric" value="' + ST.esc(a.dueDay || '') + '" placeholder="e.g. 5"></div>' +
            '</div>'
          : '') +
        '<div class="err" id="she" role="alert"></div>' +
        '<button type="button" class="btn" data-action="save-acc">Save account</button>' +
        (a.id ? '<button type="button" class="btn del" data-action="del-acc">Delete account</button>' : '');
    }

    function openGoalEditor(id) {
      var state = ctx.state;
      var existing = id && (state.goals || []).filter(function (g) { return g.id === id; })[0];
      ctx.sheetState = existing
        ? ST.cloneObj(existing)
        : { id: null, name: '', emoji: 'target', target: '', saved: '', accId: '' };
      ctx.sheetState.kind = 'goal';
      drawGoalEditor();
      openSheetDialog();
    }

    function drawGoalEditor() {
      var state = ctx.state;
      var g = ctx.sheetState;
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + (g.id ? 'Edit savings goal' : 'New savings goal') + '</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<div style="display:flex;gap:8px">' +
        '<div style="width:92px"><label for="gl-emoji">Icon</label><input id="gl-emoji" maxlength="16" style="text-align:center;font-size:13px" value="' + ST.esc(g.emoji || 'target') + '"></div>' +
        '<div style="flex:1"><label for="gl-name">Goal name</label><input id="gl-name" placeholder="e.g. Emergency fund" value="' + ST.esc(g.name) + '"></div>' +
        '</div>' +
        '<div class="icon-picker-grid" style="margin-bottom:8px">' + ['target', 'shield', 'plane', 'home', 'laptop', 'car', 'briefcase', 'coins', 'heart', 'gift', 'book', 'sparkles', 'trendingUp', 'award', 'cart', 'paw', 'utensils', 'bag'].map(function (ik) {
          return '<button type="button" class="icon-tile' + (g.emoji === ik ? ' on' : '') + '" data-action="pick-goal-icon" data-icon="' + ik + '" aria-label="Goal icon ' + ik + '">' + IC.svg(ik, 16) + '</button>';
        }).join('') + '</div>' +
        '<label for="gl-target">Target amount (' + ST.esc(state.set.currency) + ')</label>' +
        '<input id="gl-target" type="number" inputmode="decimal" placeholder="e.g. 100000" value="' + ST.esc(g.target || '') + '">' +
        '<label for="gl-acc">Track balance from account (optional)</label>' +
        '<select id="gl-acc">' +
        '<option value="">Manual progress</option>' +
        state.acc.filter(function (a) { return a.type !== 'credit'; }).map(function (a) {
          return '<option value="' + ST.esc(a.id) + '" ' + (g.accId === a.id ? 'selected' : '') + '>' + ST.esc(a.name) + ' (' + C.ACCOUNT_TYPES[a.type].label + ')</option>';
        }).join('') +
        '</select>' +
        (!g.accId
          ? '<label for="gl-saved">Saved so far</label><input id="gl-saved" type="number" inputmode="decimal" placeholder="0" value="' + ST.esc(g.saved || '') + '">'
          : '') +
        '<div class="err" id="she" role="alert"></div>' +
        '<button type="button" class="btn" data-action="save-goal">Save goal</button>' +
        (g.id ? '<button type="button" class="btn del" data-action="del-goal">Delete goal</button>' : '');
    }

    function openGoalContrib(id) {
      var g = (ctx.state.goals || []).filter(function (x) { return x.id === id; })[0];
      if (!g) return;
      ctx.sheetState = { kind: 'goal-add', id: g.id };
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px;display:flex;align-items:center;gap:8px">' + IC.renderCategoryIcon(g.emoji, g.name, 18) + ' Add to ' + ST.esc(g.name) + '</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<label for="gl-add-amt">Amount to add (' + ST.esc(ctx.state.set.currency) + ')</label>' +
        '<input id="gl-add-amt" class="big" type="number" inputmode="decimal" placeholder="0">' +
        '<div class="err" id="she" role="alert"></div>' +
        '<button type="button" class="btn" data-action="commit-goal-add">Update progress</button>';
      openSheetDialog();
    }

    function openCategoryDrilldown(type, catName) {
      var state = ctx.state;
      var curMode = ctx.ui.tab === 'ins' ? (ctx.ui.insMode || 'm') : ctx.ui.mode;
      var curAnchor = ctx.ui.tab === 'ins' ? (ctx.ui.insAnchor || ctx.ui.anchor) : ctx.ui.anchor;
      var r = D.rangeFor(curMode, curAnchor, state.set.weekStart, ctx.ui.customRange);
      var list = state.tx.filter(function (t) {
        return t.t === type && t.c === catName && H.txInScope(t, r, ctx.ui.insAccount) && (!ctx.ui.insAccount || t.ac === ctx.ui.insAccount);
      }).sort(ST.sortTxDesc);
      var total = ST.sumAmounts(list);
      var meta = H.catMeta(state, type, catName);

      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px;display:flex;align-items:center;gap:8px"><span style="color:' + ST.esc(meta[0]) + '">' + IC.renderCategoryIcon(meta[1], catName, 18) + '</span> ' + ST.esc(catName) + '</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<div class="card"><div class="k">' + ST.esc(D.formatPeriodLabel(curMode, curAnchor, r, state.set.locale)) + ' · ' + list.length + ' entries</div>' +
        '<div class="v ' + (type === 'e' ? 'sp' : 'in') + '">' + (type === 'e' ? '−' : '+') + ST.formatMoney(total, state.set) + '</div></div>' +
        '<div class="tx-group">' + list.map(function (t) { return H.txRowHTML(state, t, true); }).join('') + '</div>';
      openSheetDialog();
    }

    function openImportSheet() {
      ctx.importPreview = null;
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Import CSV (MyMoney / ' + ST.esc(C.APP_NAME) + ')</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<p class="k" style="margin-top:0">Supports MyMoney (<code>export_*.csv</code> with TIME/TYPE/AMOUNT/CATEGORY/ACCOUNT/NOTES), Realbyte Money Manager CSV/TSV, and ' + ST.esc(C.APP_NAME) + ' / Spendly CSV.</p>' +
        '<label for="csv-file">Pick a .csv or .tsv file</label>' +
        '<input id="csv-file" type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values">' +
        '<label for="csv-text">Or paste CSV / TSV text</label>' +
        '<textarea id="csv-text" rows="5" placeholder="&quot;TIME&quot;,&quot;TYPE&quot;,&quot;AMOUNT&quot;,&quot;CATEGORY&quot;,&quot;ACCOUNT&quot;,&quot;NOTES&quot;&#10;&quot;Jan 30, 2026 3:19 PM&quot;,&quot;(-) Expense&quot;,&quot;194.00&quot;,&quot;Food&quot;,&quot;SBI&quot;,&quot;&quot;"></textarea>' +
        '<button type="button" class="btn alt" data-action="preview-csv">Preview import</button>' +
        '<div id="csv-preview" style="margin-top:10px"></div>';
      openSheetDialog();
    }

    function openCustomRangeSheet() {
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Custom date range</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<label for="cr-start">Start date</label>' +
        '<input id="cr-start" type="date" value="' + ST.esc(ctx.ui.customRange[0]) + '">' +
        '<label for="cr-end">End date</label>' +
        '<input id="cr-end" type="date" value="' + ST.esc(ctx.ui.customRange[1]) + '">' +
        '<div class="err" id="she" role="alert"></div>' +
        '<button type="button" class="btn" data-action="apply-custom-range">Apply range</button>';
      openSheetDialog();
    }

    function openConfirmDialog(title, message, actionLabel, onConfirm) {
      var dlg = $('#confirm-dialog');
      $('#confirm-body').innerHTML =
        '<h1 id="confirm-title" style="font-size:18px;margin-bottom:8px">' + ST.esc(title) + '</h1>' +
        '<p class="k" style="font-size:14px;margin:0 0 14px">' + ST.esc(message) + '</p>' +
        '<div class="btn-row">' +
        '<button type="button" class="btn alt" id="confirm-cancel" autofocus>Cancel</button>' +
        '<button type="button" class="btn del" id="confirm-ok" style="margin-top:8px">' + ST.esc(actionLabel) + '</button>' +
        '</div>';
      $('#confirm-cancel').onclick = function () { dlg.close(); };
      $('#confirm-ok').onclick = function () { dlg.close(); onConfirm(); };
      dlg.showModal();
    }

    function openPinPrompt(modeName) {
      var dlg = $('#pin-dialog');
      ctx.pinBuffer = '';
      if (modeName === 'setup') {
        ctx.pinSetupState = { step: 1, first: '', error: '' };
      }
      drawPinPrompt(modeName);
      if (!dlg.open) dlg.showModal();
    }

    function drawPinPrompt(modeName) {
      var title = modeName === 'unlock'
        ? 'Enter ' + C.APP_NAME + ' PIN'
        : (ctx.pinSetupState.step === 1 ? 'Choose a 4-digit PIN' : 'Confirm your 4-digit PIN');
      var errText = ctx.pinSetupState.error || '';
      var dots = [0, 1, 2, 3].map(function (i) {
        return '<span class="' + (i < ctx.pinBuffer.length ? 'filled' : '') + '"></span>';
      }).join('');
      var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', modeName === 'setup' ? 'Cancel' : '', '0', '⌫'];

      $('#pin-body').innerHTML =
        '<div style="color:var(--acc);margin-bottom:8px">' + IC.svg('lock', 28) + '</div>' +
        '<h1 id="pin-title" style="font-size:18px">' + ST.esc(title) + '</h1>' +
        '<div class="pin-dots" aria-label="' + ctx.pinBuffer.length + ' of 4 digits entered">' + dots + '</div>' +
        '<div class="err" role="alert" style="min-height:20px">' + ST.esc(errText) + '</div>' +
        '<div class="pin-pad">' +
        keys.map(function (k) {
          if (!k) return '<span></span>';
          return '<button type="button" data-action="pin-key" data-mode="' + modeName + '" data-key="' + ST.esc(k) + '">' + ST.esc(k) + '</button>';
        }).join('') +
        '</div>';
    }

    function handlePinKey(modeName, key) {
      var state = ctx.state;
      if (key === 'Cancel') {
        $('#pin-dialog').close();
        return;
      }
      if (key === '⌫') {
        ctx.pinBuffer = ctx.pinBuffer.slice(0, -1);
        ctx.pinSetupState.error = '';
        drawPinPrompt(modeName);
        return;
      }
      if (!/^\d$/.test(key) || ctx.pinBuffer.length >= 4) return;
      ctx.pinBuffer += key;
      ctx.pinSetupState.error = '';
      drawPinPrompt(modeName);

      if (ctx.pinBuffer.length === 4) {
        if (modeName === 'unlock') {
          var attempt = ctx.pinBuffer;
          ST.hashPinAsync(attempt, state.set.pinSalt).then(function (h) {
            if (h === state.set.pinHash) {
              ctx.isUnlocked = true;
              try { sessionStorage.setItem(C.UNLOCK_SESSION_KEY, '1'); } catch (e) {}
              $('#pin-dialog').close();
              ctx.render();
            } else {
              ctx.pinBuffer = '';
              ctx.pinSetupState.error = 'Incorrect PIN. Try again.';
              drawPinPrompt('unlock');
            }
          });
        } else {
          if (ctx.pinSetupState.step === 1) {
            ctx.pinSetupState.first = ctx.pinBuffer;
            ctx.pinSetupState.step = 2;
            ctx.pinBuffer = '';
            drawPinPrompt('setup');
          } else if (ctx.pinBuffer !== ctx.pinSetupState.first) {
            ctx.pinSetupState.step = 1;
            ctx.pinSetupState.first = '';
            ctx.pinSetupState.error = 'PINs did not match. Start over.';
            ctx.pinBuffer = '';
            drawPinPrompt('setup');
          } else {
            var newPin = ctx.pinBuffer;
            var salt = ST.randomSalt();
            ST.hashPinAsync(newPin, salt).then(function (h) {
              state.set.pinSalt = salt;
              state.set.pinHash = h;
              state.set.lockOnOpen = true;
              ctx.isUnlocked = true;
              try { sessionStorage.setItem(C.UNLOCK_SESSION_KEY, '1'); } catch (e) {}
              ctx.saveState();
              $('#pin-dialog').close();
              ctx.render();
              ctx.showToast('4-digit PIN enabled');
            });
          }
        }
      }
    }

    return {
      openSheetDialog: openSheetDialog,
      closeSheetDialog: closeSheetDialog,
      openTxSheet: openTxSheet,
      drawTxSheet: drawTxSheet,
      amountEvalText: amountEvalText,
      syncTxDraftInputs: syncTxDraftInputs,
      filterCatMenu: filterCatMenu,
      openThemeStudio: openThemeStudio,
      drawThemeStudio: drawThemeStudio,
      openPeriodPicker: openPeriodPicker,
      drawPeriodPicker: drawPeriodPicker,
      openProfileSheet: openProfileSheet,
      drawProfileSheet: drawProfileSheet,
      openBubSheet: openBubSheet,
      drawBubSheet: drawBubSheet,
      openAlertsSheet: openAlertsSheet,
      openTourSheet: openTourSheet,
      openAccountDetail: openAccountDetail,
      openAccountEditor: openAccountEditor,
      drawAccountEditor: drawAccountEditor,
      openGoalEditor: openGoalEditor,
      openGoalContrib: openGoalContrib,
      openCategoryDrilldown: openCategoryDrilldown,
      openImportSheet: openImportSheet,
      openCustomRangeSheet: openCustomRangeSheet,
      openConfirmDialog: openConfirmDialog,
      openPinPrompt: openPinPrompt,
      handlePinKey: handlePinKey
    };
  }

  S.DIALOGS = { createDialogs: createDialogs };
})(typeof window !== 'undefined' ? window : globalThis);
