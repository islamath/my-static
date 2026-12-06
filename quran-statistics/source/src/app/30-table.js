/* ---- table tab ---- */
const UNITS = ['surah', 'ayah', 'juz', 'hizb', 'rub', 'page'];
const CRIT_PROPS = ['words', 'letters', 'uniq', 'har', 'dots', 'dotted', 'target', 'code', 'rep', 'n', 'surah', 'ayah', 'idx', 'order'];
const CRIT_OPS = ['eq', 'ne', 'gt', 'ge', 'lt', 'le', 'between', 'div', 'ndiv', 'prime', 'odd', 'even'];
function tableRows() {
  const by = S.table.by;
  return memo(['rows', by, S.target, S.code, S.lang, S.code === 'custom' ? JSON.stringify(S.customCode) : ''].join('|'), () => {
    const groups = QS.groupScope(M, S.scope, by), slots = targetSlots(), vals = slotValues(), disp = ctx().disp, reps = new Map();
    if (by === 'ayah') S.scope.forEach(a => reps.set(disp[a], (reps.get(disp[a]) || 0) + 1));
    return groups.map((g, i) => {
      const st = unitStats(g.ayahs), a0 = g.ayahs[0]; let target = 0, code = 0, k;
      for (k = 0; k < slots.length; k++) target += st.row[slots[k]];
      for (k = 0; k < st.row.length; k++) code += st.row[k] * vals[k];
      const s = M.surahOf[a0];
      return {
        i: i + 1, key: g.key, ayahs: g.ayahs, n: g.ayahs.length, words: st.words, letters: st.letters, uniq: st.uniq, har: st.har, dots: st.dots, dotted: st.dotted,
        target: target, code: code, surah: s, ayah: M.ayahNo[a0], idx: a0 + 1, juz: M.juzOf[a0], page: M.pageOf[a0], order: META.surahs[s - 1].order,
        type: META.surahs[s - 1].meccan ? t('meccan') : t('medinan'), rep: by === 'ayah' ? reps.get(disp[a0]) : 1,
        label: by === 'ayah' || by === 'surah' ? surahName(s) : t('unit_' + by) + ' ' + fmt(g.key)
      };
    });
  });
}
function filteredRows() {
  let rows = tableRows(); const c = S.table.crit;
  if (c) rows = rows.filter(r => QS.testNumber(r[c.prop], c.op, c.a, c.b));
  return sortRows(rows, S.table.sort, S.table.dir);
}
function tableCols() {
  const by = S.table.by, numc = (key, label, sum) => ({ key: key, label: label, num: true, sum: sum !== false });
  const cols = [numc('i', '#', false)];
  if (by === 'ayah') cols.push({ key: 'label', label: t('surah') }, numc('ayah', t('ayahNo'), false), { key: 'text', label: t('text'), q: true, sort: false, render: r => ctx().disp[r.ayahs[0]] });
  else if (by === 'surah') cols.push(numc('key', t('no'), false), { key: 'label', label: t('surah') }, numc('order', t('revelationOrder'), false), { key: 'type', label: t('type') }, numc('n', t('ayahs')));
  else cols.push({ key: 'label', label: t('unit_' + by), sort: false }, numc('n', t('ayahs')));
  cols.push(numc('words', t('words')), numc('letters', t('letters')), numc('uniq', t('letterForms'), false), numc('har', t('harakat')), numc('dots', t('dots')));
  if (S.target) cols.push(numc('target', S.target));
  cols.push(numc('code', t('codeValue')));
  if (by === 'ayah') cols.push(numc('rep', t('prop_rep'), false), numc('juz', t('unit_juz'), false), numc('page', t('unit_page'), false));
  return cols;
}
function codeOptions() {
  return Object.keys(QS.CODES).map(k => [k, S.lang === 'ar' ? QS.CODES[k].ar : QS.CODES[k].en]).concat(S.customCode ? [['custom', t('customCode')]] : []);
}
function renderTable(main) {
  const rows = filteredRows(), cols = tableCols(), crit = S.table.crit || { prop: 'words', op: 'eq', a: '', b: '' };
  const units = UNITS.filter(u => (u !== 'hizb' && u !== 'rub') || M.rubOf);
  const needs2 = op => op === 'between', needs0 = op => op === 'prime' || op === 'odd' || op === 'even';
  const critRow = h('div', { class: 'row' });
  const paintCrit = () => {
    append(clear(critRow), [
      select('cr-prop', CRIT_PROPS.filter(p => (p !== 'target' || S.target) && (p !== 'rep' || S.table.by === 'ayah')).map(p => [p, t('prop_' + p)]), crit.prop, v => { crit.prop = v; }, t('criterion')),
      select('cr-op', CRIT_OPS.map(o => [o, t('op_' + o)]), crit.op, v => { crit.op = v; paintCrit(); }, t('condition')),
      needs0(crit.op) ? null : input('cr-a', crit.a, { type: 'number', style: 'width:110px', oninput: e => { crit.a = e.target.value; } }, t('value')),
      needs2(crit.op) ? input('cr-b', crit.b, { type: 'number', style: 'width:110px', oninput: e => { crit.b = e.target.value; } }, t('to')) : null,
      button(t('applyFilter'), () => {
        if (!needs0(crit.op) && crit.a === '') { toast(t('enterValue')); return; }
        S.table.crit = { prop: crit.prop, op: crit.op, a: +crit.a, b: +crit.b }; S.table.page = 0; renderAll();
      }, 'primary'),
      S.table.crit ? button(t('clearFilter'), () => { S.table.crit = null; S.table.page = 0; renderAll(); }) : null]);
  };
  paintCrit();
  const data = () => ({
    headers: cols.map(c => c.label),
    rows: rows.map(r => cols.map(c => c.key === 'text' ? ctx().disp[r.ayahs[0]] : r[c.key]))
  });
  append(main, [h('section', { class: 'panel' },
    h('header', null, h('h2', null, t('tableTitle')), exportButtons(data, 'quran-' + S.table.by)),
    h('div', { class: 'row', style: 'margin-bottom:12px' },
      select('tb-by', units.map(u => [u, t('units_' + u)]), S.table.by, v => { S.table.by = v; S.table.page = 0; S.table.sort = null; S.table.crit = null; renderAll(); }, t('groupBy')),
      input('tb-target', S.target, { class: 'inp q-inp', style: 'width:150px', placeholder: 'ق ن', onchange: e => { S.target = QS.stripMarks(e.target.value).replace(/ /g, ''); renderAll(); } }, t('targetLetters')),
      select('tb-code', codeOptions(), S.code, v => { S.code = v; store.set('code', v); renderAll(); }, t('codeUsed'))),
    critRow,
    S.table.crit ? h('p', { class: 'row', style: 'margin:12px 0 0' },
      h('span', { class: 'chip on' }, t('matchingRows', fmt(rows.length), fmt(tableRows().length))),
      button(t('makeScope'), () => {
        const list = []; rows.forEach(r => r.ayahs.forEach(a => list.push(a)));
        if (!list.length) { toast(t('emptyScope')); return; }
        const c = S.table.crit; S.table.crit = null;
        setScope(list, t('prop_' + c.prop) + ' ' + t('op_' + c.op) + (needs0(c.op) ? '' : ' ' + fmt(c.a) + (needs2(c.op) ? '–' + fmt(c.b) : ''))); renderAll();
      }, 'small')) : null,
    h('div', { style: 'margin-top:12px' }, dataTable({
      cols: cols, rows: rows, total: true, sortKey: S.table.sort, dir: S.table.dir, page: S.table.page, per: S.table.by === 'ayah' ? 50 : 120,
      onSort: key => { if (S.table.sort === key) { if (S.table.dir === 1) S.table.dir = -1; else { S.table.sort = null; S.table.dir = 1; } } else { S.table.sort = key; S.table.dir = 1; } S.table.page = 0; renderAll(); },
      onPage: p => { S.table.page = p; renderAll(); window.scrollTo(0, 0); },
      onRow: openUnit
    })))]);
}
function openUnit(r) {
  const c = ctx(), st = unitStats(r.ayahs), shown = r.ayahs.slice(0, 40);
  const title = S.table.by === 'ayah' ? ref(r.ayahs[0]) : r.label;
  const a0 = r.ayahs[0], kv = h('dl', { class: 'kv' });
  const add = (k, v) => append(kv, [h('dt', null, k), h('dd', null, v)]);
  add(t('ayahs'), num(st.ayahs)); add(t('words'), num(st.words)); add(t('letters'), num(st.letters)); add(t('letterForms'), num(st.uniq));
  add(t('harakat'), num(st.har)); add(t('dots'), h('span', null, num(st.dots), ' · ', t('dottedLetters'), ' ', num(st.dotted)));
  add(t('codeValue'), num(r.code));
  add(t('location'), [t('unit_juz') + ' ' + fmt(M.juzOf[a0]), M.rubOf ? t('unit_hizb') + ' ' + fmt(Math.ceil(M.rubOf[a0] / 4)) : null, t('unit_page') + ' ' + fmt(M.pageOf[a0]), r.type].filter(Boolean).join(' · '));
  add(t('factorization'), factorText(st.letters) + ' · ' + t('words') + ' ' + factorText(st.words));
  dialog(title, h('div', { style: 'display:grid;gap:14px' }, kv, letterTiles(st, st.letters, null),
    h('div', null, shown.map(a => h('div', { class: 'ayah' }, h('div', { class: 'ref' }, ref(a)), h('div', { class: qclass() }, qnode(c.disp[a])))),
      r.ayahs.length > shown.length ? h('p', { class: 'muted' }, t('moreAyahs', fmt(r.ayahs.length - shown.length))) : null)),
    [[t('useAsScope'), () => { setScope(r.ayahs, title); renderAll(); }], [t('copyText'), () => { copyText(r.ayahs.map(a => c.disp[a]).join('\n')); return false; }]]);
}
function factorText(n) {
  const f = QS.factorize(n);
  if (!f.length) return fmt(n);
  if (f.length === 1 && f[0][1] === 1) return n + ' (' + t('prime') + ')';
  return (S.digits === 'arab' ? fmt(n) : n) + ' = ' + f.map(pe => pe[0] + (pe[1] > 1 ? '^' + pe[1] : '')).join(' × ');
}
