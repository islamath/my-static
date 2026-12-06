#!/usr/bin/env python3
"""Assemble the app from src/ and gen/:
   dist/Midad-Quran-Counter.html  one self-contained file (data and fonts embedded), works offline from disk
   dist/site/                     the same app as a page plus data and font files, for hosting
"""
import base64, glob, gzip, json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, GEN, DIST = (os.path.join(ROOT, d) for d in ('src', 'gen', 'dist'))
UIFONTS = sys.argv[1] if len(sys.argv) > 1 else None
ARABIC = 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC'
LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
UI = [  # family, weight, subset, file
    ('IBM Plex Sans Arabic', 400, ARABIC, 'ibm-plex-sans-arabic-arabic-400-normal.woff2'), ('IBM Plex Sans Arabic', 600, ARABIC, 'ibm-plex-sans-arabic-arabic-600-normal.woff2'),
    ('IBM Plex Sans Arabic', 400, LATIN, 'ibm-plex-sans-arabic-latin-400-normal.woff2'), ('IBM Plex Sans Arabic', 600, LATIN, 'ibm-plex-sans-arabic-latin-600-normal.woff2'),
    ('Reem Kufi', 500, ARABIC, 'reem-kufi-arabic-500-normal.woff2'), ('Reem Kufi', 600, ARABIC, 'reem-kufi-arabic-600-normal.woff2'), ('Reem Kufi', 500, LATIN, 'reem-kufi-latin-500-normal.woff2'),
]
RIWAYAT = ['hafs', 'shouba', 'warsh', 'qaloon', 'doori', 'soosi', 'bazzi', 'qumbul']
PACKS = ['meta'] + ['riwaya_' + r for r in RIWAYAT] + ['morph']
PACKS += [n for n in ('hb', 'ttf_warsh', 'ttf_qaloon') if os.path.exists(os.path.join(GEN, n + '.json.gz'))]

def read(p): return open(p, encoding='utf-8').read()
def b64(p): return base64.b64encode(open(p, 'rb').read()).decode('ascii')
def find_ui(name):
    hits = glob.glob(os.path.join(UIFONTS, '*', 'package', 'files', name)) if UIFONTS else []
    return hits[0] if hits else None

def font_css(embed):
    out = []
    for fam, weight, rng, f in UI:
        p = find_ui(f)
        if not p: continue
        src = 'data:font/woff2;base64,' + b64(p) if embed else 'fonts/' + f
        out.append('@font-face{font-family:"%s";font-weight:%d;font-style:normal;font-display:swap;src:url(%s) format("woff2");unicode-range:%s}' % (fam, weight, src, rng))
    for r in RIWAYAT:
        p = os.path.join(GEN, 'font_%s.woff2' % r)
        src = 'data:font/woff2;base64,' + b64(p) if embed else 'fonts/kfgqpc-%s.woff2' % r
        out.append('@font-face{font-family:"QS %s";font-display:swap;src:url(%s) format("woff2")}' % (r, src))
    return '\n'.join(out)

def scripts():
    app = '\n'.join(read(p) for p in sorted(glob.glob(os.path.join(SRC, 'app', '*.js'))))
    hb = os.path.join(GEN, 'hbjs.js')
    js = (read(hb) + '\n' if os.path.exists(hb) else '') + read(os.path.join(SRC, 'engine.js')) + '\n' + read(os.path.join(SRC, 'i18n.js')) + '\n(function () {\n"use strict";\n' + app + '\n})();\n'
    assert '</script' not in js.lower()
    return js

def page(embed):
    html = read(os.path.join(SRC, 'index.template.html'))
    packs = ''
    if embed:
        packs = '\n'.join('<script type="application/octet-stream" id="pack-%s">%s</script>' % (n, b64(os.path.join(GEN, n + '.json.gz'))) for n in PACKS)
    return (html.replace('/*{{FONTS}}*/', font_css(embed)).replace('/*{{STYLE}}*/', read(os.path.join(SRC, 'style.css')))
                .replace('<!--{{PACKS}}-->', packs).replace('/*{{SCRIPTS}}*/', scripts()))

def main():
    os.makedirs(DIST, exist_ok=True)
    one = os.path.join(DIST, 'Midad-Quran-Counter.html')
    open(one, 'w', encoding='utf-8').write(page(True))
    site = os.path.join(DIST, 'site')
    shutil.rmtree(site, ignore_errors=True)
    os.makedirs(os.path.join(site, 'data')); os.makedirs(os.path.join(site, 'fonts'))
    open(os.path.join(site, 'index.html'), 'w', encoding='utf-8').write(page(False))
    for n in PACKS:
        raw = gzip.decompress(open(os.path.join(GEN, n + '.json.gz'), 'rb').read())
        open(os.path.join(site, 'data', n + '.json'), 'wb').write(raw)
    for fam, weight, rng, f in UI:
        p = find_ui(f)
        if p: shutil.copyfile(p, os.path.join(site, 'fonts', f))
    for r in RIWAYAT: shutil.copyfile(os.path.join(GEN, 'font_%s.woff2' % r), os.path.join(site, 'fonts', 'kfgqpc-%s.woff2' % r))
    open(os.path.join(DIST, 'app.js'), 'w', encoding='utf-8').write(scripts())
    print('single file: %.2f MB' % (os.path.getsize(one) / 1e6))
    print('site: index.html %.0f KB, %d files, %.2f MB' % (os.path.getsize(os.path.join(site, 'index.html')) / 1e3, sum(len(f) for _, _, f in os.walk(site)), sum(os.path.getsize(os.path.join(d, x)) for d, _, f in os.walk(site) for x in f) / 1e6))

if __name__ == '__main__':
    main()
