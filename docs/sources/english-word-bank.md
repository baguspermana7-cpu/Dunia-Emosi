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

Attribution required by CC BY-SA and CC BY: this file and the header of each level file. Under CC BY-SA, the
derived word bank (frequency ranks, inverted Wiktionary glosses) is shared under CC BY-SA 4.0.
