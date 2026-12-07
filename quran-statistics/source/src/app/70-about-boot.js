/* ---- about tab ---- */
function renderAbout(main) {
  const p = k => h('p', null, t(k)), ul = keys => h('ul', null, keys.map(k => h('li', null, t(k))));
  const link = (href, text) => h('a', { href: href, rel: 'noopener' }, text);
  append(main, [
    h('section', { class: 'panel' }, h('div', { class: 'prose' }, h('h2', null, t('aboutTitle')), p('about1'), p('about2'), h('p', { class: 'note' }, t('about3')))),
    h('section', { class: 'panel' }, h('div', { class: 'prose' }, h('h2', null, t('conventionsTitle')),
      ul(['conv1', 'conv2', 'conv3', 'conv4', 'conv5', 'conv6', 'conv7', 'conv8']))),
    h('section', { class: 'panel' }, h('div', { class: 'prose' }, h('h2', null, t('searchGuideTitle')), ul(['sg1', 'sg2', 'sg3', 'sg4', 'sg5']))),
    h('section', { class: 'panel' }, h('div', { class: 'prose' }, h('h2', null, t('sourcesTitle')),
      h('ul', null,
        h('li', null, t('src1') + ' ', link('https://qurancomplex.gov.sa/techquran/dev/', 'qurancomplex.gov.sa')),
        h('li', null, t('src2') + ' ', link('https://corpus.quran.com', 'corpus.quran.com'), ' · ', link('https://github.com/mustafa0x/quran-morphology', 'quran-morphology')),
        h('li', null, t('src3') + ' ', link('https://github.com/quran-center/quran-meta', 'quran-meta')),
        h('li', null, t('src4')),
        h('li', null, t('src6') + ' ', link('https://github.com/harfbuzz/harfbuzzjs', 'harfbuzzjs'))),
      p('src5'))),
    h('section', { class: 'panel' }, h('div', { class: 'prose' }, h('h2', null, t('missingTitle')), p('missing0'), ul(['missing1', 'missing2', 'missing3', 'missing4', 'missing5', 'missing6'])))]);
}

/* ---- boot ---- */
function drawIcon() {                     // app icon for the installed desktop app: counting bars on lapis
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1D4F91'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#FAFBFA'; [[52, 96], [92, 150], [132, 64], [172, 122]].forEach(b => g.fillRect(b[0], 208 - b[1], 28, b[1]));
  g.fillStyle = '#EDBE45'; g.beginPath(); g.arc(146, 44, 12, 0, Math.PI * 2); g.fill();
  return c.toDataURL('image/png');
}
const TAB_RENDER = { overview: renderOverview, table: renderTable, words: renderWords, search: renderSearch, roots: renderRoots, tools: renderTools, about: renderAbout };
async function boot() {
  try {
    if (S.theme !== 'auto' && S.theme !== 'light' && S.theme !== 'dark') S.theme = 'auto';
    applyTheme();
    try { const mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', applyTheme); else if (mq.addListener) mq.addListener(applyTheme); } catch (e) { /* no media queries */ }
    META = await loadPack('meta');
    if (!META.riwayat.some(r => r.id === S.riwaya)) S.riwaya = 'hafs';
    M = await getMushaf(S.riwaya);
    if (S.view === 'emla' && !M.emla) S.view = 'uth';
    if (S.riwaya === 'hafs' && S.vopts.splitWaw) await needMorph();
    S.scope = allAyahs();
    const fromHash = () => { const x = location.hash.replace('#', ''); if (TABS.indexOf(x) >= 0 && x !== S.tab) { S.tab = x; return true; } return false; };
    fromHash(); applyFont(); renderAll();
    window.addEventListener('hashchange', () => { if (fromHash()) renderAll(); });
    window.addEventListener('resize', () => document.documentElement.style.setProperty('--top-h', $('.top').offsetHeight + 'px'));
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('downloads').then(d => { if (d) { DL = d; if (S.tab === 'table' || S.tab === 'words') renderAll(); } }, () => {});
      window.claude.use('desktop').then(async d => {
        try {
          if (!d) return;
          if (d.app && d.app.dock) d.app.dock.setIcon(drawIcon()).catch(() => {});
          const st = d.install ? await d.install.state() : 'unavailable';
          if (st === 'available') DESKTOP = { api: d, mode: 'install' };
          else if (st === 'installed' && d.install.open && !d.window) DESKTOP = { api: d, mode: 'open' };
          if (DESKTOP) renderShell();
        } catch (e) { /* not installable here */ }
      }, () => {});
    }
  } catch (e) {
    console.error(e);
    append(clear($('#main')), [h('div', { class: 'panel note' }, (I18N.errBoot ? I18N.errBoot[S.lang === 'ar' ? 0 : 1] : 'Error') + ' ' + e.message)]);
  }
}
boot();
