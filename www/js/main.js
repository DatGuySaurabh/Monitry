(function (globalScope) {
  'use strict';
  var S = (globalScope.Monitry = globalScope.Monitry || {});
  if (typeof document === 'undefined') return;

  var C = S.CONSTANTS;
  var D = S.DATES;
  var ST = S.STORE;
  var CSV = S.CSV;
  var VH = S.VIEWS.home;
  var VC = S.VIEWS.calendar;
  var VI = S.VIEWS.insights;
  var VA = S.VIEWS.accounts;
  var VM = S.VIEWS.more;

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(C.STORAGE_KEY);
      if (!raw) {
        var legacyRaw = localStorage.getItem(C.LEGACY_STORAGE_KEY) || localStorage.getItem(C.LEGACY_SPENDLY_STORAGE_KEY);
        if (legacyRaw) {
          raw = legacyRaw;
          localStorage.setItem(C.STORAGE_KEY, legacyRaw);
          var lt = localStorage.getItem(C.LEGACY_THEME_KEY) || localStorage.getItem(C.LEGACY_SPENDLY_THEME_KEY);
          var lp = localStorage.getItem(C.LEGACY_PALETTE_KEY) || localStorage.getItem(C.LEGACY_SPENDLY_PALETTE_KEY);
          if (lt && !localStorage.getItem(C.THEME_KEY)) localStorage.setItem(C.THEME_KEY, lt);
          if (lp && !localStorage.getItem(C.PALETTE_KEY)) localStorage.setItem(C.PALETTE_KEY, lp);
        }
      }
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return ST.normalizeState(parsed);
      }
    } catch (e) {}
    return ST.normalizeState({ tx: [], budget: 0 });
  }

  var ctx = {
    state: loadState(),
    ui: {
      tab: 'home',
      mode: 'd',
      insMode: 'm',
      anchor: D.todayStr(),
      insAnchor: D.todayStr(),
      customRange: [D.addDays(D.todayStr(), -29), D.todayStr()],
      calSelected: D.todayStr(),
      filterType: '',
      filterAcc: '',
      dayFilter: '',
      searchQuery: '',
      searchAllDates: false,
      searchOpen: false,
      periodMenuOpen: false,
      txFilterMenu: '',
      settingsSection: 'hub',
      vaultExpanded: false,
      insAccount: '',
      newCatIcon: 'tag',
      moreIconsOpen: false,
      potExpanded: false,
      potAnim: '',
      potAnimAmt: 0,
      newTxId: '',
      countHero: false,
      periodSlide: '',
      bubAwake: true,
      bubWaving: true,
      bubGreeting: '',
      bubForceSleep: false,
      chartFocus: { cashflow: null, balance: null, weekday: null, year: null }
    },
    sheetState: null,
    importPreview: null,
    importMode: 'merge',
    undoBackup: null,
    pinBuffer: '',
    pinSetupState: { step: 1, first: '', error: '' },
    isUnlocked: false,
    toastTimer: null,
    potOverlayTimer: null,
    bubTimer: null,
    bubSheetOpen: false,
    voiceRec: null
  };

  function stopVoice() {
    if (ctx.voiceRec) {
      try { ctx.voiceRec.abort ? ctx.voiceRec.abort() : ctx.voiceRec.stop(); } catch (e) {}
      ctx.voiceRec = null;
    }
    if (ctx.sheetState && ctx.sheetState.kind === 'tx') {
      ctx.sheetState.voiceListening = false;
    }
  }

  function clearBubTimer() {
    if (ctx.bubTimer) {
      clearTimeout(ctx.bubTimer);
      ctx.bubTimer = null;
    }
  }

  function scheduleBubRest(delayMs) {
    clearBubTimer();
    ctx.bubTimer = setTimeout(function () {
      ctx.bubTimer = null;
      if (ctx.bubSheetOpen || (ctx.sheetState && ctx.sheetState.kind === 'bub')) return;
      ctx.ui.bubAwake = false;
      ctx.ui.bubWaving = false;
      ctx.ui.bubGreeting = '';
      render();
    }, delayMs);
    if (ctx.bubTimer && typeof ctx.bubTimer.unref === 'function') ctx.bubTimer.unref();
  }

  function finalizeBubClose() {
    var wasBub = Boolean(ctx.bubSheetOpen || (ctx.sheetState && ctx.sheetState.kind === 'bub'));
    ctx.bubSheetOpen = false;
    if (wasBub && !ctx.ui.bubForceSleep) {
      ctx.ui.bubAwake = true;
      ctx.ui.bubWaving = true;
      ctx.ui.bubGreeting = 'See ya!';
      render();
      scheduleBubRest(2600);
    }
  }

  try {
    ctx.isUnlocked = sessionStorage.getItem(C.UNLOCK_SESSION_KEY) === '1';
  } catch (e) {}

  function applyTheme(theme, palette) {
    var meta = document.querySelector('meta[name="color-scheme"]');
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    var pal = C.THEMES.filter(function (t) { return t.id === palette; })[0] || C.THEMES[0];

    if (theme === 'light' || theme === 'dark') {
      if (meta) meta.content = theme;
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem(C.THEME_KEY, theme); } catch (e) {}
    } else {
      if (meta) meta.content = 'light dark';
      delete document.documentElement.dataset.theme;
      try { localStorage.removeItem(C.THEME_KEY); } catch (e) {}
    }

    document.documentElement.dataset.palette = pal.id;
    try { localStorage.setItem(C.PALETTE_KEY, pal.id); } catch (e) {}

    if (themeMeta) {
      var isDark = theme === 'dark' || (theme !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      themeMeta.content = isDark ? pal.dark.surface : pal.light.accent;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(C.STORAGE_KEY, JSON.stringify(ctx.state));
    } catch (e) {}
  }

  function showToast(message, canUndo) {
    var el = $('#toast');
    if (!el) return;
    if (ctx.toastTimer) clearTimeout(ctx.toastTimer);
    el.innerHTML = '<span>' + ST.esc(message) + '</span>' +
      (canUndo ? '<button type="button" data-action="undo-delete">Undo</button>' : '');
    el.hidden = false;
    ctx.toastTimer = setTimeout(function () {
      el.hidden = true;
      ctx.undoBackup = null;
    }, canUndo ? 5500 : 2800);
  }

  function hidePotOverlay() {
    var ov = $('#pot-overlay');
    if (!ov) return;
    if (ctx.potOverlayTimer) {
      clearTimeout(ctx.potOverlayTimer);
      ctx.potOverlayTimer = null;
    }
    ov.hidden = true;
    ov.innerHTML = '';
  }

  function showPotOverlay(dir, amt) {
    var ov = $('#pot-overlay');
    if (!ov || (dir !== 'in' && dir !== 'out')) return;
    if (ctx.potOverlayTimer) clearTimeout(ctx.potOverlayTimer);
    var state = ctx.state;
    var nw = ST.netWorthSummary(state);
    var hide = Boolean(state.set.hideBalances);
    var msk = function (txt) { return hide ? '••••••' : txt; };
    var fillPct = nw.net <= 0
      ? 18
      : Math.max(24, Math.min(92, Math.round((nw.assets / Math.max(nw.assets + nw.debt, 1)) * 90)));
    var sign = dir === 'in' ? '+' : '−';
    var cls = dir === 'in' ? 'in' : 'sp';
    var titleText = dir === 'in' ? 'Added to your pot' : 'Taken from your pot';

    ov.innerHTML =
      '<div class="pot-overlay-backdrop" data-action="dismiss-pot-overlay">' +
      '<div class="pot-overlay-stage">' +
      '<div class="pot-overlay-visual">' +
      S.GRAPHICS.renderMoneyPotSVG({
        size: 210,
        fillPct: fillPct,
        anim: dir,
        negative: !hide && nw.net < 0,
        currency: state.set.currency || '₹',
        idSuffix: 'overlay'
      }) +
      '</div>' +
      '<div class="pot-overlay-amt num ' + cls + '">' + msk(sign + ST.formatMoney(amt, state.set)) + '</div>' +
      '<div class="pot-overlay-title">' + ST.esc(titleText) + '</div>' +
      '<div class="pot-overlay-bal">Pot balance: <b class="num">' + msk(ST.formatSigned(nw.net, state.set)) + '</b></div>' +
      '<div class="k" style="margin-top:8px">Tap anywhere to continue</div>' +
      '</div></div>';
    ov.hidden = false;
    ctx.potOverlayTimer = setTimeout(hidePotOverlay, 2200);
  }

  function runCountUps() {
    if (typeof requestAnimationFrame !== 'function' || typeof document.querySelectorAll !== 'function') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var nodes = document.querySelectorAll('[data-count-amt]');
    if (!nodes || !nodes.length) return;
    nodes.forEach(function (el) {
      var target = Number(el.getAttribute('data-count-amt'));
      if (!(target > 0) || !isFinite(target)) return;
      var prefix = el.getAttribute('data-count-prefix') || '';
      var startVal = target * 0.45;
      var dur = 380;
      var t0 = 0;
      var step = function (ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        var cur = startVal + (target - startVal) * eased;
        el.textContent = prefix + ST.formatMoney(p < 1 ? Math.round(cur) : target, ctx.state.set);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function activeMode(ui) {
    return ui.tab === 'ins' ? (ui.insMode || 'm') : ui.mode;
  }

  function activeAnchor(ui) {
    return ui.tab === 'ins' ? (ui.insAnchor || ui.anchor) : ui.anchor;
  }

  function setActiveMode(ui, mode) {
    if (ui.tab === 'ins') ui.insMode = mode;
    else ui.mode = mode;
  }

  function setActiveAnchor(ui, anchor) {
    if (ui.tab === 'ins') ui.insAnchor = anchor;
    else ui.anchor = anchor;
  }

  function render() {
    var state = ctx.state;
    var ui = ctx.ui;
    var viewMode = activeMode(ui);
    var viewAnchor = activeAnchor(ui);
    var r = D.rangeFor(viewMode, viewAnchor, state.set.weekStart, ui.customRange);
    var periodTx = state.tx.filter(function (t) { return VH.txInScope(t, r, ui.filterAcc); });
    var E = ST.sumAmounts(periodTx.filter(function (t) { return t.t === 'e' && (!ui.filterAcc || t.ac === ui.filterAcc); }));
    var I = ST.sumAmounts(periodTx.filter(function (t) { return t.t === 'i' && (!ui.filterAcc || t.ac === ui.filterAcc); }));

    var bodyHTML = '';
    var headerHTML = '';
    if (ui.tab === 'cal') bodyHTML = VC.renderCalendar(state, ui);
    else if (ui.tab === 'acc') bodyHTML = VA.renderAccounts(state, ui);
    else if (ui.tab === 'more') bodyHTML = VM.renderMore(state, ui);
    else if (ui.tab === 'ins') {
      var insUi = Object.assign({}, ui, { mode: viewMode, anchor: viewAnchor });
      headerHTML = VH.renderHeader(state, 'Insights', r, insUi);
      bodyHTML = VI.renderInsights(state, r, periodTx, insUi);
    } else {
      headerHTML = VH.renderHeader(state, C.APP_NAME, r, ui);
      bodyHTML = VH.renderHome(state, r, periodTx, E, I, ui);
    }

    var slideCls = ui.periodSlide ? (' slide-' + ui.periodSlide) : '';
    ui.periodSlide = '';
    var appEl = $('#app');
    appEl.className = ui.tab === 'home' ? 'is-home' : '';
    appEl.innerHTML = headerHTML + '<div class="view-stage' + slideCls + '">' + bodyHTML + '</div>';

    var navItems = [
      ['home', 'home', 'Home'],
      ['cal', 'calendar', 'Calendar'],
      ['ins', 'insights', 'Insights'],
      ['acc', 'accounts', 'Accounts']
    ];
    $('#nav').innerHTML = navItems.map(function (item) {
      var active = ui.tab === item[0];
      return '<button type="button" class="' + (active ? 'on' : '') + '"' + (active ? ' aria-current="page"' : '') +
        ' data-action="nav" data-tab="' + item[0] + '">' +
        S.ICONS.svg(item[1], 20) + '<span>' + item[2] + '</span></button>';
    }).join('');

    $('#fab').innerHTML = S.ICONS.svg('plus', 24);
    $('#fab').style.display = 'grid';
    var vFab = $('#voice-fab');
    if (vFab) {
      vFab.innerHTML = S.ICONS.svg('mic', 18);
      vFab.style.display = ui.tab === 'home' ? 'grid' : 'none';
    }
    runCountUps();
  }

  ctx.saveState = saveState;
  ctx.showToast = showToast;
  ctx.render = render;
  ctx.finalizeBubClose = finalizeBubClose;
  ctx.stopVoice = stopVoice;
  var dlg = S.DIALOGS.createDialogs(ctx);

  function setupDialogFallbacks() {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      document.querySelectorAll('dialog[closedby="any"]').forEach(function (d) {
        var downOut = false;
        var isOutside = function (e) {
          var rect = d.getBoundingClientRect();
          return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
        };
        d.addEventListener('pointerdown', function (e) { downOut = isOutside(e); });
        d.addEventListener('pointerup', function (e) { if (downOut && isOutside(e)) d.close(); });
      });
    }
    var sheetDlg = $('#sheet-dialog');
    sheetDlg.addEventListener('close', function () {
      stopVoice();
      finalizeBubClose();
      if (ctx.sheetState && ctx.sheetState.kind === 'welcome' && !ctx.state.set.welcomeDismissed) {
        ctx.state.set.welcomeDismissed = true;
        saveState();
      }
      sheetDlg.returnValue = '';
      ctx.sheetState = null;
      ctx.importPreview = null;
    });
    var confirmDlg = $('#confirm-dialog');
    confirmDlg.addEventListener('close', function () { confirmDlg.returnValue = ''; });
    var pinDlg = $('#pin-dialog');
    pinDlg.addEventListener('cancel', function (e) {
      if (ctx.state.set.pinHash && ctx.state.set.lockOnOpen && !ctx.isUnlocked) e.preventDefault();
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
    var btn = e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-action]') : null;
    if (!btn) {
      if (ctx.ui.periodMenuOpen || ctx.ui.txFilterMenu) {
        ctx.ui.periodMenuOpen = false;
        ctx.ui.txFilterMenu = '';
        render();
      }
      return;
    }
    var act = btn.getAttribute('data-action');
    var state = ctx.state;
    var ui = ctx.ui;

    if (act === 'dismiss-pot-overlay') { hidePotOverlay(); return; }
    if (act === 'nav') {
      var nextTab = btn.getAttribute('data-tab');
      ui.tab = nextTab;
      if (nextTab === 'more') ui.settingsSection = 'hub';
      ui.periodMenuOpen = false;
      ui.txFilterMenu = '';
      render();
      return;
    }
    if (act === 'set-settings-sec') {
      ui.settingsSection = btn.getAttribute('data-val') || 'hub';
      render();
      return;
    }
    if (act === 'toggle-vault-peek') {
      ui.vaultExpanded = !ui.vaultExpanded;
      render();
      return;
    }
    if (act === 'open-full-cal') {
      var calDt = btn.getAttribute('data-date');
      if (calDt && D.isValidYMD(calDt)) {
        ui.anchor = calDt;
        ui.calSelected = calDt;
      }
      ui.periodMenuOpen = false;
      ui.txFilterMenu = '';
      ui.tab = 'cal';
      render();
      return;
    }
    if (act === 'toggle-period-menu') {
      ui.periodMenuOpen = !ui.periodMenuOpen;
      ui.txFilterMenu = '';
      render();
      return;
    }
    if (act === 'set-mode') {
      var nextMode = btn.getAttribute('data-mode');
      setActiveMode(ui, nextMode);
      ui.periodMenuOpen = false;
      ui.txFilterMenu = '';
      if (ui.tab !== 'ins') ui.dayFilter = '';
      ui.chartFocus = { cashflow: null, balance: null, weekday: null, year: null };
      if (nextMode === 'c') dlg.openCustomRangeSheet();
      render();
      return;
    }
    if (act === 'move-period') {
      var pDir = Number(btn.getAttribute('data-dir')) || 0;
      setActiveAnchor(ui, D.shiftAnchor(activeMode(ui), activeAnchor(ui), pDir));
      ui.periodSlide = pDir > 0 ? 'next' : pDir < 0 ? 'prev' : '';
      ui.countHero = true;
      if (ui.tab !== 'ins') ui.dayFilter = '';
      ui.periodMenuOpen = false;
      ui.txFilterMenu = '';
      ui.chartFocus = { cashflow: null, balance: null, weekday: null, year: null };
      render();
      return;
    }
    if (act === 'open-period-picker') {
      ui.periodMenuOpen = false;
      ui.txFilterMenu = '';
      dlg.openPeriodPicker();
      return;
    }
    if (act === 'picker-year' && ctx.sheetState) {
      ctx.sheetState.year = (ctx.sheetState.year || D.parseYMD(activeAnchor(ui)).y) + (Number(btn.getAttribute('data-dir')) || 0);
      dlg.drawPeriodPicker();
      return;
    }
    if (act === 'pick-month') {
      var ym = btn.getAttribute('data-ym');
      if (ym && /^\d{4}-\d{2}$/.test(ym)) {
        setActiveAnchor(ui, ym + '-01');
        if (activeMode(ui) === 'all' || activeMode(ui) === 'c') setActiveMode(ui, 'm');
        ui.countHero = true;
      }
      dlg.closeSheetDialog();
      render();
      return;
    }
    if (act === 'pick-today-close') {
      setActiveAnchor(ui, D.todayStr());
      if (ui.tab !== 'ins') ui.dayFilter = '';
      if (activeMode(ui) === 'all' || activeMode(ui) === 'c') setActiveMode(ui, 'm');
      dlg.closeSheetDialog();
      render();
      return;
    }
    if (act === 'jump-today') {
      setActiveAnchor(ui, D.todayStr());
      if (ui.tab !== 'ins') ui.dayFilter = '';
      ui.periodMenuOpen = false;
      ui.txFilterMenu = '';
      render();
      return;
    }
    if (act === 'toggle-search') {
      var willOpen = !(ui.searchOpen || ui.searchQuery);
      ui.searchOpen = willOpen;
      if (!willOpen) ui.searchQuery = '';
      ui.periodMenuOpen = false;
      ui.txFilterMenu = '';
      render();
      if (willOpen && $('#qs') && typeof $('#qs').focus === 'function') $('#qs').focus();
      return;
    }
    if (act === 'toggle-pot-cards') {
      ui.potExpanded = !ui.potExpanded;
      ui.periodMenuOpen = false;
      ui.txFilterMenu = '';
      render();
      return;
    }
    if (act === 'pot-deposit') { dlg.openTxSheet(null, { t: 'i' }); return; }
    if (act === 'pot-withdraw') { dlg.openTxSheet(null, { t: 'e' }); return; }
    if (act === 'pot-transfer') { dlg.openTxSheet(null, { t: 't' }); return; }
    if (act === 'toggle-tx-type-menu') {
      ui.txFilterMenu = ui.txFilterMenu === 'type' ? '' : 'type';
      ui.periodMenuOpen = false;
      render();
      return;
    }
    if (act === 'toggle-tx-acc-menu') {
      ui.txFilterMenu = ui.txFilterMenu === 'acc' ? '' : 'acc';
      ui.periodMenuOpen = false;
      render();
      return;
    }
    if (act === 'toggle-day-filter') {
      var df = btn.getAttribute('data-date') || '';
      ui.dayFilter = ui.dayFilter === df ? '' : df;
      ui.txFilterMenu = '';
      ui.periodMenuOpen = false;
      render();
      return;
    }
    if (act === 'clear-day-filter') { ui.dayFilter = ''; render(); return; }
    if (act === 'pick-custom-range') { dlg.openCustomRangeSheet(); return; }
    if (act === 'apply-custom-range') {
      var sVal = $('#cr-start').value;
      var eVal = $('#cr-end').value;
      if (!D.isValidYMD(sVal) || !D.isValidYMD(eVal)) { $('#she').textContent = 'Pick valid start and end dates.'; return; }
      ui.customRange = sVal <= eVal ? [sVal, eVal] : [eVal, sVal];
      dlg.closeSheetDialog();
      render();
      return;
    }
    if (act === 'toggle-search-scope') { ui.searchAllDates = !ui.searchAllDates; render(); return; }
    if (act === 'set-ftype') { ui.filterType = btn.getAttribute('data-val') || ''; ui.txFilterMenu = ''; render(); return; }
    if (act === 'set-facc') { ui.filterAcc = btn.getAttribute('data-val') || ''; ui.txFilterMenu = ''; render(); return; }
    if (act === 'set-ins-acc') {
      ui.insAccount = btn.getAttribute('data-val') || '';
      ui.chartFocus = { cashflow: null, balance: null, weekday: null, year: null };
      render();
      return;
    }
    if (act === 'edit-tx') { dlg.openTxSheet(btn.getAttribute('data-id')); return; }
    if (act === 'pay-card') {
      var cid = btn.getAttribute('data-id');
      var camt = btn.getAttribute('data-amt');
      var bank = state.acc.filter(function (a) { return a.id !== cid && a.type === 'bank'; })[0] ||
        state.acc.filter(function (a) { return a.id !== cid; })[0];
      dlg.openTxSheet(null, { t: 't', a: camt, ac: bank ? bank.id : state.acc[0].id, to: cid, n: 'Credit card bill payment' });
      return;
    }
    if (act === 'move-cal') {
      var cDir = Number(btn.getAttribute('data-dir')) || 0;
      ui.anchor = D.shiftAnchor('m', ui.anchor, cDir);
      ui.periodSlide = cDir > 0 ? 'next' : cDir < 0 ? 'prev' : '';
      render();
      return;
    }
    if (act === 'cal-today') { ui.anchor = D.todayStr(); ui.calSelected = D.todayStr(); render(); return; }
    if (act === 'select-cal-day') { ui.calSelected = btn.getAttribute('data-date'); render(); return; }
    if (act === 'open-day-home') { ui.anchor = btn.getAttribute('data-date'); ui.mode = 'd'; ui.dayFilter = ''; ui.tab = 'home'; render(); return; }
    if (act === 'add-on-date') { dlg.openTxSheet(null, { d: btn.getAttribute('data-date') }); return; }
    if (act === 'chart-hit') {
      var chId = btn.getAttribute('data-chart');
      var idx = Number(btn.getAttribute('data-idx'));
      ui.chartFocus[chId] = ui.chartFocus[chId] === idx ? null : idx;
      render();
      return;
    }
    if (act === 'drill-cat') { dlg.openCategoryDrilldown(btn.getAttribute('data-type'), btn.getAttribute('data-cat')); return; }
    if (act === 'view-acc') { dlg.openAccountDetail(btn.getAttribute('data-id')); return; }
    if (act === 'add-for-acc') { dlg.openTxSheet(null, { ac: btn.getAttribute('data-id') }); return; }
    if (act === 'new-acc') { dlg.openAccountEditor(null); return; }
    if (act === 'edit-acc') { dlg.openAccountEditor(btn.getAttribute('data-id')); return; }
    if (act === 'new-goal') { dlg.openGoalEditor(null); return; }
    if (act === 'edit-goal') { dlg.openGoalEditor(btn.getAttribute('data-id')); return; }
    if (act === 'add-goal-prog') { dlg.openGoalContrib(btn.getAttribute('data-id')); return; }
    if (act === 'close-sheet') { dlg.closeSheetDialog(); return; }

    // Profile, BUB Assistant & Theme Studio actions
    if (act === 'open-bub') {
      clearBubTimer();
      ui.bubAwake = true;
      ui.bubWaving = true;
      ui.bubForceSleep = false;
      ui.bubGreeting = '';
      render();
      dlg.openBubSheet();
      return;
    }
    if (act === 'bub-next-msg') {
      if (ctx.sheetState && ctx.sheetState.kind === 'bub') {
        var wasResting = ui.bubForceSleep || !ui.bubAwake;
        ui.bubAwake = true;
        ui.bubWaving = true;
        ui.bubForceSleep = false;
        if (wasResting || /^Going to sleep|^Yawn… tucking in/.test(ctx.sheetState.reply || '')) {
          ctx.sheetState.reply = '';
        }
        ctx.sheetState.msgIdx = (ctx.sheetState.msgIdx || 0) + 1;
        dlg.drawBubSheet();
        render();
      }
      return;
    }
    if (act === 'bub-tab') {
      if (ctx.sheetState && ctx.sheetState.kind === 'bub') {
        ctx.sheetState.tab = btn.getAttribute('data-val') || 'overview';
        dlg.drawBubSheet();
      }
      return;
    }
    if (act === 'bub-toggle-sleep') {
      if (ctx.sheetState && ctx.sheetState.kind === 'bub') {
        if (ui.bubAwake && !ui.bubForceSleep) {
          ui.bubForceSleep = true;
          ui.bubAwake = false;
          ui.bubWaving = false;
          ctx.sheetState.reply = 'Going to sleep… zZ Tap Wake anytime!';
        } else {
          ui.bubForceSleep = false;
          ui.bubAwake = true;
          ui.bubWaving = true;
          ctx.sheetState.reply = 'Yawn! I\'m wide awake and ready.';
        }
        dlg.drawBubSheet();
        render();
      }
      return;
    }
    if (act === 'bub-toggle-privacy') {
      state.set.hideBalances = !state.set.hideBalances;
      saveState();
      if (ctx.sheetState && ctx.sheetState.kind === 'bub') dlg.drawBubSheet();
      render();
      return;
    }
    if (act === 'bub-ask' || act === 'bub-quick-ask') {
      if (ctx.sheetState && ctx.sheetState.kind === 'bub') {
        var bq = act === 'bub-quick-ask'
          ? (btn.getAttribute('data-val') || '')
          : (($('#bub-q') && $('#bub-q').value) || ctx.sheetState.query || '');
        var bubCtx = VH.buildBubContext(state, ui);
        var ans = VH.answerBubQuestion(state, bubCtx, bq);
        ctx.sheetState.query = bq;
        ctx.sheetState.reply = ans.text;
        if (ans.action === 'sleep') {
          ui.bubForceSleep = true;
          ui.bubAwake = false;
          ui.bubWaving = false;
        } else if (ans.action === 'wake') {
          ui.bubForceSleep = false;
          ui.bubAwake = true;
          ui.bubWaving = true;
        }
        dlg.drawBubSheet();
        render();
      }
      return;
    }
    if (act === 'bub-pay-bill') {
      var bid = btn.getAttribute('data-id');
      var bamt = btn.getAttribute('data-amt');
      var bBank = state.acc.filter(function (a) { return a.id !== bid && a.type === 'bank'; })[0] ||
        state.acc.filter(function (a) { return a.id !== bid; })[0];
      dlg.closeSheetDialog();
      dlg.openTxSheet(null, { t: 't', a: bamt, ac: bBank ? bBank.id : state.acc[0].id, to: bid, n: 'Credit card bill payment' });
      return;
    }
    if (act === 'bub-open-insights') {
      dlg.closeSheetDialog();
      ui.tab = 'ins';
      render();
      return;
    }
    if (act === 'bub-open-cal') {
      dlg.closeSheetDialog();
      ui.tab = 'cal';
      render();
      return;
    }
    if (act === 'bub-add-tx') {
      var bType = btn.getAttribute('data-type') || 'e';
      dlg.closeSheetDialog();
      dlg.openTxSheet(null, { t: bType });
      return;
    }
    if (act === 'open-profile') { dlg.openProfileSheet(); return; }
    if (act === 'toggle-profile-edit') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'profile-view') return;
      ctx.sheetState.editing = !ctx.sheetState.editing;
      if (ctx.sheetState.editing) {
        ctx.sheetState.draftAvatar = state.set.avatar || 'bub';
        ctx.sheetState.draftName = state.set.userName || '';
      }
      dlg.drawProfileSheet();
      return;
    }
    if (act === 'pick-profile-avatar') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'profile-view') return;
      if ($('#pf-modal-name')) ctx.sheetState.draftName = $('#pf-modal-name').value || '';
      ctx.sheetState.draftAvatar = btn.getAttribute('data-val') || 'bub';
      dlg.drawProfileSheet();
      return;
    }
    if (act === 'save-profile-modal') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'profile-view') return;
      var mName = $('#pf-modal-name') ? $('#pf-modal-name').value : ctx.sheetState.draftName;
      state.set.avatar = ctx.sheetState.draftAvatar || state.set.avatar || 'bub';
      state.set.userName = String(mName || '').trim().slice(0, 32);
      if (state.set.userName) {
        state.set.registered = true;
        state.set.welcomeDismissed = true;
      }
      ctx.sheetState.editing = false;
      saveState();
      render();
      dlg.drawProfileSheet();
      showToast('Profile saved');
      return;
    }
    if (act === 'pick-onboard-avatar') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'onboard-profile') return;
      if ($('#pf-onboard-name')) ctx.sheetState.draftName = $('#pf-onboard-name').value || '';
      ctx.sheetState.draftAvatar = btn.getAttribute('data-val') || 'bub';
      dlg.drawOnboardProfileSheet();
      return;
    }
    if (act === 'save-onboard-profile') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'onboard-profile') return;
      var oName = String(($('#pf-onboard-name') ? $('#pf-onboard-name').value : ctx.sheetState.draftName) || '').trim().slice(0, 32);
      if (!oName) {
        showToast('Please enter your name');
        if ($('#pf-onboard-name') && typeof $('#pf-onboard-name').focus === 'function') $('#pf-onboard-name').focus();
        return;
      }
      state.set.avatar = ctx.sheetState.draftAvatar || state.set.avatar || 'bub';
      state.set.userName = oName;
      state.set.registered = true;
      state.set.welcomeDismissed = true;
      saveState();
      dlg.closeSheetDialog();
      render();
      showToast('Welcome, ' + oName + '!');
      return;
    }
    if (act === 'open-settings-from-profile') {
      dlg.closeSheetDialog();
      ui.tab = 'more';
      ui.settingsSection = 'hub';
      render();
      return;
    }
    if (act === 'open-alerts') { dlg.openAlertsSheet(); return; }
    if (act === 'open-tour') { dlg.openTourSheet(); return; }
    if (act === 'welcome-jump') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'welcome') return;
      ctx.sheetState.tricks = (ctx.sheetState.tricks || 0) + 1;
      dlg.drawTourSheet();
      return;
    }
    if (act === 'welcome-chip') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'welcome') return;
      var chipId = btn.getAttribute('data-val');
      if (!chipId) return;
      ctx.sheetState.current = chipId;
      ctx.sheetState.seen = ctx.sheetState.seen || {};
      ctx.sheetState.seen[chipId] = true;
      ctx.sheetState.tricks = (ctx.sheetState.tricks || 0) + 1;
      dlg.drawTourSheet();
      return;
    }
    if (act === 'dismiss-welcome') {
      state.set.welcomeDismissed = true;
      saveState();
      dlg.closeSheetDialog();
      return;
    }
    if (act === 'start-welcome') {
      state.set.welcomeDismissed = true;
      saveState();
      if (!state.set.registered) {
        dlg.openOnboardProfileSheet();
      } else {
        dlg.closeSheetDialog();
      }
      return;
    }
    if (act === 'toggle-privacy' || act === 'toggle-privacy-profile') {
      state.set.hideBalances = !state.set.hideBalances;
      saveState();
      render();
      if (ctx.sheetState && ctx.sheetState.kind === 'profile-view') dlg.drawProfileSheet();
      return;
    }
    if (act === 'add-income-quick') { dlg.openTxSheet(null, { t: 'i' }); return; }
    if (act === 'add-transfer-quick') { dlg.openTxSheet(null, { t: 't' }); return; }
    if (act === 'pick-avatar') {
      state.set.avatar = btn.getAttribute('data-val') || 'bub';
      saveState();
      render();
      return;
    }
    if (act === 'save-profile') {
      if ($('#pf-name')) state.set.userName = ($('#pf-name').value || '').trim().slice(0, 32);
      if (state.set.userName) {
        state.set.registered = true;
        state.set.welcomeDismissed = true;
      }
      saveState();
      render();
      showToast('Profile saved');
      return;
    }
    if (act === 'toggle-storage-format') {
      ui.storageFormatOpen = !ui.storageFormatOpen;
      render();
      return;
    }
    if (act === 'open-themes') { dlg.openThemeStudio(); return; }
    if (act === 'set-theme') {
      state.set.theme = btn.getAttribute('data-val');
      applyTheme(state.set.theme, state.set.palette);
      saveState();
      render();
      return;
    }
    if (act === 'set-palette') {
      state.set.palette = btn.getAttribute('data-val');
      applyTheme(state.set.theme, state.set.palette);
      saveState();
      render();
      return;
    }
    if (act === 'studio-mode') {
      state.set.theme = btn.getAttribute('data-val');
      applyTheme(state.set.theme, state.set.palette);
      saveState();
      dlg.drawThemeStudio();
      render();
      return;
    }
    if (act === 'use-palette') {
      state.set.palette = btn.getAttribute('data-val');
      applyTheme(state.set.theme, state.set.palette);
      saveState();
      dlg.drawThemeStudio();
      render();
      showToast('Theme applied');
      return;
    }

    // Transaction Sheet actions
    if (act === 'tx-type') {
      ctx.sheetState.t = btn.getAttribute('data-val');
      ctx.sheetState.catMenuOpen = false;
      ctx.sheetState.accMenuOpen = false;
      ctx.sheetState.toMenuOpen = false;
      ctx.sheetState.catSearch = '';
      if (ctx.sheetState.t !== 't') {
        var cmap = ctx.sheetState.t === 'e' ? state.cats.e : state.cats.i;
        ctx.sheetState.c = Object.keys(cmap)[0] || 'Other';
      }
      dlg.drawTxSheet();
      return;
    }
    if (act === 'toggle-cat-menu') {
      ctx.sheetState.catMenuOpen = !ctx.sheetState.catMenuOpen;
      ctx.sheetState.accMenuOpen = false;
      ctx.sheetState.toMenuOpen = false;
      if (!ctx.sheetState.catMenuOpen) ctx.sheetState.catSearch = '';
      dlg.drawTxSheet();
      return;
    }
    if (act === 'toggle-acc-menu') {
      ctx.sheetState.accMenuOpen = !ctx.sheetState.accMenuOpen;
      ctx.sheetState.catMenuOpen = false;
      ctx.sheetState.toMenuOpen = false;
      dlg.drawTxSheet();
      return;
    }
    if (act === 'toggle-to-menu') {
      ctx.sheetState.toMenuOpen = !ctx.sheetState.toMenuOpen;
      ctx.sheetState.catMenuOpen = false;
      ctx.sheetState.accMenuOpen = false;
      dlg.drawTxSheet();
      return;
    }
    if (act === 'tx-cat') {
      ctx.sheetState.c = btn.getAttribute('data-val');
      ctx.sheetState.catMenuOpen = false;
      ctx.sheetState.catSearch = '';
      dlg.drawTxSheet();
      return;
    }
    if (act === 'tx-acc') {
      var accField = btn.getAttribute('data-field');
      ctx.sheetState[accField] = btn.getAttribute('data-val');
      if (accField === 'ac') ctx.sheetState.accMenuOpen = false;
      if (accField === 'to') ctx.sheetState.toMenuOpen = false;
      dlg.drawTxSheet();
      return;
    }
    if (act === 'tx-note-chip') { ctx.sheetState.n = btn.getAttribute('data-val'); dlg.drawTxSheet(); return; }
    if (act === 'tx-date-quick') { ctx.sheetState.d = btn.getAttribute('data-val'); dlg.drawTxSheet(); return; }
    if (act === 'open-calc') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'tx') return;
      if (!ctx.sheetState.calcOpen) {
        dlg.syncTxDraftInputs();
        ctx.sheetState.calcOpen = true;
        dlg.drawTxSheet();
      }
      return;
    }
    if (act === 'toggle-calc') {
      dlg.syncTxDraftInputs();
      ctx.sheetState.calcOpen = !ctx.sheetState.calcOpen;
      dlg.drawTxSheet();
      return;
    }
    if (act === 'toggle-scan') {
      stopVoice();
      dlg.syncTxDraftInputs();
      ctx.sheetState.scanOpen = !ctx.sheetState.scanOpen;
      if (ctx.sheetState.scanOpen) ctx.sheetState.voiceOpen = false;
      dlg.drawTxSheet();
      return;
    }
    if (act === 'toggle-voice') {
      dlg.syncTxDraftInputs();
      ctx.sheetState.voiceOpen = !ctx.sheetState.voiceOpen;
      if (ctx.sheetState.voiceOpen) ctx.sheetState.scanOpen = false;
      else stopVoice();
      dlg.drawTxSheet();
      return;
    }
    if (act === 'clear-voice') {
      stopVoice();
      if (ctx.sheetState && ctx.sheetState.kind === 'tx') {
        dlg.syncTxDraftInputs();
        ctx.sheetState.voiceText = '';
        ctx.sheetState.voiceError = '';
        ctx.sheetState.voiceParsed = null;
        dlg.drawTxSheet();
      }
      return;
    }
    if (act === 'apply-voice' && ctx.sheetState && ctx.sheetState.voiceParsed) {
      var vp = ctx.sheetState.voiceParsed;
      stopVoice();
      dlg.syncTxDraftInputs();
      ctx.sheetState.a = String(vp.a);
      ctx.sheetState.t = vp.t;
      ctx.sheetState.ac = vp.ac;
      if (vp.t === 't' && vp.to) ctx.sheetState.to = vp.to;
      if (vp.t !== 't') ctx.sheetState.c = vp.c;
      if (vp.n) ctx.sheetState.n = vp.n;
      if (vp.d) ctx.sheetState.d = vp.d;
      if (vp.tm) ctx.sheetState.tm = vp.tm;
      ctx.sheetState.voiceOpen = false;
      dlg.drawTxSheet();
      showToast('Filled from voice');
      return;
    }
    if (act === 'parse-voice-text') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'tx') return;
      dlg.syncTxDraftInputs();
      var vRaw = ($('#voice-text') && $('#voice-text').value) || ctx.sheetState.voiceText || '';
      ctx.sheetState.voiceText = vRaw;
      var parsedV = S.VOICE && S.VOICE.parseVoiceText(vRaw, state);
      if (!parsedV) {
        ctx.sheetState.voiceParsed = null;
        ctx.sheetState.voiceError = 'Could not detect an amount. Try e.g. "Paid 250 for food from Cash".';
        dlg.drawTxSheet();
        return;
      }
      ctx.sheetState.voiceError = '';
      ctx.sheetState.voiceParsed = parsedV;
      ctx.sheetState.a = String(parsedV.a);
      ctx.sheetState.t = parsedV.t;
      ctx.sheetState.ac = parsedV.ac;
      if (parsedV.t === 't' && parsedV.to) ctx.sheetState.to = parsedV.to;
      if (parsedV.t !== 't') ctx.sheetState.c = parsedV.c;
      if (parsedV.n) ctx.sheetState.n = parsedV.n;
      if (parsedV.d) ctx.sheetState.d = parsedV.d;
      if (parsedV.tm) ctx.sheetState.tm = parsedV.tm;
      dlg.drawTxSheet();
      showToast('Filled from voice');
      return;
    }
    if (act === 'voice-listen') {
      startVoiceSession();
      return;
    }
    if (act === 'clear-scan') {
      if (ctx.sheetState && ctx.sheetState.kind === 'tx') {
        dlg.syncTxDraftInputs();
        ctx.sheetState.scanBusy = false;
        ctx.sheetState.scanStatus = '';
        ctx.sheetState.scanProgress = 0;
        ctx.sheetState.scanError = '';
        ctx.sheetState.scanText = '';
        ctx.sheetState.scanImgUrl = '';
        ctx.sheetState.scanParsed = null;
        dlg.drawTxSheet();
      }
      return;
    }
    if (act === 'apply-receipt' && ctx.sheetState && ctx.sheetState.scanParsed) {
      var rp = ctx.sheetState.scanParsed;
      dlg.syncTxDraftInputs();
      ctx.sheetState.a = String(rp.a);
      ctx.sheetState.t = rp.t;
      ctx.sheetState.ac = rp.ac;
      ctx.sheetState.c = rp.c;
      if (rp.n) ctx.sheetState.n = rp.n;
      if (rp.d) ctx.sheetState.d = rp.d;
      if (rp.tm) ctx.sheetState.tm = rp.tm;
      ctx.sheetState.scanOpen = false;
      dlg.drawTxSheet();
      showToast('Filled from ' + (rp.app || 'screenshot'));
      return;
    }
    if (act === 'parse-receipt-text') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'tx') return;
      dlg.syncTxDraftInputs();
      var scanRaw = ($('#scan-text') && $('#scan-text').value) || ctx.sheetState.scanText || '';
      var parsedRc = S.RECEIPT && S.RECEIPT.parsePaymentScreenshot(scanRaw, state);
      ctx.sheetState.scanText = scanRaw;
      if (!parsedRc) {
        ctx.sheetState.scanParsed = null;
        ctx.sheetState.scanError = 'Could not detect a payment amount in that text. Check the amount line and try again.';
        dlg.drawTxSheet();
        return;
      }
      ctx.sheetState.scanError = '';
      ctx.sheetState.scanParsed = parsedRc;
      ctx.sheetState.a = String(parsedRc.a);
      ctx.sheetState.t = parsedRc.t;
      ctx.sheetState.ac = parsedRc.ac;
      ctx.sheetState.c = parsedRc.c;
      if (parsedRc.n) ctx.sheetState.n = parsedRc.n;
      if (parsedRc.d) ctx.sheetState.d = parsedRc.d;
      if (parsedRc.tm) ctx.sheetState.tm = parsedRc.tm;
      dlg.drawTxSheet();
      showToast('Filled from ' + (parsedRc.app || 'receipt'));
      return;
    }
    if (act === 'apply-merchant-guess') {
      ctx.sheetState.t = btn.getAttribute('data-t') || ctx.sheetState.t;
      ctx.sheetState.c = btn.getAttribute('data-cat') || ctx.sheetState.c;
      ctx.sheetState.ac = btn.getAttribute('data-acc') || ctx.sheetState.ac;
      dlg.drawTxSheet();
      return;
    }
    if (act === 'toggle-split') { ctx.sheetState.splitOpen = !ctx.sheetState.splitOpen; dlg.drawTxSheet(); return; }
    if (act === 'calc-key') {
      if (!ctx.sheetState || ctx.sheetState.kind !== 'tx') return;
      var k = btn.getAttribute('data-key');
      var cur = String(ctx.sheetState.a || '');
      if (k === 'done') {
        if (/[+\-*/]/.test(cur)) {
          var doneRes = ST.evalAmountExpr(cur);
          if (isFinite(doneRes) && doneRes > 0) ctx.sheetState.a = String(doneRes);
        }
        dlg.syncTxDraftInputs();
        ctx.sheetState.calcOpen = false;
        dlg.drawTxSheet();
        return;
      }
      if (k === 'C') {
        ctx.sheetState.a = '';
      } else if (k === '⌫') {
        ctx.sheetState.a = cur.slice(0, -1);
      } else if (k === '=') {
        var res = ST.evalAmountExpr(cur);
        if (isFinite(res) && res >= 0) ctx.sheetState.a = res === 0 ? '' : String(res);
      } else if (k.indexOf('add:') === 0) {
        var addAmt = parseFloat(k.slice(4)) || 0;
        var cleanBase = cur.replace(/[+\-*/]+$/, '');
        var baseVal = cleanBase ? ST.evalAmountExpr(cleanBase) : 0;
        if (!isFinite(baseVal) || baseVal < 0) baseVal = 0;
        var nextVal = Math.round((baseVal + addAmt) * 100) / 100;
        ctx.sheetState.a = nextVal > 0 ? String(nextVal) : '';
      } else if ('+-*/'.indexOf(k) > -1) {
        if (!cur && (k === '*' || k === '/')) {
          return;
        } else if (cur && /[+\-*/]$/.test(cur)) {
          ctx.sheetState.a = cur.slice(0, -1) + k;
        } else {
          ctx.sheetState.a = cur + k;
        }
      } else if (k === '.') {
        var segs = cur.split(/[+\-*/()]/);
        var lastSeg = segs[segs.length - 1] || '';
        if (lastSeg.indexOf('.') > -1) return;
        ctx.sheetState.a = cur + (lastSeg ? '.' : '0.');
      } else if (k === '00') {
        var zeroSegs = cur.split(/[+\-*/()]/);
        var lastZero = zeroSegs[zeroSegs.length - 1] || '';
        if (!lastZero) ctx.sheetState.a = cur + '0';
        else if (lastZero !== '0') ctx.sheetState.a = cur + '00';
      } else {
        ctx.sheetState.a = cur + k;
      }
      var amtInput = $('#amt');
      if (amtInput) amtInput.value = ctx.sheetState.a;
      var amtEval = $('#amt-eval');
      if (amtEval) amtEval.textContent = dlg.amountEvalText(ctx.sheetState.a, state.set);
      return;
    }
    if (act === 'save-tx') {
      if ($('#amt')) ctx.sheetState.a = $('#amt').value;
      if ($('#nt')) ctx.sheetState.n = $('#nt').value;
      if ($('#dt')) ctx.sheetState.d = $('#dt').value;
      if ($('#tm')) ctx.sheetState.tm = $('#tm').value;
      if ($('#rec-freq')) ctx.sheetState.freq = $('#rec-freq').value;
      if ($('#sp-amt')) ctx.sheetState.splitAmt = $('#sp-amt').value;
      if ($('#sp-cat')) ctx.sheetState.splitCat = $('#sp-cat').value;
      if ($('#sp-note')) ctx.sheetState.splitNote = $('#sp-note').value;

      var parsedAmt = ST.evalAmountExpr(ctx.sheetState.a);
      if (!(parsedAmt > 0)) { $('#she').textContent = 'Enter a valid amount greater than 0.'; return; }
      if (!D.isValidYMD(ctx.sheetState.d)) { $('#she').textContent = 'Pick a valid date.'; return; }
      if (ctx.sheetState.t === 't' && ctx.sheetState.ac === ctx.sheetState.to) {
        $('#she').textContent = 'Choose two different accounts for a transfer.';
        return;
      }

      var primaryAmt = parsedAmt;
      var splitAmt = 0;
      if (!ctx.sheetState.id && ctx.sheetState.t === 'e' && ctx.sheetState.splitOpen) {
        splitAmt = ST.evalAmountExpr(ctx.sheetState.splitAmt);
        if (!(splitAmt > 0) || splitAmt >= parsedAmt) {
          $('#she').textContent = 'Split second amount must be greater than 0 and less than total.';
          return;
        }
        primaryAmt = Math.round((parsedAmt - splitAmt) * 100) / 100;
      }

      var wasEdit = Boolean(ctx.sheetState.id);
      var stamp = Date.now();
      var obj = {
        id: ctx.sheetState.id || ('t' + stamp),
        t: ctx.sheetState.t,
        a: primaryAmt,
        c: ctx.sheetState.t === 't' ? 'Transfer' : ctx.sheetState.c,
        n: (ctx.sheetState.n || '').trim(),
        d: ctx.sheetState.d,
        tm: D.isValidTime(ctx.sheetState.tm) ? ctx.sheetState.tm : '',
        ac: ctx.sheetState.ac,
        to: ctx.sheetState.t === 't' ? ctx.sheetState.to : undefined
      };
      if (wasEdit) {
        state.tx = state.tx.map(function (x) { return x.id === ctx.sheetState.id ? obj : x; });
      } else {
        state.tx.push(obj);
        if (splitAmt > 0) {
          state.tx.push({
            id: 't' + stamp + '_split',
            t: 'e',
            a: splitAmt,
            c: ctx.sheetState.splitCat || 'Other',
            n: (ctx.sheetState.splitNote || obj.n).trim(),
            d: obj.d,
            tm: obj.tm,
            ac: obj.ac
          });
        }
        if (ctx.sheetState.freq && ctx.sheetState.t !== 't') {
          var pDate = D.parseYMD(obj.d);
          state.rec.push({
            id: stamp,
            t: obj.t,
            ac: obj.ac,
            a: obj.a,
            c: obj.c,
            n: obj.n,
            freq: ctx.sheetState.freq,
            day: pDate.d,
            from: ctx.sheetState.freq === 'm' ? obj.d.slice(0, 7) : obj.d
          });
          ST.materializeRecurring(state);
        }
      }
      saveState();
      ui.anchor = obj.d;
      if (ui.tab === 'ins') ui.insAnchor = obj.d;
      ui.calSelected = obj.d;
      var potDir = (!wasEdit && obj.t === 'i') ? 'in' : (!wasEdit && obj.t === 'e') ? 'out' : '';
      var potDisplayAmt = obj.t === 'e' ? parsedAmt : obj.a;
      ui.potAnim = potDir;
      ui.potAnimAmt = potDisplayAmt;
      ui.newTxId = wasEdit ? '' : obj.id;
      dlg.closeSheetDialog();
      render();
      if (potDir) showPotOverlay(potDir, potDisplayAmt);
      showToast(splitAmt > 0 ? 'Saved split bill (2 entries)' : (wasEdit ? 'Transaction updated' : 'Transaction saved'));
      return;
    }
    if (act === 'dup-tx') {
      if ($('#amt')) ctx.sheetState.a = $('#amt').value;
      if ($('#nt')) ctx.sheetState.n = $('#nt').value;
      var dupAmt = ST.evalAmountExpr(ctx.sheetState.a);
      if (!(dupAmt > 0)) { if ($('#she')) $('#she').textContent = 'Enter a valid amount greater than 0.'; return; }
      if (ctx.sheetState.t === 't' && ctx.sheetState.ac === ctx.sheetState.to) {
        if ($('#she')) $('#she').textContent = 'Choose two different accounts for a transfer.';
        return;
      }
      var dup = {
        id: 't' + Date.now(),
        t: ctx.sheetState.t,
        a: Math.round(dupAmt * 100) / 100,
        c: ctx.sheetState.t === 't' ? 'Transfer' : ctx.sheetState.c,
        n: (ctx.sheetState.n || '').trim(),
        d: D.todayStr(),
        tm: D.nowTimeStr(),
        ac: ctx.sheetState.ac,
        to: ctx.sheetState.t === 't' ? ctx.sheetState.to : undefined
      };
      state.tx.push(dup);
      saveState();
      ui.anchor = dup.d;
      if (ui.tab === 'ins') ui.insAnchor = dup.d;
      ui.calSelected = dup.d;
      var dupDir = dup.t === 'i' ? 'in' : dup.t === 'e' ? 'out' : '';
      ui.potAnim = dupDir;
      ui.potAnimAmt = dup.a;
      ui.newTxId = dup.id;
      dlg.closeSheetDialog();
      render();
      if (dupDir) showPotOverlay(dupDir, dup.a);
      showToast('Duplicated for today');
      return;
    }
    if (act === 'del-tx') {
      var delId = ctx.sheetState.id;
      var removed = state.tx.filter(function (x) { return x.id === delId; })[0];
      if (!removed) return;
      ctx.undoBackup = removed;
      state.tx = state.tx.filter(function (x) { return x.id !== delId; });
      saveState();
      dlg.closeSheetDialog();
      render();
      showToast('Transaction deleted', true);
      return;
    }
    if (act === 'undo-delete') {
      if (ctx.undoBackup) {
        state.tx.push(ctx.undoBackup);
        ctx.undoBackup = null;
        saveState();
        $('#toast').hidden = true;
        render();
        showToast('Restored transaction');
      }
      return;
    }

    // Account editor actions
    if (act === 'acc-type') { ctx.sheetState.type = btn.getAttribute('data-val'); dlg.drawAccountEditor(); return; }
    if (act === 'save-acc') {
      var nameVal = ($('#acc-name').value || '').trim();
      if (!nameVal) { $('#she').textContent = 'Enter an account name.'; return; }
      var isCC = ctx.sheetState.type === 'credit';
      var accObj = {
        id: ctx.sheetState.id || ('a' + Date.now()),
        name: nameVal,
        type: ctx.sheetState.type,
        open: parseFloat($('#acc-open').value) || 0,
        limit: isCC ? Math.max(0, parseFloat($('#acc-limit').value) || 0) : 0,
        billDay: isCC ? Math.min(28, Math.max(0, parseInt($('#acc-bill').value, 10) || 0)) : 0,
        dueDay: isCC ? Math.min(28, Math.max(0, parseInt($('#acc-due').value, 10) || 0)) : 0
      };
      if (ctx.sheetState.id) state.acc = state.acc.map(function (a) { return a.id === ctx.sheetState.id ? accObj : a; });
      else state.acc.push(accObj);
      saveState();
      dlg.closeSheetDialog();
      render();
      showToast('Account saved');
      return;
    }
    if (act === 'del-acc') {
      if (state.acc.length < 2) { $('#she').textContent = 'Keep at least one account.'; return; }
      var aid = ctx.sheetState.id;
      if (state.tx.some(function (t) { return t.ac === aid || t.to === aid; }) || state.rec.some(function (r) { return r.ac === aid || r.to === aid; })) {
        $('#she').textContent = 'This account has transactions or repeating rules. Delete or move them first.';
        return;
      }
      state.acc = state.acc.filter(function (a) { return a.id !== aid; });
      if (ui.filterAcc === aid) ui.filterAcc = '';
      if (ui.insAccount === aid) ui.insAccount = '';
      saveState();
      dlg.closeSheetDialog();
      render();
      showToast('Account removed');
      return;
    }

    // Savings Goals actions
    if (act === 'save-goal') {
      var gName = ($('#gl-name').value || '').trim();
      var gTarget = parseFloat($('#gl-target').value);
      if (!gName || !(gTarget > 0)) { $('#she').textContent = 'Enter a goal name and target greater than 0.'; return; }
      var gAcc = $('#gl-acc').value;
      var gSaved = !gAcc && $('#gl-saved') ? Math.max(0, parseFloat($('#gl-saved').value) || 0) : 0;
      var goalObj = {
        id: ctx.sheetState.id || ('g' + Date.now()),
        name: gName,
        emoji: ($('#gl-emoji').value || '').trim() || 'target',
        target: Math.round(gTarget * 100) / 100,
        saved: Math.round(gSaved * 100) / 100,
        accId: gAcc
      };
      state.goals = state.goals || [];
      if (ctx.sheetState.id) state.goals = state.goals.map(function (g) { return g.id === ctx.sheetState.id ? goalObj : g; });
      else state.goals.push(goalObj);
      saveState();
      dlg.closeSheetDialog();
      render();
      showToast('Savings goal saved');
      return;
    }
    if (act === 'del-goal') {
      state.goals = (state.goals || []).filter(function (g) { return g.id !== ctx.sheetState.id; });
      saveState();
      dlg.closeSheetDialog();
      render();
      showToast('Goal deleted');
      return;
    }
    if (act === 'commit-goal-add') {
      var addVal = parseFloat($('#gl-add-amt').value);
      if (!(addVal > 0)) { $('#she').textContent = 'Enter a positive amount.'; return; }
      (state.goals || []).forEach(function (g) {
        if (g.id === ctx.sheetState.id) g.saved = Math.round((g.saved + addVal) * 100) / 100;
      });
      saveState();
      dlg.closeSheetDialog();
      render();
      showToast('Goal updated');
      return;
    }

    // More actions
    if (act === 'save-budget') {
      state.budget = Math.max(0, parseFloat($('#bud').value) || 0);
      saveState();
      render();
      showToast('Monthly budget saved');
      return;
    }
    if (act === 'save-cat-budgets') {
      state.cb = {};
      document.querySelectorAll('[data-cb-cat]').forEach(function (inp) {
        var c = inp.getAttribute('data-cb-cat');
        var v = parseFloat(inp.value);
        if (v > 0) state.cb[c] = v;
      });
      saveState();
      render();
      showToast('Category budgets saved');
      return;
    }
    if (act === 'del-rec') {
      state.rec.splice(Number(btn.getAttribute('data-idx')), 1);
      saveState();
      render();
      showToast('Repeating rule removed');
      return;
    }
    if (act === 'pick-goal-icon') {
      var gIcon = btn.getAttribute('data-icon');
      if ($('#gl-emoji')) $('#gl-emoji').value = gIcon;
      if (ctx.sheetState) ctx.sheetState.emoji = gIcon;
      document.querySelectorAll('[data-action="pick-goal-icon"]').forEach(function (el) {
        el.className = 'icon-tile' + (el.getAttribute('data-icon') === gIcon ? ' on' : '');
      });
      return;
    }
    if (act === 'toggle-more-icons') {
      var savedCn = $('#cn') ? $('#cn').value : '';
      var savedCc = $('#cc') ? $('#cc').value : '';
      ui.moreIconsOpen = !ui.moreIconsOpen;
      render();
      if ($('#cn') && savedCn) $('#cn').value = savedCn;
      if ($('#cc') && savedCc) $('#cc').value = savedCc;
      return;
    }
    if (act === 'pick-cat-icon') {
      var iconVal = btn.getAttribute('data-icon');
      var prevCn = $('#cn') ? $('#cn').value : '';
      var prevCc = $('#cc') ? $('#cc').value : '';
      ui.newCatIcon = iconVal;
      ui.moreIconsOpen = false;
      if ($('#ce')) $('#ce').value = iconVal;
      render();
      if ($('#ce')) $('#ce').value = iconVal;
      if ($('#cn') && prevCn) $('#cn').value = prevCn;
      if ($('#cc') && prevCc) $('#cc').value = prevCc;
      return;
    }
    if (act === 'pick-cat-emoji') {
      var emVal = btn.getAttribute('data-emoji');
      ui.newCatIcon = emVal;
      if ($('#ce')) $('#ce').value = emVal;
      return;
    }
    if (act === 'merge-default-cats') {
      var addedCats = 0;
      [['e', C.DEFAULT_CAT_E], ['i', C.DEFAULT_CAT_I]].forEach(function (pair) {
        var targetMap = state.cats[pair[0]];
        Object.keys(pair[1]).forEach(function (k) {
          if (!targetMap[k]) {
            targetMap[k] = pair[1][k].slice();
            addedCats++;
          }
        });
      });
      if (addedCats > 0) saveState();
      render();
      showToast(addedCats > 0 ? ('Added ' + addedCats + ' preset categories') : 'All preset categories already added');
      return;
    }
    if (act === 'add-cat') {
      var kind = btn.getAttribute('data-kind');
      var cname = ($('#cn').value || '').trim();
      var cemoji = ($('#ce').value || '').trim() || ui.newCatIcon || 'tag';
      var ccolor = $('#cc').value || '#3a5ba0';
      var cmap = kind === 'e' ? state.cats.e : state.cats.i;
      if (!cname) { showToast('Enter a category name'); return; }
      if (cmap[cname]) { showToast('Category already exists'); return; }
      cmap[cname] = [ccolor, cemoji];
      ui.newCatIcon = 'tag';
      ui.moreIconsOpen = false;
      saveState();
      render();
      showToast('Category added');
      return;
    }
    if (act === 'del-cat') {
      var dk = btn.getAttribute('data-kind');
      var dn = btn.getAttribute('data-name');
      var map = dk === 'e' ? state.cats.e : state.cats.i;
      if (Object.keys(map).length < 2) { showToast('Keep at least one category'); return; }
      delete map[dn];
      if (dk === 'e') delete state.cb[dn];
      saveState();
      render();
      showToast('Category deleted');
      return;
    }
    if (act === 'setup-pin') { dlg.openPinPrompt('setup'); return; }
    if (act === 'remove-pin') {
      dlg.openConfirmDialog('Remove PIN lock?', 'Anyone opening ' + C.APP_NAME + ' on this phone will be able to view your data without entering a PIN.', 'Remove PIN', function () {
        state.set.pinHash = '';
        state.set.pinSalt = '';
        state.set.lockOnOpen = false;
        saveState();
        render();
        showToast('PIN lock removed');
      });
      return;
    }
    if (act === 'lock-now') {
      ctx.isUnlocked = false;
      try { sessionStorage.removeItem(C.UNLOCK_SESSION_KEY); } catch (err) {}
      dlg.openPinPrompt('unlock');
      return;
    }
    if (act === 'pin-key') { dlg.handlePinKey(btn.getAttribute('data-mode'), btn.getAttribute('data-key')); return; }

    // Import & Export
    if (act === 'open-import') { dlg.openImportSheet(); return; }
    if (act === 'set-imp-mode') {
      ctx.importMode = btn.getAttribute('data-val');
      document.querySelectorAll('[data-action="set-imp-mode"]').forEach(function (el) {
        el.className = el.getAttribute('data-val') === ctx.importMode ? 'on' : '';
      });
      return;
    }
    if (act === 'preview-csv') {
      var txt = $('#csv-text').value;
      var parsed = CSV.parseTransactionsCSV(txt);
      var box = $('#csv-preview');
      if (!parsed.ok) {
        ctx.importPreview = null;
        box.innerHTML = '<div class="err">' + ST.esc(parsed.error) + '</div>';
        return;
      }
      ctx.importPreview = parsed.items;
      ctx.importMode = 'merge';
      var expC = parsed.items.filter(function (x) { return x.t === 'e'; }).length;
      var incC = parsed.items.filter(function (x) { return x.t === 'i'; }).length;
      var trC = parsed.items.filter(function (x) { return x.t === 't'; }).length;
      box.innerHTML = '<div class="card">' +
        '<b>Detected ' + ST.esc(parsed.format) + '</b>' +
        '<div class="k" style="margin:4px 0 8px">' + parsed.items.length + ' ready (' + expC + ' expenses, ' + incC + ' income, ' + trC + ' transfers)' +
        (parsed.skipped ? ' · ' + parsed.skipped + ' skipped' : '') + '</div>' +
        parsed.items.slice(0, 4).map(function (it) {
          return '<div class="k">' + ST.esc(it.d) + (it.tm ? ' ' + it.tm : '') + ' · ' + ST.esc(it.accName) + (it.toName ? '→' + ST.esc(it.toName) : '') + ' · ' + ST.esc(it.c) + ' · ' + ST.formatMoney(it.a, state.set) + '</div>';
        }).join('') +
        '</div>' +
        '<label>Import mode</label>' +
        '<div class="seg">' +
        '<button type="button" class="on" data-action="set-imp-mode" data-val="merge">Add &amp; skip duplicates</button>' +
        '<button type="button" data-action="set-imp-mode" data-val="replace">Replace current data</button>' +
        '</div>' +
        '<button type="button" class="btn" data-action="confirm-import">Import ' + parsed.items.length + ' transactions</button>';
      return;
    }
    if (act === 'confirm-import') {
      if (!ctx.importPreview || !ctx.importPreview.length) return;
      var stats = CSV.applyImportedItems(state, ctx.importPreview, { mode: ctx.importMode || 'merge', dedupe: true });
      if (ctx.importMode === 'replace') {
        ui.searchQuery = '';
        ui.filterType = '';
        ui.filterAcc = '';
        ui.insAccount = '';
      } else if (ui.filterAcc && !state.acc.some(function (a) { return a.id === ui.filterAcc; })) {
        ui.filterAcc = '';
      }
      if (state.tx.length) {
        var latestDate = state.tx.reduce(function (m, t) { return t.d > m ? t.d : m; }, '0000-01-01');
        if (latestDate > '0000-01-01') {
          ui.anchor = latestDate;
          ui.insAnchor = latestDate;
          ui.calSelected = latestDate;
        }
      }
      saveState();
      dlg.closeSheetDialog();
      ui.tab = 'home';
      render();
      showToast('Imported ' + stats.added + ' entries' + (stats.duplicates ? ' (' + stats.duplicates + ' duplicates skipped)' : ''));
      return;
    }
    if (act === 'copy-csv') { copyToClipboard(CSV.exportCSV(state), 'CSV'); return; }
    if (act === 'dl-csv') { downloadFile('monitry-' + D.todayStr() + '.csv', 'text/csv;charset=utf-8', CSV.exportCSV(state)); return; }
    if (act === 'copy-json') { copyToClipboard(JSON.stringify(state), 'Backup JSON'); return; }
    if (act === 'dl-monitry' || act === 'dl-tallymint' || act === 'dl-spendly') { downloadFile('monitry-backup-' + D.todayStr() + '.monitry', 'application/json', JSON.stringify(state, null, 2)); return; }
    if (act === 'dl-json') { downloadFile('monitry-backup-' + D.todayStr() + '.json', 'application/json', JSON.stringify(state, null, 2)); return; }
    if (act === 'restore-text') {
      var rawBk = $('#bk').value;
      try {
        var restored = JSON.parse(rawBk);
        if (!restored || !Array.isArray(restored.tx)) throw new Error('Invalid');
        ctx.state = ST.normalizeState(restored);
        ctx.state.seeded = true;
        ST.materializeRecurring(ctx.state);
        applyTheme(ctx.state.set.theme, ctx.state.set.palette);
        saveState();
        ui.tab = 'home';
        render();
        showToast('Backup restored (' + ctx.state.tx.length + ' entries)');
      } catch (err) {
        $('#bke').textContent = 'That text is not a valid ' + C.APP_NAME + ' JSON backup.';
      }
      return;
    }
    if (act === 'load-demo') {
      dlg.openConfirmDialog('Load sample data?', 'This replaces your current transactions and accounts with 4 months of sample data.', 'Load sample', function () {
        ST.seedDemoData(ctx.state);
        saveState();
        ui.anchor = D.todayStr();
        ui.insAnchor = D.todayStr();
        ui.tab = 'home';
        render();
        showToast('Sample data loaded');
      });
      return;
    }
    if (act === 'confirm-wipe') {
      dlg.openConfirmDialog('Delete all data?', 'This permanently erases all transactions, budgets, recurring rules, and custom accounts on this device.', 'Delete everything', function () {
        var keepTheme = ctx.state.set.theme;
        var keepPalette = ctx.state.set.palette;
        var keepCur = ctx.state.set.currency;
        ctx.state = ST.normalizeState({ tx: [], budget: 0, seeded: true, set: { theme: keepTheme, palette: keepPalette, currency: keepCur } });
        saveState();
        ui.anchor = D.todayStr();
        ui.insAnchor = D.todayStr();
        ui.tab = 'home';
        render();
        showToast('All data deleted');
      });
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'qs') {
      ctx.ui.searchQuery = t.value;
      var listEl = $('#tx-list');
      if (listEl) {
        var r = D.rangeFor(ctx.ui.mode, ctx.ui.anchor, ctx.state.set.weekStart, ctx.ui.customRange);
        var src = ctx.ui.searchAllDates ? ctx.state.tx : ctx.state.tx.filter(function (tx) { return VH.txInScope(tx, r, ctx.ui.filterAcc); });
        listEl.innerHTML = VH.txListHTML(ctx.state, src, ctx.ui, true);
      }
    } else if (t.id === 'amt' && ctx.sheetState) {
      ctx.sheetState.a = t.value;
    } else if (t.id === 'nt' && ctx.sheetState) {
      ctx.sheetState.n = t.value;
      var guessBox = $('#merchant-guess');
      if (guessBox && !ctx.sheetState.id && ctx.sheetState.t !== 't') {
        var mg = ST.guessMerchantMatch(ctx.state, t.value);
        guessBox.innerHTML = (mg && (mg.c !== ctx.sheetState.c || mg.ac !== ctx.sheetState.ac))
          ? '<div style="margin:-4px 0 8px"><button type="button" class="pill-btn" data-action="apply-merchant-guess" data-cat="' + ST.esc(mg.c) + '" data-acc="' + ST.esc(mg.ac) + '" data-t="' + ST.esc(mg.t) + '">Remembered: ' + ST.esc(mg.c) + ' · ' + ST.esc(VH.accById(ctx.state, mg.ac).name) + '</button></div>'
          : '';
      }
    } else if (t.id === 'scan-text' && ctx.sheetState) {
      ctx.sheetState.scanText = t.value;
    } else if (t.id === 'voice-text' && ctx.sheetState) {
      ctx.sheetState.voiceText = t.value;
    } else if (t.id === 'cat-q' && ctx.sheetState) {
      dlg.filterCatMenu(t.value);
    } else if (t.id === 'bub-q' && ctx.sheetState && ctx.sheetState.kind === 'bub') {
      ctx.sheetState.query = t.value;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'voice-text' && ctx.sheetState && ctx.sheetState.kind === 'tx') {
      e.preventDefault();
      var vEnter = e.target.value;
      ctx.sheetState.voiceText = vEnter;
      var parsedEnter = S.VOICE && S.VOICE.parseVoiceText(vEnter, ctx.state);
      if (!parsedEnter) {
        ctx.sheetState.voiceParsed = null;
        ctx.sheetState.voiceError = 'Could not detect an amount. Try e.g. "Paid 250 for food from Cash".';
      } else {
        ctx.sheetState.voiceError = '';
        ctx.sheetState.voiceParsed = parsedEnter;
        ctx.sheetState.a = String(parsedEnter.a);
        ctx.sheetState.t = parsedEnter.t;
        ctx.sheetState.ac = parsedEnter.ac;
        if (parsedEnter.t === 't' && parsedEnter.to) ctx.sheetState.to = parsedEnter.to;
        if (parsedEnter.t !== 't') ctx.sheetState.c = parsedEnter.c;
        if (parsedEnter.n) ctx.sheetState.n = parsedEnter.n;
        if (parsedEnter.d) ctx.sheetState.d = parsedEnter.d;
        if (parsedEnter.tm) ctx.sheetState.tm = parsedEnter.tm;
        showToast('Filled from voice');
      }
      dlg.drawTxSheet();
      return;
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'bub-q' && ctx.sheetState && ctx.sheetState.kind === 'bub') {
      e.preventDefault();
      var bubCtx = VH.buildBubContext(ctx.state, ctx.ui);
      var ans = VH.answerBubQuestion(ctx.state, bubCtx, e.target.value);
      ctx.sheetState.query = e.target.value;
      ctx.sheetState.reply = ans.text;
      if (ans.action === 'sleep') { ctx.ui.bubForceSleep = true; ctx.ui.bubAwake = false; ctx.ui.bubWaving = false; }
      else if (ans.action === 'wake') { ctx.ui.bubForceSleep = false; ctx.ui.bubAwake = true; ctx.ui.bubWaving = true; }
      dlg.drawBubSheet();
      render();
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'dt' && ctx.sheetState) ctx.sheetState.d = t.value;
    else if (t.id === 'tm' && ctx.sheetState) ctx.sheetState.tm = t.value;
    else if (t.id === 'rec-freq' && ctx.sheetState) ctx.sheetState.freq = t.value;
    else if (t.id === 'set-carry') { ctx.state.set.carry = t.checked; saveState(); render(); }
    else if (t.id === 'set-bcarry') { ctx.state.set.bcarry = t.checked; saveState(); render(); }
    else if (t.id === 'set-lock-open') { ctx.state.set.lockOnOpen = t.checked; saveState(); }
    else if (t.id === 'set-notif-bill') { ctx.state.set.notifBillDue = t.checked; saveState(); render(); }
    else if (t.id === 'set-notif-budget') { ctx.state.set.notifBudget = t.checked; saveState(); render(); }
    else if (t.id === 'set-notif-rec') { ctx.state.set.notifRecurring = t.checked; saveState(); }
    else if (t.id === 'cur-sel') {
      ctx.state.set.currency = t.value;
      ctx.state.set.locale = t.value === '₹' ? 'en-IN' : t.value === '€' ? 'en-IE' : 'en-US';
      saveState();
      render();
    } else if (t.id === 'ws-sel') {
      ctx.state.set.weekStart = Number(t.value) === 0 ? 0 : 1;
      saveState();
      render();
    } else if (t.id === 'scan-file' && t.files && t.files[0] && ctx.sheetState && ctx.sheetState.kind === 'tx') {
      var scanFile = t.files[0];
      var scanSession = ctx.sheetState;
      dlg.syncTxDraftInputs();
      scanSession.scanOpen = true;
      scanSession.scanBusy = true;
      scanSession.scanError = '';
      scanSession.scanParsed = null;
      scanSession.scanStatus = 'Loading screenshot…';
      scanSession.scanProgress = 8;
      dlg.drawTxSheet();

      S.RECEIPT.scanScreenshotFile(scanFile, ctx.state, function (statusText, pct) {
        if (ctx.sheetState !== scanSession) return;
        scanSession.scanStatus = statusText;
        scanSession.scanProgress = pct;
        dlg.drawTxSheet();
      }).then(function (res) {
        if (ctx.sheetState !== scanSession) return;
        scanSession.scanBusy = false;
        scanSession.scanImgUrl = res.dataUrl || '';
        scanSession.scanText = res.text || '';
        if (res.parsed) {
          scanSession.scanParsed = res.parsed;
          scanSession.scanError = '';
          scanSession.a = String(res.parsed.a);
          scanSession.t = res.parsed.t;
          scanSession.ac = res.parsed.ac;
          scanSession.c = res.parsed.c;
          if (res.parsed.n) scanSession.n = res.parsed.n;
          if (res.parsed.d) scanSession.d = res.parsed.d;
          if (res.parsed.tm) scanSession.tm = res.parsed.tm;
          dlg.drawTxSheet();
          showToast('Filled from ' + (res.parsed.app || 'screenshot'));
        } else {
          scanSession.scanParsed = null;
          scanSession.scanError = 'Text was read, but no payment amount was detected. Check or edit the scanned text below.';
          dlg.drawTxSheet();
        }
      }).catch(function (err) {
        if (ctx.sheetState !== scanSession) return;
        scanSession.scanBusy = false;
        scanSession.scanError = (err && err.message) || 'Could not scan that screenshot.';
        dlg.drawTxSheet();
      });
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
    if (e.key === C.THEME_KEY || e.key === C.PALETTE_KEY) {
      applyTheme(localStorage.getItem(C.THEME_KEY) || 'system', localStorage.getItem(C.PALETTE_KEY) || 'emerald');
    } else if (e.key === C.STORAGE_KEY) {
      ctx.state = loadState();
      applyTheme(ctx.state.set.theme, ctx.state.set.palette);
      render();
    }
  });

  function startVoiceSession() {
    if (!ctx.sheetState || ctx.sheetState.kind !== 'tx' || !S.VOICE) return;
    var vSession = ctx.sheetState;
    if (vSession.voiceListening && ctx.voiceRec) {
      try { ctx.voiceRec.stop(); } catch (e) {}
      vSession.voiceListening = false;
      dlg.drawTxSheet();
      return;
    }
    dlg.syncTxDraftInputs();
    vSession.voiceError = '';
    vSession.voiceParsed = null;
    vSession.voiceText = '';
    vSession.voiceListening = true;
    dlg.drawTxSheet();

    var state = ctx.state;
    var rec = S.VOICE.startListening({
      lang: state.set.locale || (state.set.currency === '$' ? 'en-US' : state.set.currency === '€' ? 'en-IE' : 'en-IN'),
      onInterim: function (txt) {
        if (ctx.sheetState !== vSession) return;
        vSession.voiceText = txt;
        var inp = $('#voice-text');
        if (inp) inp.value = txt;
      },
      onResult: function (finalTxt) {
        ctx.voiceRec = null;
        if (ctx.sheetState !== vSession) return;
        vSession.voiceListening = false;
        vSession.voiceText = finalTxt;
        var parsedRes = S.VOICE.parseVoiceText(finalTxt, ctx.state);
        if (parsedRes) {
          vSession.voiceParsed = parsedRes;
          vSession.voiceError = '';
          vSession.a = String(parsedRes.a);
          vSession.t = parsedRes.t;
          vSession.ac = parsedRes.ac;
          if (parsedRes.t === 't' && parsedRes.to) vSession.to = parsedRes.to;
          if (parsedRes.t !== 't') vSession.c = parsedRes.c;
          if (parsedRes.n) vSession.n = parsedRes.n;
          if (parsedRes.d) vSession.d = parsedRes.d;
          if (parsedRes.tm) vSession.tm = parsedRes.tm;
          dlg.drawTxSheet();
          showToast('Filled from voice');
        } else {
          vSession.voiceParsed = null;
          vSession.voiceError = 'Heard "' + finalTxt + '", but no amount was detected. Edit below and tap Fill.';
          dlg.drawTxSheet();
        }
      },
      onError: function (msg) {
        ctx.voiceRec = null;
        if (ctx.sheetState !== vSession) return;
        vSession.voiceListening = false;
        vSession.voiceError = msg;
        dlg.drawTxSheet();
      },
      onEnd: function () {
        ctx.voiceRec = null;
        if (ctx.sheetState !== vSession) return;
        vSession.voiceListening = false;
        dlg.drawTxSheet();
      }
    });
    ctx.voiceRec = rec;
  }

  $('#fab').addEventListener('click', function () {
    dlg.openTxSheet(null);
  });

  if ($('#voice-fab')) {
    $('#voice-fab').addEventListener('click', function () {
      dlg.openTxSheet(null, { voiceOpen: true });
      if (S.VOICE && S.VOICE.isSupported()) startVoiceSession();
    });
  }

  // Boot (start clean; sample data is available inside Settings)
  setupDialogFallbacks();
  ST.materializeRecurring(ctx.state);
  ctx.state.seeded = true;
  applyTheme(ctx.state.set.theme, ctx.state.set.palette);
  saveState();
  var bootBub = VH.buildBubContext(ctx.state, ctx.ui);
  ctx.ui.bubAwake = true;
  ctx.ui.bubWaving = true;
  ctx.ui.bubGreeting = bootBub.shortGreeting;
  render();
  scheduleBubRest(5000);

  var hasProfile = Boolean(ctx.state.set.registered || String(ctx.state.set.userName || '').trim());
  if (ctx.state.set.pinHash && ctx.state.set.lockOnOpen && !ctx.isUnlocked) {
    dlg.openPinPrompt('unlock');
  } else if (!hasProfile && !ctx.state.set.welcomeDismissed && !ctx.state.tx.length) {
    dlg.openTourSheet();
  }

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0 && !globalScope.Capacitor) {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }
})(typeof window !== 'undefined' ? window : globalThis);
