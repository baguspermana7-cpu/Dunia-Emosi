#!/usr/bin/env bash
# ci-verify — the gates every push to main must pass before GitHub Pages deploys it.
# Runs the same way locally and in .github/workflows/pages.yml:
#   bash tools/ci-verify.sh            static gates only (seconds, no browser)
#   CI_SMOKE=1 bash tools/ci-verify.sh static gates + headless smoke of every page (needs puppeteer)
# Built 2026-11-10: the workflow deployed whatever reached main; every gate depended on a session remembering
# to run it on the right port.
set -euo pipefail
cd "$(dirname "$0")/.."

# v66.12: the static gates run once, in shard 0 (with CI_SHARD unset, i.e. locally, always). They were repeated in all six
# shards, about 5 min each; tools/ci-shard-plan.mjs gives shard 0 their measured seconds before it places browser gates.
if [ -z "${CI_SHARD:-}" ] || [ "${CI_SHARD%%/*}" = "0" ]; then

echo "== cache tokens: one token per shared file"
node tools/normalize-cache-tokens.mjs --check

echo "== syntax: every own script parses"
n=0
for f in *.js games/*.js games/data/*.js games/hub/*.js; do node --check "$f"; n=$((n+1)); done
echo "$n scripts parse"

echo "== local references: scripts, stylesheets, precache entries exist"
node tools/qa-local-refs.mjs

echo "== every page loads the Sakuga core + button module, both precached (PRD-46)"
node tools/qa-sakuga-wired.mjs
node tools/test-bengkel-core.mjs
python3 tools/build-bengkel-accessories.py --check   # PRD-97 B1/B2: 100 accessory pictures fresh from the source strips, <= 40 kB each, transparent corners, no holes in dark items, no dark rim
echo "== Duel Kartu engine: fair rules, evolution, balance, 2,000-seed correctness (PRD-81 K1-K6, K13, K14)"
SIM=800 node tools/test-gym-card-engine.mjs   # release run: SIM=4000
node tools/test-poke-signatures.mjs   # Duel Kartu: 18 different cinematic attacks, K.O. longer and denser, reduced motion the GENTLE attack (PRD-105: it flies and lands), no node leaks
echo "== Duel Kartu tactic cards + Jurus Pamungkas: conditions, Batu Evolusi, deck rules, 2,000 random decks, comeback, meta triangle, type balance, gym bands (PRD-92 C1-C5, P1-P4, D1-D2, F1, M1-M3)"
node tools/test-prd92-engine.mjs
node tools/test-form-art-upright.mjs   # v66.29 owner photo: Mega Greninja art turned upright (it hung upside down)
echo "== Duel Kartu 81c bracket: semis then final, draw replays, immutable, 2000 random cups (PRD-81c C1-C4)"
node tools/test-gc-cup.mjs
echo "== no picture carries an image generator's corner star (2026-12-18: 37 backgrounds had one)"
python3 tools/test-no-watermark.py
echo "== Buku Kartu species list matches POKEMON_DB in game.js (PRD-81b)"
node tools/build-gc-dex.mjs --check
echo "== FastNoiseLite vendor pin: sha256, no network/eval, deterministic (PRD-81)"
node tools/test-vendor-fastnoiselite.mjs
echo "== style.css: the number of !important may only fall (PRD-63 E4)"
node tools/test-important-ratchet.mjs
echo "== image files over 1 MB: the count may only fall (PRD-63 E3)"
node tools/test-heavy-image-ratchet.mjs
echo "== every gate in tools/ is run by CI or listed in tools/orphan-gates.json (PRD-63 E5)"
node tools/test-orphan-gates.mjs
echo "== static gates that passed the 2026-12-06 orphan review (PRD-63 E5): 17 files, each under 3 s"
node tools/audit-image-formats.mjs | tail -1
node tools/qa-film-shared-coverage.mjs | tail -1
node tools/qa-game-avatar-session.mjs | tail -1
node tools/qa-mojo-data.mjs | tail -1
node tools/qa-mojo-reset.mjs | tail -1
node tools/qa-mojo-validation.mjs | tail -1
node tools/qa-sfx-mute.mjs | tail -1
node tools/qa-speedlines-fx.mjs | tail -1
node tools/qa-spelling-assets.mjs | tail -1
node tools/qa-sw-reload.mjs | tail -1
node tools/qa-tk-active-time.mjs | tail -1
node tools/qa-tk-chapter-hints.mjs | tail -1
node tools/qa-tk-grid-pause.mjs | tail -1
node tools/qa-tk-sound-state.mjs | tail -1
node tools/qa-tk-transition-pause.mjs | tail -1
node tools/test-berhitung-engine.mjs | tail -1
node tools/test-super-quiz.mjs | tail -1
echo "== English Adventure engine: levels, repeats, exercises, grading, corpus laws (PRD-60)"
node tools/test-english-engine.mjs | tail -3
echo "== English Adventure pictures: the generated map of key words with a picture is current (PRD-60D)"
node tools/test-english-art.mjs | tail -2
node tools/test-prd63b-mario.mjs | tail -5
node tools/test-prd63b-arcade.mjs | tail -3
node tools/build-english-pics.mjs --check
node tools/build-english-audio.mjs --check
node tools/test-english-vocab.mjs | tail -1
node tools/test-english-vocab.mjs --mutate | tail -2 | head -1
node tools/build-english-vocab.mjs --check
echo "== English Rangkai (compose from Indonesian): answerable tiles, no second answer, share, tiers, prompt (PRD-66A)"
node tools/test-prd66a-compose.mjs --mutate | tail -1
echo "== English word bank: two-source meanings, levels, SoalEngine pack, 20k scale (PRD-66B)"
node tools/test-prd66b-vocab.mjs --mutate | tail -1
echo "== Runner question pools: no question with an emoji the page cannot draw (zero-emoji law, pokemon-run 🦗 2026-12-07)"
node tools/test-g23-drawable.mjs | tail -1
echo "== word-bank counts the pages read (vocab/shipped.js) match the level files (PRD-66B)"
node tools/vocab/09-shipped.mjs --check
node tools/test-prd70-adult.mjs
echo "== SoalEngine: extendGame keeps the kereta profile, the answer contract, item-stats size/LRU/report, boot-list size (PRD-72)"
node tools/test-prd72-soal.mjs | tail -1
node tools/test-prd72-soal.mjs --mutate >/dev/null 2>&1 && { echo "test-prd72-soal: the mutation passed"; exit 1; } || true
node tools/test-soal-size.mjs | tail -1
node tools/test-soal-size.mjs --budget=1 >/dev/null 2>&1 && { echo "test-soal-size: a 1 kB budget passed"; exit 1; } || true
node tools/test-prd58c-curriculum.mjs | tail -1
node tools/test-prd58c-math.mjs | tail -1
node tools/test-prd63d-dash.mjs | tail -1
node tools/test-prd63d-review.mjs | tail -1
node tools/test-prd63e-saves.mjs | tail -1
node tools/test-prd63d-mastery-start.mjs | tail -1
node tools/test-prd63b-g3.mjs | tail -1
node tools/test-ci-shards.mjs | tail -1
node tools/test-prd58a-levels.mjs | tail -1
node tools/test-prd63b-stinky.mjs | tail -1
node tools/test-prd58a-kinds.mjs | tail -1
node tools/test-prd58a-kinds.mjs --mutate >/dev/null 2>&1 && { echo "test-prd58a-kinds: the mutation passed"; exit 1; } || true
echo "== Spelling Adventure: 250+ new pictured words, owner lists untouched (PRD-66C S1)"
node tools/test-prd66c-spelling.mjs | tail -1
node tools/test-prd66c-spelling.mjs --mutate | tail -1

echo "== game.js split: every games/hub/*.js part loaded after game.js, same token, precached; game.js only shrinks (audit A-18)"
node tools/qa-hub-split.mjs

echo "== every game page loads the freeze watchdog"
node tools/qa-watchdog-wired.mjs

echo "== every Timmy board, kereta maze and Mojo pattern can be finished"
node tools/qa-levels-solvable.mjs

echo "== arcade questions (Ducky, Birds, Side Race): shared SoalEngine, 100+ distinct, tiers, correct, wired (PRD-39)"
node tools/qa-soal-arcade.mjs
echo "== the service worker keeps only the current release in its asset cache; offline downloads stay (PRD-58 F1)"
node tools/test-prd58f-sw-trim.mjs
echo "== the next-game card knows Pola and Bentuk (arcade games) (PRD-58 D4)"
node tools/test-prd58d-skills.mjs

echo "== shared hit-stop + combo meter are wired in G10, G13, G21, Kuis and Ayo Berhitung (PRD-37, static part)"
node tools/qa-prd37-juice.mjs
node tools/qa-prd08c-bus.mjs
node tools/qa-prd44-g10.mjs        # PRD-44 static: the 18x18 type table + the no-impossible-battle model over G10_LEVELS
node tools/test-cek-items.mjs     # PRD-53: Cek Kemampuan items have one right answer, session rules, Perkiraan IQ, board order
node tools/sim-cek-iq.mjs 2000   # PRD-56: simulated children (latent truth) through the real Normal and Cepat rules; bias, 90 % coverage, slope, Cepat vs Normal, half time
node tools/qa-prd47-bugs.mjs      # PRD-47 static: the unreachable Gym Huruf (G13c) code stays gone

echo "== one name per game: hub tile = GAME_META (audit A-8)"
node tools/qa-game-names.mjs

echo "== Mojo: award persistence, hub mute, precache of every G31 script (were unwired and went stale)"
node tools/qa-mojo-award.mjs
node tools/qa-mojo-sound.mjs
node tools/qa-mojo-integration.mjs

echo "== one sound check, one speech path: no direct reads of the sound setting, no speech outside speak.js (audit A-13)"
node tools/qa-sound-one-path.mjs

echo "== every hub image reserves its box: width and height on each img (audit A-16)"
node tools/qa-hub-img-size.mjs

echo "== sprites fill their box (people pack trimmed, PRD-26)"
node tools/qa-sprite-fill.mjs

echo "== people sprites in use were reviewed (hijab rule), no random person pick"
node tools/qa-content-rules.mjs
node tools/qa-white-outline.mjs

echo "== no new emoji without a picture: unmapped emoji in source may only fall (audit A-17)"
node tools/emoji-inventory.mjs --check

echo "== motion: no transition: all, nothing seen at scale(0) (PRD-58 G3)"
node tools/qa-prd58g-motion.mjs

echo "== Relocation to UAE: data complete + sourced, real sign art credited, workflow + quiz engines (PRD-59)"
node tools/test-uae-data.mjs
node tools/test-uae-engines.mjs
node tools/test-prd65e-why.mjs   # PRD-65E: every option of every SIM question has its own reason, no new numbers

echo "== shared mastery settles a child near 75 % right, per child (PRD-10)"
node tools/qa-mastery.mjs
node tools/qa-error-kinds.mjs

fi   # end of the static gates (shard 0 only)

# PRD-63 E6: the browser gates can be split over parallel CI jobs. CI_SHARD=k/n runs every n-th gate starting at k
# (unset = all of them). CI_DRY=1 prints the gates of the shard without running them (tools/test-ci-shards.mjs).
gate_n=0
run() {
  local sh=${CI_SHARD:-0/1}; local k=${sh%%/*} n=${sh##*/}
  gate_n=$((gate_n + 1))
  # v66.0g: the shard of a gate comes from its measured seconds (tools/ci-shard-plan.mjs, tools/ci-gate-seconds.json);
  # every fourth gate in file order left shard 0 at 38-42 min and shard 1 at 22 min
  if [ -n "${CI_SHARD:-}" ]; then
    if [ -z "${ci_plan:-}" ]; then ci_plan=" $(node tools/ci-shard-plan.mjs "$k" "$n") " || exit 1; fi
    case "$ci_plan" in *" $gate_n "*) ;; *) return 0 ;; esac
  fi
  if [ "${CI_DRY:-}" = "1" ]; then echo "DRY $*"; return 0; fi
  local t0=$SECONDS
  "$@"
  # CI_TIMES=<file>: one "<seconds> <gate>" line per gate, read back by the workflow to balance the shards
  if [ -n "${CI_TIMES:-}" ] && [[ "$*" =~ tools/([A-Za-z0-9._-]+) ]]; then echo "$((SECONDS - t0)) ${BASH_REMATCH[1]}" >> "$CI_TIMES"; fi
}
if [ -n "${CI_TIMES:-}" ]; then echo "$SECONDS static-block" >> "$CI_TIMES"; fi
if [ "${CI_SMOKE:-}" = "1" ]; then
  echo "== smoke: every page loads, renders, 0 errors, no 390px overflow"
  port=${CI_PORT:-8197}
  python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1 &
  srv=$!
  trap 'kill $srv 2>/dev/null || true' EXIT
  for i in $(seq 1 20); do python3 -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:$port/index.html')" 2>/dev/null && break; sleep 0.5; done
  # blippi frames the separate game1 repo, which is not in this checkout
  run env QA_BASE="http://127.0.0.1:$port/" QA_ONLY='^(?!games/blippi\.html)' node tools/qa-app-sweep.mjs
  echo "== learning log: answers recorded per child from real taps (kuis, Timmy quiz, Ayo Berhitung)"
  run env QA_BASE="http://127.0.0.1:$port/" node tools/qa-learning-log.mjs
  echo "== the parent dashboard shows this child's learning"
  run env QA_BASE="http://127.0.0.1:$port/" node tools/qa-dash-learning.mjs
  echo "== Cek Kemampuan: 6 islands by real taps, Perkiraan IQ, Papan Juara Otak (PRD-53)"
  run env QA_BASE="http://127.0.0.1:$port/" QA_SIZES=390x844 QA_CEPAT=0 node tools/qa-prd53-cek.mjs
  echo "== Cek Kemampuan: Normal / Cepat mode, who plays (child or guest) inside the page, fixed items (PRD-56)"
  run env QA_BASE="http://127.0.0.1:$port/" node tools/qa-prd56-cek-mode.mjs
  echo "== the beranda card points at a game for the weakest skill, not played today (PRD-20)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd20-next.mjs
  echo "== G7 Tebak Gambar: sprite bank, decoys from one group, listen rounds only with an id-ID voice (PRD-50)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd50-g7.mjs
  echo "== G4 Hitung Binatang: count / flash / compare rounds, number hint after 2 wrong (PRD-51)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd51-g4.mjs
  echo "== no machine-read speech, mute button on every hub game header (PRD-55)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd55-mute.mjs
  echo "== film games: sound button always on screen, the game obeys the sound setting (PRD-61)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd61-film-mute.mjs
  echo "== game pages: a sound button on every screen (PRD-61 stage 2)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd61-page-mute.mjs
  echo "== G9 Jejak Huruf: picture word, a note per stroke, stroke-order arrows, landscape fit (PRD-52)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd52-g9.mjs
  echo "== one Buku Koleksi per child across games: hub, train, Timmy; old train lists moved (PRD-22)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd22-book.mjs
  echo "== play-time limit: card after level:end, rest screen only the parent gate opens (PRD-21)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd21-rhythm.mjs
  echo "== after a level not won: three faces, once a day per game, own Dasbor row (PRD-16C)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd16c-feel.mjs
  echo "== device health: jank, stall, errors recorded locally; buffer <= 200 / 30 KB; Dasbor panel (PRD-07)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd07-telemetry.mjs
  echo "== offline: per-game manifest fresh; badge per game; Unduh semua; badged games open offline (PRD-23)"
  run node tools/build-offline-manifest.mjs --check
  run node tools/qa-prd23-offline.mjs
  run node tools/qa-prd60-offline.mjs
  echo "== the freeze card shows a child who cannot read a picture and one replay button"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-freeze-card.mjs
  echo "== daily feeling check-in, once a day per child"
  run env QA_BASE="http://127.0.0.1:$port/" node tools/qa-feeling-checkin.mjs
  echo "== napas bersama: timing, offers at calm moments only, motion"
  run env QA_BASE="http://127.0.0.1:$port/" node tools/qa-breathe.mjs
  echo "== Spelling Adventure: a round of Park and Tools at 390x844 and 844x390 (PRD-66C S1)"
  run env QA_BASE="http://127.0.0.1:$port/" node tools/qa-prd66c-spelling-play.mjs
  echo "== Ayo Berhitung keeps each child's book"
  run env QA_URL="http://127.0.0.1:$port/games/ayo-berhitung.html" node tools/qa-ayo-per-child.mjs
  echo "== the age band on the name screen is the one saved, and every game page can read it"
  run env BASE="http://127.0.0.1:$port/" node tools/qa-profile-age.mjs
  echo "== the parent's vibration setting holds in every game"
  run env BASE="http://127.0.0.1:$port/" node tools/qa-vibrate.mjs
  echo "== no long instruction text without a picture or a voice beside it (ratchet, tools/instruction-baseline.json)"
  run env QA_BASE="http://127.0.0.1:$port/" node tools/qa-instruction-companion.mjs
  echo "== big enough buttons and readable text on every game page (primary buttons >= 48 px; ratchet tools/a11y-baseline.json)"
  run env QA_BASE="http://127.0.0.1:$port/" node tools/qa-game-a11y.mjs
  echo "== after a hard moment the next maths question is one tier easier, once (PRD-17b)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-soften.mjs
  echo "== a missed maths question comes back on later days in another game (PRD-11)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-review.mjs
  echo "== a wrong maths answer gets the hint for its kind of mistake, fully on screen (PRD-13)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-error-kinds.mjs
  echo "== sound, vibration and maths level are each child's own (PRD-18)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-profile-settings.mjs
  echo "== nothing asks another host; fonts and PixiJS come from this origin (audit 2026-11-14)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-no-third-party.mjs
  echo "== the side race keeps each child's own train (audit A-14)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-side-train-per-child.mjs
  echo "== always-on timers rest while the tab is hidden (audit A-15)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-hidden-timers.mjs
  echo "== ambient weather behind the backgrounds: every mode draws, rAF rests when hidden / destroyed / reduced motion, wired pages 0 errors, < 3 ms per frame (dunia-weather.js)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-weather-fx.mjs
  echo "== Mojo lebih seru: star streak, chained near miss, shout word, camera punch, boost trail, slow finish; reduced motion calmer; >= 50 fps (owner 2026-12-19)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-mojo-seru.mjs
  echo "== phone on its side: G3/G4/G7 answers and the G3 clue on screen without scrolling at easy and hard, G7 at its longest label (PRD-57, 58A)"
  run node tools/qa-landscape-choices.mjs after
  echo "== the achievement toast is readable on its purple (PRD-57)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd57-toast.mjs
  echo "== levels: every 20-level game reaches hard, G9 all 26 letters + word mode at 15, G10 inside its level limits (PRD-58A)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd58a-levels.mjs
  echo "== feel: a wrong answer shakes the screen, a won level gets the win moment (hub + 5 arcade pages), reduced motion stops shakes and particles (PRD-58B)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd58b-feel.mjs
  echo "== Relocation to UAE: home link, documents saved/backed up/printed, mock exam, signs, licence steps (PRD-59)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd59-uae.mjs
  echo "== Relocation to UAE is not flat: skyline scene, one colour per tool, >= 3 hues on the first screen (PRD-67)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd67-uae-depth.mjs
  echo "== Relocation to UAE reads as one app: module-shade primaries, neutral ID/EN switch, SIM rows, stat cards, no violet (PRD-69B)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd69-uae-ui.mjs
  echo "== Relocation sub-apps: every figure sourced, plan totals = sum of parts, only area-school pairs <= 20 min offered, tap tooltips, school detail sheet, 4 sizes (PRD-106)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd106-reloc.mjs
  echo "== Latihan tes jalan: 12 top-view scenarios obey mirror/shoulder/signal order, roundabout signals and give-way lines, no collisions, kerb gap <= 60 cm, quiz, mixed route, reduced motion (PRD-107)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd107-road.mjs
  echo "== Salah vs benar: 8 confusing road-test situations side by side; the right side keeps each rule on the real geometry, the wrong side breaks it at its hit, 8 mutations caught by their own rule, 4 sizes, reduced motion (PRD-108)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd108-road-vs.mjs
  echo "== Persiapan SIM: every answer, exam included, locks and shows right/wrong (icon + word) and the explanation; result lists all with a filter (PRD-65A)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd65-sim-feedback.mjs
  echo "== Persiapan SIM exam: mode chooser, sign question fits, tab bar hidden, map + flags, quit dialog with resume, 5-minute warning, auto-submit, result actions, low overlap between exams (PRD-65F)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd65f-exam.mjs
  echo "== update helper never swallows a navigation: a link after SW_UPDATED lands on its page (sw-reload.js)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-sw-reload-nav.mjs
  echo "== responsive matrix: 9 viewports, no sideways scroll, nothing clipped, images in proportion, tap targets (owner 2026-12-06)"
  run env QA_BASE="http://127.0.0.1:$port" QA_PAGES='^(english|relokasi|pindah|visa|koper|larangan|ujian|jalan-sim|sekolah-anak|tempat-tinggal)' node tools/qa-responsive-matrix.mjs
  echo "== Relocation to UAE audit: every control tapped, damaged saved data, backup/restore, child delete, exam submit (PRD-59 8.15)"
  run env AUDIT_FAST=1 QA_BASE="http://127.0.0.1:$port" node tools/qa-prd59-audit.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd59-ux.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd59-koper-who.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd59-ban.mjs
  echo "== the result card is not left under the \"Ganti Pokemon\" sheet (PRD-58G)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd58g-result-sheet.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-g18-floaters.mjs
  # every museum card shows its train (or the SVG fallback), all pictures load, a card opens its detail with the picture
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-museum-art.mjs
  echo "== English Adventure played by taps: three modes, three help levels, three sizes (PRD-60B)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd60-english.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd60-kosakata.mjs
  echo "== Kosakata teaches the word bank: every shipped level loads as its own unit, open at its first level, stage 1 first, map stays light (PRD-66B)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd66b-kosakata-bank.mjs
  echo "== Adult track: vocabulary-size test with made-up words, then 20 new bank words a day from the start level (PRD-70A)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd70-adult.mjs
  echo "== Child Kosakata lessons are decorated: unit scene band, example-sentence picture, band never under text (PRD-73)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd73-kid-deco.mjs
  echo "== App shell in one design language: no violet surface, words never split, keyboard reach, no cinema over dialogs (PRD-74)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd74-shell-palette.mjs
  echo "== Compose questions offer their English sentence as sound only, clips checked by Whisper (PRD-75)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd75-sentence-hint.mjs
  echo "== Every game marks an answer solid green when right and solid red when picked wrong, over option and colour paint (owner 2026-12-14)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-answer-marks.mjs
  echo "== Clay surfaces carry grain and light from the top; the UAE scene is lit; white text on dark faces >= 4.5:1 measured on pixels (PRD-76)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd76-material.mjs
  echo "== English and UAE pages wear Langit Cerah: no brown or cream, the scene has volume, the classroom is lit, wide English home in two columns (PRD-77)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd77-cheerful.mjs
  echo "== Wide UAE pages: list rows reach their list edge, waiting steps are calm not red (PRD-78)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd78-rows.mjs
  echo "== UAE relocation progress is kept: reload, two tabs, the Back button, Beranda Tandai selesai, persistent storage (PRD-79)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd79-save.mjs
  echo "== UAE relocation reads like a travel document: boarding pass, module-colour heads, bento tracks, no clay (PRD-80)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd80-ticket.mjs
  echo "== English \"Rangkai\": the English sentence built from the Indonesian one, tiers R1-R5, by taps (PRD-66A)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd66a-compose-page.mjs
  echo "== English home and Kosakata are not flat: a scene, pictures per unit, three hues, locked levels keep their colour (PRD-67)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd67-english-depth.mjs
  echo "== English pages read like a learning app: settings sheet, segmented progress, sticky Periksa, sliding verdict, Rangkai bubble, no violet, 9 viewports (PRD-69A)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd69-english-ui.mjs
  echo "== English voice: one player, mute per family member shared by every game, a tapped clip still plays, one clip at a time, no speechSynthesis (PRD-71A)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd71-voice.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd63c-kelas1.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd63d-review-hub.mjs
  # PRD-62 section 10: Bengkel Balok touch strokes, motion, faces (8 old laws + 10 new)
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd62-bengkel.mjs
  # Bengkel Balok gives badges to the shared reward book: the first block adds one, once
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-reward.mjs
  # PRD-82: Bengkel Balok faces (stick, resize, move, living faces), juice, four sizes, budget
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd82-bengkel-wajah.mjs
  # PRD-84: Bengkel Balok polish: a face dragged from the sheet, screen-reader line, first-face badge, felt undo, celebrated badge, five sizes
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd84-bengkel-polish.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd85-bengkel-selesai.mjs
  # PRD-86: Bengkel Balok Jatuhkan: floating blocks (and faces) settle in one tap, one undo step, saved, 3 sizes, reduced motion
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd86-bengkel-jatuh.mjs
  # PRD-88 17 (88-0): limbs join the body on L/T/stair shapes, 36 faces + new parts, stamp and pattern pickers in a pop-up
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd88-bengkel-material.mjs
  # PRD-93: picture faces from the owner sheets: versions A/B/C + ranges, 72/124/138 faces, stick + reload, alive, no number on the block
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-pic-faces.mjs
  # PRD-96: Bengkel Balok background music: two theme songs take turns at 20-30 %, sound switch, Musik latar switch kept, dips under Pesta musik, hidden tab pauses
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-bgm.mjs
  # PRD-97: Accessories Library: 12 shapes + the owner's 100 pictures, free placement off the grid, size 1-1000 %, turn, flip, copy, layers, rides with Menara/Jatuh, not clipped, own colour, saved, 3 sizes, offline
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-accessories.mjs
  # PRD-97 phase 3: a character holds an accessory: grip points + two-part arm (law of cosines), 120 poses, 1 or 2 hands, follows a drag and Menara, hand over the accessory, arms in front
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-hold.mjs
  # v66.19: a touch the system takes away (screenshot gesture, shade, app switch) never leaves Bengkel stuck: taps place again, the pinch still zooms
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-stuck.mjs
  # v66.20 PRD-97 phase 4: characters play what they hold (strum, mic to the mouth, drum), quiet sparse sounds
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-play.mjs
  # v66.21: a face goes exactly where the child puts it (owner "wajahnya harus di positioning bebas"), still on its character
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-face-free.mjs
  # v66.23: arms and legs are tapered limbs in the colour of their block; seven places for works, a full sheet asks which to replace (owner 2026-12-20)
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-limbs-save.mjs
  # v66.26 owner critical bugs: arrow pads in the face/accessory handles, a character stands still while its part is selected, big characters reach what is on their body
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-nudge-hold.mjs
  # v66.29 PRD-104 owner "kok static dan tidak bergoyang2 kecil": every idle character sways a little about its feet, fidgets, gentle (not frozen) under reduced motion
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-bengkel-idle-alive.mjs
  # v66.29 PRD-105 owner "projectile vfx nggak keluar": reduced motion plays the GENTLE attack in Duel Kartu, Legenda and the classic battle; a parent choice Ikuti tablet / Penuh / Lembut
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd105-gerak-lembut.mjs
  # v66.25 PRD-101: numbers and symbols 0-9 . + - x ÷ ^ √ = < > ∞ in the accessories library, true glyph shapes, a face on one comes alive
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd101-bengkel-simbol.mjs
  # v66.23 PRD-103 phase 1: Tantangan as math practice: generated targets per family and level, a fair checker, adaptive level, hints, learning log
  run node tools/qa-prd103-tantangan-logika.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd103-tantangan-main.mjs
  # v66.21 PRD-98: trains drawn at one body height per lane, front lane in front; a swipe anywhere changes lane by 1
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd98-kereta.mjs
  echo "== Duel Kartu by real taps: start, modes, full duel, resume, Lawan Teman, no cut text, 48 px, 5 sizes (PRD-81 K7-K12, K14)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd81-gym-card.mjs
  echo "== Duel Kartu 81b: Buku Kartu (every species), Paket Kartu after a won gym, Tim Buatanku, 4 sizes (PRD-81b B1-B7)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd81b-album.mjs
  echo "== Duel Kartu PRD-99: Mudah/Sedang/Sulit win-rate bands (2,000 seeds), no peeking, decision p95, chooser per child, computer moves always show their effect, gym win = 6 cards, poison LP 0 ends the duel"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd99-duel-tingkat.mjs
  echo "== Duel Kartu PRD-100: 13 tactic cards, Kartu Jaga (one face-up guard, fires once), the computer plays every new card without peeking, real-tap deck + duel at 3 sizes"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd100-kartu-taktik.mjs
  echo "== Duel Kartu PRD-102: the sun/moon crosses the arena with the hour, shade and floor shadows follow it, night keeps contrast, classic battle too"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd102-arena-light.mjs
  echo "== Duel Kartu 81c Turnamen 4 anak: names, bracket, a cup match is Lawan Teman, draw replays, reload resumes, champion, 5 sizes (PRD-81c T1-T7)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd81c-cup.mjs
  echo "== Duel Kartu material 87a: tokens, no violet/navy/neon/white ring, no hover, no endless shadow/filter animation, layer budget, layout within 6 px (PRD-87 M1-M5, M10-M13, M15)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd87-material.mjs
  echo "== flowing painted water: spots on painted water, flows down, 10 techniques each real, soft edges, pool depth, no violet, reduced motion, no WebGL, Duel Kartu vs Misty (PRD-90 W1-W10)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd90-flow.mjs
  echo "== control motion: switch squash, hold to confirm, magnet, pause menu from the tap, slider tilt, tab indicator, skeleton morph, reduced motion (PRD-91 M1-M6)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd91-kit.mjs
  echo "== Duel Kartu tactic cards by real taps: sideways card fits its slot at 5 sizes, held jagoan cannot attack, deck builder rules, saved deck dealt, wake question, Segel chains + coins, reduced motion (PRD-92 T1-T7)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd92-tactics.mjs
  echo "== Legenda Mengamuk bonus round: 3x legend, P1/P2 corners, projectile lowers HP, debris + lightning, ends in 20 s, reduced motion (PRD-83)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd83-legenda.mjs
  echo "== play feel: G8 wrong tile shakes, G18 quiz reports answers, screens fade in, pictures breathe (PRD-63 A)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd63a-feel.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd63b-smoke.mjs
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd63b-mario-boss.mjs
  echo "== no timer work in a hidden tab on every game page (PRD-63 E2; ratchet tools/hidden-timers-baseline.json)"
  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-hidden-timers-all.mjs
  echo "== no emoji left on screen: hub, parent dashboard, every game page (strict pages none at all)"
  run node tools/audit-no-emoji.mjs
fi
echo "== ci-verify: all gates passed"
