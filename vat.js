/* Builds a UAE VAT201-style summary from a transaction CSV. All money is held in fils. */
(function (root) {
  const EMIRATES = {
    'abu dhabi': '1a', 'dubai': '1b', 'sharjah': '1c', 'ajman': '1d',
    'umm al quwain': '1e', 'ras al khaimah': '1f', 'fujairah': '1g'
  };
  const LABELS = {
    '1a': 'Standard rated supplies in Abu Dhabi', '1b': 'Standard rated supplies in Dubai',
    '1c': 'Standard rated supplies in Sharjah', '1d': 'Standard rated supplies in Ajman',
    '1e': 'Standard rated supplies in Umm Al Quwain', '1f': 'Standard rated supplies in Ras Al Khaimah',
    '1g': 'Standard rated supplies in Fujairah', '2': 'Tax refunds to tourists',
    '3': 'Supplies subject to reverse charge', '4': 'Zero rated supplies', '5': 'Exempt supplies',
    '6': 'Goods imported into the UAE', '7': 'Adjustments to goods imported', '8': 'Total outputs',
    '9': 'Standard rated expenses', '10': 'Reverse charge supplies (recoverable)', '11': 'Total inputs',
    '12': 'Total due tax', '13': 'Total recoverable tax', '14': 'Net VAT payable (negative = refundable)'
  };
  const COLUMNS = ['type', 'category', 'emirate', 'net_amount', 'vat_amount', 'recoverable_vat', 'reference'];

  function parseCsv(text) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (quoted) throw new Error('The file has an unclosed quote.');
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function toFils(value) {
    const s = value.replace(/,/g, '').trim();
    const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(s);
    if (!m) return null;
    const fils = Number(m[2]) * 100 + Number((m[3] || '').padEnd(2, '0'));
    return m[1] ? -fils : fils;
  }

  const fivePercent = (fils) => Math.sign(fils) * Math.round(Math.abs(fils) * 5 / 100);

  function summarise(text) {
    const errors = [], warnings = [], boxes = {};
    for (const k of Object.keys(LABELS)) boxes[k] = { amount: 0, vat: 0 };
    const add = (box, amount, vat) => { boxes[box].amount += amount; boxes[box].vat += vat; };

    let rows;
    try { rows = parseCsv(text); } catch (e) { return { errors: [e.message], warnings, boxes: null }; }
    const header = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const missing = ['type', 'category', 'emirate', 'net_amount', 'vat_amount'].filter((c) => !header.includes(c));
    if (missing.length) return { errors: ['Missing columns: ' + missing.join(', ')], warnings, boxes: null };

    let count = 0;
    rows.forEach((cells, i) => {
      if (cells.every((c) => c.trim() === '')) return;
      const line = i + 2;
      const get = (name) => (header.includes(name) ? (cells[header.indexOf(name)] || '').trim() : '');
      const fail = (msg) => errors.push('Line ' + line + ': ' + msg);
      const type = get('type').toLowerCase();
      const category = get('category').toLowerCase();
      const net = toFils(get('net_amount'));
      if (net === null) return fail('net_amount is not a number with up to 2 decimals.');

      const noVat = (type === 'sale' && (category === 'zero' || category === 'exempt'));
      let vat = get('vat_amount') === '' ? null : toFils(get('vat_amount'));
      if (get('vat_amount') !== '' && vat === null) return fail('vat_amount is not a number with up to 2 decimals.');
      if (vat === null) {
        vat = noVat ? 0 : fivePercent(net);
        if (!noVat) warnings.push('Line ' + line + ': vat_amount was blank, so 5% was used.');
      }
      if (noVat && vat !== 0) return fail(category + ' sales cannot carry VAT.');
      if (!noVat && Math.abs(vat - fivePercent(net)) > 1) warnings.push('Line ' + line + ': VAT is not 5% of the net amount.');

      let recoverable = get('recoverable_vat') === '' ? vat : toFils(get('recoverable_vat'));
      if (recoverable === null) return fail('recoverable_vat is not a number with up to 2 decimals.');
      if (type === 'purchase' && (Math.abs(recoverable) > Math.abs(vat) || recoverable * vat < 0)) {
        return fail('recoverable_vat must be between 0 and vat_amount.');
      }

      if (type === 'sale' && category === 'standard') {
        const box = EMIRATES[get('emirate').toLowerCase()];
        if (!box) return fail('a standard rated sale needs one of the seven emirates.');
        add(box, net, vat);
      } else if (type === 'sale' && category === 'zero') add('4', net, 0);
      else if (type === 'sale' && category === 'exempt') add('5', net, 0);
      else if (type === 'tourist_refund') add('2', -net, -vat);
      else if (type === 'purchase' && category === 'standard') {
        if (recoverable !== 0) add('9', net, recoverable);
      } else if (type === 'purchase' && (category === 'reverse_charge' || category === 'import')) {
        add(category === 'import' ? '6' : '3', net, vat);
        if (recoverable !== 0) add('10', net, recoverable);
      } else if (type === 'import_adjustment') add('7', net, vat);
      else return fail('unknown type and category: "' + type + '" / "' + category + '".');
      count++;
    });

    if (!count && !errors.length) errors.push('No transactions found.');
    if (errors.length) return { errors, warnings, boxes: null };

    for (const k of ['1a', '1b', '1c', '1d', '1e', '1f', '1g', '2', '3', '4', '5', '6', '7']) add('8', boxes[k].amount, boxes[k].vat);
    for (const k of ['9', '10']) add('11', boxes[k].amount, boxes[k].vat);
    boxes['12'].vat = boxes['8'].vat;
    boxes['13'].vat = boxes['11'].vat;
    boxes['14'].vat = boxes['12'].vat - boxes['13'].vat;
    return { errors, warnings, boxes, count };
  }

  const format = (fils) => (fils < 0 ? '-' : '') +
    (Math.abs(fils) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Splits an amount at 5%: inclusive=true means VAT is already inside the amount.
  function splitVat(fils, inclusive) {
    if (inclusive) {
      const vat = Math.sign(fils) * Math.round(Math.abs(fils) * 5 / 105);
      return { net: fils - vat, vat, gross: fils };
    }
    const vat = fivePercent(fils);
    return { net: fils, vat, gross: fils + vat };
  }

  const api = { summarise, parseCsv, toFils, format, splitVat, LABELS, COLUMNS };
  if (typeof module !== 'undefined') module.exports = api; else root.VAT = api;
})(this);
