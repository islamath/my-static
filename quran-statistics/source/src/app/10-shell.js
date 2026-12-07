/* ---- shell: header, tabs, scope bar, totals ribbon, option dialogs ---- */
const TABS = ['overview', 'table', 'words', 'search', 'roots', 'tools', 'about'];
const VIEWS = ['uth', 'bare', 'rasm', 'skel', 'emla'];
const MUQATTAAT = [2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68];

function renderShell() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('appTitle');
  const ctl = clear($('#ctl'));
  append(ctl, [
    select('sel-riwaya', META.riwayat.map(r => [r.id, S.lang === 'ar' ? r.ar : r.en]), S.riwaya, changeRiwaya, t('riwaya')),
    select('sel-view', VIEWS.filter(v => v !== 'emla' || M.emla).map(v => [v, t('view_' + v)]), S.view, changeView, t('script')),
    select('sel-theme', [['auto', t('theme_auto')], ['light', t('theme_light')], ['dark', t('theme_dark')]], S.theme, changeTheme, t('theme')),
    button(t('countingOptions'), openCounting),
    button(S.lang === 'ar' ? 'English' : 'العربية', () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; store.set('lang', S.lang); renderAll(); }),
    DESKTOP ? button(t(DESKTOP.mode === 'open' ? 'openApp' : 'install'), () => {
      const call = DESKTOP.mode === 'open' ? DESKTOP.api.install.open : DESKTOP.api.install.request;
      Promise.resolve().then(() => call.call(DESKTOP.api.install)).then(r => { if (r === 'failed' || r === 'unavailable') toast(t('installFailed')); }, () => toast(t('installFailed')));
    }) : null]);
  $('#tagline').textContent = t('tagline');
  const tabs = clear($('#tabs'));
  TABS.forEach(id => append(tabs, [h('button', { class: 'tab', role: 'tab', id: 'tab-' + id, 'aria-selected': S.tab === id ? 'true' : 'false', onclick: () => go(id) }, t('tab_' + id))]));
  document.documentElement.style.setProperty('--top-h', $('.top').offsetHeight + 'px');
}
function renderScope() {
  const st = scopeStats(), bar = clear($('#scope'));
  append(bar, [
    h('span', { class: 'scope-label' }, t('scope')),
    h('span', { class: 'chip' + (isWholeScope() ? '' : ' on') }, isWholeScope() ? t('wholeQuran') : (S.scopeLabel || t('customScope')), ' · ', num(st.ayahs), ' ', t('ayahsUnit')),
    button(t('chooseScope'), openScope, 'small'),
    isWholeScope() ? null : button(t('resetScope'), () => { setScope(allAyahs()); renderAll(); }, 'small')]);
  const info = clear($('#info'));
  const item = (label, v) => h('span', null, label + ' ', h('b', null, fmt(v)));
  append(info, [item(t('ayahs'), st.ayahs), item(t('words'), st.words), item(t('letters'), st.letters), item(t('harakat'), st.har), item(t('dots'), st.dots),
    S.target ? item(t('targetLetters') + ' (' + S.target + ')', targetSlots().reduce((a, k) => a + st.row[k], 0)) : null]);
}
function go(tab) {
  S.tab = tab;
  try { if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab); } catch (e) { /* hash is optional */ }
  renderAll();
}
function renderAll() {
  hbPrepare(); renderShell(); renderScope();
  const main = clear($('#main'));
  try { TAB_RENDER[S.tab](main); }
  catch (e) { append(main, [h('div', { class: 'panel note' }, t('errGeneric') + ' ' + e.message)]); console.error(e); }
}
async function changeRiwaya(id) {
  S.riwaya = id; store.set('riwaya', id);
  M = await getMushaf(id);
  if (S.view === 'emla' && !M.emla) S.view = 'uth';
  if (id === 'hafs' && S.vopts.splitWaw) await needMorph();
  setScope(allAyahs()); S.search.res = null; S.roots.sel = null; S.roots.gram = null;
  applyFont(); renderAll();
}
function changeView(v) {
  S.view = v; store.set('view', v);
  if ((v === 'rasm' || v === 'skel') && S.lopts.mode !== '28') { S.lopts.mode = '28'; store.set('lopts', S.lopts); toast(t('switched28')); }
  S.search.res = null; renderAll();
}
/* Theme: 'auto' leaves the choice to the host page or the system; 'light' and 'dark' force it. */
function applyTheme() {
  const root = document.documentElement;
  if (S.theme === 'light' || S.theme === 'dark') root.setAttribute('data-qs-theme', S.theme); else root.removeAttribute('data-qs-theme');
  const meta = $('meta[name="theme-color"]'), surface = getComputedStyle(root).getPropertyValue('--surface').trim();
  if (meta && surface) meta.setAttribute('content', surface);
}
function changeTheme(v) {
  S.theme = v === 'light' || v === 'dark' ? v : 'auto'; store.set('theme', S.theme); applyTheme();
}
function applyFont() {
  document.documentElement.style.setProperty('--quran', '"QS ' + S.riwaya + '", "Amiri Quran", "Scheherazade New", "Traditional Arabic", "Noto Naskh Arabic", serif');
}

/* ---- scope dialog ---- */
function openScope() {
  const picked = new Set(), inScope = new Uint8Array(M.n); S.scope.forEach(a => { picked.add(M.surahOf[a]); inScope[a] = 1; });
  const whole = s => { for (let a = M.surahStart[s - 1]; a < M.surahStart[s]; a++) if (!inScope[a]) return false; return true; };
  const sel = new Set(isWholeScope() ? [] : Array.from(picked).filter(whole));
  const grid = h('div', { class: 'sgrid' });
  const paint = () => {
    clear(grid);
    for (let s = 1; s <= 114; s++) append(grid, [h('label', { for: 'sc-s' + s }, h('input', { type: 'checkbox', id: 'sc-s' + s, checked: sel.has(s), onchange: e => { if (e.target.checked) sel.add(s); else sel.delete(s); } }),
      h('span', { class: 'num muted' }, fmt(s)), ' ' + surahName(s))]);
  };
  const quick = (label, test) => button(label, () => { sel.clear(); for (let s = 1; s <= 114; s++) if (test(s)) sel.add(s); paint(); }, 'small');
  const parts = [['juz', 30]].concat(M.rubOf ? [['hizb', 60], ['rub', 240]] : [], [['page', M.pageOf[M.n - 1]]]);
  const st = { part: 'juz', from: 1, to: 1, s1: 1, a1: 1, s2: 1, a2: M.counts[0] };
  const partRow = h('div', { class: 'row' });
  const paintPart = () => {
    append(clear(partRow), [
      select('sc-part', parts.map(p => [p[0], t('unit_' + p[0])]), st.part, v => { st.part = v; st.from = st.to = 1; paintPart(); }, t('division')),
      input('sc-from', st.from, { type: 'number', min: 1, style: 'width:90px', oninput: e => { st.from = +e.target.value; } }, t('from')),
      input('sc-to', st.to, { type: 'number', min: 1, style: 'width:90px', oninput: e => { st.to = +e.target.value; } }, t('to')),
      button(t('apply'), () => {
        const of = st.part === 'juz' ? a => M.juzOf[a] : st.part === 'page' ? a => M.pageOf[a] : st.part === 'rub' ? a => M.rubOf[a] : a => Math.ceil(M.rubOf[a] / 4);
        const lo = Math.min(st.from, st.to), hi = Math.max(st.from, st.to), list = allAyahs().filter(a => of(a) >= lo && of(a) <= hi);
        if (!list.length) { toast(t('emptyScope')); return; }
        setScope(list, t('unit_' + st.part) + ' ' + fmt(lo) + (hi > lo ? '–' + fmt(hi) : '')); closeDlg(); renderAll();
      }, 'primary')]);
  };
  const surahOpts = () => META.surahs.map((m, i) => [i + 1, (i + 1) + ' ' + surahName(i + 1)]);
  const rangeRow = h('div', { class: 'row' },
    select('sc-s1', surahOpts(), st.s1, v => { st.s1 = +v; }, t('fromSurah')),
    input('sc-a1', st.a1, { type: 'number', min: 1, style: 'width:80px', oninput: e => { st.a1 = +e.target.value; } }, t('ayah')),
    select('sc-s2', surahOpts(), st.s2, v => { st.s2 = +v; }, t('toSurah')),
    input('sc-a2', st.a2, { type: 'number', min: 1, style: 'width:80px', oninput: e => { st.a2 = +e.target.value; } }, t('ayah')),
    button(t('apply'), () => {
      const a = M.index(st.s1, Math.max(1, st.a1)), b = M.index(st.s2, Math.min(st.a2 || 1, M.counts[st.s2 - 1]));
      if (a < 0 || b < 0) { toast(t('badRange')); return; }
      const lo = Math.min(a, b), hi = Math.max(a, b), list = [];
      for (let i = lo; i <= hi; i++) list.push(i);
      setScope(list, ref(lo) + ' – ' + ref(hi)); closeDlg(); renderAll();
    }, 'primary'));
  paint(); paintPart();
  const body = h('div', { style: 'display:grid;gap:14px' },
    h('h3', null, t('bySurah')),
    h('div', { class: 'row' }, quick(t('all'), () => true), quick(t('none'), () => false), quick(t('meccan'), s => META.surahs[s - 1].meccan), quick(t('medinan'), s => !META.surahs[s - 1].meccan),
      quick(t('muqattaat'), s => MUQATTAAT.indexOf(s) >= 0), quick(t('oddNo'), s => s % 2 === 1), quick(t('evenNo'), s => s % 2 === 0), quick(t('primeNo'), s => QS.isPrime(s)),
      button(t('invert'), () => { for (let s = 1; s <= 114; s++) { if (sel.has(s)) sel.delete(s); else sel.add(s); } paint(); }, 'small')),
    grid,
    h('h3', null, t('byDivision')), partRow, h('h3', null, t('byRange')), rangeRow);
  const closeDlg = dialog(t('chooseScope'), body, [[t('useSurahs'), () => {
    if (!sel.size) { toast(t('emptyScope')); return false; }
    const list = allAyahs().filter(a => sel.has(M.surahOf[a])), ids = Array.from(sel).sort((a, b) => a - b);
    setScope(list, sel.size === 114 ? null : ids.length <= 3 ? ids.map(surahName).join('، ') : t('nSurahs', fmt(ids.length))); renderAll();
  }, 'primary']]);
}

/* ---- counting options dialog ---- */
function openCounting() {
  const o = Object.assign({}, S.lopts), v = Object.assign({}, S.vopts); let digits = S.digits, render = S.render;
  const body = h('div', { style: 'display:grid;gap:14px' });
  const radio = (name, val, label, cur, set) => h('label', { for: name + '-' + val }, h('input', { type: 'radio', name: name, id: name + '-' + val, checked: cur === val, onchange: () => { set(val); paint(); } }), label);
  const paint = () => {
    append(clear(body), [
      h('div', null, h('h3', null, t('alphabet')), h('div', { class: 'checks' },
        radio('lo-mode', '28', t('mode28'), o.mode, x => { o.mode = x; }), radio('lo-mode', '29', t('mode29'), o.mode, x => { o.mode = x; }), radio('lo-mode', 'detail', t('modeDetail'), o.mode, x => { o.mode = x; })),
        h('p', { class: 'muted' }, t('modeHelp_' + o.mode))),
      o.mode !== 'detail' ? h('div', null, h('h3', null, t('folding')), h('div', { class: 'checks' },
        radio('lo-ta', 'ه', t('taAsHa'), o.ta, x => { o.ta = x; }), radio('lo-ta', 'ت', t('taAsTa'), o.ta, x => { o.ta = x; })),
        h('div', { class: 'checks' }, radio('lo-maq', 'ي', t('maqAsYa'), o.maqsura, x => { o.maqsura = x; }), radio('lo-maq', 'ا', t('maqAsAlif'), o.maqsura, x => { o.maqsura = x; })),
        o.mode === '29' ? h('div', { class: 'checks' }, check('lo-hz', t('hamzaForms'), o.hamzaAs === 'hamza', x => { o.hamzaAs = x ? 'hamza' : 'seat'; })) : null) : null,
      h('div', null, h('h3', null, t('specialSigns')), h('div', { class: 'checks' },
        check('lo-fh', t('floatHamza'), o.floatHamza, x => { o.floatHamza = x; }, o.mode === '28'),
        check('lo-nb', t('nabra'), o.nabra, x => { o.nabra = x; }),
        o.mode === 'detail' ? check('lo-ws', t('waslaSep'), o.wasla === 'sep', x => { o.wasla = x ? 'sep' : 'alif'; }) : null)),
      h('div', null, h('h3', null, t('wordSystem')), h('div', { class: 'checks' },
        check('lo-bs', t('addBasmala'), v.basmala && !!M.basmala, x => { v.basmala = x; }, !M.basmala),
        check('lo-sw', t('splitWaw'), v.splitWaw && S.riwaya === 'hafs', x => { v.splitWaw = x; }, S.riwaya !== 'hafs')),
        h('p', { class: 'muted' }, M.basmala ? t('wordSystemHelp') : t('noBasmalaHelp'))),
      h('div', null, h('h3', null, t('digits')), h('div', { class: 'checks' },
        radio('lo-dg', 'latn', '0123456789', digits, x => { digits = x; }), radio('lo-dg', 'arab', '٠١٢٣٤٥٦٧٨٩', digits, x => { digits = x; }))),
      h('div', null, h('h3', null, t('renderTitle')), h('div', { class: 'checks' },
        radio('lo-rn', 'auto', t('render_auto'), render, x => { render = x; }), radio('lo-rn', 'browser', t('render_browser'), render, x => { render = x; }), radio('lo-rn', 'hb', t('render_hb'), render, x => { render = x; })),
        h('p', { class: 'muted' }, t('renderHelp')))]);
  };
  paint();
  dialog(t('countingOptions'), body, [[t('restoreDefaults'), () => { Object.assign(o, DEFAULT_LOPTS); v.basmala = false; v.splitWaw = false; render = 'auto'; paint(); return false; }], [t('apply'), () => {
    S.lopts = o; S.vopts = v; S.digits = digits; S.render = render; store.set('lopts', o); store.set('vopts', v); store.set('digits', digits); store.set('render', render);
    (v.splitWaw && S.riwaya === 'hafs' ? needMorph() : Promise.resolve()).then(renderAll, e => { toast(e.message); });
  }, 'primary']]);
}
