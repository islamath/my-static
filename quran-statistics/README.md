# Midad (مِعداد) Quran Counter

A cross-platform rewrite of the Windows program «إحصاء القرآن 4.8» (Quran Statistics, kaheel7.com) as an offline web app.
It is new code on open data: nothing from the original executable (code, databases, artwork) is included.

## What is in this folder

- `index.html` with `data/` and `fonts/`: the hosted app. Open this folder's URL in a browser.
- `Midad-Quran-Counter.html`: the same app as one self-contained file (about 5 MB) that runs offline from disk on Windows, macOS, Linux, Android or iOS.
- `source/`: the code, tests and build scripts (`src/`, `build/`, `test/`).

Needs a browser from 2023 or later (Chrome/Edge 80+, Firefox 113+, Safari 16.4+).

## Features

- Eight riwayat: Hafs, Shu'bah, Warsh, Qalun, Al-Duri, Al-Susi, Al-Bazzi, Qunbul.
- Five scripts: Uthmani with and without tashkil, first script (bare letters), first script without dots, modern spelling (Hafs).
- Counts of surahs, ayahs, words, distinct words, letters, tashkil marks and dots for any scope: surahs, juz, hizb, quarter, page, or an ayah range.
- Letter systems: 28 letters, 29 letters, or every form separately, with options for ta marbuta, alif maqsura, hamza forms, floating hamza and nabra.
- Word systems: basmala added to surah openings, attached waw split into its own word (Hafs).
- Tables by surah, ayah, juz, hizb, quarter or page, with sorting, numeric criteria (equals, between, divisible by, prime …), chosen-letter counts, letter-code values, repeated-ayah counts, copy and CSV export.
- Word lists (summary or every occurrence) with filters.
- Search with optional tashkil, wildcards (`؟`, `*`), and / or / not, word and ayah boundaries, and unify options.
- Roots, lemmas and about 75 grammatical categories for Hafs.
- Tools: prime factorization, divisors, prime and composite ranks, bases, decimal periods, letter codes (abjad numerals, eastern and Maghribi, alphabetical, abjad order, custom), statistics of pasted text, riwaya totals.
- Arabic and English interface, light and dark themes.

## Checked figures (Hafs)

| Figure | Value | Source of comparison |
| --- | --- | --- |
| Words | 77,432 | original program's guide |
| Words with the attached waw split | 86,967 | original program's text |
| Letters, every form + floating hamza | 326,159 | original program's guide |
| Letters, 28-letter system | 322,604 | |
| Distinct words as written | 21,112 | guide shows 21,120 |
| Qaf in surah Qaf, and in Ash-Shura | 57, 57 | widely cited |
| Occurrences of the Name (lemma) | 2,699 | widely cited |

Distinct words differ by 8 because 35 ayahs are encoded slightly differently in the current KFGQPC file (tatweel and hamza-seat details).

## Rebuild

Run from `source/`. The intermediate packs (`gen/`) and the downloaded data sets are not committed.

```sh
# 1. data sources (read as data only)
git clone --depth 1 https://github.com/thetruetruth/quran-data-kfgqpc data/kfgqpc
git clone --depth 1 https://github.com/mustafa0x/quran-morphology data/morph
mkdir data/meta && cd data/meta && npm pack quran-meta && tar xzf quran-meta-*.tgz && cd ../..
mkdir data/uifonts && cd data/uifonts && npm pack @fontsource/reem-kufi @fontsource/ibm-plex-sans-arabic \
  && for f in *.tgz; do mkdir "${f%.tgz}" && tar xzf "$f" -C "${f%.tgz}"; done && cd ../..

# 2. data packs -> gen/
python3 build/build_data.py --kfgqpc data/kfgqpc --morph data/morph --meta data/meta/package/dist --out gen

# 3. tests, then the app -> dist/
node test/engine.test.js
python3 build/build_app.py data/uifonts

# 4. publish: copy the hosted build and the single file up into this folder
cp -r dist/site/. .. && cp dist/Midad-Quran-Counter.html ..
```

## Layout

- `src/engine.js`: counting, script views, search compiler, morphology access, number tools. No DOM; runs in Node for tests.
- `src/app/*.js`: interface, concatenated in file order into one script.
- `src/i18n.js`: Arabic and English strings. `src/style.css`: styles.
- `build/build_data.py`: turns the open data sets into compact packs. `build/build_app.py`: assembles the two builds.
- `test/engine.test.js`: 32 checks against the real text.

## Text corrections applied at build time

- Hamza followed by alif is written `ءَا` as in the printed mushaf (the KFGQPC file writes alif-hamza + madda).
- Hamza under a ya or waw seat is stored as one letter (`ئ`, `ؤ`).
- Hafs and Shu'bah: `مَا لِيَ` is two words in 27:20, and in 36:22 for Hafs.
- Ayah numbers, rub el hizb and sajdah signs are removed from the counted text.

## Sources and licences

- Quran text and mushaf fonts: King Fahd Glorious Quran Printing Complex (qurancomplex.gov.sa). Check its terms before redistributing.
- Morphology: Quranic Arabic Corpus v0.4 (corpus.quran.com), GNU GPL, via the quran-morphology fork.
- Revelation order and hizb divisions: quran-meta, MIT.
- Interface fonts: Reem Kufi and IBM Plex Sans Arabic, SIL OFL 1.1.

## Not included

Twelve of the original's twenty riwayat (no open text), word-by-word riwaya comparison, formula and numeric-pattern search,
some fine grammatical categories, recurring-phrase statistics, coloured Excel and Word export, calculator, notebook,
and the "interrogative ma" word systems.
