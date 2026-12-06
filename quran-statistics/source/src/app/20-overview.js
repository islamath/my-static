/* ---- overview tab ---- */
const HARAKA_KEYS = ['fatha', 'damma', 'kasra', 'sukun', 'shadda', 'fathatan', 'dammatan', 'kasratan', 'dagger'];
function uniqueWordCount() {
  return memo('uniq' + (S.words.ignoreWaqf ? 'w' : ''), () => QS.summarizeWords(ctx().disp, S.scope, S.words.ignoreWaqf ? QS.wordKey : null).size);
}
function letterTiles(st, total, onPick) {
  const c = ctx(); let items = c.mat.slots.map((code, k) => ({ ch: String.fromCharCode(code), n: st.row[k], k: k })).filter(x => x.n > 0);
  const sort = S.letters.sort;
  if (sort === 'desc') items.sort((a, b) => b.n - a.n);
  else if (sort === 'asc') items.sort((a, b) => a.n - b.n);
  else if (sort === 'abjad') items.sort((a, b) => abjadRank(a.ch) - abjadRank(b.ch));
  const max = Math.max.apply(null, items.map(x => x.n).concat([1])), on = QS.letterSet(S.target || '', c.lm);
  return h('div', { class: 'letters' }, items.map(x => h('button', {
    type: 'button', class: 'lt', style: '--p:' + (x.n / max).toFixed(4), 'aria-pressed': on[x.ch.charCodeAt(0) - 0x600] ? 'true' : 'false',
    title: t('pickLetter'), onclick: onPick ? () => onPick(x.ch) : null
  }, h('span', { class: 'g' }, x.ch), h('span', { class: 'n num' }, fmt(x.n)), h('span', { class: 'p' }, pct(x.n, total)))));
}
function abjadRank(ch) {
  const f = QS.mappedLetters(ch, QS.letterMapper({ mode: '28' })) || ch, i = QS.ABJAD_ORDER.indexOf(f);
  return (i < 0 ? 99 : i) * 100 + ch.charCodeAt(0) % 100;
}
function harakatTiles(st) {
  const withDagger = st.hv[8] > 0, total = st.har, max = Math.max.apply(null, Array.from(st.hv).concat([1]));
  return h('div', { class: 'letters' }, HARAKA_KEYS.map((key, k) => (k === 8 && !withDagger) ? null : h('div', { class: 'lt', style: '--p:' + (st.hv[k] / max).toFixed(4) + ';cursor:default' },
    h('span', { class: 'g mark' }, 'ـ' + QS.HARAKAT_GLYPH[k]), h('span', { class: 'nm' }, t('h_' + key)),
    h('span', { class: 'n num' }, fmt(st.hv[k])), h('span', { class: 'p' }, k < 8 ? pct(st.hv[k], total) : t('notInTotal')))));
}
function toggleTarget(ch) {
  const c = ctx(), f = QS.mappedLetters(ch, c.lm) || ch, cur = QS.mappedLetters(S.target || '', c.lm);
  S.target = cur.indexOf(f) >= 0 ? cur.split(f).join('') : cur + f;
  renderAll();
}
function chartData(metric) {
  const c = ctx(), groups = QS.groupScope(M, S.scope, 'surah'), slots = targetSlots();
  const values = groups.map(g => {
    if (metric === 'ayahs') return g.ayahs.length;
    let v = 0;
    for (let i = 0; i < g.ayahs.length; i++) {
      const a = g.ayahs[i];
      if (metric === 'words') v += c.words[a];
      else if (metric === 'letters') v += c.mat.totals[a];
      else if (metric === 'harakat') { for (let k = 0; k < 8; k++) v += c.har[a * 9 + k]; }
      else if (metric === 'target') { for (let k = 0; k < slots.length; k++) v += c.mat.data[a * c.mat.w + slots[k]]; }
    }
    return v;
  });
  return { values: values, labels: groups.map(g => fmt(g.key) + ' ' + surahName(g.key)) };
}
function renderOverview(main) {
  const st = scopeStats(), surahs = QS.groupScope(M, S.scope, 'surah').length;
  const fig = (v, label) => h('div', { class: 'fig' }, h('b', null, fmt(v)), h('span', null, label));
  append(main, [h('div', { class: 'figures' },
    fig(surahs, t('surahs')), fig(st.ayahs, t('ayahs')), fig(st.words, t('words')), fig(uniqueWordCount(), t('uniqueWords')),
    fig(st.letters, t('letters')), fig(st.uniq, t('letterForms')), fig(st.har, t('harakat')), fig(st.dots, t('dots')), fig(st.dotted, t('dottedLetters')))]);

  const kind = S.letters.kind;
  append(main, [h('section', { class: 'panel' },
    h('header', null, h('h2', null, kind === 'letters' ? t('letterBox') : t('harakatBox')),
      button(t('letters'), () => { S.letters.kind = 'letters'; renderAll(); }, 'small', { 'aria-pressed': kind === 'letters' ? 'true' : 'false' }),
      button(t('harakat'), () => { S.letters.kind = 'harakat'; renderAll(); }, 'small', { 'aria-pressed': kind === 'harakat' ? 'true' : 'false' }),
      kind === 'letters' ? select('lt-sort', [['alpha', t('sortAlpha')], ['abjad', t('sortAbjad')], ['desc', t('sortDesc')], ['asc', t('sortAsc')]], S.letters.sort, v => { S.letters.sort = v; renderAll(); }) : null,
      button(t('copyTable'), () => {
        if (kind === 'letters') copyText(toTSV([t('letter'), t('count'), '%'], ctx().mat.slots.map((code, k) => [String.fromCharCode(code), st.row[k], pct(st.row[k], st.letters)])));
        else copyText(toTSV([t('mark'), t('count')], HARAKA_KEYS.map((key, k) => [t('h_' + key), st.hv[k]])));
      }, 'small')),
    kind === 'letters' ? letterTiles(st, st.letters, toggleTarget) : harakatTiles(st),
    h('p', { class: 'muted', style: 'margin:10px 0 0' }, kind === 'letters' ? t('letterBoxHelp', t('mode' + (S.lopts.mode === 'detail' ? 'Detail' : S.lopts.mode))) : t('harakatHelp')))]);

  const metrics = [['letters', t('letters')], ['words', t('words')], ['ayahs', t('ayahs')], ['harakat', t('harakat')]].concat(S.target ? [['target', t('targetLetters') + ' (' + S.target + ')']] : []);
  if (!metrics.some(m => m[0] === S.chart)) S.chart = 'letters';
  const cd = chartData(S.chart);
  append(main, [h('section', { class: 'panel' },
    h('header', null, h('h2', null, t('bySurahChart')), select('ch-metric', metrics, S.chart, v => { S.chart = v; renderAll(); })),
    barChart(cd.values, cd.labels, t('bySurahChart')))]);
}
