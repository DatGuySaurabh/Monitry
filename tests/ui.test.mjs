import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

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
    ['meta[name="color-scheme"]', { content: 'light dark' }]
  ]);

  const dynamicInputs = {
    '#amt': makeElement('amt', 'input'),
    '#nt': makeElement('nt', 'input'),
    '#dt': makeElement('dt', 'input'),
    '#rec-freq': makeElement('rec-freq', 'select'),
    '#acc-name': makeElement('acc-name', 'input'),
    '#acc-open': makeElement('acc-open', 'input'),
    '#acc-limit': makeElement('acc-limit', 'input'),
    '#acc-bill': makeElement('acc-bill', 'input'),
    '#acc-due': makeElement('acc-due', 'input'),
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

  const src = fs.readFileSync(new URL('../www/app.js', import.meta.url), 'utf8');
  vm.runInNewContext(src, {
    ...windowObj,
    Date,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    Boolean,
    RegExp,
    Error,
    Promise,
    Uint8Array,
    parseInt,
    parseFloat,
    isFinite,
    isNaN,
    console
  });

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

  return { elements, dynamicInputs, docListeners, lsStore, clickAction };
}

test('UI renders all 5 tabs, period views, charts, sheets, CSV import, and PIN lock without errors', async () => {
  const ctx = bootApp();
  const app = ctx.elements.get('#app');
  const nav = ctx.elements.get('#nav');
  const shin = ctx.elements.get('#shin');

  // Initial Home tab rendered with demo data
  assert.match(app.innerHTML, /Spendly/);
  assert.match(app.innerHTML, /Monthly budget/);
  assert.match(nav.innerHTML, /Home/);
  assert.match(nav.innerHTML, /Calendar/);
  assert.match(nav.innerHTML, /Insights/);
  assert.match(nav.innerHTML, /Accounts/);
  assert.match(nav.innerHTML, /More/);

  // Period switching on Home
  for (const m of ['d', 'w', 'm', 'y', 'all']) {
    ctx.clickAction('set-mode', { 'data-mode': m });
    assert.ok(app.innerHTML.includes('Spent'));
  }
  ctx.clickAction('set-mode', { 'data-mode': 'm' });

  // Open FAB -> New transaction -> enter expression 100+25 -> Save
  ctx.elements.get('#fab').listeners.click.forEach((fn) => fn());
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /New transaction/);
  ctx.dynamicInputs['#amt'].value = '100+25';
  ctx.dynamicInputs['#nt'].value = 'Test coffee';
  ctx.dynamicInputs['#dt'].value = '2026-12-16';
  ctx.dynamicInputs['#rec-freq'].value = '';
  ctx.clickAction('save-tx');
  assert.equal(ctx.elements.get('#sheet-dialog').open, false);
  assert.match(app.innerHTML, /Test coffee/);

  // Calendar tab & selecting a day
  ctx.clickAction('nav', { 'data-tab': 'cal' });
  assert.match(app.innerHTML, /Calendar/);
  ctx.clickAction('select-cal-day', { 'data-date': '2026-12-10' });
  assert.match(app.innerHTML, /2026-12-10/);

  // Insights tab, account filter, chart hit, category drilldown
  ctx.clickAction('nav', { 'data-tab': 'ins' });
  assert.match(app.innerHTML, /Cash flow \(Income vs Expense\)/);
  assert.match(app.innerHTML, /Running balance/);
  assert.match(app.innerHTML, /Spending by weekday/);
  ctx.clickAction('chart-hit', { 'data-chart': 'cashflow', 'data-idx': '0' });
  assert.match(app.innerHTML, /chart-tip/);
  ctx.clickAction('drill-cat', { 'data-type': 'e', 'data-cat': 'Food' });
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /Food/);
  ctx.clickAction('close-sheet');

  // Accounts tab & account detail
  ctx.clickAction('nav', { 'data-tab': 'acc' });
  assert.match(app.innerHTML, /Net worth/);
  ctx.clickAction('view-acc', { 'data-id': 'a4' });
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  assert.match(shin.innerHTML, /Credit card/);
  ctx.clickAction('close-sheet');

  // More tab, theme toggle, Money Manager CSV import
  ctx.clickAction('nav', { 'data-tab': 'more' });
  assert.match(app.innerHTML, /App PIN lock/);
  assert.match(app.innerHTML, /Import Money Manager CSV/);
  ctx.clickAction('set-theme', { 'data-val': 'dark' });
  assert.equal(ctx.elements.get('meta[name="color-scheme"]').content, 'dark');
  ctx.clickAction('set-theme', { 'data-val': 'system' });
  assert.equal(ctx.elements.get('meta[name="color-scheme"]').content, 'light dark');

  ctx.clickAction('open-import');
  assert.equal(ctx.elements.get('#sheet-dialog').open, true);
  ctx.dynamicInputs['#csv-text'].value = 'Date,Account,Category,Note,INR,Income/Expense\n16/12/2026,Cash,Food,Biryani,280,Expense';
  ctx.clickAction('preview-csv');
  assert.match(ctx.dynamicInputs['#csv-preview'].innerHTML, /Detected Money Manager CSV/);
  ctx.clickAction('confirm-import');
  assert.equal(ctx.elements.get('#sheet-dialog').open, false);
  assert.match(app.innerHTML, /Biryani/);

  // Setup 4-digit PIN via PIN pad
  ctx.clickAction('nav', { 'data-tab': 'more' });
  ctx.clickAction('setup-pin');
  assert.equal(ctx.elements.get('#pin-dialog').open, true);
  for (const d of ['1', '2', '3', '4', '1', '2', '3', '4']) {
    ctx.clickAction('pin-key', { 'data-mode': 'setup', 'data-key': d });
  }
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(ctx.elements.get('#pin-dialog').open, false);
  const saved = JSON.parse(ctx.lsStore.get('spendly'));
  assert.ok(saved.set.pinHash.length === 64);
});
