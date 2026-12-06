'use strict';
/* Engine tests against the real data packs. Run: node test/engine.test.js */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), assert = require('assert');
const QS = require('../src/engine.js');
const gen = path.join(__dirname, '..', 'gen');
const load = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(gen, n + '.json.gz'))).toString('utf8'));

let passed = 0, failed = 0; const notes = [];
function t(name, fn) {
  try { fn(); passed++; }
  catch (e) { failed++; console.log('FAIL  ' + name + '\n      ' + String(e.message).split('\n')[0]); }
}
const note = (...a) => notes.push(a.join(' '));

const meta = load('meta');
const hafs = QS.makeMushaf(load('riwaya_hafs'), meta.surahs);
const morph = QS.makeMorph(load('morph'), hafs);
const all = Array.from({ length: hafs.n }, (_, i) => i);
const lm28 = QS.letterMapper({ mode: '28' }), lm29 = QS.letterMapper({ mode: '29' }), lmD = QS.letterMapper({ mode: 'detail' });
const surah = s => all.slice(hafs.surahStart[s - 1], hafs.surahStart[s]);
const joined = (texts, idx) => idx.map(i => texts[i]).join(' ');
const uth = QS.viewTexts(hafs, 'uth');

// ---- structure
t('Hafs has 6236 ayahs in 114 surahs', () => { assert.strictEqual(hafs.n, 6236); assert.strictEqual(hafs.counts.length, 114); });
t('surah lookups', () => {
  assert.strictEqual(hafs.index(2, 255), 7 + 254); assert.strictEqual(hafs.index(1, 8), -1);
  assert.strictEqual(hafs.surahOf[6235], 114); assert.strictEqual(hafs.ayahNo[6235], 6);
  assert.strictEqual(hafs.juzOf[0], 1); assert.strictEqual(hafs.juzOf[6235], 30); assert.strictEqual(hafs.pageOf[6235], 604);
  assert.strictEqual(hafs.rubOf[0], 1); assert.strictEqual(hafs.rubOf[6235], 240);
});
t('revelation order and type', () => {
  assert.strictEqual(meta.surahs[95].order, 1);            // Al-Alaq was revealed first
  assert.strictEqual(meta.surahs[0].meccan, true); assert.strictEqual(meta.surahs[1].meccan, false);
  assert.strictEqual(meta.surahs.filter(s => s.meccan).length, 86);
});

// ---- words
t('Hafs word total is 77432', () => assert.strictEqual(all.reduce((n, i) => n + QS.wordCount(uth[i]), 0), 77432));
t('splitting the attached waw gives 86967 words', () => {
  const v = QS.viewTexts(hafs, 'uth', { splitWaw: true }, morph);
  assert.strictEqual(all.reduce((n, i) => n + QS.wordCount(v[i]), 0), 86967);
  const w5 = v[4].split(' '); assert.strictEqual(w5.length, 5); assert.strictEqual(QS.stripMarks(w5[2]), 'و'); assert.strictEqual(QS.stripMarks(w5[3]), 'إياك');
  assert.strictEqual(all.reduce((n, i) => n + morph.wawWords(i).length, 0), 9535);
});
t('basmala adds 4 words to 112 surahs', () => {
  const v = QS.viewTexts(hafs, 'uth', { basmala: true });
  assert.strictEqual(all.reduce((n, i) => n + QS.wordCount(v[i]), 0), 77432 + 4 * 112);
  assert.ok(!v[hafs.index(9, 1)].startsWith('بِسۡمِ'));
});
t('surah word counts', () => {
  const wc = s => surah(s).reduce((n, i) => n + QS.wordCount(uth[i]), 0);
  assert.strictEqual(wc(1), 29); assert.strictEqual(wc(112), 15); assert.strictEqual(wc(108), 10); assert.strictEqual(wc(110), 19);
});

// ---- letters
t('basmala has 19 letters and 4 words', () => {
  assert.strictEqual(QS.countLetters(uth[0], lm28), 19); assert.strictEqual(QS.wordCount(uth[0]), 4);
  assert.strictEqual(QS.mappedLetters(uth[0], lm28), 'بسماللهالرحمنالرحيم');
});
t('letter modes on 81:29', () => {
  const s = uth[hafs.index(81, 29)];
  assert.strictEqual(QS.toRasm(s), 'وما تشاون الا ان يشا الله رب العلمين');
  const n28 = QS.countLetters(s, lm28), n29 = QS.countLetters(s, lm29);
  assert.strictEqual(n29 - n28, 2);                         // two hamzas on the line
  assert.strictEqual(QS.uniqueLetters(s, lm29) - QS.uniqueLetters(s, lm28), 1);
});
t('letter totals', () => {
  const whole = joined(uth, all);
  const d = QS.countLetters(whole, lmD), n28 = QS.countLetters(whole, lm28), n29 = QS.countLetters(whole, lm29);
  const df = QS.countLetters(whole, QS.letterMapper({ mode: 'detail', floatHamza: true }));
  note('Hafs letters: detailed', d, '| 28-letter', n28, '| 29-letter', n29, '| detailed + floating hamza', df, '(original guide shows 326159)');
  assert.strictEqual(d, 325664); assert.strictEqual(n29, d); assert.ok(n28 < n29);
  assert.strictEqual(df, 326159);
  const out = new Int32Array(256); QS.countLetters(whole, lmD, out);
  assert.strictEqual(QS.countsToList(out).length, 35);     // 35 letter forms in the Uthmani script
});
t('well-known letter counts', () => {
  const cnt = (s, ch) => QS.countSet(joined(uth, surah(s)), lm28, QS.letterSet(ch, lm28));
  assert.strictEqual(cnt(50, 'ق'), 57); assert.strictEqual(cnt(42, 'ق'), 57);
  note('Ya-Sin: ي', cnt(36, 'ي'), 'س', cnt(36, 'س'), '| Al-Qalam ن', cnt(68, 'ن'), '| Al-Fatiha letters', QS.countLetters(joined(uth, surah(1)), lm28),
    '| Al-Ikhlas', QS.countLetters(joined(uth, surah(112)), lm28), '| Al-Kawthar', QS.countLetters(joined(uth, surah(108)), lm28));
  assert.strictEqual(QS.countLetters(joined(uth, surah(1)), lm28), 139);
  assert.strictEqual(QS.countLetters(joined(uth, surah(112)), lm28), 47);
  assert.strictEqual(QS.countLetters(joined(uth, surah(108)), lm28), 42);
});
t('ta marbuta and alif maqsura options', () => {
  const s = 'رَحۡمَةٗ هُدٗى';
  assert.strictEqual(QS.mappedLetters(s, lm28), 'رحمههدي');
  assert.strictEqual(QS.mappedLetters(s, QS.letterMapper({ mode: '28', ta: 'ت', maqsura: 'ا' })), 'رحمتهدا');
  assert.strictEqual(QS.mappedLetters(s, lmD), 'رحمةهدى');
  assert.strictEqual(QS.mappedLetters('سُئِلَ مُؤۡمِنٌ أَإِنَّ شَيۡءٖ', QS.letterMapper({ mode: '29', hamzaAs: 'hamza' })), 'سءلمءمنءءنشيء');
});

t('letter matrix agrees with direct counts', () => {
  const mat = QS.letterMatrix(uth, lm28), sum = QS.sumRows(mat, surah(50), new Int32Array(mat.w));
  assert.strictEqual(mat.w, 28); assert.strictEqual(sum[mat.slotOf['ق'.charCodeAt(0) - 0x600]], 57);
  assert.strictEqual(Array.from(mat.totals).reduce((a, b) => a + b, 0), 322604);
  assert.strictEqual(String.fromCharCode(...mat.slots).split('').sort().join(''), QS.ALPHABET_28.split('').sort().join(''));
});

// ---- harakat and dots
t('harakat of the basmala', () => {
  const out = new Int32Array(9), n = QS.countHarakat(uth[0], hafs.harakat, out);
  // بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
  assert.deepStrictEqual(Array.from(out), [4, 0, 6, 2, 3, 0, 0, 0, 1]); assert.strictEqual(n, 15);
  assert.strictEqual(QS.countHarakat(uth[0], hafs.harakat, null, true), 16);
});
t('tanwin variants are counted together', () => {
  const out = new Int32Array(9); QS.countHarakat('غِشَٰوَةٞ عَذَابٌ هُدٗى رَيۡبٖ', hafs.harakat, out);
  assert.strictEqual(out[5], 1); assert.strictEqual(out[6], 2); assert.strictEqual(out[7], 1);
});
t('dots', () => {
  assert.deepStrictEqual(QS.countDots('بسم الله الرحمن الرحيم'), { dots: 4, dotted: 3, undotted: 16 });  // ب 1, ن 1, ي 2
  assert.deepStrictEqual(QS.countDots('ثقلت شيء'), { dots: 12, dotted: 5, undotted: 2 });
});
t('rasm and skeleton views', () => {
  assert.strictEqual(QS.stripMarks(uth[0]), 'بسم ٱلله ٱلرحمن ٱلرحيم');
  assert.strictEqual(QS.toRasm(uth[0]), 'بسم الله الرحمن الرحيم');
  assert.strictEqual(QS.toSkeleton(uth[0]), 'ٮسم الله الرحمں الرحٮم');
  assert.strictEqual(QS.toSkeleton('في قلوبهم فريق'), 'ڡى ڡلوٮهم ڡرٮٯ');
});

// ---- search
const sopt = o => Object.assign({ sukun: hafs.sukun }, o);
const occurrences = (q, o, texts) => { const cq = QS.compileQuery(q, sopt(o)); let occ = 0, ay = 0; for (const i of all) { const r = QS.runQuery(cq, (texts || uth)[i]); if (r) { ay++; occ += r.length; } } return [occ, ay]; };
t('plain search ignores tashkil and unifies alifs', () => {
  const [occ, ay] = occurrences('رحمن', { boundary: 'end' });
  assert.strictEqual(occ, 57); assert.ok(ay <= 57);        // with or without an attached particle
  assert.strictEqual(occurrences('الرحمن', { boundary: 'word' })[0], 45);
  assert.strictEqual(occurrences('الرحمان', { boundary: 'word' })[0], 0);
  assert.strictEqual(occurrences('الرحمان', { boundary: 'word', dagger: true })[0], 45);
});
t('the name Allah', () => {
  const a = occurrences('الله', { boundary: 'word' })[0], b = occurrences('لله', { boundary: 'end' })[0];
  note('search: الله as a whole word', a, '| words ending with لله', b);
  const ids = morph.select({ lemma: 'الله' });
  assert.strictEqual(ids.length, 2699);                    // the Name in all its attached forms
  assert.ok(a > 2000 && a < 2699 && b >= 2699);
});
t('typed harakat must be present', () => {
  const s = 'مَلِكِ ٱلنَّاسِ مَٰلِكِ مُلۡكِ';
  const m = (q, o) => QS.matchAll(QS.compileTerm(q, sopt(o)), s).length;
  assert.strictEqual(m('ملك', {}), 3); assert.strictEqual(m('مَلك', {}), 2); assert.strictEqual(m('مُلك', {}), 1);
  assert.strictEqual(m('مُلْك', {}), 1); assert.strictEqual(m('مَلِك', { exact: true }), 0); assert.strictEqual(m('مَلِكِ', { exact: true }), 1); assert.strictEqual(m('مَلِكِ', { exact: true, dagger: true }), 2);
  assert.strictEqual(m('ملك', { boundary: 'word' }), 3); assert.strictEqual(m('لك', { boundary: 'end' }), 3);
  assert.strictEqual(m('لك', { boundary: 'word' }), 0); assert.strictEqual(m('م', { boundary: 'start' }), 3);
});
t('ayah start and end anchors', () => {
  assert.strictEqual(occurrences('قل', { boundary: 'ayahStart' })[1], 181);   // ayahs opening with the letters qaf lam
  const s = uth[hafs.index(112, 1)];
  assert.strictEqual(QS.matchAll(QS.compileTerm('قل هو', sopt({ boundary: 'ayahStart' })), s).length, 1);
  assert.strictEqual(QS.matchAll(QS.compileTerm('هو', sopt({ boundary: 'ayahStart' })), s).length, 0);
  assert.strictEqual(QS.matchAll(QS.compileTerm('احد', sopt({ boundary: 'ayahEnd' })), s).length, 1);
  assert.strictEqual(QS.matchAll(QS.compileTerm('الله', sopt({ boundary: 'ayahEnd' })), s).length, 0);
  assert.strictEqual(occurrences('العالمين', { boundary: 'ayahEnd', dagger: true })[1], occurrences('العلمين', { boundary: 'ayahEnd' })[1]);
});
t('wildcards', () => {
  const s = 'حَصۡحَصَ ٱلۡحَقُّ قَالَ رَبِّ';
  const m = (q, o) => QS.matchAll(QS.compileTerm(q, sopt(o)), s).map(r => s.slice(r[0], r[1]));
  assert.deepStrictEqual(m('ح?ح?', { boundary: 'word' }), ['حَصۡحَصَ']);
  assert.deepStrictEqual(m('ق*ل', { boundary: 'word' }), ['قَالَ']);
  assert.deepStrictEqual(m('الحق * رب', {}), ['ٱلۡحَقُّ قَالَ رَبِّ']);
  assert.deepStrictEqual(m('الحققال', { ignoreSpaces: true }), ['ٱلۡحَقُّ قَالَ']);
});
t('boolean operators', () => {
  const s = uth[hafs.index(2, 255)];
  const r = q => QS.runQuery(QS.compileQuery(q, sopt({})), s);
  assert.ok(r('الله . كرسيه')); assert.strictEqual(r('الله . جهنم'), null);
  assert.ok(r('جهنم ، كرسيه')); assert.strictEqual(r('الله . -كرسيه'), null); assert.ok(r('الله . -جهنم'));
});
t('unify options', () => {
  const m = (q, s, o) => QS.matchAll(QS.compileTerm(q, sopt(o)), s).length;
  assert.strictEqual(m('رحمه', 'رَحۡمَةٗ', {}), 0); assert.strictEqual(m('رحمه', 'رَحۡمَةٗ', { unifyHa: true }), 1);
  assert.strictEqual(m('هدي', 'هُدٗى', {}), 0); assert.strictEqual(m('هدي', 'هُدٗى', { unifyYa: true }), 1);
  assert.strictEqual(m('مومن', 'مُؤۡمِنٌ', {}), 0); assert.strictEqual(m('مومن', 'مُؤۡمِنٌ', { unifyWaw: true }), 1);
  assert.strictEqual(m('ان', 'إِنَّ', {}), 1); assert.strictEqual(m('ان', 'إِنَّ', { unifyAlif: false }), 0);
});
t('imlai view is searchable', () => {
  const em = QS.viewTexts(hafs, 'emla');
  assert.strictEqual(em[0], 'بسم الله الرحمن الرحيم');
  assert.ok(occurrences('العالمين', { boundary: 'word' }, em)[0] > 50);
});

// ---- morphology
t('roots', () => {
  const idx = morph.rootIndex(), r = morph.roots.indexOf('رحم');
  assert.ok(r >= 0); note('root رحم:', idx[r].length, 'words | roots', morph.roots.length, '| lemmas', morph.lemmas.length);
  assert.strictEqual(idx[r].length, 339);
  assert.strictEqual(morph.wordInfo(idx[r][0]).ayah, 0);
});
t('grammar filters', () => {
  const verbs = morph.select({ pos: 'V' }).length, perf = morph.select({ pos: 'V', all: ['PERF'] }).length, impf = morph.select({ pos: 'V', all: ['IMPF'] }).length, impv = morph.select({ pos: 'V', all: ['IMPV'] }).length;
  note('verbs', verbs, '= perfect', perf, '+ imperfect', impf, '+ imperative', impv, '| proper nouns', morph.select({ pos: 'N', all: ['PN'] }).length);
  assert.strictEqual(perf + impf + impv, verbs);
  assert.strictEqual(morph.select({ all: ['PREF'], lemma: 'و' }).length, 9594);   // 9535 word-initial + 59 after the question hamza
  assert.strictEqual(morph.select({ all: ['INL'] }).length, 30);
});

// ---- words list
t('unique words', () => {
  const withMarks = QS.summarizeWords(uth, all).size, noWaqf = QS.summarizeWords(uth, all, QS.wordKey).size;
  const bare = QS.summarizeWords(QS.viewTexts(hafs, 'bare'), all).size, rasm = QS.summarizeWords(QS.viewTexts(hafs, 'rasm'), all).size;
  note('unique words: Uthmani as written', withMarks, '| without pause marks', noWaqf, '| without tashkil', bare, '| first script', rasm, '(original guide shows 21120)');
  assert.ok(noWaqf < withMarks && bare < noWaqf && rasm <= bare);
});

// ---- grouping
t('grouping', () => {
  assert.strictEqual(QS.groupScope(hafs, all, 'surah').length, 114); assert.strictEqual(QS.groupScope(hafs, all, 'juz').length, 30);
  assert.strictEqual(QS.groupScope(hafs, all, 'hizb').length, 60); assert.strictEqual(QS.groupScope(hafs, all, 'rub').length, 240);
  assert.strictEqual(QS.groupScope(hafs, all, 'page').length, 604); assert.strictEqual(QS.groupScope(hafs, surah(2), 'ayah').length, 286);
});

// ---- other riwayat
t('all eight riwayat load', () => {
  const expect = { hafs: 6236, shouba: 6236, warsh: 6214, qaloon: 6214, doori: 6217, soosi: 6217, bazzi: 6220, qumbul: 6220 };
  for (const r of meta.riwayat) {
    const m = QS.makeMushaf(load('riwaya_' + r.id), meta.surahs), v = QS.viewTexts(m, 'uth');
    assert.strictEqual(m.n, expect[r.id]);
    const idx = Array.from({ length: m.n }, (_, i) => i), whole = idx.map(i => v[i]).join(' ');
    const h = new Int32Array(9); QS.countHarakat(whole, m.harakat, h);
    note(r.id + ':', 'words', idx.reduce((n, i) => n + QS.wordCount(v[i]), 0), 'letters(28)', QS.countLetters(whole, lm28), 'sukun', h[3], 'basmala-as-ayah', !!m.basmala, 'hizb', !!m.rubOf);
    assert.ok(h[3] > 30000 && h[3] < 45000, r.id + ' sukun count ' + h[3]);
    assert.ok(QS.countLetters(whole, lm28) > 320000);
  }
});

// ---- codes
t('letter codes', () => {
  assert.strictEqual(QS.codeValue('بسم الله الرحمن الرحيم', lm28, QS.CODES.jummal.table), 786);
  assert.strictEqual(QS.codeValue('الله', lm28, QS.CODES.jummal.table), 66);
  assert.strictEqual(QS.codeValue('ابجد', lm28, QS.CODES.abjad.table), 10); assert.strictEqual(QS.codeValue('ي', lm28, QS.CODES.alphabet.table), 28);
});

// ---- numbers
t('number tools', () => {
  assert.deepStrictEqual(QS.factorize(360), [[2, 3], [3, 2], [5, 1]]); assert.deepStrictEqual(QS.factorize(6236), [[2, 2], [1559, 1]]);
  assert.deepStrictEqual(QS.factorize(114), [[2, 1], [3, 1], [19, 1]]); assert.deepStrictEqual(QS.factorize(1), []);
  assert.deepStrictEqual(QS.divisors(28), [1, 2, 4, 7, 14, 28]); assert.deepStrictEqual(QS.divisors(1), [1]);
  assert.ok(QS.isPrime(19) && QS.isPrime(1559) && !QS.isPrime(1) && !QS.isPrime(6236) && QS.isPrime(999999937));
  assert.strictEqual(QS.primeIndex(19), 8); assert.strictEqual(QS.nthPrime(8), 19); assert.strictEqual(QS.nthPrime(78498), 999983);
  assert.strictEqual(QS.primeIndex(4999999), 348513); assert.strictEqual(QS.compositeIndex(4), 1); assert.strictEqual(QS.compositeIndex(9), 4); assert.strictEqual(QS.nthComposite(4), 9);
  assert.strictEqual(QS.digitSum(6236), 17); assert.strictEqual(QS.digitalRoot(6236), 8);
  assert.strictEqual(QS.toBase(19, 2), '10011'); assert.strictEqual(QS.fromBase('10011', 2), 19); assert.ok(Number.isNaN(QS.fromBase('12', 2)));
  assert.deepStrictEqual(QS.decimalExpansion(1, 7), { int: 0, pre: '', rep: '142857', cut: false });
  assert.deepStrictEqual(QS.decimalExpansion(1, 6), { int: 0, pre: '1', rep: '6', cut: false });
  assert.deepStrictEqual(QS.decimalExpansion(1, 8), { int: 0, pre: '125', rep: '', cut: false });
  assert.ok(QS.testNumber(19, 'prime') && QS.testNumber(57, 'div', 19) && QS.testNumber(5, 'between', 9, 1) && !QS.testNumber(5, 'gt', 5));
});

console.log(notes.map(n => '  · ' + n).join('\n'));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
