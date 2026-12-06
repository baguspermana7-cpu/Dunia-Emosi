# English word bank: sources and licences (PRD-66B)

The shared English word bank (`games/data/english-bank.js` and `games/data/vocab/level-NN.js`) is built by
`tools/vocab/01-candidates.mjs` to `08-pack.mjs`. The downloads stay outside the repo, in `~/.cache/qa-tmp/vocab-src/`.
Only the derived word list, the meanings and the examples ship.

| Source | Used for | Licence | Where |
|---|---|---|---|
| FrequencyWords `en_50k` (Hermit Dave, from OpenSubtitles 2018) | frequency rank of each word (levels) | CC BY-SA 4.0 | github.com/hermitdave/FrequencyWords |
| English Wiktionary, extracted by kaikki.org (Indonesian entries, glosses inverted EN to ID) | meaning source A (`A:wikt`) | CC BY-SA 3.0 / 4.0 and GFDL (Wiktionary terms) | kaikki.org |
| Indonesian Wiktionary, extracted by kaikki.org (English entries) | meaning source A (`A:idwikt`) | CC BY-SA 3.0 / 4.0 and GFDL | kaikki.org |
| Tatoeba English-Indonesian sentence pairs | meaning source A (`A:tatoeba`): Indonesian terms that co-occur with the word in translations; no Tatoeba sentence ships | CC BY 2.0 FR | tatoeba.org |
| `games/data/english-vocab.js` (this project) | meaning source A (`A:own`) | project | this repo |
| `/usr/share/dict/american-english` (SCOWL) | spelling filter and proper-name filter (a word known only capitalised) | SCOWL licence (permissive) | wordlist.aspell.net |

Meaning source B (and the blind second pass B2 for words without a source A) and every example sentence pair
were written for this project. A word ships only when two sources agree. The per-word record is
`tools/vocab/provenance.json`. Words held back for a human check are listed in `tools/vocab/periksa-tangan.json`.

## Stages

| Stage | Levels | Words shipped | Note |
|---|---|---|---|
| B1 | 1-4 | 3,093 (L4 short: 1,093 of 1,500) | candidates ranked 1-3,700 |
| B2 (part 1) | 1-5 full, 6 partial | 6,057 (L4 1,500, L5 2,000, L6 557 of 2,500) | candidates ranked 3,701-8,200; A-B agreement 80.6 %; B+B2 1,287 |

Stage B2 re-ran the same pipeline with `VOCAB_MAX_LEVEL=6` (steps 01 and 02 unchanged: the candidate list and source A
already covered every rank). New pass-B batches `work/B/b-010.txt` onward, blind second pass `work/B2/b2-002.txt`
onward for words source A does not know. The B2 pass is meaning-only (its example fields are `-`); the shipped
example always comes from pass B. Human-check sample: `tools/vocab/sample-b2.txt` (levels 5-6 only; the B1 sample
is left as it was checked).

Hand check of `sample-b2.txt` by the main session: 2 wrong + 1 imprecise of 200, so the stage was rejected until
fixed. Corrections live in `tools/vocab/overrides.json` (word, shipped meaning, optional example, reason), applied
last by `08-pack.mjs` and recorded in provenance as source `periksa-tangan (sesi utama)`; law OV in
`tools/test-prd66b-vocab.mjs` keeps them applied. The same error classes were scanned across levels 1-6 (units whose
Indonesian look-alike has another size; look-alike adjectives; sound-alike Indonesian words with another sense):
17 corrections in all. A second sample, `tools/vocab/sample-b2b.txt` (seed 67, none of the first 200), waits for the
second hand check. A sample file that exists is never rewritten.

Attribution required by CC BY-SA and CC BY: this file and the header of each level file. Under CC BY-SA, the
derived word bank (frequency ranks, inverted Wiktionary glosses) is shared under CC BY-SA 4.0.
