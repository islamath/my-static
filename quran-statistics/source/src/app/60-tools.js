/* ---- tools tab ---- */
function numberPanel() {
  const out = h('div'), T = S.tools;
  const paint = () => {
    clear(out); const n = Number(T.n);
    if (!Number.isSafeInteger(n) || n < 1) { append(out, [h('p', { class: 'note' }, t('enterPositiveInt'))]); return; }
    const f = QS.factorize(n), ds = n <= 1e12 ? QS.divisors(n) : [], prime = QS.isPrime(n), kv = h('dl', { class: 'kv' });
    const add = (k, v) => append(kv, [h('dt', null, k), h('dd', { class: 'num', style: 'text-align:start' }, v)]);
    add(t('kind'), n === 1 ? t('unitNumber') : prime ? t('prime') : t('composite'));
    if (n <= QS.SIEVE_MAX && n > 1) add(prime ? t('primeRank') : t('compositeRank'), fmt(prime ? QS.primeIndex(n) : QS.compositeIndex(n)));
    add(t('factorization'), n === 1 ? '1' : f.map(pe => pe[0] + (pe[1] > 1 ? '^' + pe[1] : '')).join(' × '));
    if (ds.length) { add(t('divisorsCount'), fmt(ds.length)); add(t('divisorsSum'), fmt(ds.reduce((a, b) => a + b, 0))); add(t('divisors'), ds.length <= 400 ? ds.join('  ') : ds.slice(0, 400).join('  ') + ' …'); }
    add(t('digitSum'), fmt(QS.digitSum(n))); add(t('digitalRoot'), fmt(QS.digitalRoot(n)));
    add(t('bases'), [2, 3, 4, 5, 6, 7, 8, 9].map(b => b + ': ' + QS.toBase(n, b)).join('   '));
    if (n <= 348513) add(t('nthPrime', fmt(n)), fmt(QS.nthPrime(n)));
    if (n <= 4000000) { const c = QS.nthComposite(n); if (c) add(t('nthComposite', fmt(n)), fmt(c)); }
    append(out, [kv]);
  };
  paint();
  return h('section', { class: 'panel' }, h('header', null, h('h2', null, t('numberTool'))),
    h('div', { class: 'row', style: 'margin-bottom:12px' }, input('tl-n', T.n, { type: 'number', min: 1, style: 'width:200px', oninput: e => { T.n = e.target.value; paint(); } }, t('naturalNumber')),
      button(t('useScopeLetters'), () => { T.n = String(scopeStats().letters); $('#tl-n').value = T.n; paint(); }, 'small'),
      button(t('useScopeWords'), () => { T.n = String(scopeStats().words); $('#tl-n').value = T.n; paint(); }, 'small')), out);
}
function divisionPanel() {
  const out = h('div'), T = S.tools;
  const paint = () => {
    clear(out); const a = Number(T.a), b = Number(T.b), d = QS.decimalExpansion(a, b, 3000);
    if (!d) { append(out, [h('p', { class: 'note' }, t('enterDivision'))]); return; }
    const kv = h('dl', { class: 'kv' }), add = (k, v) => append(kv, [h('dt', null, k), h('dd', { class: 'num', style: 'text-align:start' }, v)]);
    add(t('quotient'), d.int + (d.pre || d.rep ? '.' + d.pre + (d.rep ? '(' + d.rep + ')' : '') : '') + (d.cut ? '…' : ''));
    add(t('periodLength'), d.cut ? t('periodTooLong') : fmt(d.rep.length));
    if (d.rep) add(t('period'), d.rep);
    add(t('remainder'), fmt(a % b));
    append(out, [kv]);
  };
  paint();
  return h('section', { class: 'panel' }, h('header', null, h('h2', null, t('divisionTool'))),
    h('div', { class: 'row', style: 'margin-bottom:12px' }, input('tl-a', T.a, { type: 'number', min: 0, style: 'width:150px', oninput: e => { T.a = e.target.value; paint(); } }, t('dividend')),
      input('tl-b', T.b, { type: 'number', min: 1, style: 'width:150px', oninput: e => { T.b = e.target.value; paint(); } }, t('divisor'))), out);
}
function codePanel() {
  const out = h('div'), T = S.tools;
  const paint = () => {
    clear(out); const lm = ctx().lm, table = codeTable(), text = T.text.trim();
    if (!text) { append(out, [h('p', { class: 'muted' }, t('codeHelp'))]); return; }
    const ws = text.split(/\s+/), rows = ws.map((w, i) => ({ i: i + 1, w: w, letters: QS.countLetters(w, lm), code: QS.codeValue(w, lm, table) }));
    const total = rows.reduce((a, r) => a + r.code, 0);
    append(out, [h('div', { class: 'figures', style: 'margin-bottom:12px' },
      h('div', { class: 'fig' }, h('b', null, fmt(total)), h('span', null, t('codeValue'))),
      h('div', { class: 'fig' }, h('b', null, fmt(rows.reduce((a, r) => a + r.letters, 0))), h('span', null, t('letters'))),
      h('div', { class: 'fig' }, h('b', null, fmt(rows.length)), h('span', null, t('words'))),
      h('div', { class: 'fig' }, h('b', null, factorText(total).replace(/^.*= /, '')), h('span', null, t('factorization')))),
      dataTable({ cols: [{ key: 'i', label: '#', num: true, sort: false }, { key: 'w', label: t('word'), q: true, sort: false }, { key: 'letters', label: t('letters'), num: true, sum: true, sort: false }, { key: 'code', label: t('codeValue'), num: true, sum: true, sort: false }],
        rows: rows, total: true, per: 200, page: 0, onPage: () => {} })]);
  };
  const editor = h('div');
  const paintEditor = () => {
    clear(editor);
    if (S.code !== 'custom') return;
    const table = S.customCode || Object.assign({}, QS.CODES.jummal.table);
    append(editor, [h('div', { class: 'letters', style: 'margin:12px 0' }, QS.ALPHABET_28.split('').map((ch, i) => h('label', { class: 'lt', style: 'cursor:default', for: 'cc-' + i },
      h('span', { class: 'g' }, ch), h('input', { id: 'cc-' + i, class: 'inp', type: 'number', style: 'width:100%;min-height:30px;padding:2px 6px;text-align:center', value: table[ch] || 0,
        onchange: e => { table[ch] = +e.target.value || 0; S.customCode = table; store.set('customCode', table); cache.memo = {}; paint(); } }))))]);
  };
  paint(); paintEditor();
  return h('section', { class: 'panel' }, h('header', null, h('h2', null, t('codeTool'))),
    h('div', { class: 'row', style: 'margin-bottom:12px' },
      select('tl-code', Object.keys(QS.CODES).map(k => [k, S.lang === 'ar' ? QS.CODES[k].ar : QS.CODES[k].en]).concat([['custom', t('customCode')]]), S.code,
        v => { S.code = v; store.set('code', v); if (v === 'custom' && !S.customCode) { S.customCode = Object.assign({}, QS.CODES.jummal.table); store.set('customCode', S.customCode); } paint(); paintEditor(); }, t('codeUsed')),
      input('tl-text', T.text, { class: 'inp q-inp', style: 'flex:1 1 260px;min-width:0', placeholder: 'بسم الله الرحمن الرحيم', oninput: e => { T.text = e.target.value; paint(); } }, t('textToValue'))),
    editor, out);
}
function externalPanel() {
  const out = h('div'), T = S.tools;
  const paint = () => {
    clear(out); const text = T.ext.replace(/[\s ]+/g, ' ').trim();
    if (!text) return;
    const lm = ctx().lm, row = new Int32Array(256), letters = QS.countLetters(text, lm, row), hv = new Int32Array(9), har = QS.countHarakat(text, QS.harakatTable(0x652), hv), d = QS.countDots(text);
    const ws = text.split(' ').filter(w => QS.countLetters(w, lm) > 0), freq = new Map();
    ws.forEach(w => { const k = QS.stripMarks(w); freq.set(k, (freq.get(k) || 0) + 1); });
    const list = QS.countsToList(row), max = Math.max.apply(null, list.map(x => x.n).concat([1]));
    const fig = (v, label) => h('div', { class: 'fig' }, h('b', null, fmt(v)), h('span', null, label));
    append(out, [h('div', { class: 'figures', style: 'margin:12px 0' }, fig(ws.length, t('words')), fig(freq.size, t('uniqueWords')), fig(letters, t('letters')), fig(list.length, t('letterForms')), fig(har, t('harakat')), fig(d.dots, t('dots')),
      fig(QS.codeValue(text, lm, codeTable()), t('codeValue'))),
      h('div', { class: 'letters' }, list.map(x => h('div', { class: 'lt', style: 'cursor:default;--p:' + (x.n / max).toFixed(4) }, h('span', { class: 'g' }, x.ch), h('span', { class: 'n num' }, fmt(x.n)), h('span', { class: 'p' }, pct(x.n, letters))))),
      h('div', { class: 'row', style: 'margin-top:12px;max-height:200px;overflow:auto' }, Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).slice(0, 400).map(f => h('span', { class: 'chip' }, f[0] + ' ', num(f[1]))))]);
  };
  paint();
  return h('section', { class: 'panel' }, h('header', null, h('h2', null, t('externalTool'))),
    h('textarea', { id: 'tl-ext', class: 'inp', dir: 'auto', 'aria-label': t('externalTool'), placeholder: t('externalPlaceholder'), oninput: e => { T.ext = e.target.value; paint(); } }, T.ext), out);
}
function riwayatPanel() {
  const out = h('div');
  const run = async () => {
    append(clear(out), [h('p', { class: 'muted' }, t('loading'))]);
    try {
      const lm = ctx().lm, rows = [];
      for (const r of META.riwayat) {
        const m = await getMushaf(r.id), v = QS.viewTexts(m, 'uth'), hv = new Int32Array(9); let words = 0, letters = 0;
        for (let i = 0; i < m.n; i++) { words += QS.wordCount(v[i]); letters += QS.countLetters(v[i], lm); QS.countHarakat(v[i], m.harakat, hv); }
        rows.push({ name: S.lang === 'ar' ? r.ar : r.en, ayahs: m.n, words: words, letters: letters, har: hv[0] + hv[1] + hv[2] + hv[3] + hv[4] + hv[5] + hv[6] + hv[7], shadda: hv[4], sukun: hv[3] });
      }
      const cols = [{ key: 'name', label: t('riwaya'), sort: false }, { key: 'ayahs', label: t('ayahs'), num: true, sort: false }, { key: 'words', label: t('words'), num: true, sort: false },
        { key: 'letters', label: t('letters'), num: true, sort: false }, { key: 'har', label: t('harakat'), num: true, sort: false }, { key: 'shadda', label: t('h_shadda'), num: true, sort: false }, { key: 'sukun', label: t('h_sukun'), num: true, sort: false }];
      append(clear(out), [dataTable({ cols: cols, rows: rows, per: 20, page: 0, onPage: () => {} }),
        h('div', { class: 'row', style: 'margin-top:8px' }, button(t('copyTable'), () => copyText(toTSV(cols.map(c => c.label), rows.map(r => cols.map(c => r[c.key])))), 'small'))]);
    } catch (e) { append(clear(out), [h('p', { class: 'note' }, e.message)]); }
  };
  return h('section', { class: 'panel' }, h('header', null, h('h2', null, t('riwayatTool')), button(t('compute'), run, 'primary')), h('p', { class: 'muted', style: 'margin:0 0 10px' }, t('riwayatHelp')), out);
}
function renderTools(main) {
  append(main, [h('div', { class: 'grid2' }, numberPanel(), divisionPanel()), codePanel(), externalPanel(), riwayatPanel()]);
}
