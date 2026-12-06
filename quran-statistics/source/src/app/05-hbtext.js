/* ---- HarfBuzz rendering of mushaf text ----
   Apple's text engine (Safari on macOS, and every browser on iOS) does not attach the tashkil of the Warsh and
   Qalun fonts to their letters: the marks drop onto the baseline. Chromium and Firefox shape with HarfBuzz and
   are right. Where the browser gets it wrong, the app shapes these two fonts itself with HarfBuzz (WebAssembly)
   and draws the glyph outlines as SVG, one inline picture per word so lines still wrap. The font files are used
   exactly as published. */
const HB_FONTS = { warsh: true, qaloon: true };
const HBR = { api: null, loading: {}, fonts: {}, verdict: {}, checking: {}, failed: false };
const SVGNS = 'http://www.w3.org/2000/svg';

function appleEngine() {
  const ua = navigator.userAgent || '';
  return /AppleWebKit/.test(ua) && (!/Chrome|Chromium|Edg\//.test(ua) || /iP(hone|ad|od)/.test(ua));
}
function b64bytes(s) {
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
/* Does this browser place a fatha, sukun and damma above their letters in the riwaya's font? */
function engineShapesMarks(r) {
  const fam = '"QS ' + r + '"', withMarks = 'حَمْدُ', bare = 'حمد';
  const measure = () => {
    try {
      const c = document.createElement('canvas').getContext('2d'); c.font = '120px ' + fam;
      const a = c.measureText(withMarks).actualBoundingBoxAscent, b = c.measureText(bare).actualBoundingBoxAscent;
      if (typeof a !== 'number' || typeof b !== 'number' || !(b > 0)) return true;
      return a > b * 1.2;
    } catch (e) { return true; }
  };
  const loaded = document.fonts && document.fonts.load ? document.fonts.load('120px ' + fam, withMarks) : Promise.resolve();
  return loaded.then(measure, () => true).then(ok => ok && !appleEngine());
}
function hbLoad(r) {
  if (!HBR.loading[r]) HBR.loading[r] = (async () => {
    if (!HBR.api) {
      const res = await WebAssembly.instantiate(b64bytes((await loadPack('hb')).wasm));
      HBR.api = hbjs(res.instance);
    }
    const blob = HBR.api.createBlob(b64bytes((await loadPack('ttf_' + r)).ttf));
    const face = HBR.api.createFace(blob, 0);
    HBR.fonts[r] = { font: HBR.api.createFont(face), upem: face.upem || 2048, paths: {} };
  })().catch(e => { HBR.failed = true; console.error(e); throw e; });
  return HBR.loading[r];
}
function hbWanted() {
  if (S.view !== 'uth' || !HB_FONTS[S.riwaya] || HBR.failed || S.render === 'browser') return false;
  return S.render === 'hb' || HBR.verdict[S.riwaya] === false;
}
function hbActive() { return hbWanted() && !!HBR.fonts[S.riwaya]; }
function hbPrepare() {                    // called on every render; starts the check and the load once each
  const r = S.riwaya;
  if (!HB_FONTS[r] || HBR.failed) return;
  if (S.render === 'auto' && !(r in HBR.verdict) && !HBR.checking[r]) {
    HBR.checking[r] = true;
    engineShapesMarks(r).then(ok => { HBR.verdict[r] = ok; if (!ok && S.riwaya === r) renderAll(); });
  }
  if (hbWanted() && !HBR.fonts[r] && !HBR.loading[r]) hbLoad(r).then(() => { if (S.riwaya === r) renderAll(); }, () => { toast(t('hbFailed')); renderAll(); });
}
function hbWord(w, f, hl) {
  const up = f.upem, top = Math.round(up * 0.8), svg = document.createElementNS(SVGNS, 'svg'), g = document.createElementNS(SVGNS, 'g');
  svg.setAttribute('viewBox', '0 ' + (-top) + ' ' + w.adv + ' ' + up); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'width:' + (w.adv / up).toFixed(4) + 'em;height:1em;vertical-align:-0.2em;overflow:visible';
  g.setAttribute('transform', 'scale(1,-1)');
  let x = 0, from = -1; const runs = [];
  for (let i = 0; i < w.gl.length; i++) {
    const gy = w.gl[i], on = hl ? hl[gy.cl] : 0;
    if (on && from < 0) from = x;
    if (!on && from >= 0) { runs.push([from, x]); from = -1; }
    let d = f.paths[gy.g];
    if (d === undefined) d = f.paths[gy.g] = f.font.glyphToPath(gy.g);
    if (d) {
      const p = document.createElementNS(SVGNS, 'path');
      p.setAttribute('d', d); p.setAttribute('transform', 'translate(' + (x + gy.dx) + ' ' + gy.dy + ')'); g.appendChild(p);
    }
    x += gy.ax;
  }
  if (from >= 0) runs.push([from, x]);
  for (let i = 0; i < runs.length; i++) {
    const e = document.createElementNS(SVGNS, 'rect');
    e.setAttribute('x', runs[i][0]); e.setAttribute('y', Math.round(-up * 0.55)); e.setAttribute('width', runs[i][1] - runs[i][0]); e.setAttribute('height', Math.round(up * 1.75));
    e.setAttribute('class', 'hl'); g.insertBefore(e, g.firstChild);
  }
  svg.appendChild(g);
  return svg;
}
function hbNode(str, o) {
  const f = HBR.fonts[S.riwaya], buf = HBR.api.createBuffer();
  buf.addText(str); buf.guessSegmentProperties(); HBR.api.shape(f.font, buf);
  const gl = buf.json(); buf.destroy();
  let hl = null;
  if (o && o.ranges && o.ranges.length) {
    hl = new Uint8Array(str.length + 1);
    o.ranges.forEach(r => { for (let i = r[0]; i < r[1]; i++) hl[i] = 1; });
  } else if (o && o.words && o.words.length) {
    hl = new Uint8Array(str.length + 1); const set = new Set(o.words); let k = 0, at = 0;
    str.split(' ').forEach(wd => { if (set.has(k)) for (let i = at; i < at + wd.length; i++) hl[i] = 1; at += wd.length + 1; k++; });
  }
  const words = []; let cur = null;       // glyphs arrive in visual order, left to right
  for (let i = 0; i < gl.length; i++) {
    if (str.charCodeAt(gl[i].cl) === 32) { cur = null; continue; }
    if (!cur) { cur = { gl: [], adv: 0 }; words.push(cur); }
    cur.gl.push(gl[i]); cur.adv += gl[i].ax;
  }
  words.reverse();                        // logical order, so a right-to-left line lays them out and wraps them
  const wrap = h('span', { class: 'hbq', role: 'img', 'aria-label': str });
  words.forEach((w, i) => { if (i) wrap.appendChild(document.createTextNode(' ')); wrap.appendChild(hbWord(w, f, hl)); });
  return wrap;
}
/* Mushaf text for display: plain text for the browser to shape, or HarfBuzz-drawn words. o: {ranges} | {words} */
function qnode(str, o) {
  if (typeof str !== 'string') return str;
  if (hbActive()) { try { return hbNode(str, o); } catch (e) { HBR.failed = true; console.error(e); } }
  if (o && o.ranges) return markRanges(str, o.ranges);
  if (o && o.words) return markWords(str, o.words);
  return str;
}
