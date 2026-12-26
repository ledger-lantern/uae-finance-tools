/* UAE private sector gratuity, Federal Decree-Law 33 of 2021, Article 51 (full-time expatriates). */
(function (root) {
  const VAT = typeof require !== 'undefined' ? require('./vat') : root.VAT;
  const DAY = 86400000;

  function toDay(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '');
    if (!m) return null;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return new Date(t).toISOString().slice(0, 10) === text ? t / DAY : null;
  }

  function addYears(day, n) {
    const d = new Date(day * DAY);
    return Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate()) / DAY;
  }

  function calculate({ basic, start, end, unpaidDays }) {
    const basicFils = VAT.toFils(String(basic || ''));
    if (basicFils === null || basicFils <= 0) return { error: 'Enter your monthly basic salary.' };
    const first = toDay(start), last = toDay(end);
    if (first === null || last === null) return { error: 'Enter both dates.' };
    if (last < first) return { error: 'The last working day is before the start date.' };
    const unpaid = unpaidDays === undefined || unpaidDays === '' ? 0 : Number(unpaidDays);
    if (!Number.isInteger(unpaid) || unpaid < 0 || unpaid > last - first) {
      return { error: 'Unpaid days must be a whole number smaller than the service period.' };
    }

    const stop = last - unpaid + 1; // the day after the last counted day
    let years = 0;
    while (addYears(first, years + 1) <= stop) years++;
    const extraDays = stop - addYears(first, years);
    if (years < 1) return { eligible: false, years, extraDays, amount: 0, capped: false };

    const service = years + extraDays / 365;
    const gratuityDays = 21 * Math.min(service, 5) + 30 * Math.max(service - 5, 0);
    const full = Math.round(basicFils / 30 * gratuityDays);
    const cap = basicFils * 24;
    return { eligible: true, years, extraDays, gratuityDays, amount: Math.min(full, cap), capped: full > cap };
  }

  const api = { calculate };
  if (typeof module !== 'undefined') module.exports = api; else root.GRATUITY = api;
})(this);
