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

Dates are `YYYY-MM-DD` or `DD/MM/YYYY`.

## Limits

These are working aids, not legal or tax advice. Each page says how its figures are worked out and what it leaves out. Tax and labour rules were last checked in December 2026.

## Run it yourself

Download the files and open `index.html`. The "Use sample data" buttons need a web server, for example `python3 -m http.server`. Run the tests with `node test.js`.

## Contributing

Found a mistake or want a tool added? Open an issue or a pull request. Calculations live in their own `.js` files, each with tests in `test.js`.

## Licence

Code: [MIT](LICENSE). Fonts: Zilla Slab and IBM Plex Sans under the [SIL Open Font License](FONT-LICENSES.txt).
