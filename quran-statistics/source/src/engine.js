/* Quran Statistics engine: pure counting, search and number functions.
   Runs in the browser (global QS) and in Node (module.exports) for tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- characters
  var LET_CLASS = 'ء-غف-يٱےٮ';
  var MARK = '[^ ' + LET_CLASS + ']';
  function isLetterCode(c) {
    return (c >= 0x621 && c <= 0x63A) || (c >= 0x641 && c <= 0x64A) || c === 0x671 || c === 0x6D2 || c === 0x66E;
  }
  var WAQF_RE = /[ۖ-ۛ]/g;
  var ALPHABET_28 = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
  var ABJAD_ORDER = 'ابجدهوزحطيكلمنسعفصقرشتثخذضظغ';
  var NURANI = 'المصركهيعطسحقن';
  var DOTS = { 'ب': 1, 'ت': 2, 'ث': 3, 'ج': 1, 'خ': 1, 'ذ': 1, 'ز': 1, 'ش': 3, 'ض': 1, 'ظ': 1, 'غ': 1, 'ف': 1, 'ق': 2, 'ن': 1, 'ي': 2, 'ة': 2 };
  var DOT_TABLE = new Uint8Array(256);
  Object.keys(DOTS).forEach(function (k) { DOT_TABLE[k.charCodeAt(0) - 0x600] = DOTS[k]; });

  // ---------------------------------------------------------------- letter mapping
  /* opts: mode '28' | '29' | 'detail'; ta 'ه'|'ت'; maqsura 'ي'|'ا'; hamzaAs 'seat'|'hamza' (mode 29 only);
     floatHamza bool (modes 29/detail): count the floating hamza sign as a hamza;
     nabra bool: count the tooth (tatweel carrying hamza or small ya) as ya; wasla 'alif'|'sep' (detail only). */
  function letterMapper(o) {
    o = o || {};
    var mode = o.mode || '28', ta = o.ta || 'ه', maq = o.maqsura || 'ي';
    var hz = mode === '29' && o.hamzaAs === 'hamza';
    var map = new Uint16Array(256);
    function set(from, to) { map[from.charCodeAt(0) - 0x600] = to ? to.charCodeAt(0) : 0; }
    var i, ch;
    for (i = 0x621; i <= 0x64A; i++) { if (i >= 0x63B && i <= 0x640) continue; ch = String.fromCharCode(i); set(ch, ch); }
    set('ے', 'ي'); set('ٮ', 'ي');
    if (mode === 'detail') {
      set('ٱ', o.wasla === 'sep' ? 'ٱ' : 'ا');
    } else {
      set('ٱ', 'ا'); set('آ', 'ا');
      set('أ', hz ? 'ء' : 'ا'); set('إ', hz ? 'ء' : 'ا');
      set('ؤ', hz ? 'ء' : 'و'); set('ئ', hz ? 'ء' : 'ي');
      set('ء', mode === '29' ? 'ء' : '');
      set('ة', ta); set('ى', hz ? 'ا' : maq);
    }
    var fh = !!o.floatHamza && mode !== '28';
    if (fh) { map[0x54] = 0x621; map[0x55] = 0x621; }
    return { map: map, nabra: !!o.nabra, opts: { mode: mode, ta: ta, maqsura: maq, hamzaAs: hz ? 'hamza' : 'seat', floatHamza: fh, nabra: !!o.nabra, wasla: o.wasla === 'sep' ? 'sep' : 'alif' } };
  }
  function isNabraAt(str, i) {
    for (var j = i + 1; j < str.length && j <= i + 4; j++) {
      var c = str.charCodeAt(j);
      if (c === 0x654 || c === 0x655 || c === 0x6E7) return true;
      if (!((c >= 0x64B && c <= 0x652) || c === 0x6E1 || c === 0x657 || c === 0x65E || c === 0x656)) return false;
    }
    return false;
  }
  /* Adds letter counts of str into out (Int32Array(256), index = code - 0x600); returns the number of letters. */
  function countLetters(str, lm, out) {
    var map = lm.map, total = 0, n = str.length;
    for (var i = 0; i < n; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x600 || c > 0x6FF) continue;
      var m = map[c - 0x600];
      if (m === 0) {
        if (c === 0x640 && lm.nabra && isNabraAt(str, i)) m = 0x64A; else continue;
      }
      if (out) out[m - 0x600]++;
      total++;
    }
    return total;
  }
  function mappedLetters(str, lm) {
    var map = lm.map, s = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x600 || c > 0x6FF) continue;
      var m = map[c - 0x600];
      if (m === 0) { if (c === 0x640 && lm.nabra && isNabraAt(str, i)) m = 0x64A; else continue; }
      s += String.fromCharCode(m);
    }
    return s;
  }
  function uniqueLetters(str, lm) {
    var out = new Int32Array(256); countLetters(str, lm, out);
    var u = 0; for (var i = 0; i < 256; i++) if (out[i]) u++;
    return u;
  }
  function countsToList(out) {
    var list = [];
    for (var i = 0; i < 256; i++) if (out[i]) list.push({ ch: String.fromCharCode(0x600 + i), n: out[i] });
    return list;
  }
  function countSet(str, lm, set) {     // occurrences of any letter of `set` (already-mapped letters)
    var map = lm.map, total = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x600 || c > 0x6FF) continue;
      var m = map[c - 0x600];
      if (m === 0) { if (c === 0x640 && lm.nabra && isNabraAt(str, i)) m = 0x64A; else continue; }
      if (set[m - 0x600]) total++;
    }
    return total;
  }
  function letterSet(chars, lm) {       // chars typed by the user -> lookup over mapped letters
    var set = new Uint8Array(256);
    var mapped = mappedLetters(chars, lm) || '';
    for (var i = 0; i < mapped.length; i++) set[mapped.charCodeAt(i) - 0x600] = 1;
    return set;
  }

  /* Per-ayah letter counts: {slots:[codes], slotOf:Int8Array(256), w, data:Uint16Array(n*w)} */
  function letterMatrix(texts, lm) {
    var n = texts.length, seen = new Int32Array(256), tmp = new Int32Array(256), i, k;
    for (i = 0; i < n; i++) countLetters(texts[i], lm, seen);
    var slots = [], slotOf = new Int8Array(256).fill(-1);
    for (k = 0; k < 256; k++) if (seen[k]) { slotOf[k] = slots.length; slots.push(0x600 + k); }
    var w = slots.length, data = new Uint16Array(n * w), totals = new Uint16Array(n);
    for (i = 0; i < n; i++) {
      tmp.fill(0); totals[i] = countLetters(texts[i], lm, tmp);
      for (k = 0; k < w; k++) data[i * w + k] = tmp[slots[k] - 0x600];
    }
    return { slots: slots, slotOf: slotOf, w: w, data: data, totals: totals };
  }
  function sumRows(mat, ayahs, out) {      // out: Int32Array(mat.w)
    var w = mat.w, d = mat.data;
    for (var i = 0; i < ayahs.length; i++) { var o = ayahs[i] * w; for (var k = 0; k < w; k++) out[k] += d[o + k]; }
    return out;
  }

  // ---------------------------------------------------------------- harakat, dots
  var HARAKAT = ['fatha', 'damma', 'kasra', 'sukun', 'shadda', 'fathatan', 'dammatan', 'kasratan', 'dagger'];
  var HARAKAT_GLYPH = ['َ', 'ُ', 'ِ', 'ْ', 'ّ', 'ً', 'ٌ', 'ٍ', 'ٰ'];
  function harakatTable(sukunCode) {
    var t = new Int8Array(256).fill(-1);
    t[0x4E] = 0; t[0x4F] = 1; t[0x50] = 2; t[(sukunCode || 0x652) - 0x600] = 3; t[0x51] = 4;
    t[0x4B] = 5; t[0x57] = 5; t[0x4C] = 6; t[0x5E] = 6; t[0x4D] = 7; t[0x56] = 7; t[0x70] = 8;
    return t;
  }
  /* Adds counts into out (Int32Array(9)); returns the number of the eight tashkil marks (dagger alif added when withDagger). */
  function countHarakat(str, table, out, withDagger) {
    var total = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x600 || c > 0x6FF) continue;
      var k = table[c - 0x600];
      if (k < 0) continue;
      if (out) out[k]++;
      if (k < 8 || withDagger) total++;
    }
    return total;
  }
  function countDots(str) {              // dots as written, by letter form
    var d = 0, dotted = 0, undotted = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (!isLetterCode(c)) continue;
      var k = DOT_TABLE[c - 0x600];
      d += k; if (k) dotted++; else undotted++;
    }
    return { dots: d, dotted: dotted, undotted: undotted };
  }
  function countNurani(str, lm28) {
    return countSet(str, lm28, letterSet(NURANI, lm28));
  }

  // ---------------------------------------------------------------- script views
  var LM_RASM = letterMapper({ mode: '28' });
  function stripMarks(str) {             // letters and spaces only
    var s = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c === 32 || isLetterCode(c)) s += str[i];
    }
    return s.replace(/ +/g, ' ').trim();
  }
  function toRasm(str) {                 // first script: folded letters, no hamza, no marks
    var map = LM_RASM.map, s = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c === 32) { s += ' '; continue; }
      if (c < 0x600 || c > 0x6FF) continue;
      var m = map[c - 0x600];
      if (m) s += String.fromCharCode(m);
    }
    return s.replace(/ +/g, ' ').trim();
  }
  var SKEL = { 'ب': 'ٮ', 'ت': 'ٮ', 'ث': 'ٮ', 'ج': 'ح', 'خ': 'ح', 'ذ': 'د', 'ز': 'ر', 'ش': 'س', 'ض': 'ص', 'ظ': 'ط', 'غ': 'ع', 'ف': 'ڡ' };
  function toSkeleton(str) {             // first script without dots
    var r = toRasm(str), s = '';
    for (var i = 0; i < r.length; i++) {
      var ch = r[i], last = i + 1 >= r.length || r[i + 1] === ' ';
      if (ch === 'ن') s += last ? 'ں' : 'ٮ';
      else if (ch === 'ي') s += last ? 'ى' : 'ٮ';
      else if (ch === 'ق') s += last ? 'ٯ' : 'ڡ';
      else s += SKEL[ch] || ch;
    }
    return s;
  }
  function wordKey(w) { return w.replace(WAQF_RE, ''); }
  function splitFirstLetter(w) {         // "وَٱلَّذِينَ" -> ["وَ", "ٱلَّذِينَ"]
    var i = 1;
    while (i < w.length && !isLetterCode(w.charCodeAt(i))) i++;
    return i < w.length ? [w.slice(0, i), w.slice(i)] : [w];
  }

  // ---------------------------------------------------------------- mushaf
  function makeMushaf(pack, surahMeta) {
    var text = pack.text.split('\n'), n = text.length;
    var surahOf = new Uint8Array(n), ayahNo = new Uint16Array(n), surahStart = new Int32Array(115);
    var i = 0, s, a;
    for (s = 0; s < 114; s++) {
      surahStart[s] = i;
      for (a = 1; a <= pack.counts[s]; a++) { surahOf[i] = s + 1; ayahNo[i] = a; i++; }
    }
    surahStart[114] = i;
    if (i !== n) throw new Error('ayah counts do not add up');
    function expand(starts, size) {
      var arr = new Uint16Array(n), k, j;
      if (!starts) return null;
      for (k = 0; k < starts.length; k++) {
        var from = starts[k][1], to = k + 1 < starts.length ? starts[k + 1][1] : n;
        for (j = from; j < to; j++) arr[j] = starts[k][0];
      }
      return arr;
    }
    var rubOf = null;
    if (pack.rub) {
      rubOf = new Uint16Array(n);
      for (var r = 0; r < pack.rub.length; r++) {
        var end = r + 1 < pack.rub.length ? pack.rub[r + 1] : n;
        for (var j = pack.rub[r]; j < end; j++) rubOf[j] = r + 1;
      }
    }
    var first = stripMarks(text[0]);
    var m = {
      id: pack.id, ar: pack.ar, en: pack.en, sukun: pack.sukun, n: n, counts: pack.counts,
      text: text, emla: pack.emla ? pack.emla.split('\n') : null,
      surahOf: surahOf, ayahNo: ayahNo, surahStart: surahStart, surahs: surahMeta,
      juzOf: expand(pack.juz), pageOf: expand(pack.page), rubOf: rubOf,
      basmala: /^بسم/.test(first) ? text[0] : null,
      harakat: harakatTable(pack.sukun), _views: {}
    };
    m.index = function (surah, ayah) { return ayah >= 1 && ayah <= pack.counts[surah - 1] ? surahStart[surah - 1] + ayah - 1 : -1; };
    return m;
  }
  /* view: 'uth' | 'bare' | 'rasm' | 'skel' | 'emla'; vopts: {basmala, splitWaw} (splitWaw needs a morph object) */
  function viewTexts(m, view, vopts, morph) {
    vopts = vopts || {};
    var key = view + '|' + (vopts.basmala ? 'b' : '') + '|' + (vopts.splitWaw && morph ? 'w' : '');
    if (m._views[key]) return m._views[key];
    var base, i;
    if (view === 'emla') {
      if (!m.emla) throw new Error('no imlai text for this riwaya');
      base = m.emla.slice();
    } else {
      base = m.text.slice();
      if (vopts.splitWaw && morph) {
        for (i = 0; i < m.n; i++) {
          var ks = morph.wawWords(i);
          if (!ks.length) continue;
          var ws = base[i].split(' ');
          for (var k = 0; k < ks.length; k++) if (ws[ks[k]]) ws[ks[k]] = splitFirstLetter(ws[ks[k]]).join(' ');
          base[i] = ws.join(' ');
        }
      }
      if (vopts.basmala && m.basmala) {
        for (var s = 0; s < 114; s++) if (s !== 0 && s !== 8) base[m.surahStart[s]] = m.basmala + ' ' + base[m.surahStart[s]];
      }
      if (view === 'bare') base = base.map(stripMarks);
      else if (view === 'rasm') base = base.map(toRasm);
      else if (view === 'skel') base = base.map(toSkeleton);
    }
    m._views[key] = base;
    return base;
  }
  function groupScope(m, scope, by) {    // -> [{key, ayahs:[idx...]}] in mushaf order
    var groups = [], cur = null, i, a, k;
    if (by === 'ayah') { for (i = 0; i < scope.length; i++) groups.push({ key: scope[i], ayahs: [scope[i]] }); return groups; }
    var of = by === 'surah' ? m.surahOf : by === 'juz' ? m.juzOf : by === 'page' ? m.pageOf : by === 'rub' ? m.rubOf : null;
    for (i = 0; i < scope.length; i++) {
      a = scope[i];
      k = by === 'hizb' ? (m.rubOf ? Math.ceil(m.rubOf[a] / 4) : 0) : of ? of[a] : 0;
      if (!cur || cur.key !== k) { cur = { key: k, ayahs: [] }; groups.push(cur); }
      cur.ayahs.push(a);
    }
    return groups;
  }

  // ---------------------------------------------------------------- morphology (Hafs)
  function makeMorph(pack, m) {
    var W = pack.nseg.length, segStart = new Int32Array(W + 1), wordAyah = new Int32Array(W), wordK = new Int16Array(W);
    var ayahWordStart = new Int32Array(m.n + 1), w = 0, s = 0, i, k;
    for (i = 0; i < m.n; i++) {
      ayahWordStart[i] = w;
      var ex = pack.ex[i];
      for (k = 0; k < pack.wc[i]; k++) {
        segStart[w] = s; s += pack.nseg.charCodeAt(w) - 48;
        wordAyah[w] = i; wordK[w] = ex ? ex[k] : k; w++;
      }
    }
    ayahWordStart[m.n] = w; segStart[W] = s;
    var feats = pack.feats.map(function (f) {
      var p = f.split(';'), tags = p[1] ? p[1].split('|') : [], set = {};
      tags.forEach(function (t) { set[t] = 1; });
      return { pos: p[0], tags: tags, set: set };
    });
    var lemBare = pack.lemmas.map(stripMarks);
    var mo = { roots: pack.roots, lemmas: pack.lemmas, feats: feats, W: W, segStart: segStart, wordAyah: wordAyah, wordK: wordK,
      ayahWordStart: ayahWordStart, sf: pack.sf, sl: pack.sl, sr: pack.sr, _waw: null, _rootIndex: null };
    mo.wawWords = function (ai) {         // mushaf word indexes that open with an attached waw
      if (!mo._waw) {
        mo._waw = {};
        for (var x = 0; x < W; x++) {
          var st = segStart[x];
          if (segStart[x + 1] - st < 2) continue;
          var f = feats[pack.sf[st]];
          if (f.set.PREF && lemBare[pack.sl[st]] === 'و') (mo._waw[wordAyah[x]] = mo._waw[wordAyah[x]] || []).push(wordK[x]);
        }
      }
      return mo._waw[ai] || [];
    };
    mo.rootIndex = function () {          // rootId -> word ids
      if (!mo._rootIndex) {
        var idx = pack.roots.map(function () { return []; });
        for (var x = 0; x < W; x++) for (var g = segStart[x]; g < segStart[x + 1]; g++) {
          var r = pack.sr[g];
          if (r >= 0 && idx[r][idx[r].length - 1] !== x) idx[r].push(x);
        }
        mo._rootIndex = idx;
      }
      return mo._rootIndex;
    };
    /* filter: {pos, all:[tags], any:[tags], none:[tags], lemma (bare), prefix:bool, suffix:bool} -> word ids */
    mo.select = function (flt) {
      var out = [], ok = new Uint8Array(feats.length), fi;
      for (fi = 0; fi < feats.length; fi++) {
        var f = feats[fi], good = true, j;
        if (flt.pos && f.pos !== flt.pos) good = false;
        if (good && flt.all) for (j = 0; j < flt.all.length; j++) if (!f.set[flt.all[j]]) { good = false; break; }
        if (good && flt.none) for (j = 0; j < flt.none.length; j++) if (f.set[flt.none[j]]) { good = false; break; }
        if (good && flt.any) { var hit = false; for (j = 0; j < flt.any.length; j++) if (f.set[flt.any[j]]) { hit = true; break; } good = hit; }
        ok[fi] = good ? 1 : 0;
      }
      for (var x = 0; x < W; x++) for (var g = segStart[x]; g < segStart[x + 1]; g++) {
        if (!ok[pack.sf[g]]) continue;
        if (flt.lemma && lemBare[pack.sl[g]] !== flt.lemma) continue;
        out.push(x); break;
      }
      return out;
    };
    mo.wordInfo = function (x) {
      var segs = [];
      for (var g = segStart[x]; g < segStart[x + 1]; g++) segs.push({ feat: feats[pack.sf[g]], lemma: pack.sl[g] >= 0 ? pack.lemmas[pack.sl[g]] : '', root: pack.sr[g] >= 0 ? pack.roots[pack.sr[g]] : '' });
      return { ayah: wordAyah[x], k: wordK[x], segs: segs };
    };
    mo.wordsAt = function (ai, k) {       // corpus word ids mapped to mushaf word k of ayah ai
      var res = [];
      for (var x = ayahWordStart[ai]; x < ayahWordStart[ai + 1]; x++) if (wordK[x] === k) res.push(x);
      return res;
    };
    return mo;
  }

  // ---------------------------------------------------------------- search
  var HARAKA_CLASS = {
    'َ': 'َ', 'ُ': 'ُ', 'ِ': 'ِ', 'ّ': 'ّ',
    'ً': 'ًٗ', 'ٌ': 'ٌٞ', 'ٍ': 'ٍٖ'
  };
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\\-]/g, '\\$&'); }
  function letterClass(ch, o) {
    var groups = [];
    if (o.unifyAlif !== false) groups.push('اأإآٱ'); else groups.push('اٱ');
    if (o.unifyHamza) groups.push('ءأإآئؤ');
    if (o.unifyWaw) groups.push('وؤ');
    if (o.unifyYa) groups.push('يىئ');
    if (o.unifyHa) groups.push('هة');
    groups.push('يے');
    var set = ch, changed = true, guard = 0;
    while (changed && guard++ < 4) {
      changed = false;
      for (var g = 0; g < groups.length; g++) {
        var grp = groups[g], hit = false, i;
        for (i = 0; i < grp.length; i++) if (set.indexOf(grp[i]) >= 0) { hit = true; break; }
        if (hit) for (i = 0; i < grp.length; i++) if (set.indexOf(grp[i]) < 0) { set += grp[i]; changed = true; }
      }
    }
    return '[' + escRe(set) + ']';
  }
  /* Compile one search term to a RegExp over a view string.
     o: {boundary:'any'|'word'|'start'|'end', exact, allowShadda, dagger, ignoreSpaces, unify*, sukun (code)} */
  function compileTerm(term, o) {
    o = o || {};
    var sukun = String.fromCharCode(o.sukun || 0x652);
    var allH = 'ً-ّٖٗٞ' + sukun;
    var src = '', i = 0, units = 0, sep = o.ignoreSpaces ? ' ?' : '';
    term = term.replace(/\s+/g, ' ').trim();
    if (o.ignoreSpaces) term = term.replace(/ /g, '');
    while (i < term.length) {
      var ch = term[i], c = term.charCodeAt(i);
      if (ch === ' ') { src += ' '; i++; continue; }
      if (ch === '?' || ch === '؟') { src += (units ? sep : '') + '[' + LET_CLASS + ']' + MARK + '*'; units++; i++; continue; }
      if (ch === '*') {
        var alone = (i === 0 || term[i - 1] === ' ') && (i + 1 >= term.length || term[i + 1] === ' ');
        src += alone ? '[^ ]+' : '(?:[' + LET_CLASS + ']' + MARK + '*)*?';
        units++; i++; continue;
      }
      if (!isLetterCode(c)) { i++; continue; }           // stray mark with no letter before it
      var j = i + 1, typed = [];
      while (j < term.length && !isLetterCode(term.charCodeAt(j)) && ' ?*؟'.indexOf(term[j]) < 0) { typed.push(term[j]); j++; }
      var cls = letterClass(ch, o), look = '', req = '';
      for (var t = 0; t < typed.length; t++) {
        var h = typed[t], hc = h === 'ْ' || h === 'ۡ' ? sukun : HARAKA_CLASS[h];
        if (!hc) continue;
        look += '(?=' + MARK + '*?[' + hc + '])'; req += hc;
      }
      if (o.exact) {
        var forbid = '';
        var all = ['َ', 'ُ', 'ِ', sukun, 'ًٗ', 'ٌٞ', 'ٍٖ'];
        if (!o.allowShadda) all.push('ّ');
        if (!o.dagger) all.push('ٰ');
        for (var q = 0; q < all.length; q++) if (req.indexOf(all[q][0]) < 0) forbid += all[q];
        if (forbid) look += '(?!' + MARK + '*?[' + forbid + '])';
      }
      var unit = cls + look + MARK + '*';
      if (o.dagger && 'اأإآٱ'.indexOf(ch) >= 0 && !typed.length) unit = '(?:' + unit + '|ـ?ٰ' + MARK + '*)';
      src += (units ? sep : '') + unit; units++; i = j;
    }
    if (!units) return null;
    var pre = o.boundary === 'ayahStart' ? '^' : o.boundary === 'word' || o.boundary === 'start' ? '(?<![^ ])' : '';
    var post = o.boundary === 'ayahEnd' ? '$' : o.boundary === 'word' || o.boundary === 'end' ? '(?![^ ])' : '';
    return new RegExp(pre + src + post, 'gu');
  }
  /* Query language: '،' or ',' = OR, '.' = AND, leading '-' = NOT. Returns {alts:[[{re,neg}]], error} */
  function compileQuery(q, o) {
    var alts = [];
    q.split(/[،,]/).forEach(function (alt) {
      var terms = [];
      alt.split('.').forEach(function (t) {
        t = t.trim(); if (!t) return;
        var neg = t[0] === '-'; if (neg) t = t.slice(1).trim();
        var re = compileTerm(t, o);
        if (re) terms.push({ re: re, neg: neg, text: t });
      });
      if (terms.some(function (t) { return !t.neg; })) alts.push(terms);
    });
    return { alts: alts };
  }
  function matchAll(re, str) {
    var out = [], m; re.lastIndex = 0;
    while ((m = re.exec(str))) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      out.push([m.index, m.index + m[0].length]);
    }
    return out;
  }
  function runQuery(cq, str) {           // -> ranges (sorted) or null when the ayah does not match
    var ranges = null;
    for (var a = 0; a < cq.alts.length; a++) {
      var terms = cq.alts[a], ok = true, got = [];
      for (var t = 0; t < terms.length; t++) {
        var r = matchAll(terms[t].re, str);
        if (terms[t].neg) { if (r.length) { ok = false; break; } }
        else { if (!r.length) { ok = false; break; } got = got.concat(r); }
      }
      if (ok) ranges = (ranges || []).concat(got);
    }
    if (!ranges) return null;
    ranges.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
    var out = [];
    for (var i = 0; i < ranges.length; i++) {
      var last = out[out.length - 1];
      if (last && ranges[i][0] === last[0] && ranges[i][1] === last[1]) continue;
      out.push(ranges[i]);
    }
    return out;
  }

  // ---------------------------------------------------------------- words
  /* texts: view strings; scope: ayah indexes. keyFn maps a word to its identity. -> Map key -> {n, first:[ayah, k]} */
  function summarizeWords(texts, scope, keyFn) {
    var map = new Map();
    for (var i = 0; i < scope.length; i++) {
      var ws = texts[scope[i]].split(' ');
      for (var k = 0; k < ws.length; k++) {
        if (!ws[k]) continue;
        var key = keyFn ? keyFn(ws[k]) : ws[k], e = map.get(key);
        if (e) e.n++; else map.set(key, { n: 1, first: [scope[i], k] });
      }
    }
    return map;
  }
  function wordCount(str) {
    if (!str) return 0;
    var n = 1;
    for (var i = 0; i < str.length; i++) if (str.charCodeAt(i) === 32) n++;
    return n;
  }

  // ---------------------------------------------------------------- codes (letter values)
  function codeFromOrder(order, values) {
    var t = {};
    for (var i = 0; i < order.length; i++) t[order[i]] = values ? values[i] : i + 1;
    return t;
  }
  var JUMMAL_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
  var CODES = {
    jummal: { ar: 'حساب الجمل (المشرقي)', en: 'Abjad numerals (eastern)', table: codeFromOrder(ABJAD_ORDER, JUMMAL_VALUES) },
    jummalMaghribi: { ar: 'حساب الجمل (المغربي)', en: 'Abjad numerals (Maghribi)', table: codeFromOrder('ابجدهوزحطيكلمنصعفضقرستثخذظغش', JUMMAL_VALUES) },
    alphabet: { ar: 'الترتيب الألفبائي (1 إلى 28)', en: 'Alphabetical order (1 to 28)', table: codeFromOrder(ALPHABET_28) },
    abjad: { ar: 'الترتيب الأبجدي (1 إلى 28)', en: 'Abjad order (1 to 28)', table: codeFromOrder(ABJAD_ORDER) }
  };
  function codeValue(str, lm, table) {   // hamza (when counted) takes the value of alif unless the table sets it
    var s = mappedLetters(str, lm), v = 0;
    for (var i = 0; i < s.length; i++) {
      var x = table[s[i]];
      if (x === undefined && s[i] === 'ء') x = table['ا'];
      if (x === undefined) {
        var f = LM_RASM.map[s.charCodeAt(i) - 0x600];
        x = f ? table[String.fromCharCode(f)] : 0;
      }
      v += x || 0;
    }
    return v;
  }

  // ---------------------------------------------------------------- numbers
  function isPrime(n) {
    if (!Number.isSafeInteger(n) || n < 2) return false;
    if (n % 2 === 0) return n === 2;
    if (n % 3 === 0) return n === 3;
    for (var i = 5; i * i <= n; i += 6) if (n % i === 0 || n % (i + 2) === 0) return false;
    return true;
  }
  function factorize(n) {                // -> [[prime, exponent], ...]
    var out = [];
    if (!Number.isSafeInteger(n) || n < 2) return out;
    function take(p) { var e = 0; while (n % p === 0) { n /= p; e++; } if (e) out.push([p, e]); }
    take(2); take(3);
    for (var i = 5; i * i <= n; i += 6) { take(i); take(i + 2); }
    if (n > 1) out.push([n, 1]);
    return out;
  }
  function divisors(n) {
    var f = factorize(n), ds = [1];
    if (n === 1) return [1];
    if (!f.length) return [];
    f.forEach(function (pe) {
      var cur = ds.slice(), pw = 1;
      for (var e = 1; e <= pe[1]; e++) { pw *= pe[0]; for (var k = 0; k < cur.length; k++) ds.push(cur[k] * pw); }
    });
    return ds.sort(function (a, b) { return a - b; });
  }
  var _sieve = null, SIEVE_MAX = 5000000;
  function sieve() {
    if (_sieve) return _sieve;
    var comp = new Uint8Array(SIEVE_MAX + 1), primes = [], i, j;
    for (i = 2; i <= SIEVE_MAX; i++) {
      if (!comp[i]) { primes.push(i); for (j = i * i; j <= SIEVE_MAX; j += i) comp[j] = 1; }
    }
    _sieve = { comp: comp, primes: primes };
    return _sieve;
  }
  function primeIndex(n) {               // 1-based rank among primes, or 0; n <= SIEVE_MAX
    if (n < 2 || n > SIEVE_MAX) return 0;
    var p = sieve().primes, lo = 0, hi = p.length - 1;
    while (lo <= hi) { var mid = (lo + hi) >> 1; if (p[mid] === n) return mid + 1; if (p[mid] < n) lo = mid + 1; else hi = mid - 1; }
    return 0;
  }
  function compositeIndex(n) {           // rank among composites (4 is the first), or 0
    if (n < 4 || n > SIEVE_MAX || !sieve().comp[n]) return 0;
    var p = sieve().primes, lo = 0, hi = p.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (p[mid] < n) lo = mid + 1; else hi = mid; }
    return n - 1 - lo;
  }
  function nthPrime(k) { var p = sieve().primes; return k >= 1 && k <= p.length ? p[k - 1] : 0; }
  function nthComposite(k) {
    if (k < 1) return 0;
    var comp = sieve().comp, c = 0;
    for (var n = 4; n <= SIEVE_MAX; n++) if (comp[n] && ++c === k) return n;
    return 0;
  }
  function digitSum(n) { var s = 0; String(Math.abs(n)).split('').forEach(function (d) { s += +d || 0; }); return s; }
  function digitalRoot(n) { n = Math.abs(n); return n === 0 ? 0 : 1 + (n - 1) % 9; }
  function toBase(n, b) { return Number.isSafeInteger(n) && n >= 0 && b >= 2 && b <= 36 ? n.toString(b) : ''; }
  function fromBase(s, b) {
    s = String(s).trim().toLowerCase();
    if (!s || b < 2 || b > 36) return NaN;
    var digits = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, b), v = 0;
    for (var i = 0; i < s.length; i++) { var d = digits.indexOf(s[i]); if (d < 0) return NaN; v = v * b + d; }
    return v;
  }
  /* a / b in decimal: {int, pre (non-repeating digits), rep (repeating digits)} */
  function decimalExpansion(a, b, maxDigits) {
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || b <= 0 || a < 0) return null;
    maxDigits = maxDigits || 5000;
    var int = Math.floor(a / b), r = a % b, seen = new Map(), digits = '';
    while (r !== 0 && !seen.has(r) && digits.length < maxDigits) {
      seen.set(r, digits.length); r *= 10; digits += Math.floor(r / b); r %= b;
    }
    if (r === 0) return { int: int, pre: digits, rep: '', cut: false };
    if (!seen.has(r)) return { int: int, pre: digits, rep: '', cut: true };
    var at = seen.get(r);
    return { int: int, pre: digits.slice(0, at), rep: digits.slice(at), cut: false };
  }
  function testNumber(v, op, a, b) {     // criteria operators
    switch (op) {
      case 'eq': return v === a;
      case 'ne': return v !== a;
      case 'gt': return v > a;
      case 'ge': return v >= a;
      case 'lt': return v < a;
      case 'le': return v <= a;
      case 'between': return v >= Math.min(a, b) && v <= Math.max(a, b);
      case 'div': return a !== 0 && v % a === 0;
      case 'ndiv': return a !== 0 && v % a !== 0;
      case 'prime': return isPrime(v);
      case 'odd': return v % 2 === 1;
      case 'even': return v % 2 === 0;
    }
    return true;
  }

  return {
    LET_CLASS: LET_CLASS, ALPHABET_28: ALPHABET_28, ABJAD_ORDER: ABJAD_ORDER, NURANI: NURANI, HARAKAT: HARAKAT, HARAKAT_GLYPH: HARAKAT_GLYPH, CODES: CODES,
    isLetterCode: isLetterCode, letterMapper: letterMapper, countLetters: countLetters, mappedLetters: mappedLetters, uniqueLetters: uniqueLetters,
    countsToList: countsToList, letterMatrix: letterMatrix, sumRows: sumRows, countSet: countSet, letterSet: letterSet, harakatTable: harakatTable, countHarakat: countHarakat, countDots: countDots,
    countNurani: countNurani, stripMarks: stripMarks, toRasm: toRasm, toSkeleton: toSkeleton, wordKey: wordKey, splitFirstLetter: splitFirstLetter,
    makeMushaf: makeMushaf, viewTexts: viewTexts, groupScope: groupScope, makeMorph: makeMorph,
    compileTerm: compileTerm, compileQuery: compileQuery, matchAll: matchAll, runQuery: runQuery,
    summarizeWords: summarizeWords, wordCount: wordCount, codeValue: codeValue, codeFromOrder: codeFromOrder,
    isPrime: isPrime, factorize: factorize, divisors: divisors, primeIndex: primeIndex, compositeIndex: compositeIndex, nthPrime: nthPrime, nthComposite: nthComposite,
    digitSum: digitSum, digitalRoot: digitalRoot, toBase: toBase, fromBase: fromBase, decimalExpansion: decimalExpansion, testNumber: testNumber, SIEVE_MAX: SIEVE_MAX
  };
});
