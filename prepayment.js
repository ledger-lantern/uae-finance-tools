/* Spreads a prepaid cost over the months it covers. All money is held in fils. */
(function (root) {
  const MONEY = typeof require !== 'undefined' ? require('./money') : root.MONEY;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY = 86400000;
  const dayOf = (y, m, d) => Date.UTC(y, m, d) / DAY;

  function schedule({ amount, start, end, method }) {
    const total = MONEY.toFils(amount || '');
    if (total === null || total <= 0) return { error: 'Enter the amount paid.' };
    const first = MONEY.parseDate(start), last = MONEY.parseDate(end);
    if (first === null || last === null) return { error: 'Enter the first and last day covered.' };
    if (last < first) return { error: 'The last day is before the first day.' };

    const months = [];
    const from = new Date(first * DAY);
    for (let y = from.getUTCFullYear(), m = from.getUTCMonth(); dayOf(y, m, 1) <= last; m === 11 ? (y++, m = 0) : m++) {
      const open = dayOf(y, m, 1), close = dayOf(y, m + 1, 1) - 1;
      months.push({
        month: y + '-' + String(m + 1).padStart(2, '0'),
        label: MONTHS[m] + ' ' + y,
        days: Math.min(close, last) - Math.max(open, first) + 1,
        whole: first <= open && last >= close
      });
      if (months.length > 600) return { error: 'The period is longer than 50 years.' };
    }
    const byMonth = method === 'months';
    if (byMonth && !months.every((x) => x.whole)) {
      return { error: 'Equal months needs a period from the 1st of a month to the last day of a month. Choose “By days” instead.' };
    }

    const totalDays = last - first + 1;
    let days = 0, charged = 0;
    const rows = months.map((x, i) => {
      days += x.days;
      // Rounding the running total keeps the schedule adding back to the exact amount.
      const upTo = Math.round(byMonth ? total * (i + 1) / months.length : total * days / totalDays);
      const expense = upTo - charged;
      charged = upTo;
      return { month: x.month, label: x.label, days: x.days, expense, balance: total - charged };
    });
    return { total, totalDays, rows };
  }

  function toCsv(result) {
    return ['month,days,expense,prepaid_balance']
      .concat(result.rows.map((r) => [r.month, r.days, MONEY.csvNumber(r.expense), MONEY.csvNumber(r.balance)].join(',')))
      .join('\n') + '\n';
  }

  const api = { schedule, toCsv };
  if (typeof module !== 'undefined') module.exports = api; else root.PREPAY = api;
})(this);
