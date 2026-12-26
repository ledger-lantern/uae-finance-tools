const assert = require('assert');
const fs = require('fs');
const { summarise } = require('./vat');

const out = summarise(fs.readFileSync(__dirname + '/sample.csv', 'utf8'));
assert.deepStrictEqual(out.errors, []);
assert.deepStrictEqual(out.boxes['1b'], { amount: 950000, vat: 47500 });
assert.deepStrictEqual(out.boxes['8'], { amount: 1550000, vat: 62500 });
assert.deepStrictEqual(out.boxes['11'], { amount: 500000, vat: 25000 });
assert.strictEqual(out.boxes['14'].vat, 37500);

const head = 'type,category,emirate,net_amount,vat_amount\n';
assert.ok(summarise(head + 'sale,standard,,100,5').errors.length, 'emirate required');
assert.ok(summarise(head + 'sale,zero,,100,5').errors.length, 'no VAT on zero rated');
assert.ok(summarise(head + 'sale,standard,Dubai,abc,5').errors.length, 'bad number');
assert.ok(summarise(head + 'sale,standard,Dubai,1.234,5').errors.length, 'too many decimals');
assert.ok(summarise('a,b\n1,2').errors.length, 'missing columns');
assert.ok(summarise(head).errors.length, 'empty file');
assert.strictEqual(summarise(head + 'sale,standard,Dubai,"1,000.10",').boxes['1b'].vat, 5001);
const imp = summarise(head + 'purchase,import,,200,10').boxes;
assert.strictEqual(imp['6'].vat, 1000);
assert.strictEqual(imp['14'].vat, 0);
console.log('All tests passed');

const { splitVat } = require('./vat');
const { calculate } = require('./gratuity');
const { reconcile, toCsv } = require('./reconcile');

assert.deepStrictEqual(splitVat(100000, false), { net: 100000, vat: 5000, gross: 105000 });
assert.deepStrictEqual(splitVat(105000, true), { net: 100000, vat: 5000, gross: 105000 });

const g = (o) => calculate(Object.assign({ basic: '12,000', unpaidDays: 0 }, o));
assert.strictEqual(g({ start: '2018-01-01', end: '2025-12-31' }).amount, 7800000, '8 years');
assert.strictEqual(g({ start: '2023-01-01', end: '2025-12-31' }).amount, 2520000, '3 years');
assert.strictEqual(g({ start: '2025-01-01', end: '2025-12-31' }).amount, 840000, 'exactly 1 year');
assert.strictEqual(g({ start: '2025-01-01', end: '2025-12-30' }).eligible, false, 'one day short');
assert.strictEqual(g({ start: '2025-01-01', end: '2025-12-31', unpaidDays: 1 }).eligible, false, 'unpaid day');
assert.strictEqual(g({ start: '1990-01-01', end: '2025-12-31' }).amount, 1200000 * 24, 'cap');
assert.strictEqual(g({ start: '2024-02-29', end: '2025-02-28' }).eligible, true, 'leap day start');
assert.ok(g({ start: '2025-02-30', end: '2026-01-01' }).error, 'impossible date');
assert.ok(g({ start: '2026-01-01', end: '2025-01-01' }).error, 'reversed dates');

const read = (f) => fs.readFileSync(__dirname + '/' + f, 'utf8');
const rec = reconcile(read('sample-bank.csv'), read('sample-books.csv'), 3);
assert.deepStrictEqual(rec.errors, []);
assert.strictEqual(rec.matched.length, 4);
assert.deepStrictEqual(rec.bankOnly.map((x) => x.amount), [-2625]);
assert.deepStrictEqual(rec.booksOnly.map((x) => x.amount), [-157500]);
assert.strictEqual(rec.totals.difference, -2625 - -157500);
const two = 'date,amount\n2026-01-01,100\n2026-01-03,100';
assert.strictEqual(reconcile(two, two, 3).matched.every((m) => m.bank.day === m.books.day), true);
assert.strictEqual(reconcile('date,amount\n2026-01-01,100', 'date,amount\n2026-01-09,100', 3).matched.length, 0);
assert.ok(reconcile('date,amount\n31/02/2026,1', two).errors.length);
assert.ok(toCsv(reconcile('date,description,amount\n2026-01-01,=SUM(A1),1', two)).includes(`"'=SUM(A1)"`));
console.log('All new tests passed');

const MONEY = require('./money');
assert.strictEqual(MONEY.toFils('1,000.5'), 100050);
assert.strictEqual(MONEY.parseAmount('(26.25)'), -2625);
assert.strictEqual(MONEY.toFils('-0'), 0);
assert.strictEqual(MONEY.parseDate('29/02/2028') - MONEY.parseDate('2028-02-28'), 1);
assert.strictEqual(MONEY.parseDate('2027-02-29'), null);

const { estimate } = require('./corporate-tax');
const ct = (o) => estimate(Object.assign({ revenue: '5,000,000', profit: '1,000,000' }, o));
assert.strictEqual(ct({}).tax, 5625000, '9% above 375,000');
assert.strictEqual(ct({ profit: '375,000' }).tax, 0, 'nil band');
assert.strictEqual(ct({ entertainment: '100,000' }).taxable, 105000000, 'half of entertainment added back');
assert.strictEqual(ct({ fines: '1,000', donations: '2,000', other: '-500' }).taxable, 100250000);
assert.strictEqual(ct({ losses: '2,000,000' }).lossUsed, 75000000, 'loss capped at 75%');
assert.strictEqual(ct({ losses: '2,000,000' }).lossForward, 125000000);
assert.strictEqual(ct({ profit: '-40,000', losses: '10,000' }).lossForward, 5000000);
const relief = ct({ revenue: '3,000,000', relief: true, periodEnd: '2029-12-31', losses: '5,000' });
assert.strictEqual(relief.tax, 0);
assert.strictEqual(relief.lossForward, 500000, 'brought forward losses are kept');
assert.strictEqual(relief.taxWithoutRelief, 5580000);
assert.ok(ct({ revenue: '3,000,000.01', relief: true }).reliefRefused);
assert.ok(ct({ revenue: '1', relief: true, periodEnd: '2030-01-01' }).reliefRefused);
assert.ok(ct({ profit: '' }).error);
assert.ok(ct({ fines: '-1' }).error);

const AGE = require('./ageing');
const aged = AGE.ageing(read('sample-invoices.csv'), '2026-12-26', 30);
assert.deepStrictEqual(aged.errors, []);
assert.deepStrictEqual(aged.bands, [1102500, 2100000, 760000, 472500, 315000]);
assert.strictEqual(aged.total, 4750000);
assert.strictEqual(aged.overdue[0].invoice, 'INV-0940');
assert.strictEqual(aged.overdue[0].days, 147);
assert.strictEqual(AGE.ageing(read('sample-invoices.csv'), '2026-08-01', 30).total, 315000, 'later invoices left out');
assert.ok(AGE.ageing('customer,amount\nA,1', '2026-01-01', 30).errors.length);
assert.ok(AGE.toCsv(aged).endsWith('"Total",11025.00,21000.00,7600.00,4725.00,3150.00,47500.00\n'));
const custom = AGE.ageing(read('sample-invoices.csv'), '2026-12-26', 30, [15, 45, 120]);
assert.deepStrictEqual(custom.errors, []);
assert.deepStrictEqual(custom.labels, ['Not yet due', '1–15 days', '16–45 days', '46–120 days', 'Over 120 days']);
assert.strictEqual(custom.total, aged.total);
assert.notDeepStrictEqual(custom.bands, aged.bands);
assert.ok(AGE.toCsv(custom).startsWith('customer,not_yet_due,days_1_15,days_16_45,days_46_120,over_120_days,total\n'));
assert.ok(AGE.ageing(read('sample-invoices.csv'), '2026-12-26', 30, [60, 30, 90]).errors.length, 'limits must increase');
assert.ok(AGE.ageing(read('sample-invoices.csv'), '2026-12-26', 30, [30, 60, NaN]).errors.length, 'limits must be numbers');

const PREPAY = require('./prepayment');
const plan = PREPAY.schedule({ amount: '12,000', start: '2027-01-15', end: '2028-01-14', method: 'days' });
assert.strictEqual(plan.totalDays, 365);
assert.strictEqual(plan.rows.length, 13);
assert.strictEqual(plan.rows.reduce((s, r) => s + r.expense, 0), 1200000, 'adds back exactly');
assert.strictEqual(plan.rows[0].days, 17);
assert.strictEqual(plan.rows[12].balance, 0);
const even = PREPAY.schedule({ amount: '100', start: '2027-01-01', end: '2027-03-31', method: 'months' });
assert.deepStrictEqual(even.rows.map((r) => r.expense), [3333, 3334, 3333]);
assert.ok(PREPAY.schedule({ amount: '100', start: '2027-01-02', end: '2027-03-31', method: 'months' }).error);
assert.ok(PREPAY.schedule({ amount: '100', start: '2027-02-01', end: '2027-01-01' }).error);

const { inWords } = require('./words');
const say = (a, c = 'AED', o) => inWords(a, c, o).text;
assert.strictEqual(say('1,234.50'), 'UAE Dirhams One Thousand Two Hundred Thirty-Four and Fifty Fils Only');
assert.strictEqual(say('0.01'), 'One Fil Only');
assert.strictEqual(say('0'), 'UAE Dirhams Zero Only');
assert.strictEqual(say('1000000', 'USD'), 'US Dollars One Million Only');
assert.strictEqual(say('12345678', 'INR', { indian: true }),
  'Indian Rupees One Crore Twenty-Three Lakh Forty-Five Thousand Six Hundred Seventy-Eight Only');
assert.strictEqual(say('100000', 'AED', { indian: true }), 'UAE Dirhams One Hundred Thousand Only');
assert.strictEqual(say('5', 'GBP', { capitals: true }), 'POUNDS STERLING FIVE ONLY');
assert.ok(inWords('-1', 'AED').error);
assert.ok(inWords('1000000000000', 'AED').error);
console.log('Tests for the newer tools passed');
