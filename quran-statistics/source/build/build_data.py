#!/usr/bin/env python3
"""Build compact data packs for the app from open data sets.

Inputs (read as data only, nothing is executed):
  --kfgqpc  clone of github.com/thetruetruth/quran-data-kfgqpc (KFGQPC Uthmanic data, 8 riwayat)
  --morph   clone of github.com/mustafa0x/quran-morphology (fork of Quranic Arabic Corpus v0.4)
  --meta    unpacked npm package quran-meta (MIT): revelation order, hizb quarters
Outputs: JSON packs in --out, plus a build report.
"""
import argparse, collections, gzip, json, os, re, sys

LET = set(range(0x621, 0x63B)) | set(range(0x641, 0x64B)) | {0x671, 0x6D2, 0x66E}

RIWAYAT = [
    # id, kfgqpc file, quran-meta list file prefix, font file, Arabic name, English name, sukun codepoint
    ('hafs',   'hafs/data/hafsData_v18.json',     'Hafs',  'hafs/font/hafs.18.woff2',     'حفص عن عاصم',          'Hafs from Asim',          0x6E1),
    ('shouba', 'shouba/data/ShoubaData08.json',   'Shuba', 'shouba/font/shouba.8.woff2',  'شعبة عن عاصم',         'Shubah from Asim',        0x6E1),
    ('warsh',  'warsh/data/warshData_v10.json',   'Warsh', 'warsh/font/warsh.10.woff2',   'ورش عن نافع',          'Warsh from Nafi',         0x652),
    ('qaloon', 'qaloon/data/QaloonData_v10.json', 'Qalun', 'qaloon/font/qaloon.10.woff2', 'قالون عن نافع',        'Qalun from Nafi',         0x652),
    ('doori',  'doori/data/DooriData_v09.json',   'Douri', 'doori/font/doori.9.woff2',    'الدوري عن أبي عمرو',   'Al-Duri from Abu Amr',    0x6E1),
    ('soosi',  'soosi/data/SoosiData09.json',     'Sousi', 'soosi/font/soosi.9.woff2',    'السوسي عن أبي عمرو',   'Al-Susi from Abu Amr',    0x6E1),
    ('bazzi',  'bazzi/data/BazziData_v07.json',   'Bazzi', 'bazzi/font/bazzi.7.woff2',    'البزي عن ابن كثير',    'Al-Bazzi from Ibn Kathir', 0x6E1),
    ('qumbul', 'qumbul/data/QumbulData_v07.json', 'Qunbul', 'qumbul/font/qumbul.7.woff2', 'قنبل عن ابن كثير',     'Qunbul from Ibn Kathir',  0x6E1),
]

HB_FONTS = ('warsh', 'qaloon')   # fonts drawn through HarfBuzz where the browser's shaping fails


def clean_ayah(t):
    t = t.replace('‏', '').replace('‍', '').replace('﻿', '')
    t = re.sub(r'[\s ]*[٠-٩]+[\s ]*$', '', t)      # trailing ayah number
    t = t.replace('۞', ' ').replace('۩', '')                  # rub el hizb / sajdah signs
    t = re.sub(r'[\s ]+', ' ', t).strip()
    # drop tokens that carry no letter at all (stray marks)
    return ' '.join(w for w in t.split(' ') if any(ord(c) in LET for c in w))


def bare(w):
    return ''.join(c for c in w if ord(c) in LET)


def js_list(src, name):
    """Extract `name: [ ... ]` from a JS object literal as JSON (numbers, strings, booleans only)."""
    m = re.search(r'\b' + name + r':\s*\[', src)
    if not m:
        return None
    i = m.end() - 1; depth = 0; j = i
    while True:
        c = src[j]
        if c == '[': depth += 1
        elif c == ']':
            depth -= 1
            if depth == 0: break
        j += 1
    body = src[i:j + 1]
    body = re.sub(r',\s*([\]\}])', r'\1', body)
    return json.loads(body)


def find_meta_file(meta_dir, prefix):
    for f in os.listdir(meta_dir):
        if f.startswith(prefix + 'Lists-') and f.endswith('.js'):
            return open(os.path.join(meta_dir, f), encoding='utf-8').read()
    return None


def resolve_list(meta_dir, prefix, name, seen=None):
    """Return a list by name for a riwaya, following `X = OtherLists.X` re-exports textually."""
    seen = seen or set()
    if prefix in seen: return None
    seen.add(prefix)
    src = find_meta_file(meta_dir, prefix)
    if src is None: return None
    got = js_list(src, name)
    if got is not None: return got
    m = re.search(r'\b' + name + r'\s*(?:=|:)\s*([A-Za-z]+)Lists\.' + name, src)
    if m: return resolve_list(meta_dir, m.group(1), name, seen)
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kfgqpc', required=True); ap.add_argument('--morph', required=True)
    ap.add_argument('--meta', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--reference', help='optional text file (one ayah per line) used only to report differences')
    ap.add_argument('--hb', help='unpacked npm package harfbuzzjs@0.3.6 (hb.wasm, hbjs.js, LICENSE)')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    report = []
    def log(*x):
        s = ' '.join(str(i) for i in x); report.append(s); print(s)

    hafs_surah = resolve_list(a.meta, 'Hafs', 'SurahList')
    assert hafs_surah and len(hafs_surah) >= 115
    surah_meta = []
    packs = {}
    for rid, f, mprefix, font, ar, en, sukun in RIWAYAT:
        rows = json.load(open(os.path.join(a.kfgqpc, f), encoding='utf-8-sig'))
        skey = 'sora' if 'sora' in rows[0] else 'sura_no'
        nkey_ar = 'sora_name_ar' if 'sora_name_ar' in rows[0] else 'sura_name_ar'
        nkey_en = 'sora_name_en' if 'sora_name_en' in rows[0] else 'sura_name_en'
        rows.sort(key=lambda r: (r[skey], r['aya_no']))
        counts = [0] * 114; texts = []; juz = []; page = []
        fixes = collections.Counter()
        for r in rows:
            s = r[skey]; counts[s - 1] += 1
            t = clean_ayah(r['aya_text'])
            # Mushaf orthography: hamza on the line followed by alif (the data file writes alif-hamza + madda)
            n = t.count('أٓ')
            if n:
                t = t.replace('أٓ', 'ءَا'); fixes['hamza+alif'] += n
            # hamza written under a ya or waw seat is one letter, as printed
            t, n2 = re.subn('([\u064a\u0648])([\u064b-\u0652\u06e1]*)\u0655', lambda m: ('\u0626' if m.group(1) == '\u064a' else '\u0624') + m.group(2), t)
            if n2: fixes['ya+hamza below'] += n2
            if rid in ('hafs', 'shouba') and (s, r['aya_no']) in ((27, 20), (36, 22)) and 'مَالِيَ' in t:
                t = t.replace('مَالِيَ', 'مَا لِيَ'); fixes['ma li split'] += 1
            texts.append(t)
            juz.append(int(r['jozz']))
            page.append(int(re.match(r'\d+', str(r['page'])).group(0)))
        assert sum(counts) == len(rows)
        if rid == 'hafs':
            names = {}
            for r in rows: names.setdefault(r[skey], (r[nkey_ar].strip(), r[nkey_en].strip()))
            for i in range(114):
                e = hafs_surah[i + 1]
                surah_meta.append({'ar': names[i + 1][0], 'en': names[i + 1][1], 'order': e[2], 'meccan': bool(e[5])})
        def starts(vals):
            out = []; prev = None
            for i, v in enumerate(vals):
                if v != prev: out.append([v, i]); prev = v
            return out
        # hizb quarters from quran-meta (1-based ayah ids); accept only if the surah starts agree with this text
        hq = resolve_list(a.meta, mprefix, 'HizbQuarterList'); sl = resolve_list(a.meta, mprefix, 'SurahList')
        rub = None
        if hq and sl:
            cum = [0]
            for c in counts: cum.append(cum[-1] + c)
            ok = all(sl[i + 1][0] - 1 == cum[i] and sl[i + 1][1] == counts[i] for i in range(114))
            ids = [x for x in hq if isinstance(x, int) and x >= 1]
            if ok and len(ids) >= 240 and ids[239] <= len(rows):
                rub = [x - 1 for x in ids[:240]]
            else:
                log(f'  {rid}: hizb list not used (surah starts agree: {ok}, entries: {len(ids)})')
        words = sum(len(t.split(' ')) for t in texts)
        letters = sum(len(bare(t)) for t in texts)
        pack = {'id': rid, 'ar': ar, 'en': en, 'sukun': sukun, 'counts': counts, 'text': '\n'.join(texts),
                'juz': starts(juz), 'page': starts(page), 'rub': rub}
        if rid == 'hafs':
            pack['emla'] = '\n'.join(re.sub(r'\s+', ' ', r['aya_text_emlaey'].replace('ـ', '')).strip() for r in rows)
        packs[rid] = pack
        log(f'{rid}: ayahs {len(rows)} words {words} letters {letters} juz-starts {len(pack["juz"])} pages {len(pack["page"])} rub {len(rub) if rub else None} fixes {dict(fixes)}')

    # ---- optional comparison against a reference text (report only; nothing from it is stored)
    if a.reference and os.path.exists(a.reference):
        ref = open(a.reference, encoding='utf-8-sig').read().splitlines()[:6236]
        mine = packs['hafs']['text'].split('\n'); nd = 0; ex = []
        for i, (m, r) in enumerate(zip(mine, ref)):
            j = []; pend = ''
            for w in r.replace('۩', '').split():
                if bare(w) == 'و' and len(w) <= 3: pend += w; continue
                j.append(pend + w); pend = ''
            if pend: j.append(pend)
            if ' '.join(j) != m:
                nd += 1
                if len(ex) < 8: ex.append((i, [w for w in m.split() if w not in j][:2], [w for w in j if w not in m.split()][:2]))
        log(f'reference check: {nd} of {len(mine)} Hafs ayahs differ from the reference text (waw re-joined)'); log('  examples', ex)

    # ---- morphology (Hafs)
    hafs = packs['hafs']; ayah_texts = hafs['text'].split('\n')
    cum = [0]
    for c in hafs['counts']: cum.append(cum[-1] + c)
    words = collections.OrderedDict()
    for line in open(os.path.join(a.morph, 'quran-morphology.txt'), encoding='utf-8'):
        line = line.rstrip('\n')
        if not line.strip(): continue
        loc, form, pos, feats = line.split('\t')
        s, ay, w, g = map(int, loc.split(':'))
        words.setdefault((s, ay, w), []).append((form, pos, feats))
    roots = {}; lemmas = {}; featd = {}
    def idx(d, k):
        if k not in d: d[k] = len(d)
        return d[k]
    wc = [0] * len(ayah_texts); nseg = []; sf = []; sl_ = []; sr = []
    per_ayah = collections.OrderedDict()
    for (s, ay, w), segs in words.items():
        per_ayah.setdefault(cum[s - 1] + ay - 1, []).append(segs)
    exceptions = {}; waw = 0
    for ai, wl in per_ayah.items():
        wc[ai] = len(wl)
        kf = ayah_texts[ai].split(' ')
        if len(kf) != len(wl):
            # map each corpus word to the mushaf word holding the same share of the ayah's letters
            kb = [len(bare(x)) for x in kf]; cb = [sum(len(bare(f)) for f, _, _ in segs) for segs in wl]
            kt = sum(kb) or 1; ct = sum(cb) or 1; m = []; coff = 0
            kcum = []; acc = 0
            for x in kb: kcum.append(acc); acc += x
            for n in cb:
                pos = (coff + 0.5) / ct * kt
                k = max(i for i, st in enumerate(kcum) if st <= pos)
                m.append(k); coff += n
            exceptions[ai] = m
        for segs in wl:
            nseg.append(len(segs))
            if len(segs) > 1 and segs[0][0].startswith('و') and 'PREF' in segs[0][2].split('|'): waw += 1
            for form, pos, feats in segs:
                parts = feats.split('|'); root = -1; lem = -1; rest = []
                for p in parts:
                    if p.startswith('ROOT:'): root = idx(roots, p[5:])
                    elif p.startswith('LEM:'): lem = idx(lemmas, p[4:])
                    elif p: rest.append(p)
                sf.append(idx(featd, pos + ';' + '|'.join(rest))); sl_.append(lem); sr.append(root)
    morph = {'roots': list(roots), 'lemmas': list(lemmas), 'feats': list(featd), 'wc': wc,
             'nseg': ''.join(str(min(n, 9)) for n in nseg), 'sf': sf, 'sl': sl_, 'sr': sr, 'ex': exceptions}
    assert max(nseg) <= 9
    log(f'morphology: words {len(nseg)} segments {len(sf)} roots {len(roots)} lemmas {len(lemmas)} feature-sets {len(featd)} realigned ayahs {sorted(exceptions)} waw-prefixed {waw}')
    terms = json.load(open(os.path.join(a.morph, 'morphology-terms-ar.json'), encoding='utf-8'))

    def dump(name, obj):
        raw = json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        gz = gzip.compress(raw, 9, mtime=0)
        open(os.path.join(a.out, name + '.json.gz'), 'wb').write(gz)
        log(f'  wrote {name}: {len(raw)} bytes raw, {len(gz)} gz')
    dump('meta', {'surahs': surah_meta, 'riwayat': [{'id': r[0], 'ar': r[4], 'en': r[5]} for r in RIWAYAT], 'terms': terms})
    for rid, p in packs.items(): dump('riwaya_' + rid, p)
    dump('morph', morph)
    import shutil
    for rid, f, mprefix, font, ar, en, sukun in RIWAYAT:
        shutil.copyfile(os.path.join(a.kfgqpc, font), os.path.join(a.out, 'font_' + rid + '.woff2'))
    # HarfBuzz (WebAssembly) and the unconverted fonts it shapes with, for browsers whose own shaping
    # misplaces the tashkil of these two fonts. The font files are stored exactly as published.
    if a.hb:
        import base64
        dump('hb', {'wasm': base64.b64encode(open(os.path.join(a.hb, 'hb.wasm'), 'rb').read()).decode('ascii')})
        lic = open(os.path.join(a.hb, 'LICENSE'), encoding='utf-8').read().strip()
        js = open(os.path.join(a.hb, 'hbjs.js'), encoding='utf-8').read()
        open(os.path.join(a.out, 'hbjs.js'), 'w', encoding='utf-8').write('/* harfbuzzjs 0.3.6, https://github.com/harfbuzz/harfbuzzjs\n' + lic.replace('*/', '* /') + '\n*/\n' + js)
        for rid, f, mprefix, font, ar, en, sukun in RIWAYAT:
            if rid in HB_FONTS:
                ttf = os.path.join(a.kfgqpc, font[:-len('.woff2')] + '.ttf')
                dump('ttf_' + rid, {'ttf': base64.b64encode(open(ttf, 'rb').read()).decode('ascii')})
    open(os.path.join(a.out, 'build-report.txt'), 'w', encoding='utf-8').write('\n'.join(report) + '\n')


if __name__ == '__main__':
    main()
