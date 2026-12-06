/* ---- roots and grammar tab (Hafs, Quranic Arabic Corpus morphology) ---- */
const GRAMMAR = [
  ['g_prefixes', [
    ['ال التعريف', 'Definite article al-', { all: ['DET'] }],
    ['واو العطف', 'Conjunction wa', { pos: 'P', all: ['CONJ', 'PREF'], lemma: 'و' }],
    ['فاء العطف', 'Conjunction fa', { pos: 'P', all: ['CONJ', 'PREF'], lemma: 'ف' }],
    ['واو الاستئناف', 'Resumption wa', { all: ['REM', 'PREF'], lemma: 'و' }],
    ['فاء الاستئناف', 'Resumption fa', { all: ['REM', 'PREF'], lemma: 'ف' }],
    ['واو الحال', 'Circumstantial wa', { all: ['CIRC', 'PREF'] }],
    ['واو القسم', 'Oath wa', { pos: 'P', all: ['P', 'PREF'], lemma: 'و' }],
    ['تاء القسم', 'Oath ta', { pos: 'P', all: ['P', 'PREF'], lemma: 'ت' }],
    ['باء الجر', 'Preposition bi-', { pos: 'P', all: ['P', 'PREF'], lemma: 'ب' }],
    ['كاف الجر', 'Preposition ka-', { pos: 'P', all: ['P', 'PREF'], lemma: 'ك' }],
    ['لام الجر', 'Preposition li-', { pos: 'P', all: ['P', 'PREF'], lemma: 'ل' }],
    ['همزة الاستفهام', 'Interrogative hamza', { all: ['INTG', 'PREF'] }],
    ['همزة التسوية', 'Equalization hamza', { all: ['EQ', 'PREF'] }],
    ['سين الاستقبال', 'Future sa-', { all: ['FUT', 'PREF'] }],
    ['لام التوكيد', 'Emphatic la-', { all: ['EMPH', 'PREF'] }],
    ['لام الأمر', 'Imperative li-', { pos: 'P', all: ['IMPV', 'PREF'] }],
    ['لام التعليل', 'Purpose li-', { all: ['PRP', 'PREF'] }],
    ['الفاء الواقعة في جواب الشرط', 'Result fa', { all: ['RSLT', 'PREF'] }],
    ['فاء السببية', 'Causal fa', { all: ['CAUS', 'PREF'] }],
    ['حرف النداء المتصل', 'Attached vocative', { all: ['VOC', 'PREF'] }],
    ['حرف زائد متصل', 'Attached supplemental particle', { all: ['SUP', 'PREF'] }]
  ]],
  ['g_nouns', [
    ['كل الأسماء', 'All nouns', { pos: 'N' }],
    ['الأعلام', 'Proper nouns', { pos: 'N', all: ['PN'] }],
    ['الضمائر المنفصلة', 'Independent pronouns', { pos: 'N', all: ['PRON'], none: ['SUFF'] }],
    ['الضمائر المتصلة', 'Attached pronouns', { all: ['PRON', 'SUFF'] }],
    ['أسماء الإشارة', 'Demonstratives', { all: ['DEM'] }],
    ['الأسماء الموصولة', 'Relative pronouns', { all: ['REL'] }],
    ['الصفات', 'Adjectives', { pos: 'N', all: ['ADJ'] }],
    ['اسم الفاعل', 'Active participles', { all: ['ACT_PCPL'] }],
    ['اسم المفعول', 'Passive participles', { all: ['PASS_PCPL'] }],
    ['المصدر', 'Verbal nouns', { all: ['VN'] }],
    ['ظرف الزمان', 'Time adverbs', { pos: 'N', all: ['T'] }],
    ['ظرف المكان', 'Place adverbs', { pos: 'N', all: ['LOC'] }],
    ['الأسماء المرفوعة', 'Nominative nouns', { pos: 'N', all: ['NOM'] }],
    ['الأسماء المنصوبة', 'Accusative nouns', { pos: 'N', all: ['ACC'] }],
    ['الأسماء المجرورة', 'Genitive nouns', { pos: 'N', all: ['GEN'] }],
    ['الأسماء النكرة', 'Indefinite nouns', { pos: 'N', all: ['INDEF'] }],
    ['المفرد المذكر', 'Masculine singular', { pos: 'N', all: ['MS'] }],
    ['المفرد المؤنث', 'Feminine singular', { pos: 'N', all: ['FS'] }],
    ['المثنى', 'Dual', { pos: 'N', any: ['MD', 'FD', 'D'] }],
    ['جمع المذكر', 'Masculine plural', { pos: 'N', all: ['MP'] }],
    ['جمع المؤنث', 'Feminine plural', { pos: 'N', all: ['FP'] }]
  ]],
  ['g_verbs', [
    ['كل الأفعال', 'All verbs', { pos: 'V' }],
    ['الأفعال الماضية', 'Perfect verbs', { pos: 'V', all: ['PERF'] }],
    ['الأفعال المضارعة', 'Imperfect verbs', { pos: 'V', all: ['IMPF'] }],
    ['أفعال الأمر', 'Imperative verbs', { pos: 'V', all: ['IMPV'] }],
    ['المبني للمجهول', 'Passive verbs', { pos: 'V', all: ['PASS'] }],
    ['المضارع المرفوع', 'Indicative imperfect', { pos: 'V', all: ['MOOD:IND'] }],
    ['المضارع المنصوب', 'Subjunctive imperfect', { pos: 'V', all: ['MOOD:SUBJ'] }],
    ['المضارع المجزوم', 'Jussive imperfect', { pos: 'V', all: ['MOOD:JUS'] }],
    ['اسم الفعل', 'Verbal interjections', { all: ['NV'] }]
  ].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ['الوزن ' + n, 'Verb form ' + n, { pos: 'V', all: ['VF:' + n] }]))],
  ['g_particles', [
    ['حروف الجر المنفصلة', 'Independent prepositions', { pos: 'P', all: ['P'], none: ['PREF'] }],
    ['حروف العطف المنفصلة', 'Independent conjunctions', { pos: 'P', all: ['CONJ'], none: ['PREF'] }],
    ['حروف النفي', 'Negative particles', { all: ['NEG'] }],
    ['أدوات الشرط', 'Conditional particles', { all: ['COND'] }],
    ['أدوات الاستفهام المنفصلة', 'Independent interrogatives', { all: ['INTG'], none: ['PREF'] }],
    ['حروف النصب', 'Accusative particles', { pos: 'P', all: ['ACC'] }],
    ['الحروف المصدرية', 'Subordinating particles', { all: ['SUB'] }],
    ['أدوات الحصر', 'Restriction particles', { all: ['RES'] }],
    ['أدوات الاستثناء', 'Exceptive particles', { all: ['EXP'] }],
    ['حروف التحقيق', 'Particles of certainty', { all: ['CERT'] }],
    ['لا الناهية', 'Prohibition la', { all: ['PRO'] }],
    ['حروف النداء المنفصلة', 'Independent vocatives', { all: ['VOC'], none: ['PREF'] }],
    ['حروف الاستدراك', 'Amendment particles', { all: ['AMD'] }],
    ['حروف الجواب', 'Answer particles', { all: ['ANS'] }],
    ['حروف الردع', 'Aversion particles', { all: ['AVR'] }],
    ['حروف الإضراب', 'Retraction particles', { all: ['RET'] }],
    ['الحروف المقطعة', 'Disconnected letters', { all: ['INL'] }]
  ]]
];
let lemIndex = null;
function lemmaIndex() {
  if (!lemIndex) {
    lemIndex = MORPH.lemmas.map(() => []);
    for (let x = 0; x < MORPH.W; x++) for (let g = MORPH.segStart[x]; g < MORPH.segStart[x + 1]; g++) {
      const l = MORPH.sl[g];
      if (l >= 0 && lemIndex[l][lemIndex[l].length - 1] !== x) lemIndex[l].push(x);
    }
  }
  return lemIndex;
}
function inScopeMask() { return memo('mask', () => { const m = new Uint8Array(M.n); S.scope.forEach(a => { m[a] = 1; }); return m; }); }
function wordSetPanel(ids, title) {
  const mask = inScopeMask(); ids = isWholeScope() ? ids : ids.filter(x => mask[MORPH.wordAyah[x]]);
  const byAyah = new Map(), forms = new Map(), surahs = new Map();
  ids.forEach(x => {
    const a = MORPH.wordAyah[x], k = MORPH.wordK[x];
    if (!byAyah.has(a)) byAyah.set(a, []);
    if (byAyah.get(a).indexOf(k) < 0) byAyah.get(a).push(k);
    const w = QS.wordKey(M.text[a].split(' ')[k] || ''); forms.set(w, (forms.get(w) || 0) + 1);
    surahs.set(M.surahOf[a], (surahs.get(M.surahOf[a]) || 0) + 1);
  });
  const ayahs = Array.from(byAyah.keys()), formList = Array.from(forms.entries()).sort((a, b) => b[1] - a[1]);
  const per = 40, pages = Math.max(1, Math.ceil(ayahs.length / per)), page = Math.min(S.roots.page, pages - 1);
  const fig = (v, label) => h('div', { class: 'fig' }, h('b', null, fmt(v)), h('span', null, label));
  const keys = Array.from(surahs.keys()).sort((a, b) => a - b);
  return h('div', { style: 'display:grid;gap:14px;min-width:0' },
    h('div', { class: 'figures' }, fig(ids.length, t('occurrences')), fig(ayahs.length, t('ayahs')), fig(surahs.size, t('surahs')), fig(formList.length, t('wordForms'))),
    h('section', { class: 'panel' },
      h('header', null, h('h3', { class: 'q', style: 'font-size:1.4rem;line-height:1.6' }, title),
        ids.length ? button(t('makeScope'), () => { setScope(ayahs, title); go('overview'); }, 'small') : null,
        ids.length ? button(t('copyForms'), () => copyText(toTSV([t('word'), t('frequency')], formList)), 'small') : null),
      ids.length ? barChart(keys.map(k => surahs.get(k)), keys.map(k => fmt(k) + ' ' + surahName(k)), t('occurrencesBySurah')) : h('p', { class: 'note' }, t('noResults')),
      h('div', { class: 'row', style: 'margin-top:10px;max-height:190px;overflow:auto;align-items:center' }, formList.slice(0, 300).map(f => h('span', { class: 'chip' }, h('span', { class: 'q', style: 'font-size:1.2rem;line-height:1.7' }, f[0]), num(f[1])))),
      formList.length > 300 ? h('p', { class: 'muted' }, t('moreForms', fmt(formList.length - 300))) : null),
    h('section', { class: 'panel' },
      ayahs.slice(page * per, (page + 1) * per).map(a => h('div', { class: 'ayah' }, h('div', { class: 'ref' }, ref(a)), h('div', { class: 'q' }, markWords(M.text[a], byAyah.get(a))))),
      pager(page, pages, ayahs.length, p => { S.roots.page = p; renderAll(); })));
}
function renderRoots(main) {
  const R = S.roots;
  if (S.riwaya !== 'hafs') {
    append(main, [h('section', { class: 'panel' }, h('p', { class: 'note' }, t('rootsHafsOnly')), button(t('switchToHafs'), () => changeRiwaya('hafs'), 'primary'))]);
    return;
  }
  if (!MORPH) {
    append(main, [h('div', { class: 'boot' }, t('loading'))]);
    needMorph().then(renderAll, e => { append(clear(main), [h('div', { class: 'panel note' }, e.message)]); });
    return;
  }
  const modes = ['roots', 'lemmas', 'grammar'];
  const head = h('div', { class: 'row' }, modes.map(m => button(t('rmode_' + m), () => { R.mode = m; R.sel = null; R.page = 0; R.filter = ''; renderAll(); }, '', { 'aria-pressed': R.mode === m ? 'true' : 'false' })),
    isWholeScope() ? null : h('span', { class: 'chip on' }, t('limitedToScope')));
  let left, right;
  if (R.mode === 'grammar') {
    left = h('div', { class: 'list' }, GRAMMAR.map((grp, gi) => [h('div', { style: 'padding:6px 12px;font-weight:600;background:var(--sunk)' }, t(grp[0]))].concat(grp[1].map((it, ii) => h('button', {
      type: 'button', 'aria-current': R.sel === gi + ':' + ii ? 'true' : null, onclick: () => { R.sel = gi + ':' + ii; R.page = 0; renderAll(); }
    }, h('span', null, S.lang === 'ar' ? it[0] : it[1]))))));
    if (R.sel != null && String(R.sel).indexOf(':') > 0) {
      const p = String(R.sel).split(':'), it = GRAMMAR[+p[0]][1][+p[1]];
      right = wordSetPanel(MORPH.select(it[2]), S.lang === 'ar' ? it[0] : it[1]);
    }
  } else {
    const isRoot = R.mode === 'roots', names = isRoot ? MORPH.roots : MORPH.lemmas, index = isRoot ? MORPH.rootIndex() : lemmaIndex();
    const f = QS.stripMarks(R.filter || ''), re = f ? QS.compileTerm(f, { unifyAlif: true, unifyHamza: true }) : null;
    let items = names.map((nm, id) => ({ id: id, nm: nm, n: index[id].length }));
    if (re) items = items.filter(x => { re.lastIndex = 0; return re.test(x.nm); });
    if (R.sort === 'freq') items.sort((a, b) => b.n - a.n); else items.sort((a, b) => QS.stripMarks(a.nm).localeCompare(QS.stripMarks(b.nm), 'ar'));
    const shown = items.slice(0, 700);
    left = h('div', { style: 'display:grid;gap:8px;align-content:start' },
      h('div', { class: 'row' },
        input('rt-filter', R.filter, { class: 'inp q-inp', style: 'width:130px', placeholder: isRoot ? 'رحم' : 'رحمة', onchange: e => { R.filter = e.target.value; renderAll(); } }, t('filter')),
        select('rt-sort', [['alpha', t('sortAlpha')], ['freq', t('sortFreq')]], R.sort, v => { R.sort = v; renderAll(); }, t('sorting'))),
      h('div', { class: 'muted' }, t(isRoot ? 'rootsCount' : 'lemmasCount', fmt(items.length))),
      h('div', { class: 'list' }, shown.map(x => h('button', { type: 'button', 'aria-current': R.sel === x.id ? 'true' : null, onclick: () => { R.sel = x.id; R.page = 0; renderAll(); } },
        h('span', { class: 'w' }, x.nm), num(x.n)))),
      items.length > shown.length ? h('div', { class: 'muted' }, t('narrowList', fmt(items.length - shown.length))) : null);
    if (typeof R.sel === 'number' && names[R.sel] != null) right = wordSetPanel(index[R.sel], names[R.sel]);
  }
  append(main, [head, h('div', { class: 'split' }, left, right || h('section', { class: 'panel' }, h('p', { class: 'muted' }, t('pickFromList')), h('p', { class: 'muted' }, t('rootsSource'))))]);
}
