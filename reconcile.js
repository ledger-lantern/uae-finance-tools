/* Matches bank statement lines to book entries by exact amount and nearby date. */
(function (root) {
  const MONEY = typeof require !== 'undefined' ? require('./money') : root.MONEY;
  const { parseCsv, parseDate: toDay, parseAmount: toAmount, csvText: cell } = MONEY;

  function load(text, label, debitIsIn) {
    const errors = [], items = [];
    let rows;
    try { rows = parseCsv(text); } catch (e) { return { errors: [label + ': ' + e.message], items }; }
    const header = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const has = (name) => header.includes(name);
    if (!has('date') || !(has('amount') || (has('money_in') && has('money_out')) || (has('debit') && has('credit')))) {
      return { errors: [label + ': needs a date column, and either amount, both money_in and money_out, or both debit and credit.'], items };
    }
    rows.forEach((cells, i) => {
      if (cells.every((c) => c.trim() === '')) return;
      const get = (name) => (has(name) ? (cells[header.indexOf(name)] || '').trim() : '');
      const fail = (msg) => errors.push(label + ' line ' + (i + 2) + ': ' + msg);
      const day = toDay(get('date'));
      if (day === null) return fail('date must be YYYY-MM-DD or DD/MM/YYYY.');
      let amount;
      if (has('amount')) amount = toAmount(get('amount'));
      else {
        const useDebit = !has('money_in');
        const moneyIn = get(useDebit ? (debitIsIn ? 'debit' : 'credit') : 'money_in');
        const moneyOut = get(useDebit ? (debitIsIn ? 'credit' : 'debit') : 'money_out');
        const a = moneyIn === '' ? 0 : toAmount(moneyIn), b = moneyOut === '' ? 0 : toAmount(moneyOut);
        amount = (moneyIn === '' && moneyOut === '') || a === null || b === null || a < 0 || b < 0 ? null : a - b;
      }
      if (amount === null) return fail('the amount could not be read.');
      items.push({ date: get('date'), day, description: get('description'), amount });
    });
    if (!items.length && !errors.length) errors.push(label + ': no transactions found.');
    return { errors, items };
  }

  const words = (text) => new Set((text.toLowerCase().match(/[a-z0-9]{3,}/g) || []));

  function reconcile(bankText, booksText, tolerance) {
    const bank = load(bankText, 'Bank file', false), books = load(booksText, 'Books file', true);
    const errors = bank.errors.concat(books.errors);
    if (errors.length) return { errors };
    const days = Number.isInteger(tolerance) && tolerance >= 0 ? tolerance : 3;

    const byAmount = new Map();
    books.items.forEach((item, j) => {
      if (!byAmount.has(item.amount)) byAmount.set(item.amount, []);
      byAmount.get(item.amount).push(j);
    });
    const pairs = [];
    bank.items.forEach((item, i) => {
      const mine = words(item.description);
      (byAmount.get(item.amount) || []).forEach((j) => {
        const other = books.items[j];
        const gap = Math.abs(item.day - other.day);
        if (gap > days) return;
        const shared = [...words(other.description)].filter((w) => mine.has(w)).length;
        pairs.push({ i, j, gap, shared });
      });
    });
    // Closest dates first, then the most words in common.
    pairs.sort((a, b) => a.gap - b.gap || b.shared - a.shared ||
      bank.items[a.i].day - bank.items[b.i].day || books.items[a.j].day - books.items[b.j].day || a.i - b.i || a.j - b.j);

    const usedBank = new Set(), usedBooks = new Set(), matched = [];
    pairs.forEach(({ i, j }) => {
      if (usedBank.has(i) || usedBooks.has(j)) return;
      usedBank.add(i); usedBooks.add(j);
      matched.push({ bank: bank.items[i], books: books.items[j] });
    });
    matched.sort((a, b) => a.bank.day - b.bank.day);
    const bankOnly = bank.items.filter((_, i) => !usedBank.has(i));
    const booksOnly = books.items.filter((_, j) => !usedBooks.has(j));
    const sum = (list) => list.reduce((total, x) => total + x.amount, 0);
    return {
      errors, matched, bankOnly, booksOnly,
      totals: { bank: sum(bank.items), books: sum(books.items), difference: sum(bank.items) - sum(books.items) }
    };
  }

  function toCsv(result) {
    const line = (status, x) => [status, x.date, cell(x.description), (x.amount / 100).toFixed(2)].join(',');
    return ['status,date,description,amount']
      .concat(result.bankOnly.map((x) => line('in bank only', x)))
      .concat(result.booksOnly.map((x) => line('in books only', x)))
      .concat(result.matched.map((m) => line('matched', m.bank)))
      .join('\n') + '\n';
  }

  const api = { reconcile, toCsv };
  if (typeof module !== 'undefined') module.exports = api; else root.RECON = api;
})(this);
