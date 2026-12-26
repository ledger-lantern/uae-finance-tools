# UAE Finance Tools

Free tools for employees, small businesses and bookkeepers in the UAE. Everything runs in your browser: your figures and files are not uploaded.

**Use them online: https://ledger-lantern.github.io/uae-finance-tools/**

| Tool | What it does |
| --- | --- |
| Gratuity calculator | Estimates end of service pay under Article 51 of Federal Decree-Law 33 of 2021 |
| VAT calculator | Adds 5% VAT or takes it out of a total |
| VAT return summary | Turns a CSV of sales and purchases into VAT201 style boxes |
| Bank reconciliation | Matches a bank statement CSV to a books CSV and lists what is missing |

## VAT return summary CSV
| Column | Values |
| --- | --- |
| type | `sale`, `purchase`, `tourist_refund`, `import_adjustment` |
| category | sales: `standard`, `zero`, `exempt`. purchases: `standard`, `reverse_charge`, `import` |
| emirate | required for standard rated sales |
| net_amount | AED, excluding VAT; negative for credit notes |
| vat_amount | AED; blank means 5% is applied and flagged |
| recoverable_vat | optional; `0` for blocked input tax such as entertainment |

It does not cover the adjustment column, the profit margin scheme, partial exemption apportionment or designated zones.

## Limits
These are working aids, not legal or tax advice. Check results against the official rules before relying on them.

## Run locally
Download the files and open `index.html`. Tests: `node test.js`

## Contributing
Found a mistake or want a feature? Open an issue or a pull request.
