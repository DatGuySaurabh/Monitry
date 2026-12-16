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

function bootApp() {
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
    '#tx-list': makeElement('tx-list', 'div'),
    '#confirm-cancel': makeElement('confirm-cancel', 'button'),
    '#confirm-ok': makeElement('confirm-ok', 'button')
  };

  const docListeners = {};
  const winListeners = {};
  const lsStore = new Map();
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

test('Modular UI renders all tabs, Theme Studio palettes, split bill, savings goals, MyMoney import, and PIN', async () => {
  const ctx = bootApp();
  const app = ctx.elements.get('#app');
  const shin = ctx.elements.get('#shin');

  assert.match(app.innerHTML, /Spendly/);
  assert.match(app.innerHTML, /Monthly budget/);
  assert.match(app.innerHTML, /Today/);
  assert.match(app.innerHTML, /This month/);

  // Profile customization
  ctx.clickAction('open-profile');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  ctx.clickAction('pick-avatar', { 'data-val': 'leaf' });
  ctx.dynamicInputs['#pf-name'].value = 'Saurabh';
  ctx.dynamicInputs['#pf-title'].value = 'Spendly';
  ctx.clickAction('save-profile');
  assert.match(app.innerHTML, /Saurabh/);

  // Open FAB -> SMS alert quick parse
  ctx.elements.get('#fab').listeners.click.forEach((fn) => fn());
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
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
  assert.match(app.innerHTML, /Supermarket/);
  assert.match(app.innerHTML, /Detergent/);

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

  // Accounts carousel, privacy eye toggle, alerts, and savings goals
  ctx.clickAction('nav', { 'data-tab': 'acc' });
  assert.match(app.innerHTML, /Your balance/);
  assert.match(app.innerHTML, /card-carousel/);
  assert.match(app.innerHTML, /bank-card primary/);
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

  // More -> Theme Studio
  ctx.clickAction('nav', { 'data-tab': 'more' });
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
  const saved = JSON.parse(ctx.lsStore.get('spendly'));
  assert.equal(saved.set.pinHash.length, 64);
  assert.equal(saved.set.palette, 'neobank-lime');
});
