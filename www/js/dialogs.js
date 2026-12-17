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
      if (dlg && dlg.open) dlg.close();
      ctx.sheetState = null;
      ctx.importPreview = null;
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
          smsOpen: false,
          smsText: '',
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
          smsOpen: false,
          smsText: '',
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
      var amtEl = $('#amt');
      if (amtEl && !existing) setTimeout(function () { amtEl.focus(); }, 30);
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

      var smsBox = !s.id && s.smsOpen
        ? '<div class="card" style="margin-bottom:10px">' +
          '<label for="sms-inp">Paste bank SMS or UPI alert (parsed locally on-device)</label>' +
          '<textarea id="sms-inp" rows="2" placeholder="e.g. Rs 450 debited from SBI via UPI to Swiggy">' + ST.esc(s.smsText || '') + '</textarea>' +
          '<button type="button" class="btn alt" data-action="parse-sms" style="margin-top:0;min-height:38px;padding:8px">Auto-fill from alert</button>' +
          '</div>'
        : '';

      var merchantGuess = !isTr && !s.id && s.n ? ST.guessMerchantMatch(state, s.n) : null;
      var guessPill = (merchantGuess && (merchantGuess.c !== s.c || merchantGuess.ac !== s.ac))
        ? '<div style="margin:-4px 0 8px"><button type="button" class="pill-btn" data-action="apply-merchant-guess" data-cat="' + ST.esc(merchantGuess.c) + '" data-acc="' + ST.esc(merchantGuess.ac) + '" data-t="' + ST.esc(merchantGuess.t) + '">Remembered: ' + ST.esc(merchantGuess.c) + ' · ' + ST.esc(H.accById(state, merchantGuess.ac).name) + '</button></div>'
        : '';

      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">' + (s.id ? 'Edit transaction' : 'New transaction') + '</h1>' +
        '<div style="display:flex;gap:6px">' +
        (!s.id ? '<button type="button" class="pill-btn ' + (s.smsOpen ? 'primary' : '') + '" data-action="toggle-sms">Paste SMS</button>' : '') +
        '<button type="button" class="pill-btn" data-action="close-sheet">' + IC.svg('close', 14) + ' Close</button></div></div>' +
        smsBox +
        '<div class="seg">' +
        [['e', 'Expense'], ['i', 'Income'], ['t', 'Transfer']].map(function (x) {
          return '<button type="button" class="' + (s.t === x[0] ? 'on ' + x[0] : '') + '" data-action="tx-type" data-val="' + x[0] + '">' + x[1] + '</button>';
        }).join('') +
        '</div>' +
        '<label for="amt">Amount (' + ST.esc(state.set.currency) + ' · supports 120+45)</label>' +
        '<div class="amt-row">' +
        '<input class="big" id="amt" type="text" inputmode="decimal" placeholder="0" value="' + ST.esc(s.a) + '" autocomplete="off">' +
        '<button type="button" class="scope-btn ' + (s.calcOpen ? 'on' : '') + '" data-action="toggle-calc" aria-label="Toggle calculator">' + IC.svg('calc', 17) + '</button>' +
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
      var state = ctx.state;
      ctx.sheetState = {
        kind: 'profile',
        userName: state.set.userName || '',
        appTitle: state.set.appTitle || C.APP_NAME,
        avatar: state.set.avatar || 'orb'
      };
      drawProfileSheet();
      openSheetDialog();
    }

    function drawProfileSheet() {
      var p = ctx.sheetState;
      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px">Profile &amp; identity</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<label>Choose geometric avatar</label>' +
        '<div class="chips">' + C.AVATARS.map(function (av) {
          return '<button type="button" class="' + (p.avatar === av ? 'on' : '') + '" data-action="pick-avatar" data-val="' + av + '" style="padding:5px">' +
            S.GRAPHICS.renderAvatar(av, 34) + '</button>';
        }).join('') + '</div>' +
        '<label for="pf-name">Display name (optional)</label>' +
        '<input id="pf-name" placeholder="e.g. Saurabh" value="' + ST.esc(p.userName) + '">' +
        '<label for="pf-title">App / ledger title</label>' +
        '<input id="pf-title" placeholder="' + ST.esc(C.APP_NAME) + '" value="' + ST.esc(p.appTitle) + '">' +
        '<button type="button" class="btn" data-action="save-profile">Save profile</button>' +
        '<button type="button" class="btn alt" data-action="open-themes">' + IC.svg('palette', 15) + ' Open Theme Studio</button>' +
        '<button type="button" class="btn alt" data-action="open-tour">View welcome card</button>';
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
      var nw = ST.netWorthSummary(state);
      var bal = nw.balances[acc.id] || 0;
      var tx = state.tx.filter(function (t) { return t.ac === acc.id || (t.t === 't' && t.to === acc.id); })
        .sort(ST.sortTxDesc);

      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px;display:flex;align-items:center;gap:8px">' + IC.renderAccountIcon(acc.type, 18) + ' ' + ST.esc(acc.name) + '</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<div class="card"><div class="k">Current balance · ' + ST.esc(C.ACCOUNT_TYPES[acc.type].label) + '</div>' +
        '<div class="v ' + (bal < 0 ? 'sp' : '') + '" style="font-size:24px">' + ST.formatSigned(bal, state.set) + '</div>' +
        '<div class="k" style="margin-top:4px">Opening balance: ' + ST.formatSigned(acc.open, state.set) + ' · ' + tx.length + ' transactions</div>' +
        '</div>' +
        '<div class="btn-row" style="margin-bottom:12px">' +
        '<button type="button" class="btn alt" data-action="add-for-acc" data-id="' + ST.esc(acc.id) + '">+ Add entry</button>' +
        '<button type="button" class="btn alt" data-action="edit-acc" data-id="' + ST.esc(acc.id) + '">Edit account</button>' +
        '</div>' +
        (tx.length ? '<div class="tx-group">' + tx.slice(0, 60).map(function (t) { return H.txRowHTML(state, t, true); }).join('') + '</div>' : '<div class="empty">No transactions in this account yet.</div>');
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
      var r = D.rangeFor(ctx.ui.mode, ctx.ui.anchor, state.set.weekStart, ctx.ui.customRange);
      var list = state.tx.filter(function (t) {
        return t.t === type && t.c === catName && H.txInScope(t, r, ctx.ui.insAccount) && (!ctx.ui.insAccount || t.ac === ctx.ui.insAccount);
      }).sort(ST.sortTxDesc);
      var total = ST.sumAmounts(list);
      var meta = H.catMeta(state, type, catName);

      $('#shin').innerHTML =
        '<div class="sheet-head"><h1 id="sheet-title" style="font-size:18px;display:flex;align-items:center;gap:8px"><span style="color:' + ST.esc(meta[0]) + '">' + IC.renderCategoryIcon(meta[1], catName, 18) + '</span> ' + ST.esc(catName) + '</h1>' +
        '<button type="button" class="pill-btn" data-action="close-sheet">Close</button></div>' +
        '<div class="card"><div class="k">' + ST.esc(D.formatPeriodLabel(ctx.ui.mode, ctx.ui.anchor, r, state.set.locale)) + ' · ' + list.length + ' entries</div>' +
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
      filterCatMenu: filterCatMenu,
      openThemeStudio: openThemeStudio,
      drawThemeStudio: drawThemeStudio,
      openProfileSheet: openProfileSheet,
      drawProfileSheet: drawProfileSheet,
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
