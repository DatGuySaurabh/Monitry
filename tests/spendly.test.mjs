import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const core = require('../www/app.js');

test('calendar date math avoids timezone drift and clamps month-ends', () => {
  assert.equal(core.isValidYMD('2024-02-29'), true);
  assert.equal(core.isValidYMD('2025-02-29'), false);
  assert.equal(core.addMonths('2024-01-31', 1), '2024-02-29');
  assert.equal(core.addMonths('2025-01-31', 1), '2025-02-28');
  assert.equal(core.addYears('2024-02-29', 1), '2025-02-28');
  assert.deepEqual(core.rangeFor('w', '2026-12-16', 1), ['2026-12-14', '2026-12-20']);
  assert.deepEqual(core.rangeFor('w', '2026-12-16', 0), ['2026-12-13', '2026-12-19']);
  assert.deepEqual(core.rangeFor('m', '2026-02-15', 1), ['2026-02-01', '2026-02-28']);
  assert.deepEqual(core.rangeFor('y', '2026-12-16', 1), ['2026-01-01', '2026-12-31']);
});

test('safe amount expression parser handles arithmetic and rejects invalid input', () => {
  assert.equal(core.evalAmountExpr('120+45'), 165);
  assert.equal(core.evalAmountExpr('₹ 1,250.50 - 50.50'), 1200);
  assert.equal(core.evalAmountExpr('(200+50)*2/5'), 100);
  assert.ok(Number.isNaN(core.evalAmountExpr('100/0')));
  assert.ok(Number.isNaN(core.evalAmountExpr('alert(1)')));
});

test('account balances, net worth, and carry-over balance work across transfers', () => {
  const s = core.normalizeState({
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

  const nw = core.netWorthSummary(s);
  assert.equal(nw.balances.cash, 700);
  assert.equal(nw.balances.bank, 13500);
  assert.equal(nw.balances.cc, -500);
  assert.equal(nw.assets, 14200);
  assert.equal(nw.debt, 500);
  assert.equal(nw.net, 13700);

  // Global carry before December excludes transfers (nets to 0) and includes opening balances
  assert.equal(core.carryBalanceBefore(s, '2026-12-01'), 14000);
  // Single account carry for credit card reflects Nov expense (-2000) and Nov repayment (+1500)
  assert.equal(core.carryBalanceBefore(s, '2026-12-01', 'cc'), -500);
});

test('carry-over monthly budget rolls unspent and overspent balances forward', () => {
  const s = core.normalizeState({
    budget: 10000,
    set: { bcarry: true },
    tx: [
      { id: '1', t: 'e', a: 8000, c: 'Food', d: '2026-10-12', ac: 'a1' },
      { id: '2', t: 'e', a: 13000, c: 'Shopping', d: '2026-11-08', ac: 'a1' }
    ]
  });

  // Oct carry: +2000 -> Nov eff budget = 12000 -> Nov spent 13000 -> Dec carry = -1000 -> Dec eff = 9000
  const [novEff, novCarry] = core.effectiveMonthlyBudget(s, '2026-11-15', '2026-12-16');
  assert.equal(novCarry, 2000);
  assert.equal(novEff, 12000);

  const [decEff, decCarry] = core.effectiveMonthlyBudget(s, '2026-12-16', '2026-12-16');
  assert.equal(decCarry, -1000);
  assert.equal(decEff, 9000);
});

test('recurring generator supports legacy monthly and new weekly/daily rules without resurrection', () => {
  const s = core.normalizeState({
    rec: [
      { id: 1, t: 'e', ac: 'a2', a: 10000, c: 'Bills', n: 'Rent', day: 1, from: '2026-09' },
      { id: 2, t: 'e', ac: 'a1', a: 500, c: 'Food', n: 'Milk', freq: 'w', day: 1, from: '2026-12-01' }
    ]
  });

  core.materializeRecurring(s, '2026-12-16');
  const rentDates = s.tx.filter((t) => t.c === 'Bills').map((t) => t.d).sort();
  assert.deepEqual(rentDates, ['2026-10-01', '2026-11-01', '2026-12-01']);

  const milkDates = s.tx.filter((t) => t.c === 'Food').map((t) => t.d).sort();
  assert.deepEqual(milkDates, ['2026-12-08', '2026-12-15']);

  // Deleting one generated entry must not regenerate it
  s.tx = s.tx.filter((t) => t.d !== '2026-11-01');
  core.materializeRecurring(s, '2026-12-16');
  assert.equal(s.tx.some((t) => t.d === '2026-11-01'), false);
});

test('credit card due info detects upcoming payment and utilization', () => {
  const card = { id: 'c1', name: 'HDFC Millennia', type: 'credit', open: 0, limit: 50000, billDay: 5, dueDay: 20 };
  const info = core.creditCardDueInfo(card, -12500, '2026-12-16');
  assert.equal(info.owed, 12500);
  assert.equal(info.utilization, 25);
  assert.equal(info.available, 37500);
  assert.equal(info.dueDate, '2026-12-20');
  assert.equal(info.daysLeft, 4);
  assert.equal(info.dueSoon, true);
});

test('Money Manager CSV/TSV parser pairs transfers and imports categories/accounts cleanly', () => {
  const mmCsv = [
    'Date\tAccount\tCategory\tSubcategory\tNote\tINR\tIncome/Expense',
    '16/12/2026\tCash\tFood\tLunch\tThali\t180\tExpense',
    '01/12/2026\tHDFC Bank\tSalary\t\tDec Pay\t65000\tIncome',
    '10/12/2026\tHDFC Bank\tTransfer\t\tCard Bill\t4500\tTransfer-Out',
    '10/12/2026\tSBI Card\tTransfer\t\tCard Bill\t4500\tTransfer-In'
  ].join('\n');

  const parsed = core.parseTransactionsCSV(mmCsv);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.format, 'Money Manager CSV');
  assert.equal(parsed.items.length, 3);

  const tr = parsed.items.find((x) => x.t === 't');
  assert.equal(tr.accName, 'HDFC Bank');
  assert.equal(tr.toName, 'SBI Card');
  assert.equal(tr.a, 4500);

  const s = core.normalizeState({});
  const stats = core.applyImportedItems(s, parsed.items);
  assert.equal(stats.added, 3);
  assert.ok(s.acc.some((a) => a.name === 'SBI Card' && a.type === 'credit'));

  // Round-trip export CSV
  const exported = core.exportCSV(s);
  const reParsed = core.parseTransactionsCSV(exported);
  assert.equal(reParsed.ok, true);
  assert.equal(reParsed.items.length, 3);
});

test('PIN hashing and demo seeding work deterministically', async () => {
  const h1 = await core.hashPinAsync('2580', 'abc123');
  const h2 = await core.hashPinAsync('2580', 'abc123');
  const h3 = await core.hashPinAsync('0000', 'abc123');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.equal(h1.length, 64);

  const s = core.normalizeState({});
  core.seedDemoData(s, '2026-12-16');
  assert.ok(s.tx.length > 150);
  assert.equal(s.acc.length, 4);
  const nw = core.netWorthSummary(s);
  const cc = s.acc.find((a) => a.type === 'credit');
  const due = core.creditCardDueInfo(cc, nw.balances[cc.id], '2026-12-16');
  assert.ok(due.owed > 0);
  assert.equal(due.dueSoon, true);
});
