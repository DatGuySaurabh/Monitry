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
    ['#sheet-dialog', makeElement('sheet-dialog', 'dialog')],
    ['#shin', makeElement('shin', 'div')],
    ['#confirm-dialog', makeElement('confirm-dialog', 'dialog')],
    ['#confirm-body', makeElement('confirm-body', 'div')],
    ['#pin-dialog', makeElement('pin-dialog', 'dialog')],
    ['#pin-body', makeElement('pin-body', 'div')],
    ['#toast', makeElement('toast', 'div')],
    ['meta[name="color-scheme"]', { content: 'light dark' }],
    ['meta[name="theme-color"]', { content: '#176654' }]
  ]);

  const dynamicInputs = {
    '#sms-inp': makeElement('sms-inp', 'textarea'),
    '#merchant-guess': makeElement('merchant-guess', 'div'),
    '#pf-name': makeElement('pf-name', 'input'),
    '#pf-title': makeElement('pf-title', 'input'),
    '#amt': makeElement('amt', 'input'),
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

  assert.match(app.innerHTML, /TallyMint/);
  assert.match(app.innerHTML, /Monthly budget/);
  assert.match(app.innerHTML, /budget-strip/);
  assert.match(app.innerHTML, /pot-hero/);
  assert.match(app.innerHTML, /pot-svg/);
  assert.match(app.innerHTML, /pot-coin-ambient-in/);
  assert.match(app.innerHTML, /pot-coin-ambient-out/);
  assert.match(app.innerHTML, /Period net/);
  assert.equal(app.innerHTML.includes('Opening:'), false);
  assert.equal(app.innerHTML.includes('incl. opening'), false);
  assert.equal(app.innerHTML.includes('pot-stats-panel'), false);

  // Clicking the pot expands interactive stats (without account cards), clicking again collapses
  ctx.clickAction('toggle-pot-cards');
  assert.match(app.innerHTML, /pot-stats-panel/);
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

  // Compact header: search input hidden until topbar magnifying glass tapped
  assert.equal(app.innerHTML.includes('id="qs"'), false);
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
  ctx.clickAction('jump-today');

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

  // Home top-right 3-line menu -> Profile & Themes & Settings
  assert.equal(app.innerHTML.includes('id="home-overflow-menu"'), false);
  ctx.clickAction('toggle-home-menu');
  assert.equal(app.innerHTML.includes('id="home-overflow-menu"'), true);
  assert.match(app.innerHTML, /open-profile/);
  assert.match(app.innerHTML, /open-themes/);
  assert.match(app.innerHTML, /Settings/);

  // Profile customization from Home menu
  ctx.clickAction('open-profile');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  ctx.clickAction('pick-avatar', { 'data-val': 'leaf' });
  ctx.dynamicInputs['#pf-name'].value = 'Saurabh';
  ctx.dynamicInputs['#pf-title'].value = 'TallyMint';
  ctx.clickAction('save-profile');
  ctx.clickAction('toggle-home-menu');
  assert.match(app.innerHTML, /Saurabh/);
  ctx.clickAction('toggle-home-menu');

  // Open FAB -> category & account lists are collapsed inside dropdowns until clicked open
  ctx.elements.get('#fab').listeners.click.forEach((fn) => fn());
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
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

  // SMS alert quick parse
  ctx.clickAction('toggle-sms');
  ctx.dynamicInputs['#sms-inp'].value = 'INR 320 spent on Credit card at Cafe Coffee Day on 16-12-2026';
  ctx.clickAction('parse-sms');
  assert.equal(ctx.dynamicInputs['#amt'].value, '');
  assert.match(shin.innerHTML, /320/);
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
  assert.match(app.innerHTML, /Supermarket/);
  assert.match(app.innerHTML, /Detergent/);

  // Deposit via pot quick action triggers deposit burst animation
  ctx.clickAction('pot-deposit');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  ctx.dynamicInputs['#amt'].value = '1200';
  ctx.dynamicInputs['#nt'].value = 'Bonus';
  ctx.dynamicInputs['#dt'].value = '2026-12-16';
  ctx.dynamicInputs['#tm'].value = '12:00';
  ctx.clickAction('save-tx');
  assert.match(app.innerHTML, /pot-anim-in/);
  assert.match(app.innerHTML, /Bonus/);

  // Search operator >400
  ctx.docListeners.input.forEach((fn) => fn({ target: { id: 'qs', value: '>10000' } }));
  assert.match(ctx.dynamicInputs['#tx-list'].innerHTML, /Salary|House rent/);

  // Calendar tab
  ctx.clickAction('nav', { 'data-tab': 'cal' });
  ctx.clickAction('select-cal-day', { 'data-date': '2026-12-10' });
  assert.match(app.innerHTML, /2026-12-10/);

  // Insights tab
  ctx.clickAction('nav', { 'data-tab': 'ins' });
  assert.match(app.innerHTML, /Frequent items &amp; merchants/);
  ctx.clickAction('chart-hit', { 'data-chart': 'cashflow', 'data-idx': '0' });
  assert.match(app.innerHTML, /chart-tip/);

  // Accounts carousel, visual card graphics, privacy eye toggle, alerts, and savings goals
  ctx.clickAction('nav', { 'data-tab': 'acc' });
  assert.match(app.innerHTML, /Your balance/);
  assert.match(app.innerHTML, /card-carousel/);
  assert.match(app.innerHTML, /bank-card primary/);
  assert.match(app.innerHTML, /bank-card-art/);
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
  ctx.clickAction('close-sheet');

  // Settings (formerly More) -> divided sections, 3 currencies, notifications, categories, & Theme Studio
  ctx.clickAction('nav', { 'data-tab': 'more' });
  assert.match(app.innerHTML, /<h1>Settings<\/h1>/);
  assert.match(app.innerHTML, /Notifications/);
  assert.match(app.innerHTML, /Rupee \(INR\)/);
  assert.match(app.innerHTML, /Dollar \(USD\)/);
  assert.match(app.innerHTML, /Euro \(EUR\)/);
  assert.equal(app.innerHTML.includes('GBP'), false);
  assert.equal(app.innerHTML.includes('JPY'), false);

  // Switch currency to USD and verify account cards reflect USD look
  ctx.docListeners.change.forEach((fn) => fn({ target: { id: 'cur-sel', value: '$' } }));
  ctx.clickAction('nav', { 'data-tab': 'acc' });
  assert.match(app.innerHTML, /cur-usd/);
  assert.match(app.innerHTML, /USD \$/);
  ctx.clickAction('nav', { 'data-tab': 'more' });
  ctx.docListeners.change.forEach((fn) => fn({ target: { id: 'cur-sel', value: '₹' } }));

  // Settings section tabs filter cleanly
  ctx.clickAction('set-settings-sec', { 'data-val': 'alerts' });
  assert.match(app.innerHTML, /set-notif-bill/);
  assert.equal(app.innerHTML.includes('open-import'), false);
  ctx.clickAction('set-settings-sec', { 'data-val': 'all' });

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

  // Theme Studio from Home menu
  ctx.clickAction('nav', { 'data-tab': 'home' });
  ctx.clickAction('toggle-home-menu');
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

  // MyMoney CSV import flow
  ctx.clickAction('open-import');
  ctx.dynamicInputs['#csv-text'].value = '"TIME","TYPE","AMOUNT","CATEGORY","ACCOUNT","NOTES "\n"Jan 30, 2026 3:19 PM","(-) Expense","194.00","Food","SBI","Masala dosa"';
  ctx.clickAction('preview-csv');
  assert.match(ctx.dynamicInputs['#csv-preview'].innerHTML, /Detected MyMoney CSV/);
  ctx.clickAction('set-imp-mode', { 'data-val': 'replace' });
  ctx.clickAction('confirm-import');
  assert.match(app.innerHTML, /Masala dosa/);

  // Setup 4-digit PIN
  ctx.clickAction('nav', { 'data-tab': 'more' });
  ctx.clickAction('setup-pin');
  for (const d of ['4', '3', '2', '1', '4', '3', '2', '1']) {
    ctx.clickAction('pin-key', { 'data-mode': 'setup', 'data-key': d });
  }
  await new Promise((r) => setTimeout(r, 20));
  const saved = JSON.parse(ctx.lsStore.get('tallymint'));
  assert.equal(saved.set.pinHash.length, 64);
  assert.equal(saved.set.palette, 'neobank-lime');
});

test('Legacy spendly localStorage keys migrate seamlessly to tallymint on boot', () => {
  const legacyPayload = JSON.stringify({
    seeded: true,
    tx: [{ id: 'leg1', t: 'e', a: 420, c: 'Food', n: 'Legacy Biryani', d: '2026-12-15', ac: 'a1' }],
    set: { appTitle: 'Spendly', theme: 'dark', palette: 'midnight-cyan' }
  });
  const ctx = bootApp({
    spendly: legacyPayload,
    'spendly-theme': 'dark',
    'spendly-palette': 'midnight-cyan'
  });
  assert.match(ctx.elements.get('#app').innerHTML, /TallyMint/);
  assert.match(ctx.elements.get('#app').innerHTML, /Legacy Biryani/);
  const migrated = JSON.parse(ctx.lsStore.get('tallymint'));
  assert.equal(migrated.tx.length, 1);
  assert.equal(ctx.lsStore.get('tallymint-palette'), 'midnight-cyan');
  assert.equal(ctx.lsStore.get('tallymint-theme'), 'dark');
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
  const ctx = bootApp({ tallymint: overBudgetPayload });
  const app = ctx.elements.get('#app');
  assert.match(app.innerHTML, /114%/);
  assert.match(app.innerHTML, /Over budget by/);
  ctx.clickAction('nav', { 'data-tab': 'acc' });
  assert.match(app.innerHTML, new RegExp(`Due \\d{1,2} ${dueMonthShort}`));
});
