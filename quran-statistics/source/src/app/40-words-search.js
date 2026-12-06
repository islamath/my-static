/* ---- words tab ---- */
function wordLetters(w) { const c = ctx(); return S.view === 'skel' ? w.length : QS.countLetters(w, c.lm); }
function wordRows() {
  const W = S.words;
  return memo(['words', W.mode, W.ignoreWaqf, S.code].join('|'), () => {
    const c = ctx(), table = codeTable(), rows = [];
    if (W.mode === 'summary') {
      QS.summarizeWords(c.disp, S.scope, W.ignoreWaqf ? QS.wordKey : null).forEach((e, w) => {
        rows.push({ i: rows.length + 1, w: w, n: e.n, a: e.first[0], k: e.first[1], letters: wordLetters(w), code: QS.codeValue(w, c.lm, table) });
      });
    } else {
      for (let x = 0; x < S.scope.length; x++) {
        const a = S.scope[x], ws = c.disp[a].split(' ');
        for (let k = 0; k < ws.length; k++) if (ws[k]) rows.push({ i: rows.length + 1, w: ws[k], a: a, k: k, surah: M.surahOf[a], ayah: M.ayahNo[a], wno: k + 1 });
      }
    }
    return rows;
  });
}
function renderWords(main) {
  const W = S.words, all = wordRows(); let rows = all;
  if (W.filter.trim()) {
    const re = QS.compileTerm(W.filter, { boundary: W.pos, sukun: M.sukun, dagger: true, unifyAlif: true });
    if (re) rows = rows.filter(r => { re.lastIndex = 0; return re.test(r.w); });
  }
  if (W.mode === 'summary' && W.min > 1) rows = rows.filter(r => r.n >= W.min);
  if (W.sort === 'freq') rows = rows.slice().sort((a, b) => (b.n || 0) - (a.n || 0));
  else if (W.sort === 'alpha') rows = rows.slice().sort((a, b) => QS.stripMarks(a.w).localeCompare(QS.stripMarks(b.w), 'ar'));
  else if (W.sort === 'letters') rows = rows.slice().sort((a, b) => wordLetters(b.w) - wordLetters(a.w));
  const total = scopeStats().words;
  const cols = W.mode === 'summary' ? [
    { key: 'i', label: '#', num: true, sort: false }, { key: 'w', label: t('word'), q: true, sort: false },
    { key: 'n', label: t('frequency'), num: true, sort: false }, { key: 'p', label: '%', num: true, sort: false, render: r => pct(r.n, total) },
    { key: 'letters', label: t('letters'), num: true, sort: false }, { key: 'code', label: t('codeValue'), num: true, sort: false },
    { key: 'first', label: t('firstOccurrence'), sort: false, render: r => ref(r.a) }
  ] : [
    { key: 'i', label: '#', num: true, sort: false }, { key: 'w', label: t('word'), q: true, sort: false },
    { key: 'surah', label: t('surah'), sort: false, render: r => surahName(r.surah) }, { key: 'ayah', label: t('ayahNo'), num: true, sort: false },
    { key: 'wno', label: t('wordNo'), num: true, sort: false }, { key: 'letters', label: t('letters'), num: true, sort: false, render: r => fmt(wordLetters(r.w)) }
  ];
  const data = () => W.mode === 'summary'
    ? { headers: ['#', t('word'), t('frequency'), t('letters'), t('codeValue'), t('firstOccurrence')], rows: rows.map(r => [r.i, r.w, r.n, r.letters, r.code, ref(r.a)]) }
    : { headers: ['#', t('word'), t('surah'), t('ayahNo'), t('wordNo'), t('letters')], rows: rows.map(r => [r.i, r.w, surahName(r.surah), r.ayah, r.wno, wordLetters(r.w)]) };
  const sorts = [['order', t('sortOrder')], ['alpha', t('sortAlpha')], ['letters', t('sortLetters')]].concat(W.mode === 'summary' ? [['freq', t('sortFreq')]] : []);
  if (!sorts.some(s => s[0] === W.sort)) W.sort = 'order';
  const rerender = () => { W.page = 0; renderAll(); };
  append(main, [h('section', { class: 'panel' },
    h('header', null, h('h2', null, t('wordsTitle')), exportButtons(data, 'quran-words')),
    h('div', { class: 'row', style: 'margin-bottom:12px' },
      select('wd-mode', [['summary', t('wordsSummary')], ['detail', t('wordsDetail')]], W.mode, v => { W.mode = v; rerender(); }, t('listing')),
      input('wd-filter', W.filter, { class: 'inp q-inp', style: 'width:170px', placeholder: 'رحم', onchange: e => { W.filter = e.target.value; rerender(); } }, t('filterWords')),
      select('wd-pos', [['any', t('posAny')], ['start', t('posStart')], ['end', t('posEnd')], ['word', t('posWhole')]], W.pos, v => { W.pos = v; rerender(); }, t('position')),
      W.mode === 'summary' ? input('wd-min', W.min, { type: 'number', min: 1, style: 'width:90px', onchange: e => { W.min = Math.max(1, +e.target.value || 1); rerender(); } }, t('minFrequency')) : null,
      select('wd-sort', sorts, W.sort, v => { W.sort = v; rerender(); }, t('sorting')),
      h('div', { class: 'checks' }, check('wd-waqf', t('ignoreWaqf'), W.ignoreWaqf, v => { W.ignoreWaqf = v; rerender(); }, S.view !== 'uth' || W.mode !== 'summary'))),
    h('p', { class: 'row muted', style: 'margin:0 0 12px' },
      h('span', { class: 'chip' }, t('wordsCount', fmt(total))), W.mode === 'summary' ? h('span', { class: 'chip' }, t('uniqueCount', fmt(all.length))) : null,
      rows.length !== all.length ? h('span', { class: 'chip on' }, t('matchingRows', fmt(rows.length), fmt(all.length))) : null, t('wordsHelp')),
    dataTable({ cols: cols, rows: rows, page: W.page, per: 100, onPage: p => { W.page = p; renderAll(); window.scrollTo(0, 0); },
      onRow: r => { S.search.q = S.view === 'skel' ? '' : QS.stripMarks(QS.wordKey(r.w)); S.search.boundary = 'word'; S.search.res = null; S.tab = 'search'; if (S.search.q) runSearch(); go('search'); } }))]);
}

/* ---- search tab ---- */
function searchOpts() {
  const s = S.search;
  return { boundary: s.boundary, exact: s.exact, allowShadda: s.allowShadda, dagger: s.dagger, ignoreSpaces: s.ignoreSpaces, unifyAlif: s.unifyAlif, unifyHamza: s.unifyHamza,
    unifyWaw: s.unifyWaw, unifyYa: s.unifyYa, unifyHa: s.unifyHa, sukun: M.sukun };
}
function searchKey() { return ctx().key + '#' + S.scopeV + '#' + S.search.inScope + '#' + JSON.stringify(searchOpts()); }
function runSearch() {
  const s = S.search, c = ctx();
  if (S.view === 'skel') { s.res = null; return; }
  let cq;
  try { cq = QS.compileQuery(s.q, searchOpts()); } catch (e) { s.res = null; toast(t('badQuery')); return; }
  if (!cq.alts.length) { s.res = null; if (s.q.trim()) toast(t('badQuery')); return; }
  const domain = s.inScope ? S.scope : allAyahs(), hits = []; let occ = 0;
  for (let i = 0; i < domain.length; i++) {
    const r = QS.runQuery(cq, c.disp[domain[i]]);
    if (r) { hits.push({ a: domain[i], r: r }); occ += r.length; }
  }
  s.res = { q: s.q, hits: hits, occ: occ, key: searchKey(), domain: domain.length }; s.page = 0;
}
function insertAtCursor(el, text) {
  const a = el.selectionStart == null ? el.value.length : el.selectionStart, b = el.selectionEnd == null ? a : el.selectionEnd;
  el.value = el.value.slice(0, a) + text + el.value.slice(b); el.focus(); el.selectionStart = el.selectionEnd = a + text.length;
  S.search.q = el.value;
}
function renderSearch(main) {
  const s = S.search;
  if (s.res && s.res.key !== searchKey() && s.q.trim()) runSearch();
  const box = input('sr-q', s.q, { class: 'inp q-inp', style: 'flex:1 1 260px;min-width:0', placeholder: t('searchPlaceholder'), 'aria-label': t('searchQuery'),
    oninput: e => { s.q = e.target.value; }, onkeydown: e => { if (e.key === 'Enter') { runSearch(); renderAll(); } } });
  const key = (label, text, title) => button(label, () => insertAtCursor(box, text), 'small', { title: title, class: 'btn small' + (title ? '' : ' q') });
  const opt = (id, k, label) => check(id, label, s[k], v => { s[k] = v; if (s.res) { runSearch(); renderAll(); } });
  append(main, [h('section', { class: 'panel' },
    h('header', null, h('h2', null, t('searchTitle'))),
    S.view === 'skel' ? h('p', { class: 'note' }, t('noSearchSkel')) : null,
    h('div', { class: 'row' }, box, button(t('searchGo'), () => { runSearch(); renderAll(); }, 'primary')),
    h('div', { class: 'row', style: 'margin-top:8px' },
      key('؟', '؟', t('symAny')), key('*', '*', t('symMany')), key('.', ' . ', t('symAnd')), key('،', ' ، ', t('symOr')), key('−', ' -', t('symNot')),
      ['َ', 'ُ', 'ِ', 'ْ', 'ّ', 'ً', 'ٌ', 'ٍ'].map(m => button('ـ' + m, () => insertAtCursor(box, m), 'small', { style: 'font-family:var(--quran);font-size:1.2rem;min-width:38px' }))),
    h('div', { class: 'row', style: 'margin-top:12px' },
      select('sr-bound', [['any', t('posAny')], ['word', t('posWhole')], ['start', t('posStart')], ['end', t('posEnd')], ['ayahStart', t('posAyahStart')], ['ayahEnd', t('posAyahEnd')]], s.boundary, v => { s.boundary = v; if (s.res) { runSearch(); renderAll(); } }, t('matchPosition')),
      h('div', { class: 'checks' },
        opt('sr-scope', 'inScope', t('optInScope')), opt('sr-exact', 'exact', t('optExact')), opt('sr-shadda', 'allowShadda', t('optShadda')), opt('sr-dagger', 'dagger', t('optDagger')),
        opt('sr-spaces', 'ignoreSpaces', t('optSpaces')), opt('sr-alif', 'unifyAlif', t('optAlif')), opt('sr-hamza', 'unifyHamza', t('optHamza')), opt('sr-waw', 'unifyWaw', t('optWaw')),
        opt('sr-ya', 'unifyYa', t('optYa')), opt('sr-ha', 'unifyHa', t('optHa')))),
    h('p', { class: 'muted', style: 'margin:10px 0 0' }, t('searchHelp')))]);
  const res = s.res;
  if (!res) return;
  const c = ctx(), surahs = new Map(); res.hits.forEach(x => { const k = M.surahOf[x.a]; surahs.set(k, (surahs.get(k) || 0) + x.r.length); });
  const fig = (v, label) => h('div', { class: 'fig' }, h('b', null, typeof v === 'number' ? fmt(v) : v), h('span', null, label));
  const per = 50, pages = Math.max(1, Math.ceil(res.hits.length / per)), page = Math.min(s.page, pages - 1);
  const keys = Array.from(surahs.keys()).sort((a, b) => a - b);
  const data = () => ({ headers: [t('surah'), t('ayahNo'), t('count'), t('text')], rows: res.hits.map(x => [surahName(M.surahOf[x.a]), M.ayahNo[x.a], x.r.length, c.disp[x.a]]) });
  append(main, [
    h('div', { class: 'figures' }, fig(res.occ, t('occurrences')), fig(res.hits.length, t('ayahs')), fig(surahs.size, t('surahs')), fig(pct(res.hits.length, res.domain), t('shareOfAyahs')),
      fig(factorText(res.occ).replace(/^.*= /, ''), t('factorization'))),
    res.hits.length ? h('section', { class: 'panel' },
      h('header', null, h('h3', null, t('occurrencesBySurah'))),
      barChart(keys.map(k => surahs.get(k)), keys.map(k => fmt(k) + ' ' + surahName(k)), t('occurrencesBySurah'))) : null,
    h('section', { class: 'panel' },
      h('header', null, h('h3', null, t('resultsFor', res.q)), res.hits.length ? button(t('makeScope'), () => { setScope(res.hits.map(x => x.a), t('resultsFor', res.q)); s.res = null; go('overview'); }, 'small') : null,
        res.hits.length ? exportButtons(data, 'quran-search') : null),
      res.hits.length ? null : h('p', { class: 'note' }, t('noResults')),
      res.hits.slice(page * per, (page + 1) * per).map(x => h('div', { class: 'ayah' },
        h('div', { class: 'ref' }, h('span', null, ref(x.a)), h('span', null, t('timesN', fmt(x.r.length)))), h('div', { class: qclass() }, markRanges(c.disp[x.a], x.r)))),
      pager(page, pages, res.hits.length, p => { s.page = p; renderAll(); window.scrollTo(0, 0); }))]);
}
