import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function makeElement(id, tag = 'div') {
  return {
    id,
    tagName: tag.toUpperCase(),
    innerHTML: '',
    value: '',
    checked: false,
    hidden: false,
    open: false,
    returnValue: '',
    style: {},
    dataset: {},
    attributes: {},
    listeners: {},
    showModal() { this.open = true; },
    close() { this.open = false; if (this.listeners.close) this.listeners.close.forEach((fn) => fn()); },
    addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k] ?? null; },
    getBoundingClientRect() { return { left: 0, top: 0, right: 390, bottom: 844 }; },
    focus() {}
  };
}

function bootApp(initialStorage = {}) {
  const elements = new Map([
    ['#app', makeElement('app', 'main')],
    ['#nav', makeElement('nav', 'nav')],
    ['#fab', makeElement('fab', 'button')],
    ['#voice-fab', makeElement('voice-fab', 'button')],
    ['#sheet-dialog', makeElement('sheet-dialog', 'dialog')],
    ['#shin', makeElement('shin', 'div')],
    ['#confirm-dialog', makeElement('confirm-dialog', 'dialog')],
    ['#confirm-body', makeElement('confirm-body', 'div')],
    ['#pin-dialog', makeElement('pin-dialog', 'dialog')],
    ['#pin-body', makeElement('pin-body', 'div')],
    ['#toast', makeElement('toast', 'div')],
    ['#pot-overlay', makeElement('pot-overlay', 'div')],
    ['meta[name="color-scheme"]', { content: 'light dark' }],
    ['meta[name="theme-color"]', { content: '#176654' }]
  ]);

  const dynamicInputs = {
    '#scan-text': makeElement('scan-text', 'textarea'),
    '#voice-text': makeElement('voice-text', 'input'),
    '#merchant-guess': makeElement('merchant-guess', 'div'),
    '#pf-name': makeElement('pf-name', 'input'),
    '#pf-modal-name': makeElement('pf-modal-name', 'input'),
    '#pf-onboard-name': makeElement('pf-onboard-name', 'input'),
    '#amt': makeElement('amt', 'input'),
    '#amt-eval': makeElement('amt-eval', 'span'),
    '#nt': makeElement('nt', 'input'),
    '#dt': makeElement('dt', 'input'),
    '#tm': makeElement('tm', 'input'),
    '#rec-freq': makeElement('rec-freq', 'select'),
    '#sp-amt': makeElement('sp-amt', 'input'),
    '#sp-cat': makeElement('sp-cat', 'select'),
    '#sp-note': makeElement('sp-note', 'input'),
    '#acc-name': makeElement('acc-name', 'input'),
    '#acc-open': makeElement('acc-open', 'input'),
    '#acc-limit': makeElement('acc-limit', 'input'),
    '#acc-bill': makeElement('acc-bill', 'input'),
    '#acc-due': makeElement('acc-due', 'input'),
    '#gl-emoji': makeElement('gl-emoji', 'input'),
    '#gl-name': makeElement('gl-name', 'input'),
    '#gl-target': makeElement('gl-target', 'input'),
    '#gl-acc': makeElement('gl-acc', 'select'),
    '#gl-saved': makeElement('gl-saved', 'input'),
    '#gl-add-amt': makeElement('gl-add-amt', 'input'),
    '#bud': makeElement('bud', 'input'),
    '#ce': makeElement('ce', 'input'),
    '#cn': makeElement('cn', 'input'),
    '#cc': makeElement('cc', 'input'),
    '#csv-text': makeElement('csv-text', 'textarea'),
    '#csv-preview': makeElement('csv-preview', 'div'),
    '#she': makeElement('she', 'div'),
    '#bk': makeElement('bk', 'textarea'),
    '#bke': makeElement('bke', 'div'),
    '#cr-start': makeElement('cr-start', 'input'),
    '#cr-end': makeElement('cr-end', 'input'),
    '#qs': makeElement('qs', 'input'),
    '#bub-q': makeElement('bub-q', 'input'),
    '#cat-q': makeElement('cat-q', 'input'),
    '#cat-dropdown-grid': makeElement('cat-dropdown-grid', 'div'),
    '#tx-list': makeElement('tx-list', 'div'),
    '#confirm-cancel': makeElement('confirm-cancel', 'button'),
    '#confirm-ok': makeElement('confirm-ok', 'button')
  };

  const docListeners = {};
  const winListeners = {};
  const lsStore = new Map(Object.entries(initialStorage));
  const ssStore = new Map();

  const document = {
    documentElement: { dataset: {} },
    body: { appendChild() {}, removeChild() {} },
    querySelector(sel) {
      return elements.get(sel) || dynamicInputs[sel] || null;
    },
    querySelectorAll() { return []; },
    addEventListener(ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); },
    createElement(tag) { return makeElement('', tag); }
  };

  function FakeHTMLDialogElement() {}
  FakeHTMLDialogElement.prototype = { closedBy: 'any' };

  const windowObj = {
    location: { protocol: 'http:' },
    addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); },
    HTMLDialogElement: FakeHTMLDialogElement,
    localStorage: {
      getItem(k) { return lsStore.has(k) ? lsStore.get(k) : null; },
      setItem(k, v) { lsStore.set(k, String(v)); },
      removeItem(k) { lsStore.delete(k); }
    },
    sessionStorage: {
      getItem(k) { return ssStore.has(k) ? ssStore.get(k) : null; },
      setItem(k, v) { ssStore.set(k, String(v)); },
      removeItem(k) { ssStore.delete(k); }
    },
    setTimeout,
    clearTimeout,
    document,
    navigator: {}
  };
  windowObj.globalThis = windowObj;
  windowObj.window = windowObj;

  const ctx = {
    ...windowObj,
    Date, Math, JSON, Number, String, Array, Object, Boolean, RegExp, Error, Promise, Uint8Array,
    parseInt, parseFloat, isFinite, isNaN, console
  };

  const scripts = [
    'www/js/constants.js',
    'www/js/icons.js',
    'www/js/graphics.js',
    'www/js/dates.js',
    'www/js/store.js',
    'www/js/csv.js',
    'www/js/receipt.js',
    'www/js/voice.js',
    'www/js/charts.js',
    'www/js/views/home.js',
    'www/js/views/calendar.js',
    'www/js/views/insights.js',
    'www/js/views/accounts.js',
    'www/js/views/more.js',
    'www/js/dialogs.js',
    'www/js/main.js'
  ];

  for (const rel of scripts) {
    vm.runInNewContext(fs.readFileSync(path.join(rootDir, rel), 'utf8'), ctx);
  }

  function clickAction(action, attrs = {}) {
    const target = {
      closest(sel) {
        if (sel !== '[data-action]') return null;
        return {
          getAttribute(k) {
            if (k === 'data-action') return action;
            return attrs[k] ?? null;
          }
        };
      }
    };
    docListeners.click.forEach((fn) => fn({ target }));
  }

  return { elements, dynamicInputs, docListeners, lsStore, document, clickAction };
}

test('Modular UI renders all tabs, collapsible category/account dropdowns, Theme Studio, goals, MyMoney import, and PIN', async () => {
  const ctx = bootApp();
  const app = ctx.elements.get('#app');
  const shin = ctx.elements.get('#shin');

  const potOverlay = ctx.elements.get('#pot-overlay');

  // Fresh launch starts clean (no demo transactions), opens welcome card, then creates profile
  assert.match(app.innerHTML, /Monitry/);
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /welcome-card/);
  assert.match(shin.innerHTML, /Get Started/);
  assert.equal(JSON.parse(ctx.lsStore.get('monitry')).tx.length, 0);
  assert.equal(JSON.parse(ctx.lsStore.get('monitry')).set.registered, false);
  assert.equal(JSON.parse(ctx.lsStore.get('monitry')).set.avatar, 'bub');
  ctx.clickAction('start-welcome');
  assert.match(shin.innerHTML, /Create your profile/);
  ctx.clickAction('pick-onboard-avatar', { 'data-val': 'bub' });
  ctx.dynamicInputs['#pf-onboard-name'].value = 'Saurabh';
  ctx.clickAction('save-onboard-profile');
  assert.equal(ctx.elements.get('#sheet-dialog').open, false);
  assert.equal(JSON.parse(ctx.lsStore.get('monitry')).set.registered, true);
  assert.equal(JSON.parse(ctx.lsStore.get('monitry')).set.userName, 'Saurabh');

  // Load sample data from Settings -> Data so Home/Calendar/Insights/Accounts have rich ledger data
  ctx.clickAction('nav', { 'data-tab': 'more' });
  ctx.clickAction('set-settings-sec', { 'data-val': 'data' });
  assert.equal(app.innerHTML.includes('storage-glimpse-box'), false);
  ctx.clickAction('toggle-storage-format');
  assert.match(app.innerHTML, /storage-glimpse-box/);
  assert.match(app.innerHTML, /storage-glimpse-pre/);
  ctx.clickAction('toggle-storage-format');
  assert.equal(app.innerHTML.includes('storage-glimpse-box'), false);
  ctx.clickAction('load-demo');
  ctx.clickAction('nav', { 'data-tab': 'home' });
  assert.match(app.innerHTML, /<span>Day<\/span>/);
  assert.match(app.innerHTML, /Monthly budget/);
  assert.match(app.innerHTML, /budget-strip/);
  assert.equal(app.innerHTML.includes('daily-update-card'), false);
  assert.equal(app.innerHTML.includes('Your money update'), false);
  assert.match(app.innerHTML, /bub-companion/);
  assert.match(app.innerHTML, /bub-svg/);
  assert.match(app.innerHTML, /bub-standing/);
  assert.match(app.innerHTML, /is-waving/);
  assert.match(app.innerHTML, /bub-wave-arm/);
  assert.match(app.innerHTML, /bub-greet-pill/);
  assert.match(app.innerHTML, /bub-time-dot/);
  assert.equal(app.innerHTML.includes('bub-status-dot'), false);
  assert.match(app.innerHTML, /data-action="open-bub"/);

  // Tapping BUB opens the assistant sheet awake with Home insights, tabs, and Ask BUB
  ctx.clickAction('open-bub');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /bub-stage/);
  assert.match(shin.innerHTML, /bub-standing/);
  assert.match(shin.innerHTML, /bub-wave-arm/);
  assert.match(shin.innerHTML, /bub-tabs/);
  assert.match(shin.innerHTML, /bub-ask-row/);
  assert.match(shin.innerHTML, /bub-say-box/);
  assert.match(shin.innerHTML, /Your money update/);
  assert.match(shin.innerHTML, /bub-stats-grid/);
  assert.match(shin.innerHTML, /1 \/ \d+/);
  ctx.clickAction('bub-next-msg');
  assert.match(shin.innerHTML, /2 \/ \d+/);
  ctx.clickAction('bub-tab', { 'data-val': 'budget' });
  assert.match(shin.innerHTML, /Safe to spend today/);
  ctx.clickAction('bub-tab', { 'data-val': 'bills' });
  assert.match(shin.innerHTML, /Upcoming bills/);
  assert.match(shin.innerHTML, /Savings goals/);
  ctx.clickAction('bub-tab', { 'data-val': 'tips' });
  assert.match(shin.innerHTML, /Logging streak/);
  ctx.clickAction('bub-quick-ask', { 'data-val': 'budget' });
  assert.match(shin.innerHTML, /bub-reply-box/);
  ctx.dynamicInputs['#bub-q'].value = 'sleep';
  ctx.clickAction('bub-ask');
  assert.match(shin.innerHTML, /bub-svg-sleep/);
  assert.match(shin.innerHTML, /bub-sleeping/);
  ctx.clickAction('bub-toggle-sleep');
  assert.equal(shin.innerHTML.includes('bub-svg-sleep'), false);
  assert.match(shin.innerHTML, /bub-standing/);
  ctx.clickAction('bub-toggle-sleep');
  assert.match(shin.innerHTML, /Going to sleep/);
  ctx.clickAction('bub-next-msg');
  assert.match(shin.innerHTML, /bub-standing/);
  assert.equal(shin.innerHTML.includes('Going to sleep'), false);
  ctx.clickAction('close-sheet');
  assert.match(app.innerHTML, /See ya!/);
  assert.match(app.innerHTML, /bub-standing/);
  assert.match(app.innerHTML, /pot-hero/);
  assert.match(app.innerHTML, /pot-svg/);
  assert.match(app.innerHTML, /pot-pile-coin/);
  assert.match(app.innerHTML, /pot-coin-ambient-in/);
  assert.match(app.innerHTML, /pot-coin-ambient-out/);
  assert.match(app.innerHTML, /Period net/);
  assert.equal(app.innerHTML.includes('Opening:'), false);
  assert.equal(app.innerHTML.includes('incl. opening'), false);
  assert.match(app.innerHTML, /pot-glance/);
  assert.equal(app.innerHTML.includes('pot-stats-panel'), false);
  assert.equal(ctx.elements.get('#voice-fab').style.display, 'grid');
  assert.equal(app.className, 'is-home');

  // Clicking the pot expands interactive stats (without account cards), clicking again collapses
  ctx.clickAction('toggle-pot-cards');
  assert.match(app.innerHTML, /pot-stats-panel/);
  assert.equal(app.innerHTML.includes('pot-glance'), false);
  assert.match(app.innerHTML, /pot-gauge-svg/);
  assert.match(app.innerHTML, /Deposited/);
  assert.match(app.innerHTML, /Withdrawn/);
  assert.match(app.innerHTML, /Net flow/);
  assert.match(app.innerHTML, /Daily avg/);
  assert.match(app.innerHTML, /cashflow-bar/);
  assert.match(app.innerHTML, /pot-deposit/);
  assert.match(app.innerHTML, /pot-withdraw/);
  assert.equal(app.innerHTML.includes('pot-acc-strip'), false);
  ctx.clickAction('toggle-pot-cards');
  assert.equal(app.innerHTML.includes('pot-stats-panel'), false);

  // Search icon sits inline on the right of Transactions and toggles search bar below it
  assert.equal(app.innerHTML.includes('id="qs"'), false);
  assert.match(app.innerHTML, /class="tx-filter-pills"[\s\S]*data-action="toggle-search"/);
  const topbarHtml = (app.innerHTML.match(/<div class="topbar">[\s\S]*?<\/div><div class="nav-strip-wrap">/) || [''])[0];
  assert.equal(topbarHtml.includes('toggle-search'), false);
  ctx.clickAction('toggle-search');
  assert.equal(app.innerHTML.includes('id="qs"'), true);
  ctx.clickAction('toggle-search');
  assert.equal(app.innerHTML.includes('id="qs"'), false);

  // Merged period dropdown toggles cleanly
  assert.equal(app.innerHTML.includes('id="period-menu-panel"'), false);
  ctx.clickAction('toggle-period-menu');
  assert.equal(app.innerHTML.includes('id="period-menu-panel"'), true);
  ctx.clickAction('set-mode', { 'data-mode': 'm' });
  assert.equal(app.innerHTML.includes('id="period-menu-panel"'), false);
  ctx.clickAction('move-period', { 'data-dir': '-1' });
  assert.match(app.innerHTML, /slide-prev/);
  ctx.clickAction('open-period-picker');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /Jump to month &amp; year/);
  ctx.clickAction('pick-today-close');
  assert.equal(ctx.elements.get('#sheet-dialog').open, false);

  // No calendar strip on Home + day headers omit daily spend/income totals + compact filter pills
  assert.equal(app.innerHTML.includes('mini-heat'), false);
  assert.equal(app.innerHTML.includes('Full Calendar'), false);
  const dayHeads = app.innerHTML.match(/<div class="day-head">.*?<\/div>/g) || [];
  assert.ok(dayHeads.length > 0);
  for (const dh of dayHeads) {
    assert.equal(dh.includes('class="sp"'), false);
    assert.equal(dh.includes('class="in"'), false);
  }
  assert.equal(app.innerHTML.includes('id="tx-filter-panel"'), false);
  ctx.clickAction('toggle-tx-type-menu');
  assert.equal(app.innerHTML.includes('id="tx-filter-panel"'), true);
  ctx.clickAction('set-ftype', { 'data-val': 'e' });
  assert.equal(app.innerHTML.includes('id="tx-filter-panel"'), false);
  ctx.clickAction('set-ftype', { 'data-val': '' });

  // Home top-right has borderless Profile and Settings (3 vertical lines); search moved inline with Transactions
  assert.match(app.innerHTML, /data-action="toggle-search"/);
  assert.match(app.innerHTML, /data-action="open-profile"/);
  assert.match(app.innerHTML, /topbar-ghost-btn/);
  assert.match(app.innerHTML, /data-action="nav" data-tab="more"/);
  assert.match(app.innerHTML, /M5 2\.5v11\.9/);
  assert.equal(app.innerHTML.includes('home-overflow-menu'), false);

  // Profile modal: compact emerald hero, 3 KPIs, Currency, Show Balances toggle (no Palette/Storage), balanced bottom actions
  ctx.clickAction('open-profile');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /profile-hero/);
  assert.match(shin.innerHTML, /profile-kpi-row/);
  assert.match(shin.innerHTML, /profile-currency-row/);
  assert.match(shin.innerHTML, /Show Balances/);
  assert.match(shin.innerHTML, /role="switch"/);
  assert.equal(shin.innerHTML.includes('>Palette<'), false);
  assert.equal(shin.innerHTML.includes('>Storage<'), false);
  assert.equal(shin.innerHTML.includes('On-device only'), false);
  assert.match(shin.innerHTML, /Go to Settings/);
  assert.match(shin.innerHTML, /open-settings-from-profile/);
  assert.match(shin.innerHTML, /View Welcome Card/);
  assert.match(shin.innerHTML, /toggle-profile-edit/);
  assert.equal(shin.innerHTML.includes('profile-quick-sec'), false);
  assert.equal(shin.innerHTML.includes('profile-theme-mode'), false);
  assert.equal(shin.innerHTML.includes('id="pf-modal-name"'), false);
  assert.equal(shin.innerHTML.includes('id="pf-modal-title"'), false);
  // Show Balances toggle persists and masks balances app-wide
  assert.match(shin.innerHTML, /aria-checked="true"/);
  ctx.clickAction('toggle-privacy');
  assert.match(shin.innerHTML, /aria-checked="false"/);
  assert.match(shin.innerHTML, /Masked as ••••••/);
  assert.equal(JSON.parse(ctx.lsStore.get('monitry')).set.hideBalances, true);
  assert.match(app.innerHTML, /••••••/);
  ctx.clickAction('toggle-privacy');
  assert.match(shin.innerHTML, /aria-checked="true"/);
  assert.equal(JSON.parse(ctx.lsStore.get('monitry')).set.hideBalances, false);
  ctx.clickAction('toggle-profile-edit');
  assert.match(shin.innerHTML, /id="pf-modal-name"/);
  assert.equal(shin.innerHTML.includes('id="pf-modal-title"'), false);
  assert.match(shin.innerHTML, /40 styles/);
  ctx.clickAction('pick-profile-avatar', { 'data-val': 'fox' });
  ctx.dynamicInputs['#pf-modal-name'].value = 'Saurabh';
  ctx.clickAction('save-profile-modal');
  assert.equal(shin.innerHTML.includes('id="pf-modal-name"'), false);
  assert.match(shin.innerHTML, /Saurabh/);
  assert.match(shin.innerHTML, /#ea580c/);
  ctx.clickAction('close-sheet');

  // Open FAB -> category & account lists are collapsed inside dropdowns until clicked open
  ctx.elements.get('#fab').listeners.click.forEach((fn) => fn());
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /inputmode="none"/);
  assert.match(shin.innerHTML, /readonly/);
  assert.equal(shin.innerHTML.includes('id="calc-pad"'), false);
  ctx.clickAction('open-calc');
  assert.match(shin.innerHTML, /id="calc-pad"/);
  ctx.dynamicInputs['#amt'].value = '';
  for (const key of ['1', '2', '0', '+', '4', '5']) {
    ctx.clickAction('calc-key', { 'data-key': key });
  }
  assert.equal(ctx.dynamicInputs['#amt'].value, '120+45');
  assert.match(ctx.dynamicInputs['#amt-eval'].textContent, /165/);
  ctx.clickAction('calc-key', { 'data-key': 'add:100' });
  assert.equal(ctx.dynamicInputs['#amt'].value, '265');
  ctx.clickAction('calc-key', { 'data-key': 'done' });
  assert.equal(shin.innerHTML.includes('id="calc-pad"'), false);
  ctx.dynamicInputs['#amt'].value = '';
  assert.equal(shin.innerHTML.includes('id="cat-dropdown-panel"'), false);
  assert.equal(shin.innerHTML.includes('Subscriptions'), false);
  assert.match(shin.innerHTML, /toggle-cat-menu/);

  // Click category dropdown -> reveals categories and filters via #cat-q
  ctx.clickAction('toggle-cat-menu');
  assert.equal(shin.innerHTML.includes('id="cat-dropdown-panel"'), true);
  assert.match(shin.innerHTML, /Groceries/);
  assert.match(shin.innerHTML, /Subscriptions/);
  ctx.docListeners.input.forEach((fn) => fn({ target: { id: 'cat-q', value: 'groc' } }));
  assert.match(ctx.dynamicInputs['#cat-dropdown-grid'].innerHTML, /Groceries/);
  assert.equal(ctx.dynamicInputs['#cat-dropdown-grid'].innerHTML.includes('Subscriptions'), false);

  // Pick category -> closes dropdown panel and updates trigger label
  ctx.clickAction('tx-cat', { 'data-val': 'Groceries' });
  assert.equal(shin.innerHTML.includes('id="cat-dropdown-panel"'), false);
  assert.match(shin.innerHTML, /Groceries/);

  // Click account dropdown -> reveals accounts and selects one
  ctx.clickAction('toggle-acc-menu');
  assert.match(shin.innerHTML, /data-action="tx-acc"/);
  ctx.clickAction('tx-acc', { 'data-field': 'ac', 'data-val': 'a1' });
  assert.equal(shin.innerHTML.includes('data-action="tx-acc"'), false);

  // Payment screenshot scanner (replaces SMS fill)
  assert.equal(shin.innerHTML.includes('Paste SMS'), false);
  assert.equal(shin.innerHTML.includes('toggle-sms'), false);
  ctx.clickAction('toggle-scan');
  assert.match(shin.innerHTML, /id="scan-panel"/);
  assert.match(shin.innerHTML, /id="scan-file"/);
  ctx.dynamicInputs['#scan-text'].value = 'G Pay\nPayment Successful\n₹1,500\nPaid to\nRahul Sharma\n21 Nov 2026, 10:30 AM\nPayment Method\nBank of Baroda - XXXX 1234';
  ctx.clickAction('parse-receipt-text');
  assert.match(shin.innerHTML, /scan-summary/);
  assert.match(shin.innerHTML, /G Pay/);
  assert.match(shin.innerHTML, /1500/);
  assert.match(shin.innerHTML, /Rahul Sharma/);
  ctx.clickAction('apply-receipt');
  assert.equal(shin.innerHTML.includes('id="scan-panel"'), false);

  // Voice entry flow via small floating #voice-fab icon on Home
  assert.equal(ctx.elements.get('#voice-fab').style.display, 'grid');
  ctx.elements.get('#voice-fab').listeners.click.forEach((fn) => fn());
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /id="voice-panel"/);
  assert.match(shin.innerHTML, /voice-mic-btn/);
  ctx.dynamicInputs['#voice-text'].value = 'I transferred 500 from Current account to Rahul for food';
  ctx.clickAction('parse-voice-text');
  assert.match(shin.innerHTML, /Rahul · food/);
  assert.match(shin.innerHTML, /Food/);
  ctx.dynamicInputs['#voice-text'].value = 'paid 250 from cash note office lunch';
  ctx.clickAction('parse-voice-text');
  assert.match(shin.innerHTML, /office lunch/);
  ctx.clickAction('apply-voice');
  assert.equal(shin.innerHTML.includes('id="voice-panel"'), false);
  ctx.clickAction('close-sheet');

  // Open FAB -> split bill transaction
  ctx.elements.get('#fab').listeners.click.forEach((fn) => fn());
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  ctx.clickAction('toggle-split');
  ctx.dynamicInputs['#amt'].value = '500';
  ctx.dynamicInputs['#nt'].value = 'Supermarket';
  ctx.dynamicInputs['#dt'].value = '2026-12-16';
  ctx.dynamicInputs['#tm'].value = '11:30';
  ctx.dynamicInputs['#rec-freq'].value = '';
  ctx.dynamicInputs['#sp-amt'].value = '150';
  ctx.dynamicInputs['#sp-cat'].value = 'Shopping';
  ctx.dynamicInputs['#sp-note'].value = 'Detergent';
  ctx.clickAction('save-tx');
  assert.equal(ctx.elements.get('#sheet-dialog').open, false);
  assert.match(app.innerHTML, /pot-anim-out/);
  assert.equal(potOverlay.hidden, false);
  assert.match(potOverlay.innerHTML, /Taken from your pot/);
  assert.match(potOverlay.innerHTML, /pot-anim-out/);
  assert.match(potOverlay.innerHTML, /pot-bub-out/);
  ctx.clickAction('dismiss-pot-overlay');
  assert.equal(potOverlay.hidden, true);
  assert.match(app.innerHTML, /Supermarket/);
  assert.match(app.innerHTML, /Detergent/);

  // Deposit via pot quick action triggers deposit burst animation + full-screen pot overlay
  ctx.clickAction('pot-deposit');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  ctx.dynamicInputs['#amt'].value = '1200';
  ctx.dynamicInputs['#nt'].value = 'Bonus';
  ctx.dynamicInputs['#dt'].value = '2026-12-16';
  ctx.dynamicInputs['#tm'].value = '12:00';
  ctx.clickAction('save-tx');
  assert.match(app.innerHTML, /pot-anim-in/);
  assert.match(app.innerHTML, /tx-new/);
  assert.match(app.innerHTML, /data-count-amt/);
  assert.equal(potOverlay.hidden, false);
  assert.match(potOverlay.innerHTML, /Added to your pot/);
  assert.match(potOverlay.innerHTML, /pot-anim-in/);
  assert.match(potOverlay.innerHTML, /pot-bub-in/);
  assert.match(potOverlay.innerHTML, /pot-hand-coin-in/);
  ctx.clickAction('dismiss-pot-overlay');
  assert.match(app.innerHTML, /Bonus/);

  // Search operator >400
  ctx.docListeners.input.forEach((fn) => fn({ target: { id: 'qs', value: '>10000' } }));
  assert.match(ctx.dynamicInputs['#tx-list'].innerHTML, /Salary|House rent/);

  // Calendar tab uses intensity-gradient income/expense & mixed color cells
  ctx.clickAction('nav', { 'data-tab': 'cal' });
  assert.equal(ctx.elements.get('#voice-fab').style.display, 'none');
  assert.equal(app.className, '');
  assert.equal(app.innerHTML.includes('cal-spike-svg'), false);
  assert.match(app.innerHTML, /linear-gradient\((155|135)deg/);
  assert.match(app.innerHTML, /--cal-sp|--cal-in/);
  assert.match(app.innerHTML, /dom-sp/);
  assert.match(app.innerHTML, /dom-mix|dom-in/);
  assert.match(app.innerHTML, /cal-vals/);
  assert.match(app.innerHTML, /bub-companion/);
  assert.match(app.innerHTML, /data-action="nav" data-tab="more"/);
  ctx.clickAction('select-cal-day', { 'data-date': '2026-12-10' });
  assert.match(app.innerHTML, /2026-12-10/);

  // Insights tab defaults to Month even when Home is Day
  ctx.clickAction('nav', { 'data-tab': 'home' });
  ctx.clickAction('set-mode', { 'data-mode': 'd' });
  assert.match(app.innerHTML, /<span>Day<\/span>/);
  ctx.clickAction('nav', { 'data-tab': 'ins' });
  assert.match(app.innerHTML, /<span>Month<\/span>/);
  assert.match(app.innerHTML, /bub-companion/);
  assert.match(app.innerHTML, /data-action="nav" data-tab="more"/);
  assert.match(app.innerHTML, /Frequent items &amp; merchants/);
  ctx.clickAction('chart-hit', { 'data-chart': 'cashflow', 'data-idx': '0' });
  assert.match(app.innerHTML, /chart-tip/);
  ctx.clickAction('nav', { 'data-tab': 'home' });
  assert.match(app.innerHTML, /<span>Day<\/span>/);

  // Accounts bank storage vault, visual card graphics, privacy eye toggle, alerts, and savings goals
  ctx.clickAction('nav', { 'data-tab': 'acc' });
  assert.match(app.innerHTML, /<h1>Accounts<\/h1>/);
  assert.equal(app.innerHTML.includes('Welcome to '), false);
  assert.equal(app.innerHTML.includes('Good morning</h1>'), false);
  assert.equal(app.innerHTML.includes('Good afternoon</h1>'), false);
  assert.equal(app.innerHTML.includes('Good evening</h1>'), false);
  assert.match(app.innerHTML, /Bank storage/);
  assert.match(app.innerHTML, /bub-companion/);
  assert.match(app.innerHTML, /data-action="nav" data-tab="more"/);
  assert.match(app.innerHTML, /Your balance/);
  assert.match(app.innerHTML, /vault-hero/);
  assert.match(app.innerHTML, /vault-svg/);
  ctx.clickAction('toggle-vault-peek');
  assert.match(app.innerHTML, /vault-breakdown/);
  assert.match(app.innerHTML, /card-carousel/);
  assert.match(app.innerHTML, /bank-card primary/);
  assert.match(app.innerHTML, /bank-card-art/);
  assert.match(app.innerHTML, /bank-cur-seal/);
  assert.match(app.innerHTML, /bank-chip/);
  assert.match(app.innerHTML, /bank-serial/);
  assert.match(app.innerHTML, /type-cash/);
  assert.match(app.innerHTML, /type-bank/);
  assert.match(app.innerHTML, /type-credit/);
  assert.match(app.innerHTML, /cur-inr/);
  assert.match(app.innerHTML, /INR ₹/);
  assert.match(app.innerHTML, /Add money/);
  assert.match(app.innerHTML, /Savings goals/);
  assert.match(app.innerHTML, /Emergency fund/);
  assert.equal(app.innerHTML.includes('bank-brand'), false);
  assert.equal(app.innerHTML.includes('<h2>Transactions</h2>'), false);
  assert.match(app.innerHTML, /bank-card-clickable/);

  // Clicking an account card opens card on top, card info, and all account transactions
  const accMatch = app.innerHTML.match(/data-action="view-acc" data-id="([^"]+)"/);
  assert.ok(accMatch, 'Expected clickable account card with view-acc action');
  ctx.clickAction('view-acc', { 'data-id': accMatch[1] });
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /bank-card-detail-wrap/);
  assert.match(shin.innerHTML, /acc-info-card/);
  assert.match(shin.innerHTML, /All transactions/);
  ctx.clickAction('close-sheet');

  // Privacy eye mask hides and reveals balances
  ctx.clickAction('toggle-privacy');
  assert.match(app.innerHTML, /••••••/);
  ctx.clickAction('toggle-privacy');
  assert.ok(!app.innerHTML.includes('••••••'));

  // Alerts bell sheet & Welcome tour card
  ctx.clickAction('open-alerts');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /Alerts &amp; reminders/);
  ctx.clickAction('close-sheet');

  ctx.clickAction('open-tour');
  assert.match(shin.innerHTML, /is always nearby/);
  assert.match(shin.innerHTML, /Tricks: 0/);
  ctx.clickAction('welcome-jump');
  assert.match(shin.innerHTML, /Tricks: 1/);
  assert.match(shin.innerHTML, /jumpA/);
  for (const ch of ['accounts', 'cards', 'budgets', 'insights']) {
    ctx.clickAction('welcome-chip', { 'data-val': ch });
  }
  assert.match(shin.innerHTML, /Tricks: 5/);
  assert.match(shin.innerHTML, /is ready to roll/);
  assert.match(shin.innerHTML, /Let&#39;s roll!|Let's roll!/);
  assert.match(shin.innerHTML, /welcome-fall/);
  assert.match(shin.innerHTML, /cheer/);
  ctx.clickAction('start-welcome');
  assert.equal(ctx.elements.get('#sheet-dialog').open, false);
  assert.equal(shin.innerHTML.includes('Create your profile'), false);

  // Settings Hub -> separate sub-pages (Profile edit, Currency, Notifications, Categories, Themes, Data, Security)
  ctx.clickAction('nav', { 'data-tab': 'more' });
  assert.match(app.innerHTML, /<h1>Settings<\/h1>/);
  assert.match(app.innerHTML, /bub-companion/);
  assert.match(app.innerHTML, /settings-menu-group/);
  assert.equal(app.innerHTML.includes('id="bud"'), false);

  // Edit profile inside Settings -> Profile (40 avatars including animals, BUB, and emblems)
  ctx.clickAction('set-settings-sec', { 'data-val': 'profile' });
  assert.match(app.innerHTML, /avatar-picker-grid/);
  assert.match(app.innerHTML, /40 styles/);
  assert.match(app.innerHTML, /data-val="bub"/);
  assert.match(app.innerHTML, /data-val="panda"/);
  assert.match(app.innerHTML, /data-val="rocket"/);
  ctx.clickAction('pick-avatar', { 'data-val': 'bub' });
  ctx.dynamicInputs['#pf-name'].value = 'Saurabh';
  ctx.clickAction('save-profile');
  ctx.clickAction('open-profile');
  assert.match(shin.innerHTML, /Saurabh/);
  assert.match(shin.innerHTML, /#6ee7e7/);
  ctx.clickAction('close-sheet');

  // 3 Currencies inside Settings -> Currency & Calendar
  ctx.clickAction('set-settings-sec', { 'data-val': 'prefs' });
  assert.match(app.innerHTML, /Rupee \(INR\)/);
  assert.match(app.innerHTML, /Dollar \(USD\)/);
  assert.match(app.innerHTML, /Euro \(EUR\)/);
  assert.equal(app.innerHTML.includes('GBP'), false);
  assert.equal(app.innerHTML.includes('JPY'), false);

  // Switch currency to USD and verify account cards reflect USD look & $ seal
  ctx.docListeners.change.forEach((fn) => fn({ target: { id: 'cur-sel', value: '$' } }));
  ctx.clickAction('nav', { 'data-tab': 'acc' });
  assert.match(app.innerHTML, /cur-usd/);
  assert.match(app.innerHTML, /USD \$/);
  ctx.clickAction('nav', { 'data-tab': 'more' });
  ctx.clickAction('set-settings-sec', { 'data-val': 'prefs' });
  ctx.docListeners.change.forEach((fn) => fn({ target: { id: 'cur-sel', value: '₹' } }));

  // Notifications sub-page
  ctx.clickAction('set-settings-sec', { 'data-val': 'notifs' });
  assert.match(app.innerHTML, /set-notif-bill/);
  assert.equal(app.innerHTML.includes('open-import'), false);

  // Categories sub-page
  ctx.clickAction('set-settings-sec', { 'data-val': 'cats' });
  assert.equal(app.innerHTML.includes('icon-picker-grid'), false);
  ctx.clickAction('toggle-more-icons');
  assert.match(app.innerHTML, /icon-picker-grid/);
  assert.match(app.innerHTML, /38 available/);
  ctx.clickAction('pick-cat-icon', { 'data-icon': 'coffee' });
  assert.equal(app.innerHTML.includes('icon-picker-grid'), false);
  ctx.dynamicInputs['#ce'].value = 'coffee';
  ctx.dynamicInputs['#cn'].value = 'Tea Time';
  ctx.dynamicInputs['#cc'].value = '#d97706';
  ctx.clickAction('add-cat', { 'data-kind': 'e' });
  assert.match(app.innerHTML, /Tea Time/);

  // Themes sub-page -> Theme Studio
  ctx.clickAction('set-settings-sec', { 'data-val': 'themes' });
  ctx.clickAction('open-themes');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /Midnight cyan/);
  assert.match(shin.innerHTML, /Ink and amber/);
  assert.match(shin.innerHTML, /Paper and indigo/);
  assert.match(shin.innerHTML, /Slate and lime/);
  assert.match(shin.innerHTML, /Mono and coral/);
  assert.match(shin.innerHTML, /Navy and sky/);
  assert.match(shin.innerHTML, /Material sage/);
  assert.match(shin.innerHTML, /Terracotta clay/);
  assert.match(shin.innerHTML, /Neobank lime/);
  ctx.clickAction('use-palette', { 'data-val': 'neobank-lime' });
  assert.equal(ctx.document.documentElement.dataset.palette, 'neobank-lime');
  ctx.clickAction('studio-mode', { 'data-val': 'dark' });
  assert.equal(ctx.elements.get('meta[name="color-scheme"]').content, 'dark');
  ctx.clickAction('close-sheet');

  // MyMoney CSV import flow from Settings -> Data
  ctx.clickAction('set-settings-sec', { 'data-val': 'data' });
  ctx.clickAction('open-import');
  ctx.dynamicInputs['#csv-text'].value = '"TIME","TYPE","AMOUNT","CATEGORY","ACCOUNT","NOTES "\n"Jan 30, 2026 3:19 PM","(-) Expense","194.00","Food","SBI","Masala dosa"';
  ctx.clickAction('preview-csv');
  assert.match(ctx.dynamicInputs['#csv-preview'].innerHTML, /Detected MyMoney CSV/);
  ctx.clickAction('set-imp-mode', { 'data-val': 'replace' });
  ctx.clickAction('confirm-import');
  assert.match(app.innerHTML, /Masala dosa/);

  // Setup 4-digit PIN from Settings -> Security
  ctx.clickAction('nav', { 'data-tab': 'more' });
  ctx.clickAction('set-settings-sec', { 'data-val': 'security' });
  ctx.clickAction('setup-pin');
  for (const d of ['4', '3', '2', '1', '4', '3', '2', '1']) {
    ctx.clickAction('pin-key', { 'data-mode': 'setup', 'data-key': d });
  }
  await new Promise((r) => setTimeout(r, 20));
  const saved = JSON.parse(ctx.lsStore.get('monitry'));
  assert.equal(saved.set.pinHash.length, 64);
  assert.equal(saved.set.palette, 'neobank-lime');
});

test('Legacy tallymint and spendly localStorage keys migrate seamlessly to monitry on boot', () => {
  const legacyPayload = JSON.stringify({
    seeded: true,
    tx: [{ id: 'leg1', t: 'e', a: 420, c: 'Food', n: 'Legacy Biryani', d: '2026-12-15', ac: 'a1' }],
    set: { appTitle: 'TallyMint', theme: 'dark', palette: 'midnight-cyan' }
  });
  const ctx = bootApp({
    tallymint: legacyPayload,
    'tallymint-theme': 'dark',
    'tallymint-palette': 'midnight-cyan'
  });
  assert.match(ctx.elements.get('#app').innerHTML, /Monitry/);
  assert.match(ctx.elements.get('#app').innerHTML, /Legacy Biryani/);
  const migrated = JSON.parse(ctx.lsStore.get('monitry'));
  assert.equal(migrated.tx.length, 1);
  assert.equal(ctx.lsStore.get('monitry-palette'), 'midnight-cyan');
  assert.equal(ctx.lsStore.get('monitry-theme'), 'dark');
});

test('Over-budget slim bar displays exact percentage >100% and due dates use short format', () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(Math.min(28, now.getDate())).padStart(2, '0');
  const todayYmd = `${y}-${m}-${d}`;
  const dueSoonDt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3);
  const dueDay = Math.min(28, dueSoonDt.getDate());
  const dueMonthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][dueSoonDt.getMonth()];

  const overBudgetPayload = JSON.stringify({
    seeded: true,
    budget: 42000,
    acc: [
      { id: 'a1', name: 'SBI', type: 'bank', open: 100000 },
      { id: 'c1', name: 'HDFC Card', type: 'credit', open: -5000, limit: 50000, billDay: 1, dueDay }
    ],
    tx: [
      { id: 'tx1', t: 'e', a: 48001, c: 'Bills', n: 'Rent & bills', d: todayYmd, ac: 'a1' }
    ]
  });
  const ctx = bootApp({ monitry: overBudgetPayload });
  const app = ctx.elements.get('#app');
  assert.match(app.innerHTML, /114%/);
  assert.match(app.innerHTML, /Over budget by/);
  ctx.clickAction('nav', { 'data-tab': 'acc' });
  assert.match(app.innerHTML, new RegExp(`Due \\d{1,2} ${dueMonthShort}`));
});

test('Welcome card skips boot when a profile already exists or balances preference persists across reloads', () => {
  const registeredCtx = bootApp({
    monitry: JSON.stringify({
      seeded: true,
      tx: [],
      set: { userName: 'Saurabh', registered: true, hideBalances: true }
    })
  });
  assert.equal(registeredCtx.elements.get('#sheet-dialog').open, false);
  assert.match(registeredCtx.elements.get('#app').innerHTML, /••••••/);
  registeredCtx.clickAction('open-profile');
  assert.match(registeredCtx.elements.get('#shin').innerHTML, /aria-checked="false"/);
  assert.match(registeredCtx.elements.get('#shin').innerHTML, /Masked as ••••••/);
});
