# Contributing

Thank you for helping. Corrections to the tax and labour rules are the most valuable thing you can send.

## Report a wrong figure

Open an issue with:

1. The tool and the figures you entered (use made-up numbers, never real client or payroll data).
2. What you got and what you expected.
3. The article, decision or official page that supports the expected figure.

## Change the code

1. Fork the repository and make a branch.
2. Calculations live in their own `.js` files (`vat.js`, `gratuity.js`, `corporate-tax.js` and so on). Pages are plain HTML using `style.css` and `app.js`.
3. Add a test to `test.js` for any change to a calculation, then run `node test.js`.
4. Open a pull request that says what changed and why.

## House rules

- No dependencies, build step, tracking or uploading: figures stay in the browser.
- Keep money in whole fils, never floating point dirhams.
- Say on the page what a tool does not cover.
- Write for someone who is not an accountant.
