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
