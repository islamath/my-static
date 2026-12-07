/* ---- state, helpers, data loading ---- */
const QS = window.QS, I18N = window.QS_I18N;
const store = {
  get(k, d) { try { const v = localStorage.getItem('qs.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('qs.' + k, JSON.stringify(v)); } catch (e) { /* storage may be unavailable */ } }
};
const DEFAULT_LOPTS = { mode: '28', ta: 'ه', maqsura: 'ي', hamzaAs: 'seat', floatHamza: false, nabra: false, wasla: 'alif' };
const S = {
  lang: store.get('lang', 'ar'), digits: store.get('digits', 'latn'), render: store.get('render', 'auto'), theme: store.get('theme', 'auto'),
  riwaya: store.get('riwaya', 'hafs'), view: store.get('view', 'uth'),
  vopts: Object.assign({ basmala: false, splitWaw: false }, store.get('vopts', {})),
  lopts: Object.assign({}, DEFAULT_LOPTS, store.get('lopts', {})),
  scope: null, scopeLabel: null, scopeV: 0, tab: 'overview',
  letters: { kind: 'letters', sort: 'alpha' }, chart: 'letters',
  target: '', code: store.get('code', 'jummal'), customCode: store.get('customCode', null),
  table: { by: 'surah', sort: null, dir: 1, page: 0, crit: null },
  words: { mode: 'summary', ignoreWaqf: false, filter: '', pos: 'any', min: 1, sort: 'order', page: 0 },
  search: { q: '', boundary: 'any', exact: false, allowShadda: true, dagger: true, ignoreSpaces: false, unifyAlif: true, unifyHamza: false, unifyWaw: false, unifyYa: false, unifyHa: false, inScope: true, res: null, page: 0 },
  roots: { mode: 'roots', filter: '', sort: 'alpha', sel: null, gram: null, page: 0 },
  tools: { n: '6236', a: '1', b: '7', text: '', ext: '' }
};
let META = null, M = null, MORPH = null, cache = { key: '' }, DL = null, DESKTOP = null;
const mushafs = {}, packs = {};
const $ = (s, r) => (r || document).querySelector(s);

function t(k) {
  const e = I18N[k]; let s = e ? e[S.lang === 'ar' ? 0 : 1] : k;
  for (let i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]);
  return s;
}
function fmt(n) {
  if (typeof n !== 'number' || !isFinite(n)) return n == null ? '' : String(n);
  return n.toLocaleString(S.digits === 'arab' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 2 });
}
function pct(a, b) { return b ? (100 * a / b).toFixed(2) + '%' : ''; }
function h(tag, attrs) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'selected' || k === 'hidden') e[k] = !!v;
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (let i = 2; i < arguments.length; i++) append(e, arguments[i]);
  return e;
}
function append(e, kid) {
  if (kid == null || kid === false) return;
  if (Array.isArray(kid)) { kid.forEach(k => append(e, k)); return; }
  e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
}
function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
function num(n) { return h('span', { class: 'num' }, fmt(n)); }
function select(id, options, value, onchange, label) {
  const sel = h('select', { id: id, onchange: e => onchange(e.target.value) },
    options.map(o => h('option', { value: o[0], selected: String(o[0]) === String(value) }, o[1])));
  return label ? h('label', { class: 'field', for: id }, label, sel) : sel;
}
function check(id, label, value, onchange, disabled) {
  return h('label', { for: id }, h('input', { type: 'checkbox', id: id, checked: value, disabled: disabled, onchange: e => onchange(e.target.checked) }), label);
}
function input(id, value, attrs, label) {
  const el = h('input', Object.assign({ id: id, class: 'inp', value: value == null ? '' : value }, attrs || {}));
  return label ? h('label', { class: 'field', for: id }, label, el) : el;
}
function button(label, onclick, cls, attrs) { return h('button', Object.assign({ type: 'button', class: 'btn ' + (cls || ''), onclick: onclick }, attrs || {}), label); }
let toastTimer = 0;
function toast(msg) {
  let el = $('#toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ---- data ---- */
function loadPack(name) {
  if (!packs[name]) packs[name] = (async () => {
    const el = document.getElementById('pack-' + name);
    if (el) {
      if (typeof DecompressionStream === 'undefined') throw new Error(t('errOldBrowser'));
      const bin = atob(el.textContent.trim()), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return JSON.parse(await new Response(stream).text());
    }
    const r = await fetch('data/' + name + '.json');
    if (!r.ok) throw new Error(t('errLoad', name));
    return r.json();
  })();
  return packs[name];
}
async function getMushaf(id) {
  if (!mushafs[id]) mushafs[id] = QS.makeMushaf(await loadPack('riwaya_' + id), META.surahs);
  return mushafs[id];
}
async function needMorph() {
  if (S.riwaya !== 'hafs') return null;
  if (!MORPH) MORPH = QS.makeMorph(await loadPack('morph'), await getMushaf('hafs'));
  return MORPH;
}
function vo() { return { basmala: S.vopts.basmala && !!M.basmala, splitWaw: S.vopts.splitWaw && S.riwaya === 'hafs' && !!MORPH }; }
function ctx() {
  const v = vo(), key = [S.riwaya, S.view, v.basmala ? 1 : 0, v.splitWaw ? 1 : 0, JSON.stringify(S.lopts)].join('|');
  if (cache.key === key) return cache;
  const mo = S.riwaya === 'hafs' ? MORPH : null;
  const disp = QS.viewTexts(M, S.view, v, mo), src = S.view === 'emla' ? disp : QS.viewTexts(M, 'uth', v, mo);
  const lm = QS.letterMapper(S.lopts), mat = QS.letterMatrix(src, lm), n = M.n;
  const words = new Uint16Array(n), har = new Uint16Array(n * 9), dots = new Uint16Array(n), dotted = new Uint16Array(n), tmp = new Int32Array(9);
  for (let i = 0; i < n; i++) {
    words[i] = QS.wordCount(disp[i]);
    tmp.fill(0); QS.countHarakat(src[i], M.harakat, tmp); har.set(tmp, i * 9);
    const d = QS.countDots(src[i]); dots[i] = d.dots; dotted[i] = d.dotted;
  }
  cache = { key: key, disp: disp, src: src, lm: lm, mat: mat, words: words, har: har, dots: dots, dotted: dotted, memo: {} };
  return cache;
}
function memo(name, fn) {                 // cached per counting context and scope
  const c = ctx(), k = name + '#' + S.scopeV;
  if (!(k in c.memo)) c.memo[k] = fn();
  return c.memo[k];
}
function slotValues() {                   // code value of each letter slot
  const c = ctx(), table = codeTable(), vals = new Float64Array(c.mat.w);
  c.mat.slots.forEach((code, k) => { vals[k] = QS.codeValue(String.fromCharCode(code), QS.letterMapper({ mode: 'detail', wasla: 'sep' }), table); });
  return vals;
}
function codeTable() {
  if (S.code === 'custom') return S.customCode || QS.CODES.jummal.table;
  return (QS.CODES[S.code] || QS.CODES.jummal).table;
}
function targetSlots() {
  const c = ctx(), set = QS.letterSet(S.target || '', c.lm), on = [];
  c.mat.slots.forEach((code, k) => { if (set[code - 0x600]) on.push(k); });
  return on;
}
function unitStats(ayahs) {
  const c = ctx(), row = QS.sumRows(c.mat, ayahs, new Int32Array(c.mat.w)), hv = new Int32Array(9);
  let letters = 0, uniq = 0, words = 0, dots = 0, dotted = 0, har = 0, k;
  for (k = 0; k < row.length; k++) { letters += row[k]; if (row[k]) uniq++; }
  for (let i = 0; i < ayahs.length; i++) {
    const a = ayahs[i]; words += c.words[a]; dots += c.dots[a]; dotted += c.dotted[a];
    for (k = 0; k < 9; k++) hv[k] += c.har[a * 9 + k];
  }
  for (k = 0; k < 8; k++) har += hv[k];
  return { row: row, letters: letters, uniq: uniq, words: words, har: har, hv: hv, dots: dots, dotted: dotted, ayahs: ayahs.length };
}
function scopeStats() { return memo('scope', () => unitStats(S.scope)); }
function allAyahs() { const a = new Array(M.n); for (let i = 0; i < M.n; i++) a[i] = i; return a; }
function setScope(ayahs, label) {
  S.scope = ayahs.slice().sort((a, b) => a - b); S.scopeLabel = label || null; S.scopeV++;
  S.table.page = 0; S.words.page = 0;
}
function isWholeScope() { return S.scope.length === M.n; }
function surahName(s) { const m = META.surahs[s - 1]; return S.lang === 'ar' ? QS.stripMarks(m.ar) : m.en; }
function ref(a) { return surahName(M.surahOf[a]) + ' ' + fmt(M.ayahNo[a]); }
function qclass() { return 'q' + (S.view === 'uth' ? '' : ' plain'); }
function markRanges(str, ranges) {
  const frag = document.createDocumentFragment(); let p = 0;
  for (let i = 0; i < ranges.length; i++) {
    const a = ranges[i][0], b = ranges[i][1];
    if (a < p) continue;
    if (a > p) append(frag, [str.slice(p, a)]);
    append(frag, [h('mark', null, str.slice(a, b))]); p = b;
  }
  if (p < str.length) append(frag, [str.slice(p)]);
  return frag;
}
function markWords(str, ks) {             // highlight words by index
  const ws = str.split(' '), set = new Set(ks), frag = document.createDocumentFragment();
  ws.forEach((w, i) => { if (i) append(frag, [' ']); append(frag, [set.has(i) ? h('mark', null, w) : w]); });
  return frag;
}

/* ---- export ---- */
function toTSV(headers, rows) {
  const esc = v => String(v == null ? '' : v).replace(/[\t\n\r]+/g, ' ');
  return [headers.map(esc).join('\t')].concat(rows.map(r => r.map(esc).join('\t'))).join('\n');
}
function toCSV(headers, rows) {
  const esc = v => { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '﻿' + [headers.map(esc).join(',')].concat(rows.map(r => r.map(esc).join(','))).join('\r\n');
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch (e) {
    const ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text; append(document.body, [ta]); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove(); toast(ok ? t('copied') : t('copyFailed'));
  }
}
function canDownload() { return !!DL || !window.claude; }
async function saveFile(name, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  if (DL) { try { await DL.save({ filename: name, data: blob }); } catch (e) { toast(t('saveFailed')); } return; }
  const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name });
  append(document.body, [a]); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function exportButtons(getData, name) {   // getData -> {headers, rows}
  return [
    button(t('copyTable'), () => { const d = getData(); copyText(toTSV(d.headers, d.rows)); }, 'small'),
    canDownload() ? button(t('downloadCsv'), () => { const d = getData(); saveFile(name + '.csv', toCSV(d.headers, d.rows)); }, 'small') : null
  ];
}

/* ---- generic table with sorting and paging ---- */
function dataTable(o) {                   // {cols, rows, total, sortKey, dir, onSort, onRow, page, per, onPage}
  const per = o.per || 100, pages = Math.max(1, Math.ceil(o.rows.length / per)), page = Math.min(o.page || 0, pages - 1);
  const head = h('tr', null, o.cols.map(c => h('th', {
    class: c.num ? 'n' : c.q ? 'qh' : '', scope: 'col', 'aria-sort': o.sortKey === c.key ? (o.dir > 0 ? 'ascending' : 'descending') : null,
    onclick: o.onSort && c.sort !== false ? () => o.onSort(c.key) : null
  }, c.label)));
  const body = h('tbody', null, o.rows.slice(page * per, (page + 1) * per).map(r => h('tr', { onclick: o.onRow ? () => o.onRow(r) : null },
    o.cols.map(c => h('td', { class: c.num ? 'n' : c.q ? qclass() : '' }, c.q ? qnode(c.render ? c.render(r) : r[c.key]) : c.render ? c.render(r) : c.num ? fmt(r[c.key]) : r[c.key])))));
  const foot = o.total ? h('tfoot', null, h('tr', { class: 'tot' }, o.cols.map((c, i) => h('td', { class: c.num ? 'n' : '' },
    i === 0 ? t('total') : c.sum ? fmt(o.rows.reduce((a, r) => a + (r[c.key] || 0), 0)) : '')))) : null;
  return h('div', null,
    h('div', { class: 'tw' }, h('table', { class: 'dt' }, h('thead', null, head), body, foot)),
    pager(page, pages, o.rows.length, o.onPage));
}
function pager(page, pages, count, onPage) {
  if (pages <= 1) return h('div', { class: 'pager muted' }, t('rows', fmt(count)));
  return h('div', { class: 'pager' },
    button('«', () => onPage(0), 'small', { disabled: page === 0, 'aria-label': t('first') }),
    button('‹', () => onPage(page - 1), 'small', { disabled: page === 0, 'aria-label': t('prev') }),
    h('span', { class: 'muted' }, t('pageOf', fmt(page + 1), fmt(pages), fmt(count))),
    button('›', () => onPage(page + 1), 'small', { disabled: page >= pages - 1, 'aria-label': t('next') }),
    button('»', () => onPage(pages - 1), 'small', { disabled: page >= pages - 1, 'aria-label': t('last') }));
}
function sortRows(rows, key, dir) {
  if (!key) return rows;
  return rows.slice().sort((a, b) => {
    const x = a[key], y = b[key];
    return (typeof x === 'string' ? x.localeCompare(y, 'ar') : x - y) * dir;
  });
}
function barChart(values, labels, title) {
  const W = 1000, H = 160, n = values.length, max = Math.max(1, Math.max.apply(null, values)), rtl = document.documentElement.dir === 'rtl';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'chart'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', title);
  svg.setAttribute('preserveAspectRatio', 'none');
  const el = (name, at, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', name); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; return e; };
  const bw = W / Math.max(n, 1);
  append(svg, [el('line', { x1: 0, x2: W, y1: H - 0.5, y2: H - 0.5 }), el('line', { x1: 0, x2: W, y1: 0.5, y2: 0.5, 'stroke-dasharray': '3 4' }), el('line', { x1: 0, x2: W, y1: H / 2, y2: H / 2, 'stroke-dasharray': '3 4' })]);
  values.forEach((v, i) => {
    const bh = (H - 1) * v / max, r = el('rect', { x: (rtl ? W - (i + 1) * bw : i * bw) + bw * 0.12, y: H - bh, width: Math.max(0.5, bw * 0.76), height: bh });
    append(r, [el('title', {}, labels[i] + ': ' + fmt(v))]); append(svg, [r]);
  });
  return h('figure', { class: 'chartbox' },
    h('div', { class: 'chart-top muted' }, h('span', null, t('chartMax') + ' ', num(max))),
    svg,
    h('div', { class: 'chart-foot muted' }, h('span', null, n ? labels[0] : ''), h('span', null, n > 1 ? labels[n - 1] : '')));
}
function dialog(title, body, actions) {
  const root = $('#modal-root'), close = () => { clear(root); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const box = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('header', null, h('h2', null, title), button('×', close, 'small', { 'aria-label': t('close') })), body,
    h('footer', null, (actions || []).map(a => button(a[0], () => { if (a[1]() !== false) close(); }, a[2] || '')), button(t('close'), close)));
  append(clear(root), [h('div', { class: 'veil', onclick: e => { if (e.target === e.currentTarget) close(); } }, box)]);
  document.addEventListener('keydown', onKey);
  const f = box.querySelector('input, select, button'); if (f) f.focus();
  return close;
}
