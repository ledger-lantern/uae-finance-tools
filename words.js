/* Writes an amount of money in English words, for cheques, invoices and receipts. */
(function (root) {
  const MONEY = typeof require !== 'undefined' ? require('./money') : root.MONEY;

  const CURRENCIES = {
    AED: { name: 'UAE Dirhams', sub: ['Fil', 'Fils'] },
    USD: { name: 'US Dollars', sub: ['Cent', 'Cents'] },
    EUR: { name: 'Euros', sub: ['Cent', 'Cents'] },
    GBP: { name: 'Pounds Sterling', sub: ['Penny', 'Pence'] },
    SAR: { name: 'Saudi Riyals', sub: ['Halala', 'Halalas'] },
    INR: { name: 'Indian Rupees', sub: ['Paisa', 'Paise'] }
  };
  const ONES = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven',
    'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const WESTERN = [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand'], [100, 'Hundred']];
  const INDIAN = [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand'], [100, 'Hundred']];

  function words(n, scale) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
    const [size, name] = scale.find(([s]) => n >= s);
    const rest = n % size;
    return words(Math.floor(n / size), scale) + ' ' + name + (rest ? ' ' + words(rest, scale) : '');
  }

  function inWords(amountText, code, { indian = false, capitals = false } = {}) {
    const currency = CURRENCIES[code];
    const fils = MONEY.toFils(amountText);
    if (!currency) return { error: 'Choose a currency.' };
    if (fils === null) return { error: 'Enter a number with up to 2 decimals.' };
    if (fils < 0) return { error: 'Enter an amount of zero or more.' };
    if (fils >= 1e14) return { error: 'Enter an amount below one trillion.' };

    const scale = indian && code === 'INR' ? INDIAN : WESTERN;
    const whole = Math.floor(fils / 100), part = fils % 100;
    const tail = part ? words(part, scale) + ' ' + currency.sub[part === 1 ? 0 : 1] : '';
    let text;
    if (whole === 0 && part) text = tail + ' Only';
    else text = currency.name + ' ' + words(whole, scale) + (part ? ' and ' + tail : '') + ' Only';
    return { text: capitals ? text.toUpperCase() : text };
  }

  const api = { inWords, CURRENCIES };
  if (typeof module !== 'undefined') module.exports = api; else root.WORDS = api;
})(this);
