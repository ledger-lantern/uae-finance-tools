/* Small helpers shared by the pages. Calculations live in their own files. */
(function () {
  const $ = (id) => document.getElementById(id);
  const money = (fils) => MONEY.format(fils);
  const aed = (fils) => 'AED ' + MONEY.format(fils);

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  // A ruled line with its figure on the right.
  function line(label, value, cls) {
    const row = el('div', undefined, 'line' + (cls ? ' ' + cls : ''));
    row.append(el('span', label), el('span', value, 'value'));
    return row;
  }

  // The answer, over a double rule.
  function total(label, value, cls) {
    const row = el('div', undefined, 'total' + (cls ? ' ' + cls : ''));
    row.append(el('span', label, 'label'), el('span', value, 'value'));
    return row;
  }

  const empty = (text) => el('p', text, 'empty');
  const message = (text, kind) => el('p', text, 'msg ' + kind);

  // cells are strings; numeric lists the right-aligned columns; rowClass picks a class per row.
  function table(caption, heads, rows, { numeric = [], rowClass = () => '' } = {}) {
    const wrap = el('div', undefined, 'scroll'), t = el('table'), head = el('tr');
    t.append(el('caption', caption, 'sr'));
    heads.forEach((h, i) => {
      const th = el('th', h, numeric.includes(i) ? 'num' : '');
      th.scope = 'col';
      head.append(th);
    });
    t.append(head);
    rows.forEach((cells, r) => {
      const tr = el('tr', undefined, rowClass(r));
      cells.forEach((c, i) => {
        const td = el('td', c, numeric.includes(i) ? 'num' : /^\S{1,14}$/.test(c) ? 'tight' : '');
        if (numeric.includes(i) && c.startsWith('-')) td.className += ' neg';
        tr.append(td);
      });
      t.append(tr);
    });
    wrap.append(t);
    return wrap;
  }

  // The byte order mark lets Excel read names with accents or Arabic correctly.
  function downloadLink(label, filename, csv) {
    const a = el('a', label, 'button');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = filename;
    return a;
  }

  function printButton() {
    const b = el('button', 'Print or save as PDF', 'quiet');
    b.type = 'button';
    b.addEventListener('click', () => window.print());
    return b;
  }

  function copyButton(label, text) {
    const b = el('button', label);
    b.type = 'button';
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; }
      catch (e) { b.textContent = 'Copy blocked: select the text instead'; }
    });
    return b;
  }

  function actions(...items) {
    const row = el('div', undefined, 'actions');
    row.append(...items);
    return row;
  }

  async function sample(name) {
    const response = await fetch(name);
    if (!response.ok) throw new Error(name + ' could not be loaded.');
    return response.text();
  }

  // Today in the visitor's own time zone, as YYYY-MM-DD.
  function today() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  document.querySelectorAll('.drop').forEach((zone) => {
    const input = zone.querySelector('input[type=file]');
    const over = (on) => (event) => { event.preventDefault(); zone.classList.toggle('over', on); };
    zone.addEventListener('dragenter', over(true));
    zone.addEventListener('dragover', over(true));
    zone.addEventListener('dragleave', over(false));
    zone.addEventListener('drop', (event) => {
      over(false)(event);
      if (!event.dataTransfer.files.length) return;
      input.files = event.dataTransfer.files;
      input.dispatchEvent(new Event('change'));
    });
  });

  // On narrow screens, keep the current tool visible in the switcher.
  const current = document.querySelector('.switcher [aria-current]');
  if (current) {
    const list = current.closest('ul');
    list.scrollLeft = current.offsetLeft - list.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }

  window.UI = { $, el, money, aed, line, total, empty, message, table, downloadLink, printButton, copyButton, actions, sample, today };
})();
