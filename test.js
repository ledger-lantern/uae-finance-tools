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
