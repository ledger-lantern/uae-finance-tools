# UAE VAT Summary

Turns a CSV of sales and purchases into VAT201-style boxes (1a to 14). It runs entirely in your browser: nothing is uploaded.

## Use
1. Download the files and open `index.html`.
2. Choose your CSV. Try `sample.csv` first (made-up figures).

## CSV columns
| Column | Values |
| --- | --- |
| type | `sale`, `purchase`, `tourist_refund`, `import_adjustment` |
| category | sales: `standard`, `zero`, `exempt`. purchases: `standard`, `reverse_charge`, `import` |
| emirate | required for standard rated sales |
| net_amount | AED, excluding VAT; negative for credit notes |
| vat_amount | AED; blank means 5% is applied and flagged |
| recoverable_vat | optional; `0` for blocked input tax such as entertainment |
| reference | optional |

## Limits
It does not cover the adjustment column, the profit margin scheme, partial exemption apportionment or designated zones. It is a working aid, not tax advice.

## Tests
`node test.js`

## Contributing
Issues and pull requests are welcome.
