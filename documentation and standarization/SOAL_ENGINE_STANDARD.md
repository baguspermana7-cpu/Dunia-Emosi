# SOAL ENGINE STANDARD — one question source for every game

> Owner mandate (quoted in `games/quiz-engine.js`): *"quiz/question harusnya ada engine tersendiri yang shared
> among all the game. jangan per-game membuat engine/algo sendiri."*
> 2026-09-29: *"Dunia Emosi has a question engine. Embed and integrate it so questions don't get hardcoded every
> time there's a new game."* + *"Just expand the question engine so it can adapt per game."* + *"soal sering berulang."*

`window.SoalEngine` (`games/data/soal-engine.js`) is THE question source. A game never writes its own
generator, picker, weight table, grade filter or no-repeat list. It declares a **profile** and calls `pick`.

| Layer | File | Role |
|---|---|---|
| Engine | `games/data/soal-engine.js` | packs, generators, profiles, `pick`, history, pictures, safety, validation, adapters |
| Maths | `games/data/soal-gen-matematika.js` | the core Matematika generators `mat-a` (fase A) and `mat-sulit` (Kelas 3–4) |
| Packs | `games/data/soal-pack-<theme>.js` | registers a curated bank + the game profile (e.g. `soal-pack-kapal.js` = pack `kapal` + profile `g30`) |
| Renderer | `games/quiz-engine.js` / the game's own card UI | draws what `pick` returns; never chooses questions |
| Legacy API | `games/data/question-super-engine.js` (`SuperQuiz`) | unchanged API; its subject generators plug into SoalEngine as general pools |
| Item stats | `games/data/item-stats.js` (`DuniaItemStats`) | per-question behaviour on this device from DuniaBus 'answer' (PRD-72, section 14) |

Load order: `soal-engine.js` → `soal-gen-matematika.js` → pack files. Any legacy pool file
(`super-quiz-data.js` + `question-super-engine.js`, `kids-questions.js`, `g23-question-engine.js`) may load
before or after — adapters register them lazily on the first `pick`.

---

## 1. A new game in 5 lines

```html
<script src="data/soal-engine.js?v=…"></script>
<script src="data/soal-gen-matematika.js?v=…"></script>
```
```js
SoalEngine.defineGame('g31', { themes: ['hutan'], nouns: { _: [['animals/monkey', 'monyet'], ['food/banana', 'pisang']] } })
var qs = SoalEngine.pick({ game: 'g31', grade: tingkat /* 'mudah' | 'sulit' */, count: 5 })
// render qs[i].prompt / .choices / .answer (+ .pic / .choicePics sprites) with your card UI or QuizEngine
```

Everything else — weights, grade filter, per-avatar no-repeat, 3 choices in easy mode, sprites instead of
emoji, child-safety filter, themed maths — comes from the `default` profile the game `extends`.
A game with its own curated items adds one pack file (§3). **Never** put question text in the game script.

---

## 2. Question schema (what `pick` returns)

```
{ id, topic, grade 1–4, level?, prompt, choices[], answer,
  pic?        sprite key for the question picture
  choicePics? {choiceText: spriteKey}  (picOnly: true when the choice has no text — show the picture only)
  script?     Arabic text,  translit?  its transliteration
  theme[]     e.g. ['kapal', 'titanic'],  source  pack / generator id,  domain  (= topic)
  …plus every extra field the source carried: explain, hint1, hint2, step1, eq, scene, calc, visual, rtl, trs,
     listen, letters, seq, swatch, hard, kind, easy … }
```

- `topic`: `matematika | umum | logika | islam | arab | bahasa | sains | bentuk | waktu | emosi | …` (lowercase, kebab).
- `grade`: Kelas 1–4. Mudah = grades 1–2 (fase A), Sulit = grades 3–4 (fase B). Untagged curated items count as 2.
- `level`: optional difficulty 1–4 inside the grade band (G30 maps mastery to it).
- Sprite keys: bare library keys (`game/crate-wood` → `assets/db/lib/<key>.webp`) or EmojiMap specs
  (`creatures/28`, `lib:animals/bee`, `eco:star`).
- Bank items are never mutated: every served question is a copy.

## 3. Packs

```js
SoalEngine.registerPack('truk', {
  items: function () { return W.GTQuestions.items },   // array, or a function read lazily (bank may grow / load later)
  meta: { theme: 'truk', grade: 2 }                    // theme -> a THEME pack; general: true -> a general pool
})
```

The engine's normalizer accepts the old shapes, so a legacy pool registers without rewriting:
`{prompt|q|text, choices|options|opts, answer|ans|a | correct(index) | wrong[], domain|topic, world}`.
`meta.map(raw, i)` may re-tag items (topic from tags, grade from age).

| Pack | Source | Kind |
|---|---|---|
| `kapal` | `games/data/tk-questions.js` (`TKQuestions.items`, grade/level/world tags) | theme `kapal` |
| `kids` | `games/data/kids-questions.js` (tags → topic, age → grade) | general (auto) |
| `g23-easy/medium/hard/expert` | `games/data/g23-question-engine.js` (grade 1/2/3/4) | general (auto) |

An item that fails the schema (e.g. a duplicate choice in the source) is **quarantined**: registered, never served,
listed by the gate. An item carrying a banned word (§9) is never served.

## 4. Generators

```js
SoalEngine.registerGenerator(topic, function (grade, rng, theme, o) { … return question }, {
  id, grades: [1, 2], core?: true, general?: true, weight?: 1, validate?: function (q) { return [problems] } })
```
`o` = `{level, kind, easy, about, nouns, vocab, extraKinds}` from the profile and the call. A generator must be
seeded only by `rng`, return a full question (answer among the choices) and register a `validate` that recomputes
the answer from `q.calc`. The engine rejects any generated item that fails `validate` / the schema / safety.

| Generator | Topic | Grades | Eligible |
|---|---|---|---|
| `mat-a` | matematika | 1–2 | core (every game): numbers ≤ 20, whole hours, no × ÷; level 1–4. Kinds: count, add, sub, biggest, smallest, bond (a + ? = t), tomake (berapa lagi supaya jadi N), double, pattern (skip counting), fewer, length (measuring with blocks), diff, capacity, clock, twostep; easy = the picture-first ones (count, add, sub, double, tomake, bond) |
| `mat-sulit` | matematika | 3–4 | core: 3-digit ± with regrouping, 10×10, exact ÷, ½ ⅓ ¼, 5-minute clocks, Rp change, m→cm, kg, 2-step stories ≤ 18 words |
| `sq-bahasa/-sains/-emosi/-umum/-logika/-bentuk/-waktu` | SuperQuiz subjects | 1–4 | general pools (`general !== false`) |
| `sq-math` | matematika | 1–4 | only when a game lists it (`generators: ['sq-math']`) — it mixes × ÷ into "medium" |

**Themed maths.** Objects come from the profile's `nouns` (per theme, falling back to `_`); story words from
`vocab`. The G30 text ("Ada 5 peti di kapal. 2 lagi dimuat.") and a Garasi text ("Ada 5 ban di garasi. 2 lagi
datang.") are the same generator. Neutral defaults: `{place:'meja', deck:'meja', load:'ditambah', unload:'diambil',
carrier:'Tim', box:'kotak', crate:'kotak', seat:'Mobil', rope:'Tali', cheer:''}`.

## 5. Profiles — "adapt per game"

```js
SoalEngine.defineGame('g29', { extends: 'default', … })   // extends defaults to 'default'
SoalEngine.profile('g29')                                  // the resolved profile (inheritance applied)
SoalEngine.extendGame('kereta', { topics: ['uang'], weights: { uang: 25 } })   // PRD-72: add to a defined profile
```

**One `defineGame` per game id; every later file `extendGame`s it (PRD-72 P0).** A pack that adds topics to a
game that another file defined never reads the profile back and redefines it. `extendGame(id, patch)` merges each
patch key against the RESOLVED value (inherited values count): array + array = union (old order first, new values
appended), plain object + plain object = shallow merge (the patch wins per key), anything else = replaced;
`contexts` merge per context; an id that is not defined yet is defined with the patch. The 'kereta' profile is
defined once in `soal-pack-kereta.js` and extended by `soal-pack-kelas1.js` (bahasa 12, emosi 6) and
`soal-pack-kelas1-mat.js` (bentuk 20, uang 25, ukur 25); `test-prd72-soal` proves the result deep-equals the profile
the three old `defineGame` calls made (fixture `tools/fixtures/prd72-kereta-profile.json`).

| Key | Default | Meaning |
|---|---|---|
| `topics` | all with a source | allowed topics |
| `weights` | `{matematika:40, umum:15, logika:15, bahasa:10, sains:10, bentuk:5, waktu:5, emosi:5}` | share per topic (unlisted topics get 0 once weights exist) |
| `maxShare` | none | cumulative mixed-topic ceiling per avatar/scope, e.g. `{arab:0.08}`; enforced after exclusions, goal matches and fallback |
| `topicGap` | none | minimum distance between mixed picks of a topic, e.g. `{arab:4}` permits at most one in any four |
| `exclusionOverrides` | none | declared profile/context overrides activated by a `without` flag; explicit call options still take priority |
| `themes` / `themeShare` | `[]` / 0.6 | THEME packs the game may draw; share of curated picks restricted to them (rest = general pools) |
| `packs` | null | explicit pack allow-list (overrides themes + general) |
| `general` | true | may draw general packs / generators |
| `subThemeShare` | 0.8 | share restricted to the call's own `theme` (a world, a level biome) |
| `grade` | `{mudah:2, sulit:4}` | Tingkat Soal → max grade; add aliases (`kelas1`, `adaptif`) or pass 1–4 |
| `sulitShare` | 0.7 | in Sulit, share of curated picks restricted to grade ≥ 3 (the rest mixes in 1–2) |
| `choices` | `{easy:3, normal:4}` | choice count; easy keeps the answer + the nearest distractors |
| `pictures` | `'emoji'` | `'sprite'` (emoji → sprite keys; unmappable items dropped) · `'emoji'` · `'none'` |
| `spriteResolver` | null | `fn(emojiChar) → spriteKey` — game art first, then the shared EmojiMap |
| `nouns` / `vocab` / `mathKinds` | neutral | generated-maths vocabulary per theme; extra kinds per theme (`{queenmary: [['clock', 60]]}`) |
| `maxWords` | `{1:14, 2:16, 3:18, 4:18}` | max prompt words per grade (curated filtered, generated retried) |
| `scope` | `'game'` | no-repeat history per avatar **per game**, or `'shared'` across games |
| `avatar` | `'auto'` | the active Dunia avatar (save-engine `_activeAvatarSlug`) |
| `without` | `[]` | item flags never served (`letters`, `listen`, `islam` …) |
| `stopWords` | `[]` | extra words ignored when matching `about` |
| `contexts` | see below | per-context overrides |

**Contexts** — `pick({game, context})` merges `profile.contexts[context]` over the profile, and the call's own
options over both (call > context > profile > extends chain):
If a removed flag has an `exclusionOverrides` entry, that entry applies after the context and before
explicit call options. For example, G30 redistributes Islamic questions into Umum/Logika when Islamic
content is off, keeping the maths weight at 50%; explicit topic practice and caller weights still win.

| Context | Default override | Use |
|---|---|---|
| `challenge` | `maxWords {1:12, 2:14, 3:16, 4:16}`, `without ['letters','listen']` | one quick card over a running game |
| `gate` | `maxWords {1:10, 2:12, 3:14, 4:14}`, `without ['letters','listen']` | obstacle / door gates |
| `chest` | `without ['letters']` | reward chests |
| `quiz` | `{}` | a quiz step / round |

## 6. `pick(opts)` → `[question]`

```
{ game, context, avatar ('auto' | id | null = session only), history? (false = stateless), grade ('mudah' | 'sulit' | 1–4 | a profile alias),
  count (1), topic?, weights?, maxPer? {arab: 1}, maxShare?, topicGap?, mixed?, theme? (string | [..], e.g. the world), level? (n | {topic:n}),
  easy? (bool | {topic:bool}), about? (the level goal line), aboutCount? (ceil(count/2)), exclude? (ids),
  without? [...], seed? | rng?, pictures?, kind? (force a generator kind), generators? [...], packs? [...] }
```

Per question slot:
1. `about` slots: UNSEEN curated items matching the goal line (shared content word), best match first — a goal line never brings back a seen item.
2. Topic by the weights (capped by `maxPer`, `maxShare` and `topicGap`); a topic with nothing left falls through to an eligible topic with positive weight. Goal matches obey the same caps.
3. Curated vs generated: generated only when the topic has no curated items, the curated pool is all seen, or by
   the generator weight share.
4. Curated stages: call theme (80 %) → game theme (`themeShare`) → exact level → level ± 1 → all. Sulit restricts to
   grade ≥ 3 first (`sulitShare`). Inside the first stage that still has an **unseen** item, a random unseen item.
   Every stage exhausted → the **least recently seen** item.
5. Generated: retried until the signature (prompt + numbers) is not among the avatar's last 50, the template (kind)
   is not among the last 3 generated (at most 1 in 4), the prompt fits `maxWords` and the item validates.
   A container and its contents are never the same noun (`nouns` minus `vocab.crate/box/seat`).
6. Output: pictures mode applied, choices shuffled, easy → `choices.easy`, history marked and saved.

`SoalEngine.one(opts)` = the first of `pick({count: 1})`. `SoalEngine.generate(topic, opts)` = one generated question
without history (tests, harnesses, host-fixed rounds).

Mixed-topic quotas count actual returned items and survive one-card calls, world changes and reloads.
With `maxShare:{arab:0.08}`, the first Arabic mixed item is eligible at item 13; every cumulative
prefix stays at or below 8%. Explicit `topic:'arab'` practice remains unrestricted and does not
consume the mixed quota. An adapter that composes a mixed round using topic-specific picks passes
`mixed:true` on each constituent pick so its maths also count. `history:false` starts a fresh quota
for that call and stores nothing; a capped topic can therefore be absent from a short stateless round.

## 7. No repeats

- localStorage **`soal-seen-<avatar>`** = `{v:1, n, seen:{scope:{id:stamp}}, sig:{scope:[last 50 signatures]}, kinds, mix:{scope:{n,count,recent}}}`. Old saves without `mix` start an empty mixed quota.
  Every read/write is in try/catch; private mode / blocked storage falls back to memory for the session.
- Capped at 1,500 ids per scope (trimmed to the 1,200 most recent).
- Scope = the game id (`scope:'game'`) or `*` (`scope:'shared'`).
- Malformed stored fields are repaired independently: valid `seen` scopes and signature/template lists
  survive corruption elsewhere. A mixed quota must have safe integer counters adding up to its total
  and a bounded recent-topic list; inconsistent quotas reset without deleting valid question history.
- Within one call: never the same id twice. Without an avatar: no repeats within the session (memory).
- Once a pool is exhausted: least recently seen first, so the cycle restarts oldest-first.

## 8. Pictures

G27–G30 ask for `pictures: 'sprite'` (owner rule: sprites, not emoji). Emoji in a prompt become `pic`; emoji in a
choice become `choicePics[label]` (`picOnly` when the choice was only an emoji). Resolution: the profile's
`spriteResolver`, then `EmojiMap.get` (`games/data/emoji-map.js`). An item with an unmappable emoji is not served
in sprite mode — add the mapping to EmojiMap (or the game resolver) rather than an emoji fallback.

## 9. Child safety

`SoalEngine.UNSAFE` (violence, weapons, drugs/alcohol, gambling, insults, sexual words) is checked on every item and
every generated question (prompt, choices, explain, hints). A match is never served. Content rules for Kelas 1–2
(no history names / years / countries in G30) stay in each bank's own gate (`qa-tk-questions` B3).

## 10. Games

### G30 Timmy & Kapal Legendaris — profile `g30` (wired, `games/data/soal-pack-kapal.js`)

`topics [matematika, umum, logika, islam, arab]`, weights `50/15/15/12/8`, `packs ['kapal']`, `general:false`
(fase A content rules are stricter than the general pools), `pictures:'sprite'`, nouns per world, ship vocab,
`mathKinds.queenmary` clock boost, contexts `challenge` (≤ 14 words, no letters / listen) and `quiz` (no letters).
`games/tk-quiz.js` draws every question through `SoalEngine.pick({game:'g30', …})`. A topic-locked step — a practice tab
(world 'latihan'), `topicOnly: true`, or a logika / islam / arab / matematika step — serves ONLY that topic; 'umum'
(the default) and campur steps and challenges are mixed, about half maths (owner playtest 2026-09-30).
`maxShare:{arab:0.08}` and `topicGap:{arab:4}` enforce the Arabic ceiling even when Islamic content
is disabled; the remaining weights cannot renormalize Arabic above the cap.
The profile's `exclusionOverrides.islam.weights` is `50/21/21/0/8`, preserving about half maths in
single-card action challenges as well as mixed quiz rounds.

### Draft — G29 Garasi Tempur (not wired yet)

```js
SoalEngine.defineGame('g29', {
  topics: ['matematika', 'logika'], weights: { matematika: 85, logika: 15 },
  grade: { mudah: 1, sedang: 2, sulit: 4 },        // gt-quiz levels: 'mudah' sums to 10, 'sedang' to 20
  themes: ['truk'], themeShare: 0.6, pictures: 'sprite',
  nouns: { _: [['gt/part-tire', 'ban'], ['gt/fuel-can', 'jeriken bensin'], ['gt/part-engine', 'mesin'], ['gt/oil-barrel', 'tong oli']] },
  vocab: { place: 'garasi', deck: 'garasi', load: 'datang', unload: 'dibawa pergi', carrier: 'Truk', box: 'truk', crate: 'kotak', seat: 'Truk', rope: 'Tali derek' },
  contexts: { attack: { maxWords: 8, choices: { easy: 4, normal: 4 } }, rush: { maxWords: 6 } }   // one answer per attack; Monster Rush = bare sums
})
// gt-quiz: q = SoalEngine.one({ game: 'g29', context: 'attack', grade: level, avatar: 'auto' })
```
Grade 1 via `mat-a` level 1–2 gives numbers ≤ 10; grade 2 gives ≤ 20 (matching `mudah` / `sedang`).

### Draft — balapan-kereta (train games, not wired yet)

```js
SoalEngine.defineGame('balapan-kereta', {
  topics: ['matematika', 'bentuk', 'sains', 'umum', 'bahasa'], weights: { matematika: 40, bentuk: 20, sains: 15, umum: 15, bahasa: 10 },
  themes: ['kereta'], themeShare: 0.6, general: true, pictures: 'sprite',   // obstacle gates draw kids-questions today
  nouns: { _: [['people/<passenger>', 'penumpang'], ['vehicles/<wagon>', 'gerbong'], ['things/cardboard-box', 'kotak']] },
  vocab: { place: 'kereta', deck: 'gerbong', load: 'naik', unload: 'turun', carrier: 'Kereta', box: 'gerbong', crate: 'gerbong', seat: 'Gerbong', rope: 'Rel' },
  contexts: { gate: { maxWords: { 1: 8, 2: 10, 3: 12, 4: 12 }, choices: { easy: 3, normal: 3 } } }
})
// ObstacleEngine gate: SoalEngine.one({ game: 'balapan-kereta', context: 'gate', grade: 1 })
```
(`<passenger>` / `<wagon>`: pick the library keys when wiring — the gate checks every sprite key exists.)

## 11. Games still on private engines — migration plan (not migrated yet)

| Game(s) | Private source today | Plan |
|---|---|---|
| G29 Garasi Tempur (`garasi-tempur.html`) | `gt-quiz.js` `make()` — own ± generator, own RNG, "not the same sum twice" | profile `g29` (above); `make` → `SoalEngine.one`; Monster Rush keeps its UI, draws `context:'rush'`; delete `make` |
| mario-pokemon, pokemon-run, pokemon-birds, pokemon-bawah-laut, ducky-volley | `g23-question-engine.js` `G23_/G24_pickQuestions` (Math.random pools) | pools already a general pack; per-game profile + `pick`; then retire `G2x_pickQuestions` |
| balapan-kereta, balapan-kereta-side, lokomotif-pemberani, selamatkan-kereta | `kids-questions.js` via `obstacle-engine.js` (age filter) | already a general pack; ObstacleEngine asks `SoalEngine.one({game, context:'gate'})`; emoji options go sprite |
| gym-pokemon, balapan-kereta | `quiz-engine.js` `QuizEngine.generate` (level arithmetic) | QuizEngine keeps rendering (`fill`), its generate delegates to `SoalEngine.generate('matematika', …)` |
| monster-candy | `question-bank.js` (`QuestionBank.pick/get`) | register its POOLS as a pack (math/warna/hewan/buah → topics), profile + `pick` |
| kuis-matematika, plb | `math-rules.js` (`makeMathQuestionV2`), `math-stories.js`, `math-cloud.js` | math-rules becomes a generator (`sq-math`-style, opt-in per game) until `mat-a`/`mat-sulit` cover its shapes; stories → a pack |
| ayo-berhitung | `berhitung-engine.js` | counting drills: move into `mat-a` kinds or register as a generator |
| ejaan-inggris | `spelling-data.js` | a `bahasa-inggris` pack |

Order: shared-pool games first (they only change the call), then G29, then math-rules.
**SuperQuiz stays backward compatible**: its API (`subjects/capacity/generate/batch`) and outputs are unchanged
(gate H). Note (2026-09-29): no page currently loads `question-super-engine.js`; gym-pokemon, balapan-kereta,
monster-candy, lokomotif and selamatkan-kereta use `quiz-engine.js`, `kids-questions.js` and `question-bank.js`.

## 12. Gates

- `node tools/qa-soal-engine.mjs` — schema of every pack item (quarantine listed), grade filter, 5,000-pick weight
  distribution per profile (±5), no-repeat until exhaustion + LRU, history across a simulated reload + cap + blocked
  storage, 10,000 fase A + 10,000 Sulit generated items, no emoji in sprite mode + resolver hook, SuperQuiz
  compatibility, banned words, profile inheritance, themed nouns / vocab, context overrides, `about`.
- G30: `qa-tk-questions`, `qa-tk-mix`, `qa-tk-quiz-fit`, `qa-tk-play` (`QA_SIZES=1280x800,390x844`).
- A new pack or profile runs `qa-soal-engine` plus the game's own gate. Adding a generator = register a `validate`.
- `node tools/test-prd66b-vocab.mjs --mutate` — the English bank (section 13): laws B1-B5, file size, S1-S4, and a
  broken copy for each law that must turn it red.

- `node tools/test-prd72-soal.mjs --mutate` — PRD-72 P0/P1 (section 14): extendGame keeps the kereta profile, the
  answer contract, item-stats size/LRU/one write per burst, the author report. `--mutate` must turn it red.
- `node tools/test-soal-size.mjs` — gzip size of the `soal-arcade-boot.js` LIST, each file gzipped on its own and
  summed: 62.8 kB gz (11 files) on 2026-12-06, 58.4 kB (10 files) before PRD-72, ratchet budget 64 kB (`--budget=1` must fail). PRD-72 asked for 40 kB:
  the four banks the adapters read are 24.1 kB of it, so 40 kB needs a bank to leave the boot list.
- CI: `.github/workflows/pages.yml` runs `qa-soal-engine` (about 60 s, not in the static block), `test-prd72-soal`,
  `test-soal-size`, `test-prd58c-*` and `test-prd66b-vocab` in a node step before the browser install (shard 0).
- `QA_BASE=… node tools/qa-prd72-answers.mjs` — browser: 50 real taps in Timmy, Kereta and Kuis give `chosen` on
  50/50 learning-log rows; perf at CPU 4x (orphan, see `tools/orphan-gates.json`).
- `node tools/report-soal-inventory.mjs` — REPORT: items per pack/topic/grade, generators, pages that load the engine.

## 13. English bank (PRD-66B)

One shared English word bank. Every game that asks about English words reads it; no game keeps a private list.

**Files**
- `games/data/english-bank.js` → `window.EnglishBank` (pure, also `require`-able in node). Load `soal-engine.js`
  first; the bank then registers itself.
- `games/data/vocab/level-NN.js` → one file per level. A level file only calls `EnglishBank.add(n, rows)`.
  Row = `[en, id, pos, ex, exId, aud, pic?]`. Generated by `tools/vocab/08-pack.mjs`; never edit by hand.
- `tools/vocab/provenance.json` (two agreeing sources per word), `tools/vocab/periksa-tangan.json` (held back
  for a person), `tools/vocab/sample-b1.txt` (200 rows for a human check), `docs/sources/english-word-bank.md`
  (licences).

**API**: `LEVELS`, `load(n)` (Promise; a lazy `<script>` in the browser, `require` in node; idempotent),
`loaded()`, `words({level, pos, audience, hasPic})`, `lookup(en)` (O(1) map), `size()`, `asVocab(level)`,
`question(word, kind)`.

**Levels** (frequency rank among the words that passed): 1 = 1-500, 2 = 501-1,000, 3 = -2,000, 4 = -3,500,
5 = -5,500, 6 = -8,000, 7 = -11,000, 8 = -14,000, 9 = -17,000, 10 = -20,000. Stage B1 ships levels 1-4.
A bigger stage is a re-run of `tools/vocab/0N-*.mjs` with `VOCAB_MAX_LEVEL`; nothing in `english-bank.js` changes.

**Grade mapping** (SoalEngine `grade` 1-4): L1 → 1, L2 → 2, L3-4 → 3, L5-10 → 4. The bank level is stored as
`bankLevel`, never as `level`: `validateItem` allows `level` 1-4 only and would quarantine levels 5-10.

**Audience** (`aud`, the EnglishVocab codes): `k` = a concrete noun of level 1-3 with a real picture;
`s` = level 1-6; `a` = level 7-10. Pictures only where art already exists (`assets/english/pics`,
`assets/spelling/{obj,shape,prop}`, the real-object folders of `assets/db/lib`). No emoji, no TTS.

**SoalEngine**: pack `english-bank`, `meta: {topic: 'inggris', general: false}`, so it never enters a mixed
general pick. Profile `english-bank`: `packs: ['english-bank']`, `topics: ['inggris']`, 4 choices, `sample: true`.
```js
SoalEngine.pick({ game: 'english-bank', topic: 'inggris', count: 10, avatar })
// another game: add 'english-bank' to its profile `packs` and 'inggris' to its `topics`/`weights`
```
One item per loaded word, id `eb-<word>`. The kind is fixed per word by a hash, so the id is stable for the
no-repeat history:
- `en2id` "Apa arti "x"?" → four Indonesian meanings (the first meaning of each word).
- `id2en` "Bahasa Inggrisnya "y"?" → four English words.
- `cloze` "Kata yang tepat: … ____ …" → four English words; nouns, verbs and adjectives only (a blanked pronoun or
  adverb often has a second fit). Falls back to `id2en` for other parts of speech and when the example uses an
  inflection rather than the word itself.

Distractors: the same part of speech and the same level (the nearest levels when one is short). No distractor
shares a meaning token with the answer or with another distractor, so a synonym is never a wrong choice. The
answer appears exactly once. `item.words` maps each choice label to its English word, which is what gate S2 reads.

**Scale**: the profile flag `sample: true` lets `pickItem` draw unseen items at random. Without it, `pickItem`
filters the whole list for every slot; the exact scan stays the fallback. The `eligible` list is memoised per pick
and per pack across picks; the key is the grade, flags, word limits and topic, and the memo is dropped when the
pack's items change. Measured on a synthetic 20,000-word bank: warm `pick` of 50 is about 3-5 ms. The first pick
after a load is about 80-180 ms, and building the 20,000 items once is about 3-7 s. Pages should load only the
levels they need.

**VocabEngine adapter**: EnglishVocab and VocabEngine are unchanged.
`VocabEngine.index(EnglishBank.asVocab(n), mode)` gives the Kosakata ladder a bank level. `asVocab` returns an
EnglishVocab-shaped `{topics, words}` with one topic per bank level. Rows map as follows:
- `kind`: `n`, `v` or `a` (adj), `x` for the others.
- `topic`: `bank-<level>`.
- `aud`, `ex` and `exId` are copied as they are.

## 14. Answer events and item stats (PRD-72 P1)

**The answer contract.** Every question a child resolves sends one DuniaBus `'answer'` event:

| Field | Meaning |
|---|---|
| `item` | the question id (SoalEngine id, or the game's own key / prompt text) |
| `skill` | the skill (falls back to `kind`, then `topic`, then `domain`) |
| `chosen` | the value the child picked FIRST (equals the answer when `ok`); `null` when the emitter cannot know it |
| `hintsUsed` | hints shown before the answer (Timmy: the hint-ladder rung; Kereta and Mojo chase: one per miss); 0 if unknown |
| `ms` | time from the question shown to the answer, or `null` |
| `ok`, `tries`, `domain`, `game`, `t` | unchanged; `ok` = right on the first try |

`DuniaBus.emit` fills the fallbacks (`answerContract` in `games/data/dunia-bus.js`), so no listener has to guard.
Old fields (`review`, `hint` …) pass through untouched. Emitters that pass `chosen`: ayo-berhitung, kuis-matematika,
mojo-chase-quiz, mojo-learn, tk-quiz, kereta-quiz, soal-arcade (`SoalArcade.answer(q, ok, tries, ms, chosen)`; the
five arcade pages pass the tapped value) and quiz-engine (`DuniaAnswer` path). `games/english/english-page.js`
(another session's file) still sends no `chosen`: the bus sends `null` for it. The learning log keeps `chosen` and
`hintsUsed` in its recent rows (`recent()` returns them; older rows read `null` / 0).

**Item stats** — `games/data/item-stats.js` (`window.DuniaItemStats`, also `require`-able in node):
- localStorage `dunia-item-stats` (per device, not per child) = `{v:1, items:[[id, n, firstTryOk, msSum, b, choiceHist], …]}`,
  oldest first; at most 2,000 items, the least recently answered dropped first; ids clipped to 48 characters.
- `b` = Elo difficulty in logits (child taken as average until P2's learner model); `choiceHist` = the WRONG first
  picks `{value: count}`, at most 6 values; each answer adds at most 60 s to `msSum`.
- One debounced write per burst of answers (400 ms) plus a write on `pagehide` / hidden. Never throws into a game.
- Loaded wherever `learning-log.js` is: the five pages that load it statically and `index.html`, the `save-engine.js`
  lazy loader (`DuniaEmit`) and the `soal-arcade-boot.js` LIST.
- `report()` / `analyze(data)` → `{tooEasy, tooHard, ambiguous}` with n >= 8: too easy p > .95, too hard p < .25,
  ambiguous = one distractor took >= 40 % of the wrong answers, >= 3 times, and at least twice the next distractor,
  with >= 4 wrong answers (by pigeonhole a 3-choice item always has a distractor with >= 50 % of the wrong answers,
  so 40 % alone flags noise).
- Authors: copy the `dunia-item-stats` value (or `DuniaItemStats.export()`) to a file and run
  `node tools/report-item-stats.mjs <file>`. The report never edits a bank; an author does.
