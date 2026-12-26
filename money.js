/* Shared money, date and CSV helpers. All money is held as whole fils (1/100 AED). */
(function (root) {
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

  // Reads a CSV into { header, records }, where each record knows its line number.
  function readTable(text) {
    const rows = parseCsv(text);
    const header = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const records = [];
    rows.forEach((cells, i) => {
      if (cells.every((c) => c.trim() === '')) return;
      const get = (name) => (header.includes(name) ? (cells[header.indexOf(name)] || '').trim() : '');
      records.push({ line: i + 2, get });
    });
    return { header, records };
  }

  function toFils(value) {
    const s = String(value).replace(/,/g, '').trim();
    const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(s);
    if (!m) return null;
    const fils = Number(m[2]) * 100 + Number((m[3] || '').padEnd(2, '0'));
    if (!Number.isSafeInteger(fils)) return null;
    return m[1] && fils ? -fils : fils;
  }

  // As toFils, and also reads (1,000.00) as a negative number.
  function parseAmount(value) {
    const s = String(value).trim();
    const bracketed = /^\((.*)\)$/.exec(s);
    if (!bracketed) return toFils(s);
    const n = toFils(bracketed[1]);
    return n === null || n < 0 ? null : -n;
  }

  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const MONTH_NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

  // YYYY-MM-DD, DD/MM/YYYY or DD-Mon-YYYY (month name short or full) to a day number; null if the date does not exist.
  function parseDate(text) {
    let y, m, d, r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text || '');
    if (r) { y = +r[1]; m = +r[2]; d = +r[3]; }
    else {
      r = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/.exec(text || '');
      if (r) { d = +r[1]; m = +r[2]; y = +r[3]; }
      else {
        r = /^(\d{1,2})[- ]([a-z]+)[- ](\d{4})$/i.exec(String(text || '').trim());
        if (!r) return null;
        const name = r[2].toLowerCase();
        m = MONTH_NAMES.includes(name) ? MONTH_NAMES.indexOf(name) + 1 : name === 'sept' ? 9 : MONTHS.indexOf(name) + 1;
        if (!m) return null;
        d = +r[1]; y = +r[3];
      }
    }
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
    return date.getTime() / 86400000;
  }

  const format = (fils) => (fils < 0 ? '-' : '') +
    (Math.abs(fils) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Text that starts like a formula is prefixed so spreadsheets do not run it.
  const csvText = (text) => '"' + (/^[=+\-@\t\r]/.test(text) ? "'" : '') + String(text).replace(/"/g, '""') + '"';
  const csvNumber = (fils) => (fils / 100).toFixed(2);

  const api = { parseCsv, readTable, toFils, parseAmount, parseDate, format, csvText, csvNumber };
  if (typeof module !== 'undefined') module.exports = api; else root.MONEY = api;
})(this);
