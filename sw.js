/* =============================================================================
 * Dunia Emosi — Service Worker
 * =============================================================================
 * Strategy:
 *  - HTML pages: NETWORK-FIRST (always try fresh, fall back to cache offline).
 *    Prevents stale UI after a deploy.
 *  - Static assets (.js / .css / images / audio): CACHE-FIRST with revalidation.
 *    Faster load + offline support; new versions land via cache-bust ?v=...
 *
 * Cache versioning: bump CACHE_VERSION when SW logic changes. Static-asset
 * cache uses URLs that include ?v= query strings, so naturally invalidates.
 *
 * IMPORTANT: NEVER cache opaque cross-origin responses (Pokemon Showdown
 * sprite CDN, pokemondb.net) — those use no-cors and we can't see if they
 * succeeded. Only cache same-origin assets.
 * ========================================================================== */

const CACHE_VERSION = 'v63.21-20261003b'
const HTML_CACHE = `dunia-html-${CACHE_VERSION}`
const ASSET_CACHE = `dunia-assets-${CACHE_VERSION}`
// PRD-58 F1: the release token every page uses in `?v=` (bumped with every release by the same sed as the pages).
// CACHE_VERSION does not move with releases, so activate() trims older release copies out of ASSET_CACHE itself.
const RELEASE = 'v66.31-20261226a'
const RELEASE_TOKEN = /^v\d+\.\d+-\d{8}[a-z]?$/

// ── v59.89 FILM ANAK OFFLINE ────────────────────────────────────────────────
// Film games the child explicitly installed via "Siapkan Offline" live in their
// OWN cache buckets, named by slug and NOT by CACHE_VERSION:
//     dunia-film-<slug>   every file of that game (see games/film-offline.js)
//     dunia-film-shell    the wrapper pages needed to reach a game offline
// Because the name has no version in it, an app deploy cannot invalidate them —
// and activate() below explicitly refuses to delete anything with this prefix.
// Before this, every version bump wiped ~200MB the child had downloaded.
const FILM_PREFIX = 'dunia-film-'
const FILM_SHELL_CACHE = `${FILM_PREFIX}shell`

// Which film bucket (if any) owns this path? null = not a film request.
function filmCacheFor(pathname) {
  // A game's own files: /games/film/<slug>/…
  let m = pathname.match(/\/games\/film\/([A-Za-z0-9._-]+)\//)
  if (m) return FILM_PREFIX + m[1]
  // That game's hub thumbnail — installed and freed together with the game.
  m = pathname.match(/\/assets\/film-thumbs\/([A-Za-z0-9._-]+)\.(?:webp|png|jpg)$/)
  if (m) return FILM_PREFIX + m[1]
  // Wrapper shell (film-anak.html / film-play.html / film-offline.js /
  // sw-reload.js) — shared by every installed game.
  if (/\/games\/(?:film-(?:anak|play|offline)\.[a-z]+|sw-reload\.js)$/.test(pathname)) {
    return FILM_SHELL_CACHE
  }
  // Shared film scripts that live DIRECTLY in games/film/ (gg-paint.js today).
  // The game-bundle pattern above needs a slug DIRECTORY, so these matched
  // nothing at all and were served from the network or not at all. Files one
  // level deeper still belong to their game and are caught above.
  if (/\/games\/film\/[A-Za-z0-9._-]+\.(?:js|css)$/.test(pathname)) {
    return FILM_SHELL_CACHE
  }
  return null
}

// v55.0 STOP-THE-BLEED — slim SHELL precache (was ~5MB; ~8.7 MB over ~220 entries as of v64.52, installed per entry).
//
// Removed from SHELL (now lazy-loaded via cache-first fetch handler):
//   - SFX manifests (~950KB × 2 = 1.9MB)
//   - 30 Pokemon WebP sprites (~80-150KB × 30 = ~2.5MB)
//
// The fetch handler already caches these on first request (stale-while-
// revalidate at line 141+), so subsequent visits are still instant. The
// slim SHELL means SW install no longer blocks 4MB of downloads — fixes the
// "Memuat Pokedex…" eternal-spinner regression owner reported across 12
// cache-version bumps in this session (closes B-209, B-210, B-211).
//
// To restore aggressive pre-caching later: revert this hunk + bump CACHE.
// v55.18 — paths are RELATIVE so they resolve against the SW's scope.
// Works on every host shape:
//   - Vercel / local dev:   SW at /sw.js          → ./index.html → /index.html
//   - GitHub Pages subdir:  SW at /Dunia-Emosi/sw.js → ./index.html → /Dunia-Emosi/index.html
// Previously hardcoded /Dunia-Emosi/ prefix → 404'd on Vercel + local (closes B-214).
const SHELL = [
  './',
  './index.html',
  './games/hub/g14-g16-trains.js?v=v66.31-20261226a',
  './games/hub/g11-kuis-sains.js?v=v66.31-20261226a',
  './games/hub/g10-weather.js?v=v66.31-20261226a',
  './games/hub/huruf-kecil.js?v=v66.31-20261226a',
  './games/hub/dash-insight.js?v=v66.31-20261226a',
  './games/hub/g3-bank.js?v=v66.31-20261226a',
  './games/hub/round-kinds.js?v=v66.31-20261226a',
  './style.css',
  './manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/g23-icon.png',
  './games/lib/pixi.min.js?v=8',
  './assets/fonts/fonts.css?v=v66.31-20261226a',
  './assets/fonts/Baloo2-latin-195f2e7b.woff2',
  './assets/fonts/Baloo2-latin-ext-03ca576c.woff2',
  './assets/fonts/Cinzel-latin-97f503ba.woff2',
  './assets/fonts/Cinzel-latin-ext-a30d1374.woff2',
  './assets/fonts/CinzelDecorative-latin-580eb27b.woff2',
  './assets/fonts/CinzelDecorative-latin-6c14e79a.woff2',
  './assets/fonts/CinzelDecorative-latin-ext-1612d792.woff2',
  './assets/fonts/CinzelDecorative-latin-ext-ea732749.woff2',
  './assets/fonts/Fredoka-latin-57044ac1.woff2',
  './assets/fonts/Fredoka-latin-ext-5f32ce3b.woff2',
  './assets/fonts/FredokaOne-latin-ccbe1225.woff2',
  './assets/fonts/Lora-latin-e397d9da.woff2',
  './assets/fonts/Lora-latin-ext-44e4b348.woff2',
  './assets/fonts/Nunito-latin-c67f9657.woff2',
  './assets/fonts/Nunito-latin-ext-141ac426.woff2',
  './games/balapan-kereta-side.html',
  './games/museum-kereta.html',
  './games/indo-scene.js?v=v66.31-20261226a',
  './games/train-journey.js?v=v66.31-20261226a',
  './games/data/train-wheel-anchors.js?v=v66.31-20261226a',
  './games/train-backdrop.js?v=v66.31-20261226a',
  './games/train-picker.js?v=v66.31-20261226a',
  './games/train-speedfx.js?v=v66.31-20261226a',
  './games/speedlines-fx.js?v=v66.31-20261226a',
  './games/weather-alive.js?v=v66.31-20261226a',
  './games/quiz-engine.js?v=v66.31-20261226a',
  './games/motion.js?v=v66.31-20261226a',
  './games/scenery-engine.js?v=v66.31-20261226a',
  './games/sw-reload.js?v=v66.31-20261226a',
  './games/g14-hud.css?v=v66.31-20261226a',
  './games/du-hud.css?v=v66.31-20261226a',
  // G27 Spelling Adventure: page, logic, data, its self-hosted font and the
  // TITLE scene only (both orientation cuts). The other 16 scene images are
  // ~1.2 MB together, so they are cached at runtime on first view instead.
  './games/ejaan-inggris.html',
  './games/ejaan-inggris.js?v=v66.31-20261226a',
  // The G27 living layer: without these a tablet installed offline would load a
  // page whose parallax/particle scripts were never cached.
  './games/parallax-engine.js?v=v66.31-20261226a',
  './games/g27-scene.js?v=v66.31-20261226a',
  './games/data/spelling-data.js?v=v66.31-20261226a',
  // G27 + G28 load the sprite map and G27 the freeze watchdog; a miss offline
  // left the G27 avatar/sprite lookups and its hang-recovery net undefined.
  './games/data/emoji-map.js?v=v66.31-20261226a',
  './games/data/freeze-watchdog.js?v=v66.31-20261226a',
  './games/data/speak.js?v=v66.31-20261226a',     // the one speech path + sound check (audit A-13, v64.54)
  './assets/spelling/fonts/fredoka-one.ttf',
  './assets/spelling/scenes/construction-land.webp',
  './assets/spelling/scenes/construction-port.webp',
  // Seven call sites across four games invoke GameModal AFTER stopping the
  // ticker. Offline with a miss, the ReferenceError landed on a frozen frame
  // with no result modal and no way out -- so this one belongs in the shell
  // even though the shell is deliberately slim. It is ~4KB.
  // G28 Stinky & Dirty: page + engine + data + logo. Card art, world backgrounds and
  // narration are warmed by the page itself when it is idle (games/stinky-dirty.js).
  './games/stinky-dirty.html',
  './games/stinky-dirty.js?v=v66.31-20261226a',
  './games/sd-engine.js?v=v66.31-20261226a',
  './games/vfx-engine.js?v=v66.31-20261226a',
  './games/data/vfx-db.js?v=v66.31-20261226a',
  './games/vfx-moments.js?v=v66.31-20261226a',
  './games/data/win-moment.js?v=v66.31-20261226a',
  './games/sd-session.js?v=v66.31-20261226a',
  './games/data/sd-cards.js?v=v66.31-20261226a',
  './games/data/sd-cards-l23.js?v=v66.31-20261226a',
  './games/data/sd-audio.js?v=v66.31-20261226a',
  './games/data/asset-index.js?v=v66.31-20261226a',
  './assets/db/lib/sd/logo.webp',
  './assets/db/mascots/012.webp',   // freeze recovery card picture (games/data/freeze-watchdog.js), offline
  // daily feeling check-in faces (games/data/feeling-checkin.js), offline
  './assets/db/faces/001.webp',
  './assets/db/faces/003.webp',
  './assets/db/faces/005.webp',
  './assets/db/faces2/007.webp',
  './assets/db/faces2/005.webp',
  './assets/db/breathe/001.webp',   // napas bersama (games/data/breathe.js), offline
  './assets/db/lib/sd/logo-sd.webp',
  // G32 Blippi moved to its own repo (baguspermana7-cpu.github.io/game1/, same origin); games/blippi.html
  // only redirects there now.
  './games/blippi.html',
  // G29 Garasi Tempur: page + app + engine + card/fx/quiz modules + data, and the
  // shared sfx/vfx/save engines it loads. Truck sprites, arena backdrops and FX
  // frames are warmed by the page itself when it is idle (games/garasi-tempur.js).
  './games/garasi-tempur.html',
  './games/garasi-tempur.css?v=v66.31-20261226a',
  './games/gt-rush.css?v=v66.31-20261226a',
  './games/garasi-tempur.js?v=v66.31-20261226a',
  './games/gt-engine.js?v=v66.31-20261226a',
  './games/gt-card.js?v=v66.31-20261226a',
  './games/gt-fx.js?v=v66.31-20261226a',
  './games/data/gt-monster-sheets.js?v=v66.31-20261226a',
  './games/gt-monster-anim.js?v=v66.31-20261226a',
  './games/gt-quiz.js?v=v66.31-20261226a',
  './games/dunia-home.js?v=v66.31-20261226a',
  './games/dunia-splash.css?v=v66.31-20261226a',
  './games/dunia-icons.js?v=v66.31-20261226a',
  './games/dunia-glfx.js?v=v66.31-20261226a',
  './games/dunia-cinema.js?v=v66.31-20261226a',
  './games/dunia-cinema-pixi.js?v=v66.31-20261226a',
  './games/data/gt-trucks.js?v=v66.31-20261226a',
  './games/data/gt-cards.js?v=v66.31-20261226a',
  './games/data/save-engine.js?v=v66.31-20261226a',
  './games/data/dunia-voice.js?v=v66.31-20261226a',
  './games/data/dunia-bus.js?v=v66.31-20261226a',
  './games/vendor/sakuga/core.js?v=v66.31-20261226a',
  './games/data/dunia-sakuga.js?v=v66.31-20261226a',
  './games/data/learning-log.js?v=v66.31-20261226a',
  './games/data/item-stats.js?v=v66.31-20261226a',
  './games/data/reward-book.js?v=v66.31-20261226a',
  './games/data/session-rhythm.js?v=v66.31-20261226a',
  './games/data/offline-ready.js?v=v66.31-20261226a',
  './games/dunia-kit.js?v=v66.31-20261226a',   // PRD-91: hub controls (switch, hold, magnet) and every pause menu
  './games/data/dunia-kit.css?v=v66.31-20261226a',
  './games/data/telemetry.js?v=v66.31-20261226a',
  './games/dunia-weather.js?v=v66.31-20261226a',
  './games/data/offline-manifest.json',   // PRD-23: the badges read it offline too (fetched no-cache, cache fallback)
  './games/data/parent-gate.js?v=v66.31-20261226a',
  './games/data/cek-core.js?v=v66.31-20261226a',
  './games/data/cek-targets.js?v=v66.31-20261226a',
  './games/data/cek-irt.js?v=v66.31-20261226a',
  './games/data/cek-profile.js?v=v66.31-20261226a',
  './games/data/cek-pola.js?v=v66.31-20261226a',
  './games/data/cek-bentuk.js?v=v66.31-20261226a',
  './games/data/cek-ingat.js?v=v66.31-20261226a',
  './games/data/cek-kata.js?v=v66.31-20261226a',
  './games/data/cek-cepat.js?v=v66.31-20261226a',
  './games/data/cek-angka.js?v=v66.31-20261226a',
  './games/data/cek-board.js?v=v66.31-20261226a',
  './games/data/cek-ui.js?v=v66.31-20261226a',
  './games/data/cek-play.js?v=v66.31-20261226a',
  './games/data/cek-sea.js?v=v66.31-20261226a',
  './games/data/cek-motion.js?v=v66.31-20261226a',
  './games/data/cek-page.js?v=v66.31-20261226a',
  './games/data/cek-ui.css?v=v66.31-20261226a',
  './games/cek-kemampuan.html',
  './games/data/mastery.js?v=v66.31-20261226a',
  './games/data/skill-games.js?v=v66.31-20261226a',
  './games/data/mute-button.js?v=v66.31-20261226a',
  './games/data/page-mute.js?v=v66.31-20261226a',
  './games/data/weather-fx.js?v=v66.31-20261226a',   // PRD-41: Ducky Volley loads it on a windy or rainy set only
  './games/data/boss-round.js?v=v66.31-20261226a',   // PRD-40: loaded on a boss level only, cached so a boss works offline
  './games/data/review-queue.js?v=v66.31-20261226a',
  './games/data/error-kinds.js?v=v66.31-20261226a',
  './games/data/sfx-engine.js?v=v66.31-20261226a',
  // Shared UI/gameplay cues used by G30/G31. Media range requests may never
  // produce a cacheable 200 response, so cache each complete MP3 at install.
  './assets/sfx/click.mp3',
  './assets/sfx/coin.mp3',
  './assets/sfx/levelup.mp3',
  './assets/sfx/star.mp3',
  './assets/sfx/correct.mp3',
  './assets/sfx/wrong.mp3',
  './assets/sfx/crash.mp3',
  './assets/sfx/swoosh.mp3',
  './assets/sfx/whoosh.mp3',
  './games/motion-level.js?v=v66.31-20261226a',   // PRD-105: one motion policy (full / gentle) read by every effect module
  './games/vfx-engine.js?v=v66.31-20261226a',
  './games/vfx-poke.js?v=v66.31-20261226a',
  './games/data/vfx-db.js?v=v66.31-20261226a',
  './games/game-modal.js?v=v66.31-20261226a',
  // G30 Timmy & Kapal Legendaris — page, styles, modules and data (pictures are warmed by the page)
  './games/timmy-kapal.html',
  './games/timmy-kapal.css?v=v66.31-20261226a',
  './games/timmy-kapal.js?v=v66.31-20261226a',
  './games/tk-story.js?v=v66.31-20261226a',
  './games/tk-hub.js?v=v66.31-20261226a',
  './games/tk-grid.js?v=v66.31-20261226a',
  './games/tk-fx.js?v=v66.31-20261226a',
  './games/tk-board-look.css?v=v66.31-20261226a',
  './games/tk-board-look.js?v=v66.31-20261226a',
  './games/tk-sea.js?v=v66.31-20261226a',
  './games/tk-fleet.js?v=v66.31-20261226a',
  './games/tk-steer.js?v=v66.31-20261226a',
  './games/tk-quiz.js?v=v66.31-20261226a',
  './games/tk-lanes.js?v=v66.31-20261226a',
  './games/tk-cinema.js?v=v66.31-20261226a',
  './games/data/tk-art.js?v=v66.31-20261226a',
  './games/data/tk-worlds.js?v=v66.31-20261226a',
  './games/data/tk-questions.js?v=v66.31-20261226a',
  './games/data/tk-atlas.js?v=v66.31-20261226a',
  './games/data/tk-worlds-legends.js?v=v66.31-20261226a',
  './games/data/soal-engine.js?v=v66.31-20261226a',
  './games/data/soal-gen-matematika.js?v=v66.31-20261226a',
  './games/data/soal-pack-kapal.js?v=v66.31-20261226a',
  // G31 Mojo Swoptops — shared interpreter, supplied art, menus and questions.
  './games/mojo-swoptops.html',
  './games/mojo-chase-embed.html',
  './games/mojo-pack.js?v=v66.31-20261226a',
  './games/kereta-pack.css?v=v66.31-20261226a',
  './games/data/kereta-pack.js?v=v66.31-20261226a',
  './games/data/kereta-pack-levels.js?v=v66.31-20261226a',
  './games/data/kereta-cam.js?v=v66.31-20261226a',
  './games/data/kereta-goals.js?v=v66.31-20261226a',
  './games/data/kereta-story.js?v=v66.31-20261226a',
  './games/data/kereta-cine.js?v=v66.31-20261226a',
  './games/data/kereta-life.js?v=v66.31-20261226a',
  './games/data/kereta-weather.js?v=v66.31-20261226a',
  './games/data/kereta-bgsound.js?v=v66.31-20261226a',
  './games/data/kereta-scene.js?v=v66.31-20261226a',
  './assets/vfx/ow-blue-ripple.webp',
  './assets/vfx/ow-droplets.webp',
  './assets/vfx/ow-flying-leaves.webp',
  './assets/vfx/ow-leaf-swirl.webp',
  './assets/vfx/ow-light-rays.webp',
  './assets/vfx/ow-rainbow.webp',
  './assets/vfx/ow-soft-cloud.webp',
  './assets/vfx/ow-splash-crown.webp',
  './assets/vfx/ow-water-ripple.webp',
  './games/data/kereta-pack-levels-malivlak.js?v=v66.31-20261226a',
  './games/data/kereta-pack-levels-hellbent.js?v=v66.31-20261226a',
  './games/mojo-swoptops.css?v=v66.31-20261226a',
  './games/mojo-swoptops.js?v=v66.31-20261226a',
  './games/dunia-music.js?v=v66.31-20261226a',
  // Kereta Pemberani: Petualangan Rel (games/kereta-maze.html) — page, modules, levels, questions, sprite helper
  './games/kereta-maze.html',
  './games/kereta-maze.css?v=v66.31-20261226a',
  './games/kereta-maze.js?v=v66.31-20261226a',
  './games/kereta-play.js?v=v66.31-20261226a',
  './games/kereta-board.js?v=v66.31-20261226a',
  './games/kereta-art.js?v=v66.31-20261226a',
  './games/kereta-fx.js?v=v66.31-20261226a',
  './games/kereta-quiz.js?v=v66.31-20261226a',
  './games/kereta-grid.js?v=v66.31-20261226a',
  './games/data/train-sprites.js?v=v66.31-20261226a',
  './games/data/soal-pack-kereta.js?v=v66.31-20261226a',
  './games/data/soal-pack-kelas1.js?v=v66.31-20261226a',
  './games/data/soal-pack-kelas1-mat.js?v=v66.31-20261226a',
  './assets/db/lib/kereta-tile/rail-h.webp',
  './assets/db/lib/kereta-tile/rail-v.webp',
  './assets/db/lib/kereta-tile/curve-ne.webp',
  './assets/db/lib/kereta-tile/curve-nw.webp',
  './assets/db/lib/kereta-tile/switch-left.webp',
  './assets/db/lib/kereta-tile/switch-right.webp',
  './assets/db/lib/kereta-tile/crossing.webp',
  './assets/db/lib/kereta-tile/grass.webp',
  './assets/db/lib/kereta-tile/grass-flowers.webp',
  './assets/db/lib/kereta-tile/water.webp',
  './assets/db/lib/kereta-tile/dirt-path.webp',
  './assets/db/lib/kereta-tile/bridge.webp',
  './assets/db/lib/kereta-tile/gravel.webp',
  './games/data/kereta-cast.js?v=v66.31-20261226a',
  './games/data/kereta-levels-malivlak.js?v=v66.31-20261226a',
  './games/data/kereta-levels-hellbent.js?v=v66.31-20261226a',
  './games/data/kereta-levels-brave.js?v=v66.31-20261226a',
  './games/mojo-board-look.css?v=v66.31-20261226a',
  './games/mojo-board-paint.js?v=v66.31-20261226a',
  './games/mojo-board-look.js?v=v66.31-20261226a',
  './games/mojo-scene-life.css?v=v66.31-20261226a',
  './games/mojo-scene-life.js?v=v66.31-20261226a',
  './games/mojo-menu.js?v=v66.31-20261226a',
  './games/mojo-fx.js?v=v66.31-20261226a',
  './games/mojo-learn.js?v=v66.31-20261226a',
  './games/mojo-screens.css?v=v66.31-20261226a',
  './games/mojo-save.js?v=v66.31-20261226a',
  './games/mojo-events.js?v=v66.31-20261226a',
  './games/prog-grid.js?v=v66.31-20261226a',
  './games/data/mojo-art.js?v=v66.31-20261226a',
  './games/data/mojo-levels.js?v=v66.31-20261226a',
  './games/data/soal-pack-mojo.js?v=v66.31-20261226a',
  // G31 3-Lane Rescue Chase (Balapan + adventure chase beats)
  './games/mojo-chase.css?v=v66.31-20261226a',
  './games/vfx-engine.js?v=v66.31-20261226a',
  './games/data/mojo-rear-anchors.js?v=v66.31-20261226a',
  './games/data/mojo-chase-anchors.js?v=v66.31-20261226a',
  './games/data/mojo-track-anchors.js?v=v66.31-20261226a',
  './games/data/mojo-codex-anchors.js?v=v66.31-20261226a',
  './games/data/mojo-chases.js?v=v66.31-20261226a',
  './games/mojo-chase-rules.js?v=v66.31-20261226a',
  './games/mojo-chase-fx.js?v=v66.31-20261226a',
  './games/mojo-chase-track.js?v=v66.31-20261226a',
  './games/mojo-chase-scene.js?v=v66.31-20261226a',
  './games/mojo-chase.js?v=v66.31-20261226a',
  './games/mojo-chase-embed.js?v=v66.31-20261226a',
  './games/data/mojo-chase-atmos-data.js?v=v66.31-20261226a',
  './games/mojo-chase-atmos.js?v=v66.31-20261226a',
  './games/mojo-chase-ui.css?v=v66.31-20261226a',
  './games/mojo-chase-picker.js?v=v66.31-20261226a',
  './games/mojo-chase-quiz.js?v=v66.31-20261226a',
  './games/data/mojo-racer-sheets.js?v=v66.31-20261226a',
  './games/data/mojo-team-film.js?v=v66.31-20261226a',
  './games/mojo-chase-menu.js?v=v66.31-20261226a',
  './assets/db/lib/mojo-top/base.webp',
]

self.addEventListener('install', (e) => {
  // Pre-cache shell assets so the app launches even on first offline use.
  // skipWaiting() activates new SW immediately on install — no waiting for
  // all tabs to close first. Combined with clients.claim() in activate,
  // SW updates take effect on next page load.
  // v61.7 — cache each entry on its own instead of one addAll(). addAll() is
  // ATOMIC: a single stale path (the cache token moves on every ship, so this
  // list is touched constantly) means NOTHING is precached — and the old
  // `.catch(() => {})` swallowed that, so the worker activated with an empty
  // shell and the app simply failed to open the next time the tablet had no
  // wifi, with nothing logged anywhere. Per-entry, one bad path costs one
  // asset, and the count is reported so the failure is visible.
  e.waitUntil(
    caches.open(ASSET_CACHE).then(async (c) => {
      const results = await Promise.allSettled(
        SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })))
      )
      const failed = results.filter((r) => r.status === 'rejected').length
      if (failed) {
        console.warn(`[sw] precache: ${failed}/${SHELL.length} shell entries failed`)
      }
    }).then(() => self.skipWaiting())
  )
})

// Allow client to force SW skipWaiting (e.g., after deploy detection)
self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  // Drop old caches from previous SW versions, claim clients,
  // then broadcast a reload signal so any open tab still running
  // the OLD page bytes refreshes itself with fresh content.
  e.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(
      keys
        // v59.89 — NEVER delete a `dunia-film-*` bucket. Those hold games the
        // child deliberately downloaded for offline use; they are invalidated
        // by their own content hash (offline-manifest.json), never by a
        // CACHE_VERSION bump. Stale dunia-html-*/dunia-assets-* still go.
        .filter((k) => k !== HTML_CACHE && k !== ASSET_CACHE && !k.startsWith(FILM_PREFIX))
        .map((k) => caches.delete(k))
    )
    // PRD-58 F1: drop every `?v=<older release>` copy (scripts, styles, pages of earlier releases are never asked
    // for again). Unversioned files (pictures, sounds: what a child downloaded for offline play) stay.
    try {
      const ac = await caches.open(ASSET_CACHE)
      const reqs = await ac.keys()
      await Promise.all(reqs.filter((r) => {
        const v = new URL(r.url).searchParams.get('v')
        return v && RELEASE_TOKEN.test(v) && v !== RELEASE
      }).map((r) => ac.delete(r)))
    } catch (_) {}
    await self.clients.claim()
    const clients = await self.clients.matchAll({ type: 'window' })
    clients.forEach((c) => c.postMessage({ type: 'SW_UPDATED', version: CACHE_VERSION }))
  })())
})

// The two existing strategies, lifted verbatim into named helpers (v59.89) so
// the film branch below can fall through to EXACTLY the current behaviour on a
// cache miss. No logic changed — only moved.
function htmlNetworkFirst(req, offlineFallback) {
  return fetch(req)
    .then((res) => {
      // Update cache in background
      const clone = res.clone()
      caches.open(HTML_CACHE).then((c) => c.put(req, clone))
      return res
    })
    .catch(() =>
      caches.match(req)
        .then((m) => m || (offlineFallback ? offlineFallback() : null))
        .then((m) => m || caches.match('./'))
    )
}

function assetCacheFirst(req) {
  // Static assets: CACHE-FIRST with stale-while-revalidate
  return caches.match(req).then((cached) => {
    const fetchPromise = fetch(req).then((res) => {
      // Only cache successful responses
      if (res && res.status === 200 && res.type === 'basic') {
        const clone = res.clone()
        caches.open(ASSET_CACHE).then((c) => c.put(req, clone))
      }
      return res
    }).catch(() => cached)
    return cached || fetchPromise
  })
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)

  // Skip non-GET / cross-origin requests entirely (let browser handle them).
  // Cross-origin includes Pokemon Showdown sprites — don't cache (opaque).
  if (req.method !== 'GET') return
  if (url.origin !== self.location.origin) return

  // HTML / navigation: NETWORK-FIRST (so fresh deploys land immediately)
  const isHTML = req.mode === 'navigate' ||
                 (req.headers.get('accept') || '').includes('text/html')

  // ── v59.89 FILM ANAK OFFLINE ─────────────────────────────────────────────
  // (a) The manifests are the STALENESS ORACLE. Checked FIRST and independently
  //     of filmCacheFor(): the combined index lives at /games/film/offline-index
  //     .json — no slug directory — so it does not belong to any film bucket and
  //     would otherwise fall through to the generic CACHE-FIRST asset strategy.
  //     A cached-forever index means a changed game is never detected as stale
  //     and the child keeps playing an outdated copy. Network-first, with the
  //     cache only as an offline fallback.
  if (/\/offline-(?:manifest|index)\.json$/.test(url.pathname)) {
    if (req.headers.get('X-Dunia-Offline')) return
    e.respondWith(fetch(req).catch(() => caches.match(req)))
    return
  }

  const filmCache = filmCacheFor(url.pathname)
  if (filmCache) {
    // (b) The installer's own downloads carry this header. Step aside entirely:
    //     without this the SW would ALSO copy every downloaded byte into
    //     dunia-assets-*, silently doubling the ~200MB the child just paid for.
    if (req.headers.get('X-Dunia-Offline')) return

    // (c) The wrapper shell (film-anak/film-play/film-offline/sw-reload) stays
    //     NETWORK-FIRST so a deploy still lands, but falls back to the film
    //     shell bucket — which survives version bumps — when there is no net.
    if (filmCache === FILM_SHELL_CACHE) {
      // NOTE: caches.match({cacheName}) — NOT caches.open(). open() would
      // CREATE the bucket, and an empty `dunia-film-*` bucket reads as an
      // installed game in the hub.
      const shellFallback = () =>
        caches.match(req, { cacheName: FILM_SHELL_CACHE, ignoreSearch: true }).catch(() => null)
      //     sw-reload.js is shared with the OTHER standalone game pages, so its
      //     non-HTML path keeps the unchanged cache-first strategy and only
      //     adds the film shell as a LAST-resort fallback — otherwise those
      //     pages would lose their offline copy of it.
      e.respondWith(
        isHTML
          ? htmlNetworkFirst(req, shellFallback)
          : assetCacheFirst(req).then((res) => res || shellFallback()).catch(() => shellFallback())
      )
      return
    }

    // (d) An INSTALLED game's own files: TRUE CACHE-FIRST out of its dedicated
    //     bucket, returned directly with zero network. ignoreSearch so a
    //     ?v=/?cachebust the game appends still hits the file we stored.
    //     A miss (game not installed / file not in the manifest) falls through
    //     to the unchanged behaviour above, so nothing regresses for the 16
    //     games the child did not install.
    e.respondWith(
      caches.match(req, { cacheName: filmCache, ignoreSearch: true })
        .catch(() => null)   // bucket does not exist = game not installed
        .then((hit) => hit || (isHTML ? htmlNetworkFirst(req) : assetCacheFirst(req)))
    )
    return
  }

  if (isHTML) {
    e.respondWith(htmlNetworkFirst(req))
    return
  }

  // Web App Manifest: NETWORK-FIRST so Chrome's WebAPK update check always sees
  // the live orientation/display (a stale-cached manifest kept the installed PWA
  // portrait-locked even after manifest.orientation was set to "any" — P9).
  if (req.destination === 'manifest' || url.pathname.endsWith('manifest.json')) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone()
            caches.open(ASSET_CACHE).then((c) => c.put(req, clone))
          }
          return res
        })
        .catch(() => caches.match(req))
    )
    return
  }

  // Static assets: CACHE-FIRST with stale-while-revalidate
  e.respondWith(assetCacheFirst(req))
})
