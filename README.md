# UAE finance tools

![UAE finance tools: tax, gratuity and bookkeeping tools for the UAE](card.png)

Eight free tools for employees, business owners and accountants in the UAE. Everything is worked out in your browser: your figures and files are not uploaded.

**Use them online: https://ledger-lantern.github.io/uae-finance-tools/**

| Area | Tool | What it does |
| --- | --- | --- |
| Tax | [Corporate tax estimator](https://ledger-lantern.github.io/uae-finance-tools/corporate-tax.html) | 0% and 9% bands, add-backs, losses and Small Business Relief |
| Tax | [VAT calculator](https://ledger-lantern.github.io/uae-finance-tools/vat-calculator.html) | Adds 5% VAT or takes it out of a total |
| Tax | [VAT return summary](https://ledger-lantern.github.io/uae-finance-tools/vat-summary.html) | Turns a CSV of sales and purchases into VAT201 style boxes |
| Pay | [Gratuity calculator](https://ledger-lantern.github.io/uae-finance-tools/gratuity.html) | End of service pay under Article 51 of Federal Decree-Law 33 of 2021 |
| Bookkeeping | [Bank reconciliation](https://ledger-lantern.github.io/uae-finance-tools/reconcile.html) | Matches a bank statement CSV to a books CSV |
| Bookkeeping | [Invoice ageing](https://ledger-lantern.github.io/uae-finance-tools/ageing.html) | Age bands by customer and a list of overdue invoices |
| Bookkeeping | [Prepayment schedule](https://ledger-lantern.github.io/uae-finance-tools/prepayment.html) | Spreads a prepaid cost by days or by equal months |
| Bookkeeping | [Amount in words](https://ledger-lantern.github.io/uae-finance-tools/words.html) | Writes amounts for cheques and invoices |

## CSV files

Each CSV tool has a sample file you can copy.

**VAT return summary** ([sample.csv](sample.csv))

| Column | Values |
| --- | --- |
| type | `sale`, `purchase`, `tourist_refund`, `import_adjustment` |
| category | sales: `standard`, `zero`, `exempt`. purchases: `standard`, `reverse_charge`, `import` |
| emirate | required for standard rated sales |
| net_amount | AED, excluding VAT; negative for credit notes |
| vat_amount | AED; blank means 5% is applied and flagged |
| recoverable_vat | optional; `0` for blocked input tax such as entertainment |

**Bank reconciliation** ([bank](sample-bank.csv), [books](sample-books.csv)): `date`, then either `amount` or `money_in` and `money_out`; `description` is optional.

**Invoice ageing** ([sample-invoices.csv](sample-invoices.csv)): `customer`, `invoice`, `date`, `amount`; `due_date` and `paid` are optional.

Dates are `YYYY-MM-DD`, `DD/MM/YYYY` or `DD-Mon-YYYY` (such as `05-Jan-2026` or `5 January 2026`).

## Use the calculations in your own code

The calculations have no dependencies and run in Node or the browser.

```sh
npm install github:ledger-lantern/uae-finance-tools
```

```js
const { gratuity, vat, words } = require('uae-finance-tools');

gratuity.calculate({ basic: '10000', start: '2021-01-01', end: '2026-12-31' }).amount;
// 4500000 fils, which is AED 45,000.00

vat.splitVat(105000, true);
// { net: 100000, vat: 5000, gross: 105000 }  (a total that includes VAT)

words.inWords('1250.50', 'AED').text;
// 'UAE Dirhams One Thousand Two Hundred Fifty and Fifty Fils Only'
```

## Limits

These are working aids, not legal or tax advice. Each page says how its figures are worked out and what it leaves out. Tax and labour rules were last checked in December 2026.

## Run it yourself

Download the files and open `index.html`. The "Use sample data" buttons need a web server, for example `python3 -m http.server`. Run the tests with `node test.js`.

## Contributing

Found a mistake or want a tool added? See [CONTRIBUTING.md](CONTRIBUTING.md), or pick up an [open issue](https://github.com/ledger-lantern/uae-finance-tools/issues).

## Other projects

- [Pocket Ledger](https://github.com/ledger-lantern/pocket-ledger), an expense tracker that keeps everything on your device
- [Tide](https://github.com/ledger-lantern/tide), a small sailing game
- [Living World](https://github.com/ledger-lantern/living-world), an early 3D life game

## Licence

Code: [MIT](LICENSE). Fonts: Zilla Slab and IBM Plex Sans under the [SIL Open Font License](FONT-LICENSES.txt).
