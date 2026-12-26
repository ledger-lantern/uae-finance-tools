/* Sorts unpaid invoices into age bands by days past the due date. All money is held in fils. */
(function (root) {
  const MONEY = typeof require !== 'undefined' ? require('./money') : root.MONEY;
  const LIMITS = [30, 60, 90];
  const labelsFor = (l) => ['Not yet due', `1–${l[0]} days`, `${l[0] + 1}–${l[1]} days`, `${l[1] + 1}–${l[2]} days`, `Over ${l[2]} days`];
  const BANDS = labelsFor(LIMITS);
  const bandFor = (days, l) => (days <= 0 ? 0 : days <= l[0] ? 1 : days <= l[1] ? 2 : days <= l[2] ? 3 : 4);

  function ageing(text, asOfText, termsDays, limits) {
    const errors = [], warnings = [];
    const asOf = MONEY.parseDate(asOfText);
    if (asOf === null) return { errors: ['Choose the date to age the invoices at.'], warnings };
    const lim = limits === undefined ? LIMITS : limits;
    if (!Array.isArray(lim) || lim.length !== 3 || !lim.every((n) => Number.isInteger(n) && n >= 1) || !(lim[0] < lim[1] && lim[1] < lim[2])) {
      return { errors: ['Age band limits must be three whole numbers of days, each larger than the one before.'], warnings };
    }
    const terms = Number.isInteger(termsDays) && termsDays >= 0 ? termsDays : 30;

    let table;
    try { table = MONEY.readTable(text); } catch (e) { return { errors: [e.message], warnings }; }
    const missing = ['customer', 'invoice', 'date', 'amount'].filter((c) => !table.header.includes(c));
    if (missing.length) return { errors: ['Missing columns: ' + missing.join(', ')], warnings };

    const customers = new Map(), overdue = [];
    let later = 0, read = 0;
    table.records.forEach(({ line, get }) => {
      const fail = (msg) => errors.push('Line ' + line + ': ' + msg);
      const name = get('customer');
      if (!name) return fail('customer is blank.');
      const issued = MONEY.parseDate(get('date'));
      if (issued === null) return fail('date must be YYYY-MM-DD or DD/MM/YYYY.');
      const due = get('due_date') ? MONEY.parseDate(get('due_date')) : issued + terms;
      if (due === null) return fail('due_date must be YYYY-MM-DD or DD/MM/YYYY.');
      const amount = MONEY.parseAmount(get('amount'));
      if (amount === null) return fail('amount is not a number with up to 2 decimals.');
      const paid = get('paid') ? MONEY.parseAmount(get('paid')) : 0;
      if (paid === null) return fail('paid is not a number with up to 2 decimals.');
      read++;
      if (issued > asOf) { later++; return; }
      const open = amount - paid;
      if (open === 0) return;
      if (amount > 0 && open < 0) warnings.push('Line ' + line + ': more was paid than the invoice amount.');

      const days = asOf - due;
      const band = bandFor(days, lim);
      if (!customers.has(name)) customers.set(name, { name, bands: [0, 0, 0, 0, 0], total: 0 });
      const entry = customers.get(name);
      entry.bands[band] += open;
      entry.total += open;
      if (days > 0 && open > 0) overdue.push({ customer: name, invoice: get('invoice'), due, days, amount: open });
    });

    if (!read && !errors.length) errors.push('No invoices found.');
    if (errors.length) return { errors, warnings };
    if (later) warnings.push(later + (later === 1 ? ' invoice' : ' invoices') + ' dated after the ageing date left out.');

    const list = [...customers.values()];
    const pastDue = (c) => c.total - c.bands[0];
    list.sort((a, b) => pastDue(b) - pastDue(a) || b.total - a.total || a.name.localeCompare(b.name));
    overdue.sort((a, b) => b.days - a.days || b.amount - a.amount);
    const bands = [0, 1, 2, 3, 4].map((i) => list.reduce((sum, c) => sum + c.bands[i], 0));
    const total = bands.reduce((a, b) => a + b, 0);
    return { errors, warnings, customers: list, bands, labels: labelsFor(lim), limits: lim, total, overdue };
  }

  function toCsv(result) {
    const row = (name, bands, total) => [name, ...bands.map(MONEY.csvNumber), MONEY.csvNumber(total)].join(',');
    const l = result.limits;
    return [['customer', 'not_yet_due', `days_1_${l[0]}`, `days_${l[0] + 1}_${l[1]}`, `days_${l[1] + 1}_${l[2]}`, `over_${l[2]}_days`, 'total'].join(',')]
      .concat(result.customers.map((c) => row(MONEY.csvText(c.name), c.bands, c.total)))
      .concat([row('"Total"', result.bands, result.total)])
      .join('\n') + '\n';
  }

  const api = { ageing, toCsv, BANDS };
  if (typeof module !== 'undefined') module.exports = api; else root.AGEING = api;
})(this);
