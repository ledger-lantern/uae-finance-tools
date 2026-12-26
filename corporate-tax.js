/* A simple UAE Corporate Tax estimate (Federal Decree-Law 47 of 2022). All money is held in fils. */
(function (root) {
  const MONEY = typeof require !== 'undefined' ? require('./money') : root.MONEY;

  const NIL_BAND = 37500000;        // AED 375,000 of taxable income is taxed at 0%
  const RELIEF_REVENUE = 300000000; // Small Business Relief: revenue of AED 3,000,000 or less
  const RELIEF_LAST_DAY = '2029-12-31';

  function estimate(input) {
    const problems = [];
    const read = (key, label, { required = false, signed = false } = {}) => {
      const raw = String(input[key] === undefined ? '' : input[key]).trim();
      if (raw === '') {
        if (required) problems.push('Enter ' + label + '.');
        return 0;
      }
      const fils = MONEY.parseAmount(raw);
      if (fils === null) problems.push('Check ' + label + ': use a number with up to 2 decimals.');
      else if (!signed && fils < 0) problems.push('Check ' + label + ': it cannot be negative.');
      return fils || 0;
    };

    const revenue = read('revenue', 'revenue', { required: true });
    const profit = read('profit', 'profit before tax', { required: true, signed: true });
    const entertainment = read('entertainment', 'entertainment');
    const fines = read('fines', 'fines and penalties');
    const donations = read('donations', 'donations');
    const other = read('other', 'other adjustments', { signed: true });
    const losses = read('losses', 'losses brought forward');
    if (problems.length) return { error: problems[0] };

    const addEntertainment = Math.round(entertainment / 2);
    const adjusted = profit + addEntertainment + fines + donations + other;
    const nilBandLeft = (taxable) => Math.round(Math.max(0, taxable - NIL_BAND) * 9 / 100);

    const positive = Math.max(0, adjusted);
    const lossUsed = Math.min(losses, Math.floor(positive * 75 / 100));
    const taxable = adjusted - lossUsed;
    const standard = {
      lossUsed,
      taxable,
      tax: nilBandLeft(taxable),
      lossForward: losses - lossUsed + Math.max(0, -adjusted)
    };

    let reliefRefused = '';
    if (input.relief) {
      const end = String(input.periodEnd || '');
      if (end && end > RELIEF_LAST_DAY) reliefRefused = 'Small Business Relief only covers tax periods ending on or before 31 December 2029.';
      else if (revenue > RELIEF_REVENUE) reliefRefused = 'Small Business Relief needs revenue of AED 3,000,000 or less.';
    }
    const relieved = Boolean(input.relief) && !reliefRefused;
    const chosen = relieved ? { lossUsed: 0, taxable: 0, tax: 0, lossForward: losses } : standard;

    return Object.assign({
      revenue, profit, addEntertainment, fines, donations, other, adjusted,
      relieved, reliefRefused, taxWithoutRelief: standard.tax
    }, chosen);
  }

  const api = { estimate, NIL_BAND, RELIEF_REVENUE };
  if (typeof module !== 'undefined') module.exports = api; else root.CTAX = api;
})(this);
