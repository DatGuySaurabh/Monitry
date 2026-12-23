import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadSpendlyModules() {
  const ctx = {
    Date, Math, JSON, Number, String, Array, Object, Boolean, RegExp, Error, Promise, Uint8Array,
    parseInt, parseFloat, isFinite, isNaN, console
  };
  ctx.globalThis = ctx;
  const files = [
    'www/js/constants.js',
    'www/js/icons.js',
    'www/js/graphics.js',
    'www/js/dates.js',
    'www/js/store.js',
    'www/js/csv.js',
    'www/js/receipt.js',
    'www/js/voice.js'
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    vm.runInNewContext(src, ctx);
  }
  return ctx.Spendly;
}

const S = loadSpendlyModules();

test('calendar date math avoids timezone drift and clamps month-ends', () => {
  assert.equal(S.DATES.isValidYMD('2024-02-29'), true);
  assert.equal(S.DATES.isValidYMD('2025-02-29'), false);
  assert.equal(S.DATES.addMonths('2024-01-31', 1), '2024-02-29');
  assert.equal(S.DATES.addMonths('2025-01-31', 1), '2025-02-28');
  assert.equal(S.DATES.addYears('2024-02-29', 1), '2025-02-28');
  assert.deepEqual(Array.from(S.DATES.rangeFor('w', '2026-12-16', 1)), ['2026-12-14', '2026-12-20']);
  assert.deepEqual(Array.from(S.DATES.rangeFor('w', '2026-12-16', 0)), ['2026-12-13', '2026-12-19']);
  assert.deepEqual(Array.from(S.DATES.rangeFor('m', '2026-02-15', 1)), ['2026-02-01', '2026-02-28']);
  assert.deepEqual(Array.from(S.DATES.rangeFor('y', '2026-12-16', 1)), ['2026-01-01', '2026-12-31']);
});

test('safe amount expression parser handles arithmetic and rejects invalid input', () => {
  assert.equal(S.STORE.evalAmountExpr('120+45'), 165);
  assert.equal(S.STORE.evalAmountExpr('₹ 1,250.50 - 50.50'), 1200);
  assert.equal(S.STORE.evalAmountExpr('(200+50)*2/5'), 100);
  assert.ok(Number.isNaN(S.STORE.evalAmountExpr('100/0')));
  assert.ok(Number.isNaN(S.STORE.evalAmountExpr('alert(1)')));
});

test('account balances, net worth, and carry-over balance work across transfers', () => {
  const s = S.STORE.normalizeState({
    acc: [
      { id: 'cash', name: 'Cash', type: 'cash', open: 1000 },
      { id: 'bank', name: 'Bank', type: 'bank', open: 10000 },
      { id: 'cc', name: 'Card', type: 'credit', open: 0, limit: 50000, dueDay: 20 }
    ],
    tx: [
      { id: '1', t: 'i', a: 5000, c: 'Salary', d: '2026-11-01', ac: 'bank' },
      { id: '2', t: 'e', a: 2000, c: 'Food', d: '2026-11-10', ac: 'cc' },
      { id: '3', t: 't', a: 1500, c: 'Transfer', d: '2026-11-15', ac: 'bank', to: 'cc' },
      { id: '4', t: 'e', a: 300, c: 'Food', d: '2026-12-05', ac: 'cash' }
    ]
  });

  const nw = S.STORE.netWorthSummary(s);
  assert.equal(nw.balances.cash, 700);
  assert.equal(nw.balances.bank, 13500);
  assert.equal(nw.balances.cc, -500);
  assert.equal(nw.assets, 14200);
  assert.equal(nw.debt, 500);
  assert.equal(nw.net, 13700);
  assert.equal(S.STORE.carryBalanceBefore(s, '2026-12-01'), 14000);
  assert.equal(S.STORE.carryBalanceBefore(s, '2026-12-01', 'cc'), -500);
});

test('carry-over monthly budget rolls unspent and overspent balances forward', () => {
  const s = S.STORE.normalizeState({
    budget: 10000,
    set: { bcarry: true },
    tx: [
      { id: '1', t: 'e', a: 8000, c: 'Food', d: '2026-10-12', ac: 'a1' },
      { id: '2', t: 'e', a: 13000, c: 'Shopping', d: '2026-11-08', ac: 'a1' }
    ]
  });

  const [novEff, novCarry] = S.STORE.effectiveMonthlyBudget(s, '2026-11-15', '2026-12-16');
  assert.equal(novCarry, 2000);
  assert.equal(novEff, 12000);

  const [decEff, decCarry] = S.STORE.effectiveMonthlyBudget(s, '2026-12-16', '2026-12-16');
  assert.equal(decCarry, -1000);
  assert.equal(decEff, 9000);
});

test('recurring generator supports legacy monthly and new weekly rules without resurrection', () => {
  const s = S.STORE.normalizeState({
    rec: [
      { id: 1, t: 'e', ac: 'a2', a: 10000, c: 'Bills', n: 'Rent', day: 1, from: '2026-09' },
      { id: 2, t: 'e', ac: 'a1', a: 500, c: 'Food', n: 'Milk', freq: 'w', day: 1, from: '2026-12-01' }
    ]
  });

  S.STORE.materializeRecurring(s, '2026-12-16');
  assert.deepEqual(Array.from(s.tx.filter((t) => t.c === 'Bills').map((t) => t.d).sort()), ['2026-10-01', '2026-11-01', '2026-12-01']);
  assert.deepEqual(Array.from(s.tx.filter((t) => t.c === 'Food').map((t) => t.d).sort()), ['2026-12-08', '2026-12-15']);

  s.tx = s.tx.filter((t) => t.d !== '2026-11-01');
  S.STORE.materializeRecurring(s, '2026-12-16');
  assert.equal(s.tx.some((t) => t.d === '2026-11-01'), false);
});

test('MyMoney CSV format (TIME, TYPE, AMOUNT, CATEGORY, ACCOUNT, NOTES) imports with time and arrow transfers', () => {
  const mymoney = [
    '"TIME","TYPE","AMOUNT","CATEGORY","ACCOUNT","NOTES " ',
    '"Jan 30, 2026 3:19 PM","(-) Expense","20000.00","PF","SBI","" ',
    '"Jan 30, 2026 7:39 PM","(*) Transfer","10000.00","  -  ","SBI->Savings","" ',
    '"Jan 30, 2026 7:41 PM","(+) Income","58000.00","Salary","SBI","Monthly pay" '
  ].join('\n');

  const parsed = S.CSV.parseTransactionsCSV(mymoney);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.format, 'MyMoney CSV');
  assert.equal(parsed.skipped, 0);
  assert.equal(parsed.items.length, 3);

  assert.equal(parsed.items[0].d, '2026-01-30');
  assert.equal(parsed.items[0].tm, '15:19');
  assert.equal(parsed.items[1].t, 't');
  assert.equal(parsed.items[1].accName, 'SBI');
  assert.equal(parsed.items[1].toName, 'Savings');
  assert.equal(parsed.items[2].t, 'i');

  const s = S.STORE.normalizeState({});
  const stats = S.CSV.applyImportedItems(s, parsed.items, { mode: 'replace', dedupe: true });
  assert.equal(stats.added, 3);
  assert.equal(s.tx.length, 3);

  // Re-importing in merge mode skips duplicates
  const dupStats = S.CSV.applyImportedItems(s, parsed.items, { mode: 'merge', dedupe: true });
  assert.equal(dupStats.added, 0);
  assert.equal(dupStats.duplicates, 3);

  // Round-trip via Spendly CSV export
  const exported = S.CSV.exportCSV(s);
  const reParsed = S.CSV.parseTransactionsCSV(exported);
  assert.equal(reParsed.ok, true);
  assert.equal(reParsed.items.length, 3);
});

test('actual user MyMoney export file parses cleanly with zero skipped rows if present', () => {
  const samplePath = path.join(rootDir, 'export_16_12_26_1117.csv');
  if (!fs.existsSync(samplePath)) return;
  const content = fs.readFileSync(samplePath, 'utf8');
  const parsed = S.CSV.parseTransactionsCSV(content);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.format, 'MyMoney CSV');
  assert.equal(parsed.skipped, 0);
  assert.equal(parsed.items.length, 973);
});

test('all 10 themes, minimal SVG icon resolver, graphics, UPI screenshot parser, merchant memory, and PIN validate cleanly', async () => {
  assert.equal(S.CONSTANTS.THEMES.length, 10);
  for (const th of S.CONSTANTS.THEMES) {
    assert.ok(th.dark.bg && th.dark.surface && th.dark.accent);
    assert.ok(th.light.bg && th.light.surface && th.light.accent);
  }
  assert.match(S.ICONS.renderCategoryIcon('utensils', 'Food', 16), /<svg /);
  assert.match(S.ICONS.renderCategoryIcon('🍽️', 'Food', 16), /<svg /);
  assert.match(S.ICONS.renderAccountIcon('credit', 16), /<svg /);
  assert.match(S.GRAPHICS.renderBudgetRing(65, 'var(--acc)', 58), /65%/);
  assert.match(S.GRAPHICS.renderBudgetRing(114, 'var(--sp)', 58), /114%/);
  assert.equal(S.DATES.formatShortDate('2026-12-19', 'en-IN'), '19 Dec');
  assert.match(S.GRAPHICS.renderAvatar('leaf', 32), /<svg /);

  const s = S.STORE.normalizeState({
    acc: [
      { id: 'a1', name: 'Cash', type: 'cash', open: 0 },
      { id: 'a2', name: 'SBI', type: 'bank', open: 0 },
      { id: 'a4', name: 'HDFC Card', type: 'credit', open: 0 }
    ],
    tx: [
      { id: '1', t: 'e', a: 280, c: 'Food', n: 'Swiggy', d: '2026-12-10', ac: 'a2' }
    ]
  });

  const guess = S.STORE.guessMerchantMatch(s, 'swiggy');
  assert.equal(guess.c, 'Food');
  assert.equal(guess.ac, 'a2');

  const gpay = S.RECEIPT.parsePaymentScreenshot([
    'G Pay',
    'Payment Successful',
    '₹1,500',
    'Rupees One Thousand Five Hundred Only',
    'Paid to',
    'Rahul Sharma',
    'rahulsharma@okicici',
    'UPI Transaction ID',
    'UPI123456789',
    'Date & Time',
    '21 Nov 2026, 10:30 AM',
    'Payment Method',
    'Bank of Baroda - XXXX 1234'
  ].join('\n'), s);
  assert.equal(gpay.app, 'G Pay');
  assert.equal(gpay.a, 1500);
  assert.equal(gpay.t, 'e');
  assert.equal(gpay.d, '2026-11-21');
  assert.equal(gpay.tm, '10:30');
  assert.equal(gpay.payee, 'Rahul Sharma');
  assert.equal(gpay.last4, '1234');

  const phonepe = S.RECEIPT.parsePaymentScreenshot([
    'Transaction Successful',
    '01:20 PM on 25 Sep 2026',
    'Paid to',
    'RISHABH KOTHARI ₹10,500',
    'Banking Name : Rishabh Kothari',
    'PhonePe Transaction ID',
    'T2609251320441711881621',
    'Debited from',
    'XXXXXX7768 ₹10,500',
    'UTR: 454198496709',
    'Contact PhonePe Support'
  ].join('\n'), s);
  assert.equal(phonepe.app, 'PhonePe');
  assert.equal(phonepe.a, 10500);
  assert.equal(phonepe.t, 'e');
  assert.equal(phonepe.d, '2026-09-25');
  assert.equal(phonepe.tm, '13:20');
  assert.equal(phonepe.payee, 'Rishabh Kothari');
  assert.equal(phonepe.last4, '7768');

  const bhim = S.RECEIPT.parsePaymentScreenshot([
    'BHIM - Bharat\'s Own Payments App',
    'Paid',
    '₹13400.00',
    'Banking Name',
    'Manipal Hospitals',
    'Transaction ID',
    '172139565343',
    'Date & Time',
    '16th Dec 26, 05:21 pm',
    'To UPI ID',
    'paytm.d87165011@pty',
    'Remarks',
    'NO REMARK',
    'Debited account',
    'State Bank Of India',
    'XXXX6615',
    'Payment received by Manipal Hospitals'
  ].join('\n'), s);
  assert.equal(bhim.app, 'BHIM');
  assert.equal(bhim.a, 13400);
  assert.equal(bhim.t, 'e');
  assert.equal(bhim.d, '2026-12-16');
  assert.equal(bhim.tm, '17:21');
  assert.equal(bhim.payee, 'Manipal Hospitals');
  assert.equal(bhim.remark, '');
  assert.equal(bhim.ac, 'a2');
  assert.equal(bhim.c, 'Health');

  const paytm = S.RECEIPT.parsePaymentScreenshot([
    'Paid Successfully',
    'Rupees Two Hundred Only',
    'To: Mr Jahirul Islam',
    'UPI ID: 10jahirul8679@sbi',
    'From: Surya Darshan P A',
    'Karnataka Bank - 6901',
    'UPI Ref No: 686476692289',
    '11:44 PM, 14 Jun 2025'
  ].join('\n'), s);
  assert.equal(paytm.app, 'Paytm');
  assert.equal(paytm.a, 200);
  assert.equal(paytm.t, 'e');
  assert.equal(paytm.d, '2025-06-14');
  assert.equal(paytm.tm, '23:44');
  assert.equal(paytm.payee, 'Mr Jahirul Islam');
  assert.equal(paytm.last4, '6901');

  const received = S.RECEIPT.parsePaymentScreenshot('Google Pay\nReceived from Acme Corp\n₹65,000\nCredited to SBI\n01 Dec 2026, 09:00 AM', s);
  assert.equal(received.t, 'i');
  assert.equal(received.a, 65000);
  assert.equal(received.d, '2026-12-01');
  assert.equal(S.STORE.parseAlertSMS, undefined);

  // Voice entry natural-language parser tests
  const vs = S.STORE.normalizeState({
    acc: [
      { id: 'a1', name: 'Cash', type: 'cash', open: 0 },
      { id: 'a2', name: 'SBI', type: 'bank', open: 0 },
      { id: 'a3', name: 'Savings', type: 'savings', open: 0 },
      { id: 'a4', name: 'Credit card', type: 'credit', open: 0 }
    ]
  });
  const vTr = S.VOICE.parseVoiceText('I transferred 8000 from SBI to Savings', vs);
  assert.equal(vTr.t, 't');
  assert.equal(vTr.a, 8000);
  assert.equal(vTr.ac, 'a2');
  assert.equal(vTr.to, 'a3');
  assert.equal(vTr.c, 'Transfer');

  const vPersonExp = S.VOICE.parseVoiceText('I transferred 500 from SBI to Rahul for food', vs);
  assert.equal(vPersonExp.t, 'e');
  assert.equal(vPersonExp.a, 500);
  assert.equal(vPersonExp.ac, 'a2');
  assert.equal(vPersonExp.c, 'Food');
  assert.equal(vPersonExp.n, 'Rahul · food');

  const vPronoun = S.VOICE.parseVoiceText('transferred 120 to him for coffee', vs);
  assert.equal(vPronoun.t, 'e');
  assert.equal(vPronoun.a, 120);
  assert.equal(vPronoun.c, 'Coffee');
  assert.equal(vPronoun.n, 'coffee');

  const vInc = S.VOICE.parseVoiceText('received 65000 salary into SBI', vs);
  assert.equal(vInc.t, 'i');
  assert.equal(vInc.a, 65000);
  assert.equal(vInc.ac, 'a2');
  assert.equal(vInc.c, 'Salary');

  const vShort = S.VOICE.parseVoiceText('spent 1.5k on shopping using credit card', vs);
  assert.equal(vShort.t, 'e');
  assert.equal(vShort.a, 1500);
  assert.equal(vShort.ac, 'a4');
  assert.equal(vShort.c, 'Shopping');

  const vWords = S.VOICE.parseVoiceText('paid five hundred for lunch from cash', vs);
  assert.equal(vWords.t, 'e');
  assert.equal(vWords.a, 500);
  assert.equal(vWords.ac, 'a1');
  assert.equal(vWords.c, 'Food');

  const vBareTransfer = S.VOICE.parseVoiceText('transfer money 500', vs);
  assert.equal(vBareTransfer.t, 't');
  assert.equal(vBareTransfer.a, 500);
  assert.notEqual(vBareTransfer.ac, vBareTransfer.to);

  const vTransferNote = S.VOICE.parseVoiceText('transferred 1000 to savings note monthly reserve', vs);
  assert.equal(vTransferNote.t, 't');
  assert.equal(vTransferNote.a, 1000);
  assert.equal(vTransferNote.to, 'a3');
  assert.equal(vTransferNote.n, 'monthly reserve');

  const vTransferMissingWallet = S.VOICE.parseVoiceText('transfer 500 from SBI to wallet', vs);
  assert.equal(vTransferMissingWallet.t, 't');
  assert.equal(vTransferMissingWallet.a, 500);
  assert.notEqual(vTransferMissingWallet.ac, vTransferMissingWallet.to);

  const vExplicitNote = S.VOICE.parseVoiceText('paid 250 from cash note lunch with team', vs);
  assert.equal(vExplicitNote.t, 'e');
  assert.equal(vExplicitNote.a, 250);
  assert.equal(vExplicitNote.ac, 'a1');
  assert.equal(vExplicitNote.c, 'Food');
  assert.equal(vExplicitNote.n, 'lunch with team');

  const h1 = await S.STORE.hashPinAsync('2580', 'abc123');
  const h2 = await S.STORE.hashPinAsync('2580', 'abc123');
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);

  const s2 = S.STORE.normalizeState({});
  S.STORE.seedDemoData(s2, '2026-12-16');
  assert.ok(s2.tx.length > 150);
  assert.ok(s2.goals.length === 2);

  // Monitry rename, expanded category library & 38 minimal icons
  assert.equal(S.CONSTANTS.APP_NAME, 'Monitry');
  assert.equal(S.CONSTANTS.STORAGE_KEY, 'monitry');
  assert.equal(Object.keys(S.CONSTANTS.DEFAULT_CAT_E).length, 16);
  assert.equal(Object.keys(S.CONSTANTS.DEFAULT_CAT_I).length, 7);
  assert.equal(S.ICONS.PICKER_ICONS.length, 38);
  for (const ik of S.ICONS.PICKER_ICONS) {
    assert.ok(S.ICONS.PATHS[ik], `Missing icon path for ${ik}`);
    assert.match(S.ICONS.svg(ik, 16), /<svg /);
  }
  const upgradedSpendly = S.STORE.normalizeState({ set: { appTitle: 'Spendly' } });
  assert.equal(upgradedSpendly.set.appTitle, 'Monitry');
  const upgradedTM = S.STORE.normalizeState({ set: { appTitle: 'TallyMint' } });
  assert.equal(upgradedTM.set.appTitle, 'Monitry');
  const customTitle = S.STORE.normalizeState({ set: { appTitle: 'My Family Ledger' } });
  assert.equal(customTitle.set.appTitle, 'My Family Ledger');
});
