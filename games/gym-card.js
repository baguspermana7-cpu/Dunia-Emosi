/* ============================================================================
 * gym-card.js — window.GymCard. Duel Kartu screens for the Gym (PRD-81, release 81a).
 *
 * The engine (gc-engine.js) owns every rule and number. This file only:
 *   - shows the gym list (lencana kartu), the versus screen with the gym's signature card, the table;
 *   - turns taps into engine commands (unique ids: a double tap is one action) and shows the engine's
 *     refusal reason in plain Indonesian;
 *   - replays the engine's events as motion (transform/opacity, ease-out, no overshoot; reduced motion
 *     = short fades) using the shared VFX.Poke grammar for attacks;
 *   - asks the questions (math-rules.js makeMathQuestion, the type chart for Tebak Tipe);
 *   - saves per child (avatarScopedGet/Set 'dunia-gymcard-v1'), a reload resumes the running duel.
 * Card art: the gym's HD sprites; the window behind them is a procedural FastNoiseLite texture per type
 * (games/vendor/fastnoiselite, loaded with import(); without it the window keeps a flat tint).
 * Data it reads from gym-pokemon.html: TRAINERS, PLAYER_PACKAGES, getCurrentPackage, BG_BASE.
 * ==========================================================================*/
(function () {
  'use strict'
  var W = window, E = W.GCEngine, C = W.GCCards
  var KEY = 'dunia-gymcard-v1'
  var S = { mode: 'adv', view: 0, packs: [null, null], save: null, st: null, tid: null, busy: false, root: null, onExit: null, tex: {}, fnl: null, uid: 0, tip: null }
  var WHY = {
    chooseFirst: 'Pilih dulu jagoan berikutnya.', swapOnce: 'Ganti jagoan cuma sekali tiap giliran.', noSwap: 'Jaring lawan: belum bisa ganti jagoan.',
    swapStar: 'Ganti jagoan butuh 1 bintang.', supportLimit: 'Sudah 2 kartu bantuan giliran ini. Ayo serang!',
    fullHP: 'HP jagoanmu masih penuh.', alreadyShield: 'Perisai masih terpasang.', alreadyBoosted: 'Semangat sudah dipakai giliran ini.',
    justSkipped: 'Lawan baru saja lewat giliran.', alreadyStunned: 'Lawan sudah pusing atau baru sembuh dari pusing.',
    alreadyDown: 'Jurus lawan sudah dilemahkan.', starFull: 'Bintangmu sudah penuh.', weatherOn: 'Cuacamu masih berlaku.',
    noMonInHand: 'Tidak ada kartu jagoan di tanganmu.', stunned: 'Jagoanmu pusing, belum bisa menyerang.',
    needStar: 'Bintangmu kurang untuk jurus ini.', notAMon: 'Ini bukan kartu jagoan.', notASupport: 'Ini bukan kartu bantuan.',
    noMon: 'Turunkan jagoan dulu.', noTarget: 'Belum ada sasaran untuk kartu ini.', noKO: 'Belum ada jagoan yang pingsan.', handFull: 'Tanganmu sudah penuh kartu.',
    paralyzed: 'Jagoanmu lumpuh giliran ini. Pakai kartu atau ketuk Selesai.', sealed: 'Jagoanmu disegel giliran ini. Pakai kartu atau ketuk Selesai.',
    asleep: 'Jagoanmu tertidur. Penawar atau Ayo Ganti bisa menolong.', held: 'Jagoanmu sedang tertahan.', evoMax: 'Jagoanmu sudah di bentuk terkuat.',
    lowLP: 'LP-mu tidak cukup untuk membayar kartu ini.', alreadyCond: 'Jagoan itu sudah kena kondisi yang sama jenisnya.', resists: 'Jagoan itu baru lepas dan masih kebal 1 giliran.',
    nothingToCure: 'Jagoanmu sehat, tidak perlu Penawar.', alreadyMirror: 'Cermin sudah terpasang.', noMonInDeck: 'Tidak ada jagoan di dek, atau tanganmu penuh.',
    guardFull: 'Kartu Jaga sudah ada. Satu saja yang boleh.', quickLimit: 'Kartu kilat cuma satu tiap giliran.', sunyi: 'Gelanggang Sunyi: kartu jaga tidak bisa dipasang.',
    arenaOn: 'Arena itu sudah terpasang.', hasTool: 'Jagoanmu sudah memakai alat.', notBehind: 'Kartu ini hanya bila LP-mu kalah 8 atau lebih.',
    ward: 'Jagoan itu memakai Gelang: kondisi tidak masuk.', guarded: 'Jagoanmu sedang bertahan giliran ini.',
    finUsed: 'Jurus Pamungkas sudah dipakai di duel ini.', finNotYet: 'Jurus Pamungkas muncul saat LP-mu tinggal sedikit dan lawan jauh unggul.'
  }
  // PRD-92 conditions: label (badge, banner) and whether the card turns sideways (it cannot attack)
  var COND = { para: { name: 'Lumpuh', big: 'LUMPUH!', side: 1 }, seal: { name: 'Disegel', big: 'DISEGEL!', side: 1 }, sleep: { name: 'Tidur', big: 'TERTIDUR!', side: 1 },
    guard: { name: 'Bertahan', big: 'BERTAHAN!', side: 1 }, poison: { name: 'Racun', big: 'KERACUNAN!' }, burn: { name: 'Terbakar', big: 'TERBAKAR!' }, wet: { name: 'Basah', big: 'BASAH KUYUP!' } }
  // the condition drawn ON the card while it lasts (CSS loops; still pictures under reduced motion)
  function condFx (cond, ail) {
    var h = ''
    if (cond === 'para') h += '<svg class="cf-arc" viewBox="0 0 100 140"><path d="M4 30l14 8-6 10 16 6M96 96l-14-6 6-12-16-4M30 136l8-14 10 6 6-14"/></svg>'
    if (cond === 'seal') h += '<svg class="cf-chain" viewBox="0 0 100 140"><path class="a" d="M-6 6 106 134"/><path class="b" d="M106 6-6 134"/><rect class="lock" x="38" y="58" width="24" height="22" rx="4"/><path class="shackle" d="M43 58v-7a7 7 0 0 1 14 0v7"/></svg>'
    if (cond === 'sleep') h += '<i class="cf-z z1">Z</i><i class="cf-z z2">Z</i><i class="cf-z z3">Z</i>'
    if (ail === 'poison') h += '<i class="cf-bub b1"></i><i class="cf-bub b2"></i><i class="cf-bub b3"></i><i class="cf-bub b4"></i>'
    if (ail === 'burn') h += '<i class="cf-ember e1"></i><i class="cf-ember e2"></i><i class="cf-ember e3"></i>'
    if (ail === 'wet') h += '<i class="cf-drop d1"></i><i class="cf-drop d2"></i><i class="cf-drop d3"></i>'
    return h
  }

  /* ── helpers ─────────────────────────────────────────────────────────── */
  function $ (sel, el) { return (el || S.root).querySelector(sel) }
  function esc (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';' }) }
  // PRD-105: gentle() = the calm level (DuniaMotion): every effect still plays, softened (see soften). reduced() (the old
  // 'skip it') is true only on a page without DuniaMotion, so no page that loads it ever loses an attack effect again
  function gentle () { try { return W.DuniaMotion ? W.DuniaMotion.gentle() : !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (e) { return false } }
  function reduced () { return !W.DuniaMotion && gentle() }
  function wait (ms) { return new Promise(function (r) { setTimeout(r, ms) }) }
  var EASE = 'cubic-bezier(.25, 1, .5, 1)', EASE5 = 'cubic-bezier(.22, 1, .36, 1)'
  // PRD-105 gentle: the same animation without the parts that upset a motion-sensitive child: a decorative turn is held
  // to 6 degrees, a zoom to .85-1.15, a brightness flash to 1.3. Positions (a card flying to its zone) are untouched.
  function soften (frames) {
    return frames.map(function (k) {
      var o = {}
      for (var p in k) {
        var v = k[p]
        if (typeof v === 'string' && (p === 'transform' || p === 'rotate' || p === 'scale' || p === 'filter')) {
          v = v.replace(/rotate\((-?[\d.]+)deg\)/g, function (m, n) { n = +n; return Math.abs(n) < 30 ? 'rotate(' + Math.max(-6, Math.min(6, n)) + 'deg)' : m })
            .replace(/scale\((-?[\d.]+)\)/g, function (m, n) { return 'scale(' + Math.max(0.85, Math.min(1.15, +n)) + ')' })
            .replace(/brightness\(([\d.]+)\)/g, function (m, n) { return 'brightness(' + Math.min(1.3, +n) + ')' })
          if (p === 'rotate' && /^-?[\d.]+deg$/.test(v) && Math.abs(parseFloat(v)) < 30) v = Math.max(-6, Math.min(6, parseFloat(v))) + 'deg'
          if (p === 'scale' && /^[\d.]+$/.test(v)) v = String(Math.max(0.85, Math.min(1.15, +v)))
        }
        o[p] = v
      }
      return o
    })
  }
  function anim (el, frames, ms, easing) {
    if (!el || !el.animate) return Promise.resolve()
    if (reduced()) { frames = [{ opacity: frames[0].opacity == null ? 1 : frames[0].opacity }, { opacity: frames[frames.length - 1].opacity == null ? 1 : frames[frames.length - 1].opacity }]; ms = Math.min(ms, 150) }
    else if (gentle()) frames = soften(frames)   // PRD-105 (before: opacity only in 150 ms, so every attack vanished)
    try { var a = el.animate(frames, { duration: ms, easing: easing || EASE, fill: 'none' }); return a.finished.catch(function () {}) } catch (e) { return Promise.resolve() }
  }
  function center (el) { var r = el.getBoundingClientRect(), R = S.root.getBoundingClientRect(); return { x: r.left - R.left + r.width / 2, y: r.top - R.top + r.height / 2, w: r.width, h: r.height } }
  // no cut text (owner 2026-12-12): shrink a label until it fits; still too long -> wrap to two lines and shrink again
  function fitText (root) {
    if (!root) return
    var els = root.querySelectorAll('.gk-n, .gk-an, .gk-foot > span:first-child, .gc-gym b, .gc-who')
    for (var i = 0; i < els.length; i++) {
      var el = els[i]
      el.style.fontSize = ''; el.classList.remove('gk-fitwrap')
      if (el.scrollWidth <= el.clientWidth + 1) continue
      var base = parseFloat(getComputedStyle(el).fontSize), f = base
      while (el.scrollWidth > el.clientWidth + 1 && f > base * 0.62) { f -= base * 0.04; el.style.fontSize = f + 'px' }
      if (el.scrollWidth > el.clientWidth + 1) {
        el.classList.add('gk-fitwrap'); f = base * 0.8; el.style.fontSize = f + 'px'
        while ((el.scrollWidth > el.clientWidth + 1) && f > base * 0.5) { f -= base * 0.04; el.style.fontSize = f + 'px' }
      }
    }
  }
  // Mega / Gigantamax forms have no local art: fall back to the base species' HD picture, never a Poke Ball
  // Mega / Gigantamax forms draw their own picture (assets/Pokemon/forms, owner 2026-12-13 "ada mega tapi gambar nggak berubah")
  var FORM_ART = null
  function formArt (slug) {
    if (!FORM_ART) { FORM_ART = {}; var F = W.GCForms || {}; Object.keys(F).forEach(function (k) { FORM_ART[F[k][0]] = 1 }) }
    return FORM_ART[slug] ? '../assets/Pokemon/forms/' + slug + '.webp' : ''
  }
  function sprite (slug) { var fa = formArt(slug); if (fa) return fa; try { return (typeof pokeSpriteAlt2 === 'function' && (pokeSpriteAlt2(slug) || pokeSpriteAlt2(String(slug).replace(/-(mega|gmax|primal)(-[xy])?$/, '')))) || (typeof pokeSpriteSVG === 'function' && pokeSpriteSVG(slug)) || '../assets/Pokemon/others/pokeball.svg' } catch (e) { return '' } }
  function trainers () { try { return TRAINERS } catch (e) { return [] } }
  function trainer (id) { return trainers().filter(function (t) { return t.id === id })[0] || null }
  function packs () { try { return PLAYER_PACKAGES } catch (e) { return [] } }
  function packById (id) { return id === 'mine' ? minePack() : (packs().filter(function (p) { return p.id === id })[0] || null) }
  function pack () {
    var chosen = S.save && S.save.pack && packById(S.save.pack); if (chosen) return chosen
    try { return typeof getCurrentPackage === 'function' ? getCurrentPackage() : PLAYER_PACKAGES[0] } catch (e) { return { team: [], tier: 'base' } }
  }
  // owner 2026-12-13: in Lawan Teman each player types a name and picks a trainer face. The owner later dropped the
  // girl faces ("nggak perlu ada pilihan avatar perempuan"), so the six boy trainers remain.
  var AVATARS = [
    { id: 'player', src: '../assets/Pokemon/trainer/player.webp' }, { id: 'ash', src: '../assets/Pokemon/trainer/ash.webp' },
    { id: 'brock', src: '../assets/Pokemon/trainer/brock.webp' }, { id: 'clemont', src: '../assets/Pokemon/trainer/clemont.webp' },
    { id: 'hop', src: '../assets/Pokemon/trainer/hop.webp' }, { id: 'goh', src: '../assets/Pokemon/trainer/goh.webp' }]
  var AV_DEF = ['player', 'ash']
  function avatar (id) { return AVATARS.filter(function (a) { return a.id === id })[0] || AVATARS[0] }
  // PRD-81c Turnamen 4 anak: the bracket is games/data/gc-cup.js (pure); the save keeps it and drops a broken one.
  // While a cup match is on, Lawan Teman reads that match's two players here, and the saved Lawan Teman names stay
  function cupNow () { var c = S.save && S.save.cup; return c && W.GCCup && W.GCCup.valid(c) ? c : null }
  function cupPlaying () { var c = cupNow(); return c && c.playing != null ? c : null }
  function pvpCfg () {
    var cp = cupPlaying()
    if (cp) { var pr = W.GCCup.pair(cp, cp.playing); return { names: [pr[0].name, pr[1].name], av: [pr[0].av, pr[1].av], cup: true } }
    var c = S.save.pvp
    if (!c || !Array.isArray(c.names) || !Array.isArray(c.av)) c = S.save.pvp = { names: ['Pemain 1', 'Pemain 2'], av: AV_DEF.slice() }
    // a face saved before the girl faces were removed falls back to that seat's default
    ;[0, 1].forEach(function (pi) { if (!AVATARS.some(function (a) { return a.id === c.av[pi] })) c.av[pi] = AV_DEF[pi] })
    return c
  }
  function cleanName (v, def) { v = String(v || '').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); return v || def }
  function readNames () {
    var c = pvpCfg()
    ;[0, 1].forEach(function (pi) { var el = S.root.querySelector('#gc-nm-' + pi); if (el) c.names[pi] = cleanName(el.value, 'Pemain ' + (pi + 1)) })
    if (c.names[0].toLowerCase() === c.names[1].toLowerCase()) c.names[1] = cleanName(c.names[1].slice(0, 10) + ' 2', 'Pemain 2')
  }
  // owner 2026-12-13 "avatarnya terpotong nggak bagus": the trainer sprites mix styles and sizes, so one zoom cut heads
  // off. Each trainer has its own head-and-shoulders square (games/data/gc-faces.js, tools/build-gc-faces.py); the
  // picture is placed so that square fills the circle. Pixel-art sprites keep crisp pixels. Any other picture (a lead
  // Pokemon standing in for a trainer) is shown whole.
  function faceFit (src) {
    var m = /\/trainer\/([a-z0-9-]+)\.webp/.exec(src || ''), f = m && W.GCFaces && W.GCFaces[m[1]]
    if (!f) return { cls: 'whole', css: '' }
    return { cls: 'crop' + (f[3] ? ' px' : ''),
      css: '--w:' + (10000 / f[2]).toFixed(1) + '%;--l:' + (-(f[0] - f[2] / 2) / f[2] * 100).toFixed(1) + '%;--t:' + (-f[1] / f[2] * 100).toFixed(1) + '%' }
  }
  // owner 2026-12-13: the card duel plays the gym battle track of Pertarungan Pokemon, quieter (25 %), and follows the
  // parent's Suara setting
  var BGM_SRC = '../assets/Pokemon/sound/18 Pok\u00e9mon Gym\uff08\uff11\uff19\uff19\uff17\uff0d\uff11\uff19\uff19\uff18\uff5c\uff2d\uff15\uff17\uff22\uff09 - Satoshi Sakai No Masta - SoundLoadMate.com.mp3', BGM_VOL = 0.25
  function soundOn () { try { return !(W.DuniaProfile && W.DuniaProfile.soundOn) || W.DuniaProfile.soundOn() } catch (e) { return true } }
  function bgm (on) {
    if (on && soundOn()) {
      if (!S.bgm) { S.bgm = new Audio(BGM_SRC); S.bgm.loop = true }
      S.bgm.volume = BGM_VOL
      try { var pl = S.bgm.play(); if (pl && pl.catch) pl.catch(function () {}) } catch (e) {}
    } else if (S.bgm) S.bgm.pause()
  }
  if (W.document) W.document.addEventListener('visibilitychange', function () { if (S.bgm) { if (W.document.hidden) S.bgm.pause(); else if (S.st && S.st.phase !== 'over' && S.root) bgm(true) } })
  function who (p) { return S.mode === 'adv' && p === 0 ? 'Kamu' : ((S.st && S.st.players[p]) || {}).name || '' }   // v66.27: effect callbacks can land after the duel closed (the prize screen sets S.st = null)
  var TIER = { base: 1, final: 2, mega: 3 }
  function groupOf (t) { return trainers().filter(function (x) { return x.group === t.group }) }
  function gymTier (t) { var i = groupOf(t).indexOf(t); return i < 3 ? 1 : (i < 6 ? 2 : 3) }
  function gymLevel (t) { var g = groupOf(t), i = g.indexOf(t); return (i === g.length - 1 || /rivals|rockets/.test(t.group)) ? 'juara' : (i < 3 ? 'pemula' : 'penantang') }
  function typeName (t) { return C.TYPE_ID[t] || t }

  /* ── PRD-99 opponent level ───────────────────────────────────────────── */
  var DIFFS = ['mudah', 'sedang', 'sulit'], DIFF_NAME = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' }
  var DIFF_TEXT = { mudah: 'Lawan bermain santai dan menjawab pelan.', sedang: 'Lawan memilih jurus dan kartu dengan lebih cermat.', sulit: 'Lawan berpikir dua langkah, menjawab cepat dan lebih teliti.' }
  function diffName (d) { return DIFF_NAME[d] || DIFF_NAME.sedang }

  /* ── save ────────────────────────────────────────────────────────────── */
  function load () {
    var s = null
    try { s = JSON.parse(W.avatarScopedGet ? W.avatarScopedGet(KEY, '') : localStorage.getItem(KEY)) } catch (e) { s = null }
    if (!s || typeof s !== 'object' || s.v !== 1) s = { v: 1, badges: {}, tut: 0, played: 0, battle: null }
    if (!s.badges || typeof s.badges !== 'object') s.badges = {}
    if (s.cup && !(W.GCCup && W.GCCup.valid(s.cup))) s.cup = null
    s.diff = DIFFS.indexOf(s.diff) >= 0 ? s.diff : 'sedang'   // PRD-99: the opponent level, remembered per child
    if (s.battle && !(s.battle.st && s.battle.st.lib === 'gc' && s.battle.st.players && (s.battle.mode === 'pvp' || trainer(s.battle.tid)) && s.battle.st.players[0].evo)) s.battle = null   // pre-fair-rules saves are dropped
    return s
  }
  function store () {
    S.save.battle = S.st && S.st.phase !== 'over' ? { tid: S.tid, st: S.st, mode: S.mode, diff: S.diff } : null
    var txt = JSON.stringify(S.save)
    try { if (W.avatarScopedSet) W.avatarScopedSet(KEY, txt); else localStorage.setItem(KEY, txt) } catch (e) {}
  }
  function unlocked (t) {
    var g = groupOf(t), i = g.indexOf(t)
    return i <= 0 || !!S.save.badges[g[i - 1].id] || !!S.save.badges[t.id]
  }

  /* ── procedural textures (FastNoiseLite) ─────────────────────────────── */
  function loadNoise () {
    if (S.fnl !== null) return Promise.resolve(S.fnl)
    S.fnl = false
    try {
      return import('./vendor/fastnoiselite/FastNoiseLite.js').then(function (m) { S.fnl = m.default; return S.fnl }).catch(function () { return false })
    } catch (e) { return Promise.resolve(false) }
  }
  function hexRgb (h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
  function texture (type) {
    if (S.tex[type] !== undefined) return S.tex[type]
    if (!S.fnl) return ''
    var N = 96, cv = document.createElement('canvas'); cv.width = cv.height = N
    var g = cv.getContext('2d'), img = g.createImageData(N, N), col = hexRgb(C.TYPE_COLOR[type] || '#8A8F6A')
    var seed = 0; for (var i = 0; i < type.length; i++) seed = (seed * 31 + type.charCodeAt(i)) | 0
    var n = new S.fnl(seed); n.SetNoiseType(S.fnl.NoiseType.OpenSimplex2); n.SetFractalType(S.fnl.FractalType.FBm); n.SetFractalOctaves(3); n.SetFrequency(0.045)
    var c = new S.fnl(seed ^ 0x5bd1); c.SetNoiseType(S.fnl.NoiseType.Cellular); c.SetFrequency(0.07)
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var v = (n.GetNoise(x, y) + 1) / 2, w = (c.GetNoise(x, y) + 1) / 2, k = 0.55 + 0.35 * v + 0.1 * w, o = (y * N + x) * 4
      img.data[o] = 255 - (255 - col[0]) * k * 0.42; img.data[o + 1] = 255 - (255 - col[1]) * k * 0.42; img.data[o + 2] = 255 - (255 - col[2]) * k * 0.42; img.data[o + 3] = 255
    }
    g.putImageData(img, 0, 0)
    try { S.tex[type] = 'url(' + cv.toDataURL('image/png') + ')' } catch (e) { S.tex[type] = '' }
    return S.tex[type]
  }

  /* ── cards ───────────────────────────────────────────────────────────── */
  function stars (n, max) { var o = ''; for (var i = 0; i < (max || n); i++) o += '<i class="gc-star' + (i < n ? ' on' : '') + '"></i>'; return o }
  function pips (n) { var o = ''; for (var i = 0; i < n; i++) o += '<i class="gk-pip"></i>'; return o }
  function strongText (type) {
    var out = C.TYPES.filter(function (d) { return typeof calcTypeMult === 'function' && calcTypeMult(type, d) >= 1.5 }).slice(0, 1).map(typeName)
    return out.length ? 'Kuat lawan ' + out[0] : 'Tipe ' + typeName(type)
  }
  // type glyphs (24x24, drawn here: no emoji, no icon font)
  var TYPE_SVG = {
    fire: 'M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 1 1 2 2 2 4 1-2 1-5 1-8z',
    water: 'M12 2C8 8 6 11 6 14a6 6 0 0 0 12 0c0-3-2-6-6-12z',
    grass: 'M4 20C4 9 10 4 20 4c0 10-6 16-16 16z',
    electric: 'M13 2 4 14h6l-1 8 9-12h-6z',
    ice: 'M11 2h2v7l5-4 1 2-5 4 5 4-1 2-5-4v7h-2v-7l-5 4-1-2 5-4-5-4 1-2 5 4z',
    fighting: 'M6 9a2 2 0 0 1 2-2h9a3 3 0 0 1 3 3v5a5 5 0 0 1-5 5H9a3 3 0 0 1-3-3z',
    poison: 'M12 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM6 17a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm12 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
    ground: 'M2 20 9 8l4 6 3-4 6 10z',
    flying: 'M3 14c4-1 7-5 9-10 1 5 4 9 9 10-5 2-11 3-18 0z',
    psychic: 'M12 5c5 0 9 7 9 7s-4 7-9 7-9-7-9-7 4-7 9-7zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    bug: 'M12 5a4 5 0 0 1 4 5v6a4 4 0 0 1-8 0v-6a4 5 0 0 1 4-5z',
    rock: 'M4 16 7 7l7-3 6 6-2 9H8z',
    ghost: 'M12 3a7 7 0 0 1 7 7v11l-2.5-2-2.5 2-2-2-2 2-2.5-2L5 21V10a7 7 0 0 1 7-7z',
    dragon: 'M3 18 8 4l3 7 3-5 2 6 5-2-4 8z',
    dark: 'M15 3a9 9 0 1 0 6 15A8 8 0 0 1 15 3z',
    steel: 'M12 2 21 7v10l-9 5-9-5V7zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    fairy: 'M12 2c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8z',
    normal: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z'
  }
  function typeIcon (t) { return '<span class="gk-type" data-t="' + t + '" aria-hidden="true" style="background:' + (C.TYPE_COLOR[t] || '#8A8F6A') + '"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="' + (TYPE_SVG[t] || TYPE_SVG.normal) + '"/></svg></span>' }
  // strong-vs and weak-to as type symbols (owner: symbols, not words)
  function symbols (type) {
    var mult = typeof calcTypeMult === 'function' ? calcTypeMult : function () { return 1 }
    var good = C.TYPES.filter(function (d) { return mult(type, d) >= 1.5 }).slice(0, 2)
    var bad = C.TYPES.filter(function (a) { return mult(a, type) >= 1.5 }).slice(0, 2)
    var lab = (good.length ? 'Kuat lawan ' + good.map(typeName).join(', ') : '') + (bad.length ? '. Lemah lawan ' + bad.map(typeName).join(', ') : '')
    return '<span class="gk-sym" role="img" aria-label="' + esc(lab) + '">' +
      (good.length ? '<span class="gk-sym gk-good">' + good.map(typeIcon).join('') + '<b>+</b></span>' : '') +
      (bad.length ? '<span class="gk-sym gk-bad">' + bad.map(typeIcon).join('') + '<b>&minus;</b></span>' : '') + '</span>'
  }
  // one pip per growth stage (a real evolution, or more power for a species at the end of its chain)
  function evoPips (n, live, max) {
    if (!max) return ''
    if (!live) return '<span class="gk-evo" aria-hidden="true">' + new Array(max + 1).join('<i></i>') + '</span>'
    var r = live.rights || 0, need = E.RULES.EVO_RIGHTS, o = ''
    for (var i = 0; i < max; i++) o += '<i class="' + (i < n ? 'on' : (i === n ? 'part' : '')) + '" style="--k:' + (i === n ? ((r - n * need) / need) : 0) + '"></i>'
    return '<span class="gk-evo" role="img" aria-label="Evolusi ' + n + ' dari ' + max + '">' + o + '</span>'
  }
  function rarity (n) { var o = ''; for (var i = 0; i < n; i++) o += '<i></i>'; return '<span class="gk-r" aria-label="' + n + ' bintang">' + o + '</span>' }
  // owner 2026-12-16: English attack name at the row's size, the Indonesian one under it at 45 %; one line when they
  // are the same word or the card comes from a duel saved before v66.0j (no en)
  function atkName (a) {
    var en = a.en && String(a.en).trim()
    if (!en || en.toLowerCase() === String(a.name).toLowerCase()) return esc(a.name)
    return '<span class="gk-en">' + esc(en) + '</span><small class="gk-id">' + esc(a.name) + '</small>'
  }
  function monCard (d, live, o) {
    o = o || {}
    var tex = texture(d.type), hp = live ? live.hp : d.hp, max = live ? live.maxHp : d.hp
    var f = (live && live.form) || { slug: d.slug, name: d.name, look: 'base' }, evo = (live && live.evo) || 0
    var emax = E.RULES.EVO_MAX
    d = Object.assign({}, d, { name: f.name, slug: f.slug })
    // PRD-87b 5.12: the frame metal follows the evolution stage reached in this duel (0 for a card in the hand)
    return '<div class="gk gk-mon gk-idle gk-s' + Math.min(2, evo) + ' gk-look-' + f.look + '"' + (o.attacks ? ' data-act="atk" role="button" tabindex="0"' : '') + ' style="--t:' + (C.TYPE_COLOR[d.type] || '#8A8F6A') + (tex ? ';--gk-tex:' + tex : '') + '"' + (o.inst ? ' data-inst="' + o.inst + '"' : '') + ' aria-label="' + esc(d.name + ', tipe ' + typeName(d.type) + ', HP ' + hp) + '">' +
      '<div class="gk-head">' + typeIcon(d.type) + '<span class="gk-n">' + esc(d.name) + '</span><span class="gk-hp' + (hp <= max / 3 ? ' low' : '') + '"><small>HP</small><b>' + hp + '</b></span></div>' +
      '<div class="gk-win"><div class="gk-l0"></div><div class="gk-shadow"></div><img alt="" draggable="false" src="' + esc(sprite(d.slug)) + '"></div>' +
      '<div class="gk-atks">' + d.attacks.map(function (a, i) {
        return '<div class="gk-atk" data-i="' + i + '">' +
          '<span class="gk-cost">' + pips(a.cost) + '</span><span class="gk-an">' + atkName(a) + '</span><b class="gk-d">' + (a.dmg + evo * E.RULES.EVO_DMG) + '</b></div>'
      }).join('') + '</div>' +
      '<div class="gk-foot">' + symbols(d.type) + evoPips(evo, live, emax) + '</div><div class="gk-holo"></div><div class="gk-light"></div><div class="gk-spec"></div></div>'
  }
  var SUP_COLOR = { revive: '#C0392B', draw: '#1F7A8C', heal: '#2EAA4E', shield: '#2B66B8', boost: '#E8601C', skip: '#3F68A8', stun: '#C99A00', down: '#6B5B4B', swapIn: '#1F9AA0', star: '#E09A00', weather: '#2F86D8', typeQuiz: '#D2478F',
    stone: '#B8641C', seal: '#8A6A12', sleep: '#3A7CA5', poison: '#5E7A22', cure: '#2E9A8C', mirror: '#4F8296', pull: '#A8452A', call: '#B86E1E' }
  var SUP_RIB = { revive: 'BANGKIT', draw: 'AMBIL KARTU', heal: 'PULIH', shield: 'BERTAHAN', boost: 'POWER-UP', skip: 'LAWAN LEWAT', stun: 'LAWAN DIAM', down: 'LAWAN LEMAH', swapIn: 'GANTI JAGOAN', star: 'TENAGA', weather: 'CUACA', typeQuiz: 'TEBAK',
    stone: 'EVOLUSI', seal: 'SEGEL', sleep: 'TIDUR', poison: 'RACUN', cure: 'PENAWAR', mirror: 'PANTUL', pull: 'TARIK', call: 'PANGGIL' }
  // support pictures (64x64 SVG, drawn here)
  var SUP_SVG = {
    revive: '<path d="M32 58C14 46 6 34 6 22a13 13 0 0 1 26-4 13 13 0 0 1 26 4c0 12-8 24-26 36z" fill="#E74C3C" stroke="#7B1E14" stroke-width="3"/><path d="M32 18v24M20 30h24" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    draw: '<rect x="8" y="14" width="30" height="40" rx="5" fill="#9FD6DE" stroke="#0E3F49" stroke-width="3" transform="rotate(-10 23 34)"/><rect x="24" y="10" width="30" height="40" rx="5" fill="#1F7A8C" stroke="#0E3F49" stroke-width="3"/><path d="M39 20v20M29 30h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    heal: '<path d="M26 6h12v8l6 6v34a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V20l6-6z" fill="#E8F7EE" stroke="#1F7A3A" stroke-width="3"/><path d="M22 34h20v18a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3z" fill="#2EAA4E"/><path d="M29 38h6v4h4v6h-4v4h-6v-4h-4v-6h4z" fill="#fff"/><rect x="24" y="2" width="16" height="7" rx="2" fill="#8A5A2B"/>',
    shield: '<path d="M32 4 54 12v16c0 15-9 26-22 32C19 54 10 43 10 28V12z" fill="#2B66B8" stroke="#123E7A" stroke-width="3"/><path d="M32 12 46 17v11c0 10-6 18-14 22z" fill="#7FB6F2"/>',
    boost: '<path d="M32 4c4 10 14 14 14 28a14 14 0 0 1-28 0c0-8 5-11 5-18 3 3 5 6 5 10 3-6 4-12 4-20z" fill="#FF8A2A" stroke="#B4430E" stroke-width="3"/><path d="M32 30c2 5 7 7 7 13a7 7 0 0 1-14 0c0-4 3-6 3-9 1 1 2 3 2 5 1-3 2-6 2-9z" fill="#FFE27A"/>',
    skip: '<path d="M38 8a22 22 0 1 0 18 34A20 20 0 0 1 38 8z" fill="#5B6FD0" stroke="#2E3C8A" stroke-width="3"/><path d="M44 14h10l-10 10h10M48 30h6l-6 6h6" fill="none" stroke="#2E3C8A" stroke-width="3" stroke-linejoin="round"/>',
    stun: '<circle cx="32" cy="34" r="14" fill="none" stroke="#C99A00" stroke-width="5" stroke-dasharray="60 30"/><path d="M14 8l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1zM50 6l2 5 5 1-4 4 1 5-4-2-5 2 1-5-4-4 5-1zM50 44l2 5 5 1-4 4 1 5-4-2-5 2 1-5-4-4 5-1z" fill="#FFC53D" stroke="#9A6A00" stroke-width="1.5"/>',
    down: '<path d="M24 6h16v28h12L32 58 12 34h12z" fill="#6B5B4B" stroke="#2E261E" stroke-width="3" stroke-linejoin="round"/>',
    swapIn: '<path d="M14 26a18 18 0 0 1 32-8l4-6v16H34l6-5a12 12 0 0 0-20 3zM50 38a18 18 0 0 1-32 8l-4 6V36h16l-6 5a12 12 0 0 0 20-3z" fill="#1F9AA0" stroke="#0E5A5E" stroke-width="2.5" stroke-linejoin="round"/>',
    star: '<path d="M32 4l8 17 18 2-13 13 4 18-17-9-17 9 4-18L6 23l18-2z" fill="#FFC53D" stroke="#9A6A00" stroke-width="3" stroke-linejoin="round"/>',
    weather: '<circle cx="22" cy="22" r="11" fill="#FFC53D" stroke="#B47B00" stroke-width="3"/><path d="M20 52a10 10 0 0 1 2-20 14 14 0 0 1 26 4 8 8 0 0 1 0 16z" fill="#fff" stroke="#2F86D8" stroke-width="3"/>',
    typeQuiz: '<circle cx="32" cy="32" r="26" fill="#D2478F" stroke="#8A1F57" stroke-width="3"/><path d="M24 25a8 8 0 1 1 12 7c-3 2-4 3-4 7" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="48" r="3.5" fill="#fff"/>',
    stone: '<path d="M32 4 52 22 44 56H20L12 22z" fill="#F2A33A" stroke="#7A3A0A" stroke-width="3" stroke-linejoin="round"/><path d="M32 4 38 22 32 56 26 22z" fill="#FFD27A"/><path d="M12 22h40" stroke="#7A3A0A" stroke-width="2.5"/><path d="M42 10l3-6 2 6 6 2-6 2-2 6-3-6-6-2z" fill="#FFF3C4"/>',
    seal: '<g fill="none" stroke="#7A5A08" stroke-width="3"><rect x="6" y="14" width="18" height="11" rx="5.5" fill="#E8B84A" transform="rotate(35 15 19)"/><rect x="21" y="26" width="18" height="11" rx="5.5" fill="#F5D27A" transform="rotate(35 30 31)"/><rect x="36" y="38" width="18" height="11" rx="5.5" fill="#E8B84A" transform="rotate(35 45 43)"/></g><rect x="22" y="40" width="20" height="16" rx="3" fill="#C99A00" stroke="#5A4000" stroke-width="3"/><path d="M26 40v-6a6 6 0 0 1 12 0v6" fill="none" stroke="#5A4000" stroke-width="3"/>',
    sleep: '<path d="M40 8a22 22 0 1 0 16 36A20 20 0 0 1 40 8z" fill="#7FB0D8" stroke="#1F4E6E" stroke-width="3"/><path d="M38 14h12L38 26h12M44 32h8l-8 8h8" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>',
    poison: '<path d="M24 6h16v8c10 4 14 12 14 22a22 22 0 0 1-44 0c0-10 4-18 14-22z" fill="#8FB03A" stroke="#3E5A14" stroke-width="3"/><circle cx="26" cy="36" r="5" fill="#3E5A14"/><circle cx="40" cy="42" r="4" fill="#3E5A14"/><circle cx="34" cy="28" r="3" fill="#D8E8A8"/><rect x="22" y="2" width="20" height="7" rx="2" fill="#5A4022"/>',
    cure: '<rect x="20" y="4" width="24" height="10" rx="3" fill="#E8F7F2" stroke="#1E6A60" stroke-width="3"/><path d="M18 14h28v40a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z" fill="#7FD6C8" stroke="#1E6A60" stroke-width="3"/><path d="M28 30h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="#fff"/>',
    mirror: '<ellipse cx="32" cy="26" rx="18" ry="22" fill="#CFE6EE" stroke="#2E5A6A" stroke-width="4"/><path d="M22 20l8-8M24 30l14-14" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="28" y="46" width="8" height="16" rx="3" fill="#8A5A2B" stroke="#4A2E12" stroke-width="2.5"/>',
    pull: '<path d="M8 8h48M8 8v48M20 8v48M32 8v48M44 8v48M8 20h48M8 32h48M8 44h48" stroke="#E8C8A0" stroke-width="2.5"/><rect x="6" y="6" width="52" height="52" rx="6" fill="none" stroke="#7A2A14" stroke-width="3"/><path d="M48 50 30 32m0 0v10m0-10h10" stroke="#A8452A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    call: '<rect x="6" y="12" width="28" height="40" rx="5" fill="#F2B866" stroke="#6A3A0E" stroke-width="3"/><circle cx="20" cy="28" r="7" fill="#fff" stroke="#6A3A0E" stroke-width="2.5"/><path d="M42 20h14M49 13v14" stroke="#B86E1E" stroke-width="5" stroke-linecap="round"/><path d="M38 42c4-6 12-6 16 0" stroke="#6A3A0E" stroke-width="3" fill="none" stroke-linecap="round"/>'
  }
  // PRD-100: the pictures, colours and ribbons of the 13 Kartu Taktik baru live in data/gc-art.js (window.GCArt)
  ;(function () {
    var A = W.GCArt; if (!A) return
    Object.keys(A.svg).forEach(function (k) { SUP_SVG[k] = A.svg[k]; SUP_COLOR[k] = A.color[k]; SUP_RIB[k] = A.ribbon[k] })
    var X = W.GCTableFX; if (X && X.KIND) Object.keys(A.fx).forEach(function (k) { X.KIND[k] = A.fx[k] })
  })()
  function kindWord (d) { return d && d.kind && W.GCArt && W.GCArt.KIND_WORD ? W.GCArt.KIND_WORD[d.kind] || '' : '' }
  function supCard (d, o) {
    o = o || {}
    return '<div class="gk gk-sup gk-idle" style="--t:' + (SUP_COLOR[d.effect] || '#777') + '"' + (o.inst ? ' data-inst="' + o.inst + '"' : '') + ' aria-label="' + esc(d.name + '. ' + d.text) + '">' +
      '<div class="gk-head"><span class="gk-n">' + esc(d.name) + '</span></div>' +
      '<div class="gk-win"><span class="gk-ic" aria-hidden="true"><svg viewBox="0 0 64 64">' + (SUP_SVG[d.effect] || '') + '</svg></span>' + (kindWord(d) ? '<span class="gk-kind">' + kindWord(d) + '</span>' : '') + '</div>' +
      '<span class="gk-rib">' + (SUP_RIB[d.effect] || '') + '</span><div class="gk-text">' + esc(d.text) + '</div><div class="gk-light"></div><div class="gk-spec"></div></div>'
  }
  // ── PRD-81 v66.0j trading-card table: deck socket + Buangan (trash) pile per player ─────────────────────────────
  // S.th[p] = cards the engine already moved into (+) or out of (-) the trash whose flight has not played yet
  function trashShown (st, pi) { var P = st.players[pi]; return Math.max(0, Math.min(P.discard.length, P.discard.length - ((S.th && S.th[pi]) || 0))) }
  function miniFace (inst) {
    var d = E.def(S.st, inst); if (!d) return ''
    if (d.cat === 'mon') return '<img alt="" src="' + esc(thumb(d.slug)) + '">'
    return '<span class="gc-trash-ic" style="--t:' + SUP_COLOR[d.effect] + '"><svg viewBox="0 0 64 64" aria-hidden="true">' + (SUP_SVG[d.effect] || '') + '</svg></span>'
  }
  function pilesRender (st) {
    Array.prototype.forEach.call(S.root.querySelectorAll('.gc-piles'), function (pl) {
      var pi = +pl.getAttribute('data-p'), P = st.players[pi]; if (!P) return
      var dk = pl.querySelector('.gc-deck'), n = P.deck.length, t = pl.querySelector('.gc-trash'), m = trashShown(st, pi)
      if (dk) { dk.querySelector('b').textContent = n; dk.classList.toggle('empty', !n) }
      if (!t) return
      t.querySelector('b').textContent = m; t.classList.toggle('empty', !m)
      var topInst = m ? P.discard[m - 1] : null, slot = t.querySelector('.gc-trash-top')
      if (slot.getAttribute('data-inst') !== String(topInst)) { slot.setAttribute('data-inst', String(topInst)); slot.innerHTML = topInst ? miniFace(topInst) : '' }
      t.setAttribute('aria-label', 'Buangan ' + P.name + ': ' + m + ' kartu. Dek ' + n + ' kartu.')
    })
  }
  function pileEl (pi, cls) { return S.root && S.root.querySelector('.gc-piles[data-p="' + pi + '"] ' + cls) }
  function handEl (pi) { return (S.root && S.root.querySelector('.gc-hand[data-p="' + pi + '"]')) || pileEl(pi, '.gc-deck') }
  // the trash viewer: every card in a player's Buangan, newest first, with the rule in one line
  function showTrash (pi) {
    var P = S.st && S.st.players[pi]; if (!P) return
    var list = P.discard.slice().reverse()
    var ov = overlay('<div class="gc-peek gc-trashview" role="dialog" aria-label="Buangan ' + esc(P.name) + '"><h3>Buangan ' + esc(P.name) + ' <small>' + list.length + ' kartu</small></h3>' +
      '<p class="gc-muted">Kartu bantuan kembali ke dek saat dek habis. Jagoan yang pingsan bisa kembali dengan kartu Bangkit.</p>' +
      (list.length ? '<div class="gc-trashgrid">' + list.map(function (x) { return cardHTML(x, {}) }).join('') + '</div>' : '<p class="gc-trash-none">Belum ada kartu di buangan.</p>') +
      '<button type="button" class="gc-btn" data-act="close">Tutup</button></div>')
    fitText(ov)
  }
  function trashDelta (events) {
    var d = { 0: 0, 1: 0 }
    events.forEach(function (e) {
      if (e.t === 'support') { if (!(e.kind === 'guard' || e.kind === 'arena' || e.kind === 'tool')) d[e.p]++ }   // PRD-100: a guard, an arena and a tool stay on the table
      if (e.t === 'guardFire' || e.t === 'guardEnd' || e.t === 'arenaEnd' || e.t === 'toolLost' || (e.t === 'cancel' && e.moved)) d[e.p]++
      if (e.t === 'ko') d[e.p]++
      if (e.t === 'revive') d[e.p]--
      if (e.t === 'reshuffle') d[e.p] -= e.n
    })
    return d
  }
  function trashLand (pi, k) { if (S.th) S.th[pi] = (S.th[pi] || 0) - k; if (S.st) pilesRender(S.st) }
  var FXK = function () { return W.GCTableFX }
  function cardHTML (inst, o) {
    var d = E.def(S.st, inst)
    return d.cat === 'mon' ? monCard(d, null, Object.assign({ inst: inst }, o)) : supCard(d, Object.assign({ inst: inst }, o))
  }

  /* ── screens ─────────────────────────────────────────────────────────── */
  function mount () {
    if (S.root) S.root.remove()
    S.root = document.createElement('div'); S.root.id = 'gc-root'
    document.body.appendChild(S.root)
    S.root.addEventListener('click', onClick)
    S.root.addEventListener('keydown', onKey)
    S.root.addEventListener('pointermove', onMove)
    S.root.addEventListener('pointerleave', function () { onMove({ target: S.root }) })
  }
  function exit () {
    bgm(false)
    if (S.root) { S.root.remove(); S.root = null }
    S.st = null
    if (S.onExit) S.onExit()
  }
  // first screen: pick a team (batch), then the mode. Lawan Teman: player 2 picks a team too (one device, take turns)
  // owner 2026-12-12: a team is a deck box, not a text tile: type-coloured frame, 3 Pokemon fanned in a lit window,
  // a name plate; no list of Pokemon names
  function packTile (p, sel) {
    var type = C.mainType(p.team), three = p.team.slice(0, 3)
    return '<button type="button" class="gc-pack' + (sel ? ' on' : '') + '" data-act="pack" data-pid="' + esc(p.id) + '" aria-pressed="' + !!sel + '" style="--t:' + (C.TYPE_COLOR[type] || '#8A8F6A') + '"' +
      ' aria-label="' + esc(p.label) + '">' +
      '<span class="gc-pack-art" aria-hidden="true">' + [three[1], three[0], three[2]].map(function (m, i) {
        return m ? '<img class="p' + i + '" alt="" loading="lazy" src="' + esc(sprite(m.slug)) + '">' : ''
      }).join('') + typeIcon(type) +
      '<span class="gc-pack-n">' + p.team.length + '</span></span>' +
      '<b>' + esc(p.label) + '</b>' +
      (sel ? '<span class="gc-pack-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L21.1 7.4 19.7 6z"/></svg></span>' : '') + '</button>'
  }

  /* ── PRD-81b: Buku Kartu (album), Paket Kartu (prize), Tim Buatanku (own team) ─────────────────────────────
     Every jagoan has the same numbers (gc-cards.js mon(): hp MON_HP, the same two attacks), so owning more cards or
     building a team from them changes no number: the album is a collection, never a power ladder (PRD-81 bagian 9). */
  var CAT = null
  function catalog () {
    if (CAT) return CAT
    // every species of the game's database (data/gc-dex.js, from POKEMON_DB) in Pokedex order; a team member's own
    // moves name its attacks; a team member missing from the database (a form) comes after
    var seen = {}, list = [], moves = {}
    var add = function (m) { if (m && m.slug && !seen[m.slug]) { seen[m.slug] = 1; list.push({ slug: m.slug, name: m.name || m.slug, type: m.type, moves: m.moves, no: m.no || 0, gen: m.gen || 0, rare: !!m.rare }) } }
    var team = function (m) { if (m && m.slug && m.moves && !moves[m.slug]) moves[m.slug] = m.moves }
    packs().forEach(function (p) { (p.team || []).forEach(team) })
    trainers().forEach(function (t) { (t.team || []).forEach(team) })
    // r = [id, slug, name, type, gen, tier]; tier 4 = legendary: gold foil, look only
    ;(W.GCDex || []).forEach(function (r) { add({ no: r[0], slug: r[1], name: r[2], type: r[3], gen: r[4], rare: r[5] === 4, moves: moves[r[1]] }) })
    packs().forEach(function (p) { (p.team || []).forEach(add) })
    trainers().forEach(function (t) { (t.team || []).forEach(add) })
    CAT = { list: list, by: {} }
    list.forEach(function (m) { CAT.by[m.slug] = m })
    return CAT
  }
  function owned () { return S.save.album || (S.save.album = {}) }
  function ownCount () { var a = owned(); return catalog().list.filter(function (m) { return a[m.slug] }).length }
  // a child starts with the cards of the team in use and of every gym already beaten (badges earned before 81b count)
  function albumSeed () {
    var a = owned(); if (Object.keys(a).length) return
    var give = function (m) { if (m && m.slug && catalog().by[m.slug]) a[m.slug] = a[m.slug] || 1 }
    ;(pack().team || []).forEach(give)
    Object.keys(S.save.badges).forEach(function (id) { var t = trainer(id); if (t) (t.team || []).forEach(give) })
    store()
  }
  function minePack () {
    var mine = (S.save && S.save.mine) || [], cat = catalog()
    var team = mine.map(function (sl) { return cat.by[sl] }).filter(Boolean)
    return team.length ? { id: 'mine', label: 'Tim Buatanku', tier: 'base', team: team } : null
  }
  // the prize for a won gym: owner 2026-12-20 "kalau menang jangan hanya dapat 3 kartu, buat aja dapat 6 kartu" =
  // 3 cards from that gym's team (the ones the child does not have yet first) and 3 wild cards from the whole database
  // (ones not owned yet while any are left), so every species of the album can be collected
  var REWARD_TEAM = 3, REWARD_WILD = 3
  function reward (tid, wildSlug) {
    var t = trainer(tid); if (!t) return null
    var R = rewardFrom(t.team, wildSlug, true); if (R) R.tid = t.id
    return R
  }
  // owner 2026-12-19 "Buku kartu juga bisa dapat baru walau main pvp": a Lawan Teman duel (and a cup match) opens a pack
  // too: 2 cards from the two teams that played, the not-yet-owned ones first, and 1 wild card
  function rewardPvp (st, w) {
    var team = [].concat(packTeam(0), packTeam(1))
    var R = rewardFrom(team); if (!R) return null
    R.from = w === null ? 'Hadiah duel seri' : 'Hadiah untuk ' + st.players[w].name
    R.type = C.mainType(team)
    return R
  }
  function packTeam (pi) { var p = pi ? (packById(S.packs[1]) || pack()) : pack(); return (p && p.team) || [] }
  // big = a won gym (3 team + 3 wild); Lawan Teman and a cup match keep the pack of 3 (2 team + 1 wild)
  function rewardFrom (team, wildSlug, big) {
    var nt = big ? REWARD_TEAM : 2, nw = big ? REWARD_WILD : 1
    var a = owned(), seen = {}, pool = []
    ;(team || []).forEach(function (m) { if (m && m.slug && !seen[m.slug] && catalog().by[m.slug]) { seen[m.slug] = 1; pool.push(m) } })
    if (!pool.length) return null
    var shuffle = function (l) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x } return l }
    var pick = shuffle(pool.filter(function (m) { return !a[m.slug] })).concat(shuffle(pool.filter(function (m) { return a[m.slug] })))
    while (pick.length < nt) pick = pick.concat(shuffle(pool.slice()))
    pick = pick.slice(0, nt)
    var taken = {}; pick.forEach(function (m) { taken[m.slug] = 1 })
    var all = catalog().list, fresh = all.filter(function (m) { return !a[m.slug] && !taken[m.slug] })
    // the wild part: different species, not owned yet while any are left, then the owned ones
    var wl = shuffle(fresh.slice()).concat(shuffle(all.filter(function (m) { return a[m.slug] && !taken[m.slug] })))
    if (!wl.length) wl = shuffle(all.slice())
    var wild = [], got = {}, add = function (m) { if (m && !got[m.slug]) { got[m.slug] = 1; wild.push(m) } }
    add(wildSlug && catalog().by[wildSlug])
    for (var wi = 0; wild.length < nw && wi < wl.length; wi++) add(wl[wi])
    pick = pick.concat(wild.slice(0, nw))
    var cards = pick.map(function (m, i) { var isNew = !a[m.slug]; a[m.slug] = (a[m.slug] || 0) + 1; return { slug: m.slug, isNew: isNew, wild: i >= nt, rare: !!(catalog().by[m.slug] || {}).rare } })
    store()
    return { cards: cards, sealed: true }
  }
  // a rare (legendary) card wears gold foil and twinkles; its numbers are the numbers of every card (C.mon)
  function bigCard (slug) {
    var m = catalog().by[slug]; if (!m) return ''
    var h = monCard(C.mon(m, 1, 0), null, {})
    if (!m.rare) return h
    var tw = ''; for (var i = 0; i < 5; i++) tw += '<i class="tw' + i + '"></i>'
    return h.replace('class="gk gk-mon', 'class="gk gk-mon gk-rare').replace(/<\/div>$/, '<span class="gk-foil" aria-hidden="true">' + tw + '</span></div>')
  }
  function rareTag () { return '<span class="gc-rare-tag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 6.4L21 9l-5 4.4L17.6 21 12 17.3 6.4 21 8 13.4 3 9l6.4-.6z"/></svg>LANGKA</span>' }
  function cardBack () {
    return '<span class="gc-pk-back" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" stroke-width="6"/>' +
      '<path d="M16 50h22M62 50h22" stroke="currentColor" stroke-width="6"/><circle cx="50" cy="50" r="11" fill="none" stroke="currentColor" stroke-width="6"/></svg></span>'
  }
  function showPack () {
    S.st = null; bgm(false)
    var R = S.prize; if (!R) return showStart('mode')
    var t = R.tid ? trainer(R.tid) : null, head = '<div class="gc-screen" data-scr="pack"><div class="gc-bar"><h2>Paket Kartu</h2>' +
      '<span class="gc-muted" style="margin-left:auto">' + esc(t ? 'Hadiah dari ' + t.name : (R.from || 'Hadiah duel')) + '</span></div>'
    if (R.sealed) {
      // the sealed booster: foil in the gym's type colour, crimped ends, the gym's badge; a tap tears the top strip off
      var type = t ? C.mainType(t.team) : (R.type || 'normal'), badge = ''
      try { if (t && W.hasBadgeImg && W.hasBadgeImg(t.id)) badge = '<img class="gc-seal-badge" alt="" src="' + esc(W.badgeImgUrl(t.id)) + '">' } catch (e) {}
      if (!badge) badge = '<span class="gc-seal-badge">' + typeIcon(type) + '</span>'
      S.root.innerHTML = head + '<div class="gc-pk-row"><button type="button" class="gc-seal" data-act="pk-tear" style="--t:' + (C.TYPE_COLOR[type] || '#8A8F6A') + '" aria-label="Paket kartu tersegel, ketuk untuk menyobek">' +
        '<span class="gc-seal-top" aria-hidden="true"></span><span class="gc-seal-body" aria-hidden="true">' + badge + '<b>PAKET KARTU</b><small>' + R.cards.length + ' kartu</small></span>' +
        '<span class="gc-seal-foot" aria-hidden="true"></span></button></div>' +
        '<div class="gc-dock"><button type="button" class="gc-btn" data-act="pk-tear">Sobek paket</button></div></div>'
      fitText(S.root); return
    }
    S.root.innerHTML = head +
      '<div class="gc-pk-row' + (R.fresh ? ' rise' : '') + (R.cards.length > 3 ? ' six' : '') + '">' + R.cards.map(function (c, i) {
        var m = catalog().by[c.slug]
        return '<button type="button" class="gc-pk-card' + (c.open ? ' open' : '') + (c.isNew ? ' new' : '') + (c.rare ? ' rare' : '') + '" data-act="pk-flip" data-i="' + i + '" aria-pressed="' + !!c.open + '" aria-label="' + (c.open ? esc(m.name) + (c.isNew ? ', kartu baru' : '') : 'Kartu ' + (i + 1) + ', ketuk untuk membuka') + '">' +
          (c.rare ? '<span class="gc-pk-rays" aria-hidden="true"></span>' : '') +
          '<span class="gc-pk-in">' + cardBack() + '<span class="gc-pk-face">' + bigCard(c.slug) + (c.isNew ? '<span class="gc-pk-new">BARU</span>' : '') + (c.rare ? rareTag() : '') + '</span></span></button>'
      }).join('') + '</div>' +
      '<div class="gc-dock">' + (R.cards.every(function (c) { return c.open })
        ? '<button type="button" class="gc-btn ghost" data-act="pk-done">Selesai</button><button type="button" class="gc-btn" data-act="album">Buku Kartu</button>'
        : '<button type="button" class="gc-btn" data-act="pk-all">Buka semua</button>') + '</div></div>'
    R.fresh = false
    fitText(S.root)
  }
  function tear () {
    var R = S.prize; if (!R || !R.sealed) return
    R.sealed = false; R.fresh = true
    var seal = S.root.querySelector('.gc-seal')
    try { if (W.SFXEngine && soundOn()) W.SFXEngine.click() } catch (e) {}
    if (!seal || reduced()) return showPack()
    var r = seal.getBoundingClientRect()
    sparks(r.left + r.width / 2, r.top + r.height * .12, '#F5D27A', 14, true)
    anim(seal.querySelector('.gc-seal-top'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(46px,-70px) rotate(14deg)', opacity: 0 }], 380, EASE5)
    anim(seal, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.05)', opacity: 1, offset: .35 }, { transform: 'translateY(60px) scale(.9)', opacity: 0 }], 520, EASE5).then(function () {
      if (S.prize === R && S.root.querySelector('[data-scr="pack"]')) showPack()
    })
  }
  function flip (i) {
    var R = S.prize; if (!R || !R.cards[i] || R.cards[i].open) return
    R.cards[i].open = true
    var el = S.root.querySelector('.gc-pk-card[data-i="' + i + '"]')
    if (el) { el.classList.add('open'); el.setAttribute('aria-pressed', 'true'); var m = catalog().by[R.cards[i].slug]; el.setAttribute('aria-label', m.name + (R.cards[i].isNew ? ', kartu baru' : '')) }
    try { if (W.SFXEngine && soundOn()) W.SFXEngine[R.cards[i].rare ? 'levelup' : (R.cards[i].isNew ? 'star' : 'coin')]() } catch (e) {}
    if (el && R.cards[i].rare) { var rr = el.getBoundingClientRect(); setTimeout(function () { sparks(rr.left + rr.width / 2, rr.top + rr.height / 2, '#F5D27A', 22, true) }, 320) }
    if (R.cards.every(function (c) { return c.open })) setTimeout(function () { if (S.prize === R && S.root.querySelector('[data-scr="pack"]')) showPack() }, reduced() ? 0 : 520)
  }
  // SPRITE_THUMB is a top-level const of gym-pokemon.html (global lexical scope, not a window property): small webp
  function thumb (slug) { var u = sprite(slug); try { if (typeof SPRITE_THUMB === 'function' && !formArt(slug)) u = SPRITE_THUMB(slug) || u } catch (e) {} return u }
  function albumSlot (m, act, on) {
    var a = owned(), n = a[m.slug] || 0, col = C.TYPE_COLOR[String(m.type || 'normal').toLowerCase()] || '#8A8F6A'
    var no = m.no ? '#' + ('00' + m.no).slice(-3) : ''
    var rc = m.rare ? ' rare' : ''
    // owner 2026-12-18: a card not owned yet is a silhouette that can still be tapped: it flies up and turns to its face
    if (!n) return act === 'alb-card' ? '<button type="button" class="gc-alb-slot' + rc + '" data-act="alb-card" data-slug="' + esc(m.slug) + '" style="--t:' + col + '" aria-label="' + (no || 'Kartu') + ', belum punya"><span class="gc-alb-win"><img alt="" loading="lazy" decoding="async" src="' + esc(thumb(m.slug)) + '"></span><b>' + (no || '?') + '</b></button>'
      : '<div class="gc-alb-slot' + rc + '" style="--t:' + col + '" aria-label="Belum punya"><span class="gc-alb-win"><img alt="" loading="lazy" decoding="async" src="' + esc(thumb(m.slug)) + '"></span><b>' + (no || '?') + '</b></div>'
    var fv = act === 'alb-card' && S.save.fav && S.save.fav[m.slug] ? ' fav' : ''
    return '<button type="button" class="gc-alb-slot own' + rc + fv + (on ? ' on' : '') + '" data-act="' + act + '" data-slug="' + esc(m.slug) + '"' + (act === 'mine-pick' ? ' aria-pressed="' + !!on + '"' : '') + ' style="--t:' + col + '" aria-label="' + esc(m.name) + '">' +
      '<span class="gc-alb-win">' + typeIcon(String(m.type || 'normal').toLowerCase()) + (no ? '<i class="gc-alb-no">' + no + '</i>' : '') + (m.rare ? '<i class="gc-alb-star" aria-hidden="true"></i>' : '') + '<img alt="" loading="lazy" decoding="async" src="' + esc(thumb(m.slug)) + '"></span><b>' + esc(m.name) + '</b>' +
      (n > 1 && act === 'alb-card' ? '<span class="gc-alb-n">' + n + '</span>' : '') +
      (on ? '<span class="gc-pack-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L21.1 7.4 19.7 6z"/></svg></span>' : '') + '</button>'
  }
  // PRD-91 (v66.0j): the album screen is built once; a region tab, the Favorit tab or a search only refills the grid,
  // so the tab indicator can travel (DuniaKit.segment: leading edge first) and the search field stays open
  var REG = ['Semua', 'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea', 'Favorit']
  var FAV_TAB = 10
  function favs () { S.save.fav = S.save.fav || {}; return S.save.fav }
  function albList () {
    var cat = catalog().list, g = S.albGen || 0, f = favs(), q = String(S.albQ || '').trim().toLowerCase().replace(/^#/, '')
    var list = g === FAV_TAB ? cat.filter(function (m) { return f[m.slug] }) : (g ? cat.filter(function (m) { return m.gen === g }) : cat)
    if (q) list = list.filter(function (m) { return /^\d+$/.test(q) ? String(m.no) === String(+q) : String(m.name).toLowerCase().indexOf(q) >= 0 })
    return list
  }
  function tabCounts () {
    var cat = catalog().list, a = owned(), f = favs()
    return REG.map(function (name, k) {
      var list = k === FAV_TAB ? cat.filter(function (m) { return f[m.slug] }) : (k ? cat.filter(function (m) { return m.gen === k }) : cat)
      return { name: name, got: list.filter(function (m) { return a[m.slug] }).length, n: list.length }
    })
  }
  function albFill () {
    var box = S.root && S.root.querySelector('.gc-alb'); if (!box) return
    var list = albList(), g = S.albGen || 0, q = S.albQ
    box.innerHTML = list.length ? list.map(function (m) { return albumSlot(m, 'alb-card') }).join('')
      : '<p class="gc-alb-none">' + (q ? 'Tidak ada kartu "' + esc(q) + '" di sini.' : (g === FAV_TAB ? 'Belum ada favorit. Buka kartu milikmu, lalu ketuk hati.' : 'Belum ada kartu.')) + '</p>'
    Array.prototype.forEach.call(S.root.querySelectorAll('.gc-gen'), function (t) { var on = +t.getAttribute('data-g') === g; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)) })
    if (W.DuniaKit) Array.prototype.forEach.call(box.querySelectorAll('.gc-alb-slot'), function (sl) { W.DuniaKit.reveal(sl) })
    box.scrollTop = 0
  }
  function showAlbum () {
    S.st = null; bgm(false)
    var cat = catalog().list, g = S.albGen || 0
    // one tab per region (generation) with its own progress, so 1,031 cards are never one long scroll
    var tabs = tabCounts().map(function (t, k) {
      return '<button type="button" class="gc-gen' + (k === FAV_TAB ? ' fav' : '') + (k === g ? ' on' : '') + '" role="tab" aria-selected="' + (k === g) + '" data-act="alb-gen" data-g="' + k + '" style="--p:' + (t.n ? t.got / t.n : 0).toFixed(3) + '">' +
        '<b>' + t.name + '</b><small>' + (k === FAV_TAB ? t.n : t.got + ' / ' + t.n) + '</small><i aria-hidden="true"></i></button>'
    }).join('')
    S.root.innerHTML = '<div class="gc-screen" data-scr="album"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="start-mode">Kembali</button><h2>Buku Kartu</h2>' +
      '<span class="gc-muted gc-alb-count" style="margin-left:auto">' + ownCount() + ' / ' + cat.length + '</span></div>' +
      '<div class="gc-alb-tools"><div class="dk-search gc-alb-search"><span class="dk-search-frame" aria-hidden="true"></span>' +
      '<input type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Cari nama atau nomor" aria-label="Cari kartu: nama atau nomor"' + (S.albQ ? ' value="' + esc(S.albQ) + '"' : '') + '>' +
      '<button type="button" class="dk-search-btn" aria-label="Cari kartu" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button></div></div>' +
      '<div class="gc-gens" role="tablist" aria-label="Wilayah">' + tabs + '</div>' +
      '<div class="gc-alb"></div></div>'
    albFill()
    var K = W.DuniaKit
    if (K) {
      var seg = K.segment(S.root.querySelector('.gc-gens'), '.gc-gen')
      var on = S.root.querySelector('.gc-gen.on'); if (seg && on) requestAnimationFrame(function () { seg.to(on, true) })
      var qT = 0, sr = K.search(S.root.querySelector('.gc-alb-search'), function (v) { clearTimeout(qT); qT = setTimeout(function () { S.albQ = v; albFill() }, 120) })
      if (S.albQ && sr) sr.open()
    }
    fitText(S.root)
  }
  function favBtn (slug) {
    return '<button type="button" class="gc-fav" data-act="fav" data-slug="' + esc(slug) + '" aria-label="Favorit" aria-pressed="' + !!favs()[slug] + '"><span>Favorit</span></button>'
  }
  // owner 2026-12-18 "saat diklik ada animasi flip dan membesar ... spektakuler, backgroundnya sangat bagus": every album
  // slot, owned or not, opens its card on a stage. The card leaves its slot face down, grows to the centre, turns to its
  // face and lands in light (rays and motes in the card's type colour, sparks, a shine across the foil); a drag turns it
  // in the hand. A card not owned yet shows its face with "Belum punya" and how it is won. Tutup sends it back to its slot.
  function showCard (slug, from) {
    var m = catalog().by[slug] || {}, mine = owned()[slug], type = String(m.type || 'normal').toLowerCase(), col = C.TYPE_COLOR[type] || '#8A8F6A'
    var motes = ''; for (var i = 0; i < 16; i++) motes += '<i style="--x:' + Math.round(Math.random() * 100) + '%;--d:' + (5 + Math.random() * 6).toFixed(1) + 's;--w:' + (-Math.random() * 8).toFixed(1) + 's;--s:' + (4 + Math.random() * 7).toFixed(0) + 'px"></i>'
    var ov = overlay('<div class="gc-stage' + (m.rare ? ' rare' : '') + '" style="--t:' + col + '" data-act="close" aria-hidden="true"><i class="gc-stage-rays"></i><i class="gc-stage-glow"></i><span class="gc-stage-motes">' + motes + '</span></div>' +
      '<div class="gc-peek gc-show' + (mine ? '' : ' lock') + '" role="dialog" aria-label="Kartu ' + esc(m.name || '') + (mine ? '' : ', belum punya') + '">' + (m.rare ? rareTag() : '') +
      '<div class="gc-show-card"><div class="gc-show-in">' + cardBack() + '<div class="gc-show-face">' + bigCard(slug) + (mine ? '' : '<span class="gc-lock-tag">Belum punya</span>') + '</div></div></div>' +
      (mine ? '' : '<p class="gc-lock-how">Menangkan duel gym: paket hadiahnya memberi kartu yang belum kamu punya.</p>') +
      '<div class="gc-peek-row">' + (mine ? favBtn(slug) : '') + '<button type="button" class="gc-btn ghost" data-act="close">Tutup</button></div></div>')
    ov.classList.add('gc-over-show')
    var fb = ov.querySelector('.gc-fav'); if (fb && W.DuniaKit) W.DuniaKit.heart(fb, !!favs()[slug])
    fitText(ov)
    var card = ov.querySelector('.gc-show-card'), inn = ov.querySelector('.gc-show-in'), src = from && from.isConnected ? from.querySelector('.gc-alb-win') || from : null
    var fly = function (back) {
      if (!src || reduced()) return null
      var a = src.getBoundingClientRect(), b = card.getBoundingClientRect(); if (!a.width || !b.width) return null
      return 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2).toFixed(1) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2).toFixed(1) + 'px) scale(' + (a.width / b.width).toFixed(3) + ')'
    }
    var t0 = fly()
    try { if (W.SFXEngine && soundOn()) W.SFXEngine[m.rare ? 'levelup' : 'star']() } catch (e) {}
    var land = function () {
      if (!ov.isConnected) return
      ov.classList.add('landed')
      var r = card.getBoundingClientRect()
      if (!reduced()) { sparks(r.left + r.width / 2, r.top + r.height / 2, m.rare ? '#F5D27A' : col, m.rare ? 26 : 16, true); sparks(r.left + r.width / 2, r.top + r.height / 2, '#FFF6DC', 10, false) }
    }
    if (t0) {
      anim(card, [{ transform: t0 }, { transform: 'translateY(-4%) scale(1.04)', offset: .62 }, { transform: 'none' }], 760, EASE5)
      anim(inn, [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: .3 }, { transform: 'rotateY(-12deg)', offset: .82 }, { transform: 'rotateY(0deg)' }], 900, EASE5).then(land)
    } else land()
    // a drag turns the card in the hand; let go and it settles back
    var drag = null
    card.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; inn.classList.add('drag'); try { card.setPointerCapture(e.pointerId) } catch (x) {} })
    card.addEventListener('pointermove', function (e) { if (!drag) return; inn.style.setProperty('--ry', Math.max(-35, Math.min(35, (e.clientX - drag.x) / 4)).toFixed(1) + 'deg'); inn.style.setProperty('--rx', Math.max(-25, Math.min(25, -(e.clientY - drag.y) / 5)).toFixed(1) + 'deg') })
    var up = function () { if (!drag) return; drag = null; inn.classList.remove('drag'); inn.style.setProperty('--ry', '0deg'); inn.style.setProperty('--rx', '0deg') }
    card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up)
    ov.__close = function () {
      if (ov.__closing) return; ov.__closing = true
      document.removeEventListener('keydown', esc0, true)
      var t1 = fly(true), done = function () { ov.remove(); if (src && src.isConnected) { var b = src.closest('button'); if (b) b.focus() } }
      if (!t1) return done()
      ov.classList.add('leaving')
      Promise.all([anim(card, [{ transform: 'none' }, { transform: t1 }], 520, EASE5), anim(inn, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], 520, EASE5)]).then(done)
    }
    // Esc from anywhere while the stage is open (a tap on the card or the stage can move the focus out of the dialog)
    var esc0 = function (e) { if (e.key !== 'Escape') return; if (!ov.isConnected) return document.removeEventListener('keydown', esc0, true); e.preventDefault(); ov.__close() }
    document.addEventListener('keydown', esc0, true)
    ov.querySelector('.gc-peek-row [data-act="close"]').focus()
  }
  // owner 2026-12-18: Susun timmu holds every card the child owns (up to 1,031): one tab per region keeps it short, and a
  // tap toggles the card IN PLACE (the whole screen was rebuilt per tap: 0.9 s at 1,031 cards on a slow tablet, "not
  // responding"). The 6 chosen sit in a row under the bar with Simpan beside them (a dock at the screen's bottom edge can
  // sit under a tablet's system bar), and Simpan says how many are still missing instead of silently doing nothing.
  function mineNeed () { return Math.min(C.TEAM_SIZE, ownCount()) }
  function mineTray () {
    var need = mineNeed(), out = ''
    for (var i = 0; i < C.TEAM_SIZE; i++) {
      var sl = S.pickMine[i], m = sl && catalog().by[sl]
      out += m ? '<button type="button" class="gc-team-slot on" data-act="mine-pick" data-slug="' + esc(sl) + '" aria-label="' + esc(m.name) + ', keluarkan dari tim" style="--t:' + (C.TYPE_COLOR[String(m.type || 'normal').toLowerCase()] || '#8A8F6A') + '"><img alt="" decoding="async" src="' + esc(thumb(sl)) + '"><b>' + (i + 1) + '</b></button>'
        : '<span class="gc-team-slot' + (i < need ? '' : ' off') + '" aria-hidden="true"><b>' + (i + 1) + '</b></span>'
    }
    return out
  }
  function mineSync (msg) {
    var r = S.root, need = mineNeed(), n = S.pickMine.length; if (!r) return
    var tr = r.querySelector('.gc-team'); if (tr) tr.innerHTML = mineTray()
    var c = r.querySelector('.gc-alb-count'); if (c) c.textContent = n + ' / ' + need
    var sv = r.querySelector('[data-act="mine-save"]'); if (sv) { sv.disabled = !(n === need && n); sv.textContent = n === need && n ? 'Simpan tim' : 'Pilih ' + (need - n) + ' lagi' }
    var co = r.querySelector('.gc-team-msg'); if (co) co.textContent = msg || (n === need && n ? 'Timmu lengkap. Ketuk Simpan tim.' : 'Ketuk kartu untuk masuk tim. Ketuk lagi untuk keluar.')
    Array.prototype.forEach.call(r.querySelectorAll('.gc-alb .gc-alb-slot[data-act="mine-pick"]'), function (b) {
      var on = S.pickMine.indexOf(b.getAttribute('data-slug')) >= 0
      if (b.classList.contains('on') === on) return
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on))
      var ck = b.querySelector('.gc-pack-ok')
      if (on && !ck) b.insertAdjacentHTML('beforeend', '<span class="gc-pack-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L21.1 7.4 19.7 6z"/></svg></span>')
      if (!on && ck) ck.remove()
    })
  }
  function mineList () {
    var a = owned(), g = S.mineGen || 0, f = favs()
    var ty = S.mineTypes || []
    return catalog().list.filter(function (m) { return a[m.slug] && (g === FAV_TAB ? f[m.slug] : (!g || m.gen === g)) && (!ty.length || ty.indexOf(m.type) >= 0) })
  }
  // owner 2026-12-18 "button utk sort based on type air, naga, grass, batu dll atau suatu kombinasi": one chip per type the
  // child owns; several chips can be on at once (Air + Es = any card of either); none on = every type. Counts follow the region tab.
  function mineTypeRow () {
    var a = owned(), g = S.mineGen || 0, f = favs(), n = {}, ty = S.mineTypes || []
    catalog().list.forEach(function (m) { if (a[m.slug] && (g === FAV_TAB ? f[m.slug] : (!g || m.gen === g))) n[m.type] = (n[m.type] || 0) + 1 })
    var types = C.TYPES.filter(function (t) { return n[t] || ty.indexOf(t) >= 0 })
    if (types.length < 2) return ''
    return '<button type="button" class="gc-tchip all' + (ty.length ? '' : ' on') + '" data-act="mine-type" data-t="" aria-pressed="' + !ty.length + '"><b>Semua tipe</b></button>' +
      types.map(function (t) {
        var on = ty.indexOf(t) >= 0
        return '<button type="button" class="gc-tchip' + (on ? ' on' : '') + '" data-act="mine-type" data-t="' + t + '" aria-pressed="' + on + '" style="--t:' + (C.TYPE_COLOR[t] || '#8A8F6A') + '">' +
          typeIcon(t) + '<b>' + esc(typeName(t)) + '</b><small>' + (n[t] || 0) + '</small></button>'
      }).join('')
  }
  function mineFill () {
    var box = S.root && S.root.querySelector('[data-scr="mine"] .gc-alb'); if (!box) return
    var g = S.mineGen || 0
    var list = mineList()
    box.innerHTML = list.length ? list.map(function (m) { return albumSlot(m, 'mine-pick', S.pickMine.indexOf(m.slug) >= 0) }).join('') : '<p class="gc-mine-none">Belum ada kartu tipe ini di sini.</p>'
    var tr = S.root.querySelector('[data-scr="mine"] .gc-types')
    if (tr) { var sx = tr.scrollLeft; tr.innerHTML = mineTypeRow(); tr.hidden = !tr.innerHTML; tr.scrollLeft = sx; fitText(tr) }
    var cnt = S.root.querySelector('[data-scr="mine"] .gc-mine-shown'); if (cnt) cnt.textContent = list.length + ' kartu' + ((S.mineTypes || []).length ? ': ' + S.mineTypes.map(typeName).join(' + ') : '')
    Array.prototype.forEach.call(S.root.querySelectorAll('.gc-gen'), function (t) { var on = +t.getAttribute('data-g') === g; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)) })
    fitText(box)
  }
  function showMine () {
    var a = owned()
    S.pickMine = S.pickMine || ((S.save.mine || []).filter(function (sl) { return a[sl] }))
    // tabs: Semua, then only the regions (and Favorit) where the child owns a card
    var tabs = tabCounts().map(function (t, k) { return { t: t, k: k } }).filter(function (x) { return x.k === 0 || x.t.got > 0 })
    if (!tabs.some(function (x) { return x.k === (S.mineGen || 0) })) S.mineGen = 0
    var g = S.mineGen || 0
    S.root.innerHTML = '<div class="gc-screen" data-scr="mine"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="mine-back">Kembali</button><h2>Susun timmu</h2>' +
      '<span class="gc-muted gc-alb-count" style="margin-left:auto"></span><button type="button" class="gc-btn gc-mine-save" data-act="mine-save" disabled>Simpan tim</button></div>' +
      '<div class="gc-team-box"><div class="gc-team" aria-label="Timmu"></div><p class="gc-team-msg" aria-live="polite"></p></div>' +
      (tabs.length > 2 ? '<div class="gc-gens" role="tablist" aria-label="Wilayah">' + tabs.map(function (x) {
        return '<button type="button" class="gc-gen' + (x.k === FAV_TAB ? ' fav' : '') + (x.k === g ? ' on' : '') + '" role="tab" aria-selected="' + (x.k === g) + '" data-act="mine-gen" data-g="' + x.k + '">' +
          '<b>' + x.t.name + '</b><small>' + x.t.got + ' kartu</small><i aria-hidden="true"></i></button>'
      }).join('') + '</div>' : '') +
      '<div class="gc-types" role="group" aria-label="Tipe (bisa pilih beberapa)"></div><p class="gc-muted gc-mine-shown" aria-live="polite"></p>' +
      '<div class="gc-alb"></div></div>'
    mineFill(); mineSync()
    var K = W.DuniaKit, gens = S.root.querySelector('.gc-gens')
    if (K && gens) { var seg = K.segment(gens, '.gc-gen'), on = gens.querySelector('.gc-gen.on'); if (seg && on) requestAnimationFrame(function () { seg.to(on, true) }) }
    fitText(S.root)
  }
  /* ── PRD-92 Dek Taktik ───────────────────────────────────────────────── */
  // which tactic deck a seat uses: a ready-made style (Seimbang, Kendali, Bertahan, Evolusi) or 'mine' (the child's own)
  function tselOf (pi) {
    var k = S.mode === 'pvp' ? (S.tsel && S.tsel[pi]) : S.save.tsel
    if (k === 'mine' && myDeckOk()) return 'mine'
    return C.PRESET[k] ? k : 'seimbang'
  }
  function myDeckOk () { return !!(S.save && S.save.tdeck && !C.deckCheck(S.save.tdeck)) }
  function tacticOf (k) { return k === 'mine' && myDeckOk() ? S.save.tdeck.slice() : (C.PRESET[k] || C.PRESET.seimbang).ids.slice() }
  function tdeckRow (pi) {
    var cur = tselOf(pi), keys = Object.keys(C.PRESET).concat(myDeckOk() ? ['mine'] : [])
    return '<div class="gc-tdeck" data-p="' + pi + '"><span class="gc-tdeck-l">Kartu taktik</span><div class="gc-tdeck-row" role="radiogroup" aria-label="Dek kartu taktik">' +
      keys.map(function (k) {
        var pr = C.PRESET[k], nm = pr ? pr.name : 'Dekku', tx = pr ? pr.text : C.deckPts(S.save.tdeck) + ' poin'
        return '<button type="button" class="gc-tsel' + (k === cur ? ' on' : '') + '" role="radio" aria-checked="' + (k === cur) + '" data-act="tsel" data-k="' + k + '" data-p="' + pi + '"><b>' + esc(nm) + '</b><small>' + esc(tx) + '</small></button>'
      }).join('') + '<button type="button" class="gc-tsel gc-tsel-edit" data-act="deck" data-p="' + pi + '"><b>Atur dek</b><small>susun sendiri</small></button></div></div>'
  }
  function deckIds () { return Object.keys(C.PTS) }
  function deckSync (msg) {
    var scr = S.root.querySelector('[data-scr="deck"]'); if (!scr) return
    var ids = S.deckEdit, n = {}, pts = C.deckPts(ids), bad = C.deckCheck(ids)
    var kc = {}
    ids.forEach(function (id) { n[id] = (n[id] || 0) + 1; var kk = C.kindOf(id); if (kk) kc[kk] = (kc[kk] || 0) + 1 })
    scr.querySelector('.gc-deck-pts').textContent = pts + ' / ' + C.DECK_PTS + ' poin'
    scr.querySelector('.gc-deck-n').textContent = ids.length + ' / ' + C.DECK_N + ' kartu'
    scr.querySelector('.gc-deck-meter i').style.transform = 'scaleX(' + Math.min(1, pts / C.DECK_PTS) + ')'
    scr.querySelector('.gc-deck-meter').classList.toggle('over', pts > C.DECK_PTS)
    var sv = scr.querySelector('[data-act="deck-save"]')
    sv.disabled = !!bad
    sv.textContent = !bad ? 'Simpan' : (ids.length < C.DECK_N ? 'Pilih ' + (C.DECK_N - ids.length) + ' lagi' : ({ points: 'Poin lebih', guards: 'Jaga lebih', arenas: 'Arena lebih', tools: 'Alat lebih' }[bad] || 'Belum pas'))
    Array.prototype.forEach.call(scr.querySelectorAll('.gc-dk-tile'), function (t) {
      var id = t.getAttribute('data-id'), k = n[id] || 0, cost = C.PTS[id], kd = C.kindOf(id)
      t.querySelector('.gc-dk-n').textContent = k
      t.classList.toggle('on', k > 0)
      t.querySelector('[data-act="deck-sub"]').disabled = k === 0
      t.querySelector('[data-act="deck-add"]').disabled = k >= C.DECK_COPY || ids.length >= C.DECK_N || pts + cost > C.DECK_PTS || !!(kd && C.KIND_MAX[kd] && (kc[kd] || 0) >= C.KIND_MAX[kd])
    })
    scr.querySelector('.gc-deck-msg').textContent = msg || (bad === 'points' ? 'Poinnya lebih dari ' + C.DECK_PTS + '. Kurangi kartu yang mahal.' : (/^(guards|arenas|tools)$/.test(bad || '') ? 'Paling banyak 3 Kartu Jaga, 2 Arena, 2 Alat.' : (ids.length < C.DECK_N ? 'Pilih ' + C.DECK_N + ' kartu, paling banyak ' + C.DECK_COPY + ' kartu yang sama.' : 'Dekmu siap.')))
  }
  var DECK_TABS = [['', 'Semua'], ['guard', 'Jaga'], ['quick', 'Kilat'], ['arena', 'Arena'], ['tool', 'Alat'], ['plain', 'Biasa']]
  function deckTabs () {
    var scr = S.root.querySelector('[data-scr="deck"]'); if (!scr) return
    var k = S.deckTab || ''
    Array.prototype.forEach.call(scr.querySelectorAll('.gc-dk-tab'), function (t) { var on = (t.getAttribute('data-k') || '') === k; t.classList.toggle('on', on); t.setAttribute('aria-checked', String(on)) })
    Array.prototype.forEach.call(scr.querySelectorAll('.gc-dk-tile'), function (t) { t.hidden = !!k && t.getAttribute('data-kind') !== k })
  }
  function showDeck (pi) {
    S.deckFor = pi || 0
    S.deckEdit = tacticOf(tselOf(S.deckFor))
    S.root.innerHTML = '<div class="gc-screen" data-scr="deck"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="deck-back">Kembali</button><h2>Dek taktik</h2>' +
      '<button type="button" class="gc-btn gc-mine-save" data-act="deck-save">Simpan</button></div>' +
      '<div class="gc-deck-head"><div class="gc-deck-meter" aria-hidden="true"><i></i></div><b class="gc-deck-pts"></b><b class="gc-deck-n"></b></div>' +
      '<p class="gc-deck-msg" aria-live="polite"></p>' +
      '<div class="gc-tdeck-row gc-dk-tabs" role="radiogroup" aria-label="Jenis kartu">' + DECK_TABS.map(function (t) { return '<button type="button" class="gc-dk-tab" role="radio" aria-checked="false" data-act="deck-tab" data-k="' + t[0] + '">' + t[1] + '</button>' }).join('') + '</div>' +
      '<div class="gc-tdeck-row gc-deck-presets"><span class="gc-tdeck-l">Mulai dari</span>' + Object.keys(C.PRESET).map(function (k) { return '<button type="button" class="gc-tsel" data-act="deck-preset" data-k="' + k + '"><b>' + esc(C.PRESET[k].name) + '</b><small>' + esc(C.PRESET[k].text) + '</small></button>' }).join('') + '</div>' +
      '<div class="gc-dk-grid">' + deckIds().map(function (id) {
        var d = C.get(id)
        return '<div class="gc-dk-tile" data-id="' + id + '" data-kind="' + (C.kindOf(id) || 'plain') + '"><span class="gc-dk-cost" aria-label="' + C.PTS[id] + ' poin">' + C.PTS[id] + '</span>' + supCard(d, {}) +
          '<div class="gc-dk-ctl"><button type="button" class="gc-dk-b" data-act="deck-sub" data-id="' + id + '" aria-label="Kurangi ' + esc(d.name) + '">\u2212</button><b class="gc-dk-n">0</b>' +
          '<button type="button" class="gc-dk-b" data-act="deck-add" data-id="' + id + '" aria-label="Tambah ' + esc(d.name) + '">+</button></div></div>'
      }).join('') + '</div></div>'
    S.deckTab = ''; deckTabs(); deckSync(); fitText(S.root)
  }
  // owner 2026-12-13: Duel Kartu opens on the mode (Petualangan or Lawan Teman). Petualangan: pick a team, then a gym.
  // Lawan Teman: both players type a name and pick a face, then player 1 picks a team, then player 2.
  function showStart (step) {
    S.st = null; bgm(false); step = step || 'mode'
    var pv = S.mode === 'pvp', cfg = pvpCfg()
    if (step === 'names') {
      S.root.innerHTML = '<div class="gc-screen" data-scr="names"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="start-mode">Kembali</button><h2>Lawan Teman</h2></div>' + cupSwitch(false) +
        '<div class="gc-names">' + [0, 1].map(function (pi) {
          return '<section class="gc-pl gc-pl' + pi + '"><label class="gc-pl-h" for="gc-nm-' + pi + '">Pemain ' + (pi + 1) + '</label>' +
            '<input id="gc-nm-' + pi + '" class="gc-nm" type="text" maxlength="12" autocomplete="off" enterkeyhint="done" value="' + esc(cfg.names[pi]) + '">' +
            '<div class="gc-avs" role="radiogroup" aria-label="Wajah Pemain ' + (pi + 1) + '">' + AVATARS.map(function (a) {
              var on = cfg.av[pi] === a.id, f = faceFit(a.src)
              return '<button type="button" class="gc-av' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" aria-label="Wajah ' + esc(a.id) + '" data-act="av" data-p="' + pi + '" data-av="' + a.id + '">' +
                '<img alt="" loading="lazy" class="' + f.cls + '" src="' + esc(a.src) + '" style="' + f.css + '"></button>'
            }).join('') + '</div></section>'
        }).join('') + '</div>' +
        '<div class="gc-dock"><button type="button" class="gc-btn" data-act="names-next">Lanjut pilih tim</button></div></div>'
      fitText(S.root); return
    }
    if (step === 'team' || step === 'team2') {
      var cur = step === 'team2' ? S.packs[1] : (S.save.pack || (pack() && pack().id))
      var title = step === 'team2' ? cfg.names[1] + ': pilih tim' : (pv ? cfg.names[0] + ': pilih tim' : 'Pilih timmu')
      S.root.innerHTML = '<div class="gc-screen" data-scr="' + step + '"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="' + (step === 'team2' ? 'start-team' : (pv ? 'start-names' : 'start-mode')) + '">Kembali</button>' +
        '<h2>' + esc(title) + '</h2></div>' + tdeckRow(step === 'team2' ? 1 : 0) +
        '<div class="gc-packs">' + '<button type="button" class="gc-pack gc-pack-build" data-act="mine" style="--t:#C99A00"><span class="gc-pack-art" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg></span><b>Susun timmu</b></button>' +
        (minePack() ? packTile(minePack(), cur === 'mine') : '') + packs().map(function (p) { return packTile(p, p.id === cur) }).join('') + '</div>' +
        '<div class="gc-dock"><button type="button" class="gc-btn" data-act="' + (step === 'team' ? 'team-next' : 'pvp-go') + '"' + (cur ? '' : ' disabled') + '>' + (step === 'team' ? 'Lanjut' : 'Mulai duel') + '</button></div></div>'
      fitText(S.root); return
    }
    var pk = pack()
    S.root.innerHTML = '<div class="gc-screen gc-modes" data-scr="mode"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="exit">Kembali</button><h2>Duel Kartu</h2></div>' +
      (S.save.battle ? '<div class="gc-dock" style="position:static"><button type="button" class="gc-btn" data-act="resume">Lanjutkan duel ' + esc(S.save.battle.mode === 'pvp' ? 'Lawan Teman' : 'melawan ' + trainer(S.save.battle.tid).name + ' (' + diffName(S.save.battle.diff || 'mudah') + ')') + '</button></div>' : '') +
      '<div class="gc-mode-list">' + modePanels(pk) + albumPanel() + '</div>' +
      '</div>'
    fitText(S.root)
  }
  /* ── PRD-81c Turnamen 4 anak ─────────────────────────────────────────────────────────────────────────────── */
  var CUP_AV = ['player', 'ash', 'brock', 'hop']
  var CUP_STAGE = ['Semifinal 1', 'Semifinal 2', 'Final']
  function cupSwitch (cup) {
    return '<div class="gc-cupsw" role="radiogroup" aria-label="Jenis Lawan Teman">' +
      '<button type="button" class="gc-cupsw-b' + (cup ? '' : ' on') + '" role="radio" aria-checked="' + !cup + '" data-act="pvp">Duel 2 pemain</button>' +
      '<button type="button" class="gc-cupsw-b' + (cup ? ' on' : '') + '" role="radio" aria-checked="' + cup + '" data-act="cup">Turnamen 4 pemain</button></div>'
  }
  function cupDraft () {
    var c = cupNow()
    if (!S.cupDraft) S.cupDraft = c ? c.players.map(function (p) { return { name: p.name, av: p.av } }) : [0, 1, 2, 3].map(function (i) { return { name: 'Pemain ' + (i + 1), av: CUP_AV[i] } })
    return S.cupDraft
  }
  function readCupNames () {
    var d = cupDraft()
    d.forEach(function (p, i) { var el = S.root.querySelector('#gc-cnm-' + i); if (el) p.name = cleanName(el.value, 'Pemain ' + (i + 1)) })
    // the same name twice makes the bracket unreadable: the later one gets its seat number
    d.forEach(function (p, i) { for (var j = 0; j < i; j++) if (d[j].name.toLowerCase() === p.name.toLowerCase()) p.name = cleanName(p.name.slice(0, 10) + ' ' + (i + 1), 'Pemain ' + (i + 1)) })
  }
  function faceImg (id) { var src = avatar(id).src, f = faceFit(src); return '<img alt="" class="' + f.cls + '" style="' + f.css + '" src="' + esc(src) + '">' }
  function showCupNames () {
    S.st = null; bgm(false); S.mode = 'pvp'
    var d = cupDraft()
    S.root.innerHTML = '<div class="gc-screen" data-scr="cup-names"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="start-mode">Kembali</button><h2>Turnamen</h2></div>' + cupSwitch(true) +
      '<div class="gc-names gc-names4">' + d.map(function (p, pi) {
        return '<section class="gc-pl gc-pl' + pi + '"><label class="gc-pl-h" for="gc-cnm-' + pi + '">Pemain ' + (pi + 1) + '</label>' +
          '<input id="gc-cnm-' + pi + '" class="gc-nm" type="text" maxlength="12" autocomplete="off" enterkeyhint="done" value="' + esc(p.name) + '">' +
          '<div class="gc-avs" role="radiogroup" aria-label="Wajah Pemain ' + (pi + 1) + '">' + AVATARS.map(function (a) {
            var on = p.av === a.id
            return '<button type="button" class="gc-av' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" aria-label="Wajah ' + esc(a.id) + '" data-act="cup-av" data-p="' + pi + '" data-av="' + a.id + '">' + faceImg(a.id) + '</button>'
          }).join('') + '</div></section>'
      }).join('') + '</div>' +
      '<div class="gc-dock"><button type="button" class="gc-btn" data-act="cup-go">Buat bagan</button></div></div>'
    fitText(S.root)
  }
  function showCup () {
    var c = cupNow(); if (!c) return showCupNames()
    S.st = null; bgm(false); S.mode = 'pvp'
    var nx = W.GCCup.next(c), champ = c.champ != null ? c.players[c.champ] : null
    var tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    var row = function (pi, w) {
      if (pi == null) return '<div class="gc-cup-p tbd"><span class="gc-cup-face"></span><b>Menunggu pemenang</b></div>'
      var st = w == null ? '' : (w === pi ? ' win' : ' out')
      return '<div class="gc-cup-p' + st + '"><span class="gc-cup-face">' + faceImg(c.players[pi].av) + '</span><b>' + esc(c.players[pi].name) + '</b>' +
        (st === ' win' ? '<i class="gc-cup-tick" role="img" aria-label="menang">' + tick + '</i>' : '') + '</div>'
    }
    var match = function (i) {
      var m = c.m[i]
      return '<section class="gc-cup-m' + (i === 2 ? ' fin' : '') + (i === nx ? ' now' : '') + '" aria-label="' + CUP_STAGE[i] + (i === nx ? ', berikutnya' : '') + '"><h3>' + CUP_STAGE[i] + '</h3>' + row(m.a, m.w) + '<span class="gc-cup-vs" aria-hidden="true">VS</span>' + row(m.b, m.w) + '</section>'
    }
    var resume = c.playing != null && S.save.battle && S.save.battle.mode === 'pvp'
    var crown = '<svg class="gc-cup-crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 3.5L12 4l4.5 7.5L21 8l-2 11H5z"/></svg>'
    var dock = champ ? '<button type="button" class="gc-btn" data-act="cup-new">Turnamen baru</button>'
      : '<button type="button" class="gc-btn" data-act="' + (resume ? 'resume' : 'cup-play') + '">' + (resume ? 'Lanjutkan pertandingan' : 'Mulai ' + CUP_STAGE[nx]) + '</button>'
    S.root.innerHTML = '<div class="gc-screen" data-scr="cup"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="start-mode">Kembali</button><h2>Turnamen</h2></div>' +
      (champ ? '<div class="gc-cup-champ" role="status"><span class="gc-cup-face big">' + crown + '<span class="gc-cup-ring">' + faceImg(champ.av) + '</span></span><b>Juara: ' + esc(champ.name) + '</b></div>' : '') +
      '<div class="gc-cup">' + match(0) + match(1) + match(2) + '</div><div class="gc-dock">' + dock + '</div></div>'
    fitText(S.root)
  }
  // owner 2026-12-12 "nggak seperti game AAA": the two modes are poster panels with art, not list rows
  function modePanels (pk) {
    var team = pk.team.slice(0, 3), t0 = trainers()[0], face = '', bg = ''
    try { face = t0 && W.trainerFaceSrc ? W.trainerFaceSrc(t0) : '' } catch (e) {}
    try { bg = BG_BASE + ((t0 && t0.bg) || 'gym_m.webp') } catch (e) {}
    var got = Object.keys(S.save.badges).length, all = trainers().length
    var mons = function (list, cls) { return list.map(function (m, i) { return m ? '<img class="' + cls + i + '" alt="" src="' + esc(sprite(m.slug)) + '">' : '' }).join('') }
    var p2 = packById(S.packs[1]), lead0 = pk.team[0] && pk.team[0].slug
    var other = (p2 || packs().filter(function (p) { return p.team[0] && p.team[0].slug !== lead0 })[0] || pk).team.slice(0, 1)
    return '<button type="button" class="gc-mode gc-mode-adv" data-act="adv">' +
        '<span class="gm-art" style="background-image:url(\'' + esc(encodeURI(bg)) + '\')">' + mons([team[1], team[0], team[2]], 'gm-m') +
          (face ? '<img class="gm-rival" alt="" src="' + esc(face) + '">' : '') + '</span>' +
        '<span class="gm-plate"><b>Petualangan</b><small>Lencana ' + got + ' / ' + all + '</small></span></button>' +
      '<button type="button" class="gc-mode gc-mode-pvp" data-act="pvp">' +
        '<span class="gm-art gm-split">' + mons([team[0]], 'gm-l') + mons(other, 'gm-r') + '<span class="gm-vs">VS</span></span>' +
        '<span class="gm-plate"><b>Lawan Teman</b><small>2 pemain, 1 layar</small></span></button>'
  }
  function albumPanel () {
    var a = owned(), have = catalog().list.filter(function (m) { return a[m.slug] }).slice(-3)
    return '<button type="button" class="gc-mode gc-mode-alb" data-act="album"><span class="gm-alb-fan" aria-hidden="true">' + have.map(function (m, i) {
      return '<span class="gm-alb-c c' + i + '" style="--t:' + (C.TYPE_COLOR[String(m.type || 'normal').toLowerCase()] || '#8A8F6A') + '"><img alt="" src="' + esc(sprite(m.slug)) + '"></span>'
    }).join('') + '</span><span class="gm-plate"><b>Buku Kartu</b><small>' + ownCount() + ' / ' + catalog().list.length + '</small></span></button>'
  }
  function clock () { return '<span class="gc-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="9" fill="#fff" stroke="#13233A" stroke-width="2.4"/><path d="M12 8v5l3 2" stroke="#E8541E" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M9 2h6" stroke="#13233A" stroke-width="2.4"/></svg></span>' }
  function check () { return '<span class="gc-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2BB673"/><path d="m7 12 3.5 3.5L17 9" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round"/></svg></span>' }
  function evoIcon () { return '<span class="gc-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2l2.6 6.4L21 9l-5 4.4L17.6 21 12 17.3 6.4 21 8 13.4 3 9l6.4-.6z" fill="#F5B400"/></svg></span>' }
  // PRD-81 (owner 2026-12-12): a gym is a trainer card, not a tile: the gym's own backdrop, the trainer (or the lead
  // Pokemon where the hijab rule swaps the face), the real badge medallion, a name plate and the 3 strongest Pokemon.
  function gymCard (t) {
    var open = unlocked(t), st = S.save.badges[t.id] || 0, team = (t.team || []).slice(-3).reverse()
    var type = C.mainType(t.team), col = C.TYPE_COLOR[type] || '#8A8F6A', g = groupOf(t), prev = g[g.indexOf(t) - 1]
    var face = '', bg = ''
    try { face = W.trainerFaceSrc ? W.trainerFaceSrc(t) : '' } catch (e) {}
    try { bg = t.bg ? BG_BASE + t.bg : '' } catch (e) {}
    var badge = ''
    try { if (W.hasBadgeImg && W.hasBadgeImg(t.id)) badge = '<img class="gt-badge" alt="" src="' + esc(W.badgeImgUrl(t.id)) + '">' } catch (e) {}
    if (!badge) badge = '<span class="gt-badge gt-badge-type">' + typeIcon(type) + '</span>'
    return '<button type="button" class="gc-tcard' + (st ? ' won' : '') + '" data-act="gym" data-tid="' + esc(t.id) + '" aria-disabled="' + !open + '" style="--t:' + col + '"' +
      ' aria-label="' + esc(t.name + ', ' + typeName(type) + (open ? ', ' + st + ' bintang' : ', terkunci')) + '">' +
      '<span class="gt-art"' + (bg ? ' style="background-image:url(\'' + esc(encodeURI(bg)) + '\')"' : '') + '>' +
        '<img class="gt-face" alt="" loading="lazy" src="' + esc(face) + '" onerror="this.style.visibility=\'hidden\'">' +
        badge + '<span class="gt-stars">' + stars(st, 3) + '</span>' +
        (open ? '' : '<span class="gt-lock"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>' +
          (prev ? '<small>Kalahkan ' + esc(prev.name) + '</small>' : '') + '</span>') +
      '</span>' +
      '<span class="gt-plate"><b>' + esc(t.name) + '</b><small>' + esc(t.gym || typeName(type)) + '</small></span>' +
      '<span class="gt-team">' + typeIcon(type) + team.map(function (m) {
        var u = sprite(m.slug); try { if (W.SPRITE_THUMB) u = W.SPRITE_THUMB(m.slug) || u } catch (e) {}
        return '<img alt="" loading="lazy" src="' + esc(u) + '">'
      }).join('') + '</span></button>'
  }
  function showList () {
    S.st = null; bgm(false)
    var groups = [], seen = {}
    trainers().forEach(function (t) { if (!seen[t.group]) { seen[t.group] = 1; groups.push(t.group) } })
    var NAMES = { kanto: 'Kanto', johto: 'Johto', hoenn: 'Hoenn', sinnoh: 'Sinnoh', unova: 'Unova', kalos: 'Kalos', alola: 'Alola', galar: 'Galar', paldea: 'Paldea', hisui: 'Hisui', orange: 'Kepulauan Oranye', anime: 'Petualangan', rivals: 'Rival', rockets: 'Tim Roket' }
    var got = Object.keys(S.save.badges).length
    S.root.innerHTML = '<div class="gc-screen" data-scr="list"><div class="gc-bar"><button type="button" class="gc-btn ghost" data-act="start-team">Kembali</button>' +
      '<h2>Duel Kartu</h2><span class="gc-muted" style="margin-left:auto">Lencana kartu ' + got + ' / ' + trainers().length + '</span></div>' +
      (S.save.battle && S.save.battle.mode !== 'pvp' ? '<div style="padding:12px 14px 0"><button type="button" class="gc-btn" data-act="resume">Lanjutkan duel melawan ' + esc(trainer(S.save.battle.tid).name) + ' (' + esc(diffName(S.save.battle.diff || 'mudah')) + ')</button></div>' : '') +
      groups.map(function (g) {
        return '<div class="gc-region"><h3>' + esc(NAMES[g] || g) + '</h3><div class="gc-tcards">' + trainers().filter(function (t) { return t.group === g }).map(function (t) {
          return gymCard(t)
        }).join('') + '</div></div>'
      }).join('') + '<div style="height:24px"></div></div>'
    fitText(S.root)
  }
  function diffSwitch () {
    var cur = S.save.diff
    return '<div class="gc-cupsw three" role="radiogroup" aria-label="Tingkat lawan">' + DIFFS.map(function (d) {
      return '<button type="button" class="gc-cupsw-b' + (d === cur ? ' on' : '') + '" role="radio" aria-checked="' + (d === cur) + '" tabindex="' + (d === cur ? 0 : -1) + '" data-act="diff" data-d="' + d + '">' + DIFF_NAME[d] + '</button>'
    }).join('') + '</div><div class="gc-muted gc-diff-text" aria-live="polite">' + esc(DIFF_TEXT[cur]) + '</div>'
  }
  // pick a level in place (the focus stays on the button, so Left / Right keep working)
  function pickDiff (d, focus) {
    if (DIFFS.indexOf(d) < 0) return
    S.save.diff = d; store()
    var box = S.root.querySelector('.gc-cupsw.three'); if (!box) return
    ;[].forEach.call(box.querySelectorAll('[data-act="diff"]'), function (b) {
      var on = b.getAttribute('data-d') === d
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1
      if (on && focus) b.focus()
    })
    var tx = S.root.querySelector('.gc-diff-text'); if (tx) tx.textContent = DIFF_TEXT[d]
  }
  function onKey (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-act="diff"]'); if (!b) return
    var k = e.key, i = DIFFS.indexOf(b.getAttribute('data-d')), n = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : (k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 0)
    if (!n) return
    e.preventDefault(); pickDiff(DIFFS[(i + n + DIFFS.length) % DIFFS.length], true)
  }
  function showVs (tid) {
    var t = trainer(tid); if (!t) return
    var gt = C.mainType(t.team)
    var lead = t.team[t.team.length - 1]
    S.root.innerHTML = '<div class="gc-screen gc-vs" data-scr="vs"><div class="gc-vs-art">' + monCard(C.mon(lead, gymTier(t), 1), null) + '</div><div class="gc-vs-info">' +
      '<div class="gc-muted">' + esc(t.gym || '') + '</div><h2 class="gc-vs-name">' + esc(t.name) + '</h2>' +
      '<div class="gc-muted">Lawan dengan 6 jagoan. Jawab cepat dan benar untuk menang.</div>' + diffSwitch() +
      '<div class="gc-row"><button type="button" class="gc-btn ghost" data-act="list">Ganti gym</button><button type="button" class="gc-btn" data-act="start" data-tid="' + esc(tid) + '">Mulai duel</button></div></div></div>'
    fitText(S.root)
  }

  /* ── the table ───────────────────────────────────────────────────────── */
  function startDuel (tid, resume, mode) {
    S.mode = mode || 'adv'
    var t = S.mode === 'adv' ? trainer(tid) : null
    if (S.mode === 'adv' && !t && !resume) return showList()
    S.tid = tid
    if (resume && S.save.battle) { S.st = S.save.battle.st; S.mode = S.save.battle.mode || 'adv'; S.tid = S.save.battle.tid; t = trainer(S.tid); S.diff = S.mode === 'adv' ? (DIFFS.indexOf(S.save.battle.diff) >= 0 ? S.save.battle.diff : 'mudah') : null }   // a duel saved before PRD-99 plays on by the old rules
    else {
      var pk = pack(), seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0
      S.diff = S.mode === 'adv' ? S.save.diff : null   // Lawan Teman has no computer
      if (S.mode === 'pvp') {
        var p2 = packById(S.packs[1]) || pk
        var nm = pvpCfg().names
        S.st = E.create({ seed: seed, p1: { name: nm[0], team: pk.team, tier: TIER[pk.tier] || 1, tactic: tacticOf(tselOf(0)) }, p2: { name: nm[1], team: p2.team, tier: TIER[p2.tier] || 1, tactic: tacticOf(tselOf(1)) }, gymType: C.mainType(pk.team) })
      } else {
        // PRD-92: the child's tactic deck against the gym's own style deck (same 10 cards / 20 points budget)
        S.st = E.create({ seed: seed, p1: { name: 'Kamu', team: pk.team, tier: TIER[pk.tier] || 1, tactic: tacticOf(tselOf(0)) },
          p2: { name: t.name, team: t.team, tier: gymTier(t), tactic: (C.PRESET[C.GYM_STYLE[C.mainType(t.team)]] || C.PRESET.seimbang).ids.slice() }, gymType: C.mainType(t.team) })
      }
      S.save.played = 1
    }
    // PRD-99: the first Sedang / Sulit decision pays for compiling the AI; make it now, behind the intro, on a copy of the duel
    if (S.mode === 'adv' && S.diff && S.diff !== 'mudah' && S.st && S.st.phase === 'turn') {
      try { var wm = JSON.parse(JSON.stringify(S.st)); wm.active = 1; if (wm.players[1].active) wm.players[1].active.star = 2; E.ai(wm, 'pemula', undefined, undefined, S.diff) } catch (e) {}
    }
    S.view = 0   // owner 2026-12-13: player 1 always sits at the bottom, player 2 at the top; only the live half changes
    store()
    bgm(true)
    var pvpT = S.mode === 'pvp'
    S.root.innerHTML = '<div class="gc-screen" data-scr="table"><div class="gc-table' + (pvpT ? ' pvp' : '') + '">' +
      (pvpT ? '<div class="gc-tray top" data-p="1"><div class="gc-hand" data-p="1" aria-label="Kartu di tangan ' + esc(S.st.players[1].name) + '"></div><span class="gc-piles" data-p="1"><span class="gc-deck" aria-hidden="true"><i></i><b>0</b></span><button type="button" class="gc-trash" data-act="trash" data-p="1" aria-label="Buangan"><span class="gc-trash-top"></span><b>0</b></button></span><button type="button" class="gc-btn gc-end" data-act="end" data-p="1">Selesai</button></div>' : '') +
      '<div class="gc-side op"><span class="gc-face"><img alt=""></span><span class="gc-hud"><span class="gc-who"></span><span class="gc-lp"><b></b><small>LP</small><span class="gc-lpbar"><i class="tr"></i><i class="fl"></i></span></span><span class="gc-hud-row"><span class="gc-left" aria-label="Jagoan tersisa"></span><span class="gc-starbar" aria-label="Bintang Tenaga"></span></span></span>' + (pvpT ? '' : '<span class="gc-piles op" data-p="1"><span class="gc-deck" aria-hidden="true"><i></i><b>0</b></span><button type="button" class="gc-trash" data-act="trash" data-p="1" aria-label="Buangan"><span class="gc-trash-top"></span><b>0</b></button></span>') + '</div>' +
      '<div class="gc-field"></div>' +
      '<div class="gc-arena"><div class="gc-slot op"></div><div class="gc-slot me"></div><div class="gc-zonebar"><button type="button" class="gc-gz op" data-act="zone" data-p="1"></button><button type="button" class="gc-gz me" data-act="zone" data-p="0"></button><button type="button" class="gc-arenabar" data-act="arena" hidden></button></div><div class="gc-mid"></div></div>' +
      // owner 2026-12-12: no coach line and no "1 Pasang kartu / 2 Serang / 3 Selesai" on the table: the glowing card
      // shows the next move; the coach text stays for screen readers only
      '<div class="gc-coach gc-sr" aria-live="polite"></div>' +
      '<div class="gc-tray" data-p="0"><div class="gc-hand" data-p="0" aria-label="Kartu di tangan' + (pvpT ? ' ' + esc(S.st.players[0].name) : 'mu') + '"></div><span class="gc-piles" data-p="0"><span class="gc-deck" aria-hidden="true"><i></i><b>0</b></span><button type="button" class="gc-trash" data-act="trash" data-p="0" aria-label="Buangan"><span class="gc-trash-top"></span><b>0</b></button></span><button type="button" class="gc-btn gc-end" data-act="end" data-p="0">Selesai</button></div>' +
      '<div class="gc-side me"><span class="gc-face"><img alt=""></span><span class="gc-hud"><span class="gc-who"></span><span class="gc-lp"><b></b><small>LP</small><span class="gc-lpbar"><i class="tr"></i><i class="fl"></i></span></span><span class="gc-hud-row"><span class="gc-left" aria-label="Jagoan tersisa"></span><span class="gc-starbar" aria-label="Bintang Tenaga"></span></span></span></div>' +
      '<button type="button" class="gc-btn ghost gc-quit" data-act="quit">Keluar</button>' +
      '</div></div>'
    try { var bgT = t || trainers()[0]; $('.gc-table').style.setProperty('--gc-arena-bg', "url('" + BG_BASE + bgT.bg + "')") } catch (e) {}
    try { if (S.wx) S.wx.destroy(); S.wx = null
      // PRD-90 phase 3: where the picture's own lava flows (flow-spots lavafall + WebGL), the pixel lava band of
      // dunia-weather is not mounted: it covered the painted falls with tall orange blocks at both edges
      var wxMode = window.DuniaWeather ? DuniaWeather.pick({ type: S.st.gymType, seed: S.tid || S.mode }) : null
      var lavaFlows = wxMode === 'lava' && W.DuniaFlow && W.DuniaFlowSpots && (W.DuniaFlowSpots['gym/' + String(bgT.bg).replace(/\.webp$/, '')] || { spots: [] }).spots.some(function (x) { return x.kind === 'lavafall' })
      if (wxMode && !lavaFlows) S.wx = DuniaWeather.mount($('.gc-arena'), { mode: wxMode, bgUrl: BG_BASE + (t || trainers()[0]).bg, band: 0.16 }) } catch (e) {}   // ambient weather by the gym's main type (dunia-weather.js)
    // PRD-90: the gym picture's painted water flows (dunia-flow.js), when data/flow-spots.js knows the picture
    try { if (S.flow) S.flow.destroy(); S.flow = null; var fsp = W.DuniaFlowSpots && W.DuniaFlowSpots['gym/' + String(bgT.bg).replace(/\.webp$/, '')]
      if (fsp && W.DuniaFlow) S.flow = W.DuniaFlow.mount($('.gc-table'), { spots: fsp.spots, img: fsp.img, z: -1 }) } catch (e) { S.flow = null }
    // no WebGL (mount() returned null): the pixel lava band comes back, so the fire gym never loses its lava
    try { if (lavaFlows && !S.flow && !S.wx) S.wx = DuniaWeather.mount($('.gc-arena'), { mode: 'lava', bgUrl: BG_BASE + (t || trainers()[0]).bg, band: 0.16 }) } catch (e) {}
    // PRD-102: the sun or moon crosses the arena and the light of the whole table follows it (arena-light.js; reads this duel, never writes it)
    try { if (S.al) S.al.destroy(); S.al = W.ArenaLight ? W.ArenaLight.mount($('.gc-arena'), { skin: 'duel', plate: bgT.bg }) : null } catch (e) { S.al = null }
    loadNoise().then(function () { if (S.st) { S.tex = {}; render() } })
    render()
    var intro = !resume
    ;(intro ? coin() : Promise.resolve()).then(function () {
      // owner 2026-12-15 "gak usah ada kotak dialog petunjuk main 1/3": no tutorial dialog; the glowing card shows the next move
    }).then(function () { return after() })
  }

  // a hand you hold: the cards fan around the centre like Garasi Tempur's layoutHand; every card keeps >= 48 px of
  // itself uncovered for a child's finger (the cards shrink when the hand is full)
  function layoutHand (hand) {
    if (!hand) return
    var cards = hand.querySelectorAll('.gk'), n = cards.length
    hand.style.fontSize = ''
    if (!n) return
    var W0 = hand.clientWidth || innerWidth, cw = cards[0].offsetWidth || 90
    var MIN = n > 7 ? 48 : 58, fit = n > 1 ? W0 - 8 - (n - 1) * MIN : W0
    // never below 75 %: a fit just over 20 px shrank the cards to a third or less (390x844 with the deck socket, a
    // 210 px hand of 4 cards: 1 px names, K12); a tighter hand overlaps more instead
    if (n > 1 && cw > fit && fit > 20) { hand.style.fontSize = (parseFloat(getComputedStyle(hand).fontSize) * Math.max(0.75, fit / cw)).toFixed(2) + 'px'; cw = cards[0].offsetWidth }
    // the outer cards tilt about a point below them and swing out ~12 % of their width: keep that inside the tray
    var span = Math.min(W0 - cw * 1.3 - 8, (n - 1) * cw * 0.92), step = n > 1 ? span / (n - 1) : 0
    for (var i = 0; i < n; i++) {
      var k = i - (n - 1) / 2, el = cards[i]
      el.style.setProperty('--x', (k * step).toFixed(1) + 'px')
      el.style.setProperty('--r', (n > 1 ? k * Math.min(5, 22 / n) : 0).toFixed(2) + 'deg')
      el.style.setProperty('--y', (k * k * 1.6).toFixed(1) + 'px')
      el.style.zIndex = String(10 + i)
    }
  }
  if (W.addEventListener) W.addEventListener('resize', function () { if (S.root && S.st) Array.prototype.forEach.call(S.root.querySelectorAll('.gc-hand'), layoutHand) })
  function render () {
    var st = S.st; if (!st || !S.root || !$('.gc-table')) return
    var pvp = S.mode === 'pvp', me = st.players[S.view], op = st.players[1 - S.view]
    var turnP = st.phase === 'turn' && !S.busy && (pvp || st.active === S.view) ? st.active : -1   // the seat that may move now
    var L = turnP >= 0 ? E.legal(st) : []
    $('.gc-table').classList.toggle('p2turn', pvp && st.active === 1 && st.phase !== 'over')
    S.lpSeen = S.lpSeen || {}
    ;[['op', op], ['me', me]].forEach(function (x) {
      var side = $('.gc-side.' + x[0]), P = x[1], pi = st.players.indexOf(P)
      side.querySelector('.gc-who').textContent = S.mode === 'adv' && x[0] === 'me' ? 'Kamu' : P.name
      var fimg = side.querySelector('.gc-face img'), fsrc = faceOf(pi), ff = faceFit(fsrc)
      if (fimg.getAttribute('src') !== fsrc) { fimg.setAttribute('src', fsrc); fimg.className = ff.cls; fimg.style.cssText = ff.css }
      side.classList.toggle('live', pvp && pi === st.active && st.phase !== 'over')
      var sbar = side.querySelector('.gc-starbar')
      if (sbar) {
        var sb = ''; for (var si = 0; si < E.RULES.STAR_MAX; si++) sb += '<i class="gc-star' + (P.active && si < P.active.star ? ' on' : '') + '"></i>'
        sbar.innerHTML = sb; sbar.setAttribute('aria-label', 'Bintang Tenaga ' + (P.active ? P.active.star : 0) + ' dari ' + E.RULES.STAR_MAX)
      }
      zoneRender(pi)
      var vh = S.vh && S.vh[pi]
      lpTo(side, pi, vh ? vh.lp : P.lp)
      var left = (P.active ? 1 : 0) + P.hand.concat(P.deck).filter(function (x) { return E.def(st, x).cat === 'mon' }).length, lo = ''
      for (var k = 0; k < C.TEAM_SIZE; k++) lo += '<i class="' + (k < left ? 'on' : '') + '"></i>'
      side.querySelector('.gc-left').innerHTML = lo; side.querySelector('.gc-left').setAttribute('aria-label', 'Jagoan tersisa ' + left)
      var slot = $('.gc-slot.' + x[0])
      // the view hold: until an event is played, this seat shows what it showed before the command (HP, LP, a fainted
      // Pokemon, an empty slot), never the engine's final state
      var A = P.active
      if (vh) A = !vh.act ? null : (P.active && P.active.inst === vh.act.inst ? Object.assign({}, P.active, { hp: vh.act.hp, maxHp: vh.act.maxHp }) : vh.act)
      if (A) {
        var d = E.def(st, A.inst), S0 = A.status, b = []
        S.lastMon = S.lastMon || {}; S.lastMon[pi] = { slug: (A.form && A.form.slug) || d.slug, type: d.type }   // the legend round shows it even after a KO
        if (S0.shield) b.push('<span class="gc-badge shield">Perisai ' + S0.shield + '</span>')
        if (S0.stun) b.push('<span class="gc-badge stun">Pusing</span>')
        if (S0.down) b.push('<span class="gc-badge down">Lemas -' + S0.down + '</span>')
        if (P.boost) b.push('<span class="gc-badge boost">Jurus +' + P.boost + '</span>')
        if (P.poison) b.push('<span class="gc-badge poison">Racun ' + P.poison + '</span>')
        if (P.skip) b.push('<span class="gc-badge">Ngantuk</span>')
        // PRD-92: a held jagoan (cannot attack) lies sideways with its condition drawn on it
        if (S0.cond && COND[S0.cond]) b.push('<span class="gc-badge c-' + S0.cond + '">' + COND[S0.cond].name + (S0.cond === 'sleep' ? '' : ' ' + S0.condT) + '</span>')
        if (S0.ail && COND[S0.ail]) b.push('<span class="gc-badge c-' + S0.ail + '">' + COND[S0.ail].name + ' ' + S0.ailT + '</span>')
        if (S0.mirror) b.push('<span class="gc-badge c-mirror">Cermin</span>')
        var toolI = zv().t[pi], toolD = toolI ? E.def(st, toolI) : null
        if (toolD) b.push('<span class="gc-badge tool">' + esc(toolD.effect === 'sabuk' ? 'Sabuk +1' : 'Gelang') + '</span>')
        var sideways = !!(S0.cond && COND[S0.cond] && COND[S0.cond].side) || !!P.skip
        var frac = A.hp / A.maxHp
        var live = A
        if (S.hold && S.hold.inst === live.inst) live = Object.assign({}, live, S.hold.live)   // evolution not revealed yet
        slot.innerHTML = monCard(d, live, { inst: A.inst, attacks: !!P.active && A.inst === P.active.inst && (pvp ? pi === st.active : x[0] === 'me') }) +
          '<div class="gc-cond-fx" aria-hidden="true">' + condFx(S0.cond, S0.ail) + '</div>' +
          '<div class="gc-badges">' + b.join('') + '</div>' + hpBar(x[0], A.inst, frac, live.hp, live.maxHp)
        var was = slot.getAttribute('data-held') === '1'
        slot.classList.toggle('held', sideways); slot.setAttribute('data-held', sideways ? '1' : '0')
        slot.setAttribute('data-cond', S0.cond || ''); slot.setAttribute('data-ail', S0.ail || '')
        // turning: the card arrives at its old angle and turns, so the child sees it lie down or stand up
        var gk = slot.querySelector('.gk')
        // the badges and the condition drawing follow the CARD, not the slot (on a tablet the slot is far wider than the card)
        if (gk) { slot.style.setProperty('--gkL', gk.offsetLeft + 'px'); slot.style.setProperty('--gkT', gk.offsetTop + 'px'); slot.style.setProperty('--gkW', gk.offsetWidth + 'px')
          slot.style.setProperty('--gkH', gk.offsetHeight + 'px'); slot.style.setProperty('--gkR', Math.max(0, slot.clientWidth - gk.offsetLeft - gk.offsetWidth) + 'px') }
        if (gk && was !== sideways && !reduced()) anim(gk, [{ rotate: was ? '90deg' : '0deg', scale: was ? '.714' : '1' }, { rotate: sideways ? '90deg' : '0deg', scale: sideways ? '.714' : '1' }], 420, EASE5)
      } else { slot.innerHTML = ''; slot.classList.remove('held'); slot.setAttribute('data-held', '0'); slot.removeAttribute('data-cond'); slot.removeAttribute('data-ail') }
    })
    arenaRender(zv())
    drainTrails()
    var fd = E.fieldDef(st)
    var fl = $('.gc-field')
    fl.innerHTML = ''   // owner 2026-12-12: no "4 dtk +2" strip on the table; the answer timer bar shows it
    // hands: one tray per seat in Lawan Teman (player 2's tray at the top, turned to face them); only the live seat's
    // cards and Selesai answer, the other tray rests dimmed
    var tip = turnP >= 0 ? coachTip(L) : null
    S.tip = tip
    Array.prototype.forEach.call(S.root.querySelectorAll('.gc-tray'), function (tray) {
      var pi = +tray.getAttribute('data-p'), P = st.players[pi], on = pi === turnP, hand = tray.querySelector('.gc-hand'), end = tray.querySelector('.gc-end')
      tray.classList.toggle('on', on)
      hand.innerHTML = P.hand.map(function (inst) {
        var can = on && L.some(function (c) { return c.card === inst })
        return cardHTML(inst, {}).replace('class="gk ', 'class="gk ' + (can ? 'can ' : 'no ') + (on && tip && tip.card === inst ? 'tip ' : ''))
      }).join('')
      end.disabled = !on
      end.classList.toggle('tip', !!(on && !tip))
      // PRD-87d deck socket: the cards still to draw; the hand's label carries the same number for screen readers
      var n = P.deck.length
      hand.setAttribute('aria-label', (hand.getAttribute('aria-label') || '').replace(/, dek \d+ kartu$/, '') + ', dek ' + n + ' kartu')
      layoutHand(hand)
    })
    pilesRender(st)
    // the live seat's card is its attack button
    var mc = turnP >= 0 ? slotCard(turnP) : null
    if (mc) { var canA = L.some(function (c) { return c.type === 'attack' || c.type === 'finale' }); mc.classList.toggle('can-atk', canA); mc.classList.toggle('tip', !!(tip && tip.type === 'attack')) }
    // steps + coach
    $('.gc-coach').textContent = !pvp && st.active !== S.view ? op.name + ' sedang berpikir...' : (tip ? (pvp ? st.players[st.active].name + ': ' : '') + tip.text : '')
    fitText(S.root)
    // CI 2026-12-14 (v65.99e, f): Venusaur / Penyembur Api cut at 1280x800 on the CI runner only. The fit is measured
    // once per render; a card that changes width afterwards (layout settling, a late font) keeps text sized for the old
    // width. Fit again whenever a card's size or the fonts change.
    watchFit()
  }
  var fitWatch = null, fitQueued = false
  function refitSoon () {
    if (fitQueued) return
    fitQueued = true
    requestAnimationFrame(function () { fitQueued = false; if (S.root && S.root.isConnected) fitText(S.root) })
  }
  var fitMut = null
  function watchFit () {
    // overlays (pick, promote, questions) are added after the render: watch what enters the root as well
    if (fitMut && fitMut.root !== S.root) { fitMut.disconnect(); fitMut = null }   // the root is rebuilt on every open
    if (!fitMut && typeof MutationObserver === 'function') {
      fitMut = new MutationObserver(function (list) { if (list.some(function (m) { return m.addedNodes.length })) { observeText(); refitSoon() } })
      fitMut.root = S.root
      fitMut.observe(S.root, { childList: true, subtree: true })
    }
    observeText()
    if (document.fonts && !watchFit.fonts) { watchFit.fonts = true; document.fonts.addEventListener('loadingdone', refitSoon) }   // any face that arrives later
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(refitSoon)
  }
  function observeText () {
    if (typeof ResizeObserver === 'function') {
      if (!fitWatch) fitWatch = new ResizeObserver(refitSoon)
      fitWatch.disconnect()
      // watch the text boxes themselves: a sibling that grows (HP, evolution pips, a late icon) narrows them while the
      // card keeps its size (CI 2026-12-14: Mega Charizard X at 320x568, box 58 px, text 72 px, never refitted)
      Array.prototype.forEach.call(S.root.querySelectorAll('.gk-n, .gk-an, .gk-foot > span:first-child'), function (el) { fitWatch.observe(el) })
    }
  }

  function coachTip (L) {
    var t = coachTip0(L), st = S.st, me = st.players[st.active], hc = me.active && me.active.status && me.active.status.cond
    // PRD-92: a held jagoan lies sideways; the coach line says why it cannot attack, before any suggestion
    var say = { guard: 'Jagoanmu bertahan giliran ini.', para: 'Jagoanmu lumpuh giliran ini.', seal: 'Jagoanmu disegel giliran ini.', sleep: 'Jagoanmu tertidur.' }[hc]
    if (t && say) t = Object.assign({}, t, { text: say + ' ' + t.text })
    return t
  }
  function coachTip0 (L) {
    var st = S.st, me = st.players[st.active], op = st.players[1 - st.active]
    var c = E.ai(JSON.parse(JSON.stringify(st)), 'juara', 1)
    if (!c) return null
    // Jurus Pamungkas is pointed out before any card tip (it is once per duel and easy to miss); a plain K.O. still wins
    if (c.type !== 'attack' && !E.finaleWhy(st)) c = { type: 'finale' }
    if (c.type === 'finale') return { type: 'attack', attack: -1, text: 'Jurus Pamungkas siap! Ketuk jagoanmu: 3 soal beruntun, benar semua = ' + E.RULES.FIN_ALL + '.' }
    if (c.type === 'attack') {
      var d = E.def(st, me.active.inst), a = d.attacks[c.attack], pv = E.preview(st, c.attack)
      var od = op.active ? E.def(st, op.active.inst) : null
      return { type: 'attack', attack: c.attack, text: 'Ketuk jagoanmu, pilih ' + a.name + '.' + (pv.superEff && od ? ' ' + typeName(od.type) + ' kalah sama ' + typeName(d.type) + '!' : ' Cepat dan benar = ' + pv.right + ' kerusakan.') }
    }
    if (c.type === 'playSup') { var s = E.def(st, c.card); return { type: 'card', card: c.card, text: 'Coba kartu ' + s.name + ': ' + s.text.charAt(0).toLowerCase() + s.text.slice(1) + '.' } }
    if (c.type === 'playMon') { var m = E.def(st, c.card); return { type: 'card', card: c.card, text: 'Turunkan ' + m.name + ', tipenya lebih kuat di sini.' } }
    var strong = me.active && E.def(st, me.active.inst).attacks[1]
    if (strong && me.active.star < strong.cost) return { type: 'end', text: 'Bintangmu kurang untuk ' + strong.name + '. Ketuk Selesai untuk mengumpulkan bintang.' }
    return { type: 'end', text: 'Ketuk Selesai.' }
  }

  /* ── input ───────────────────────────────────────────────────────────── */
  function onMove (e) {
    var card = e.target.closest && e.target.closest('.gc-slot .gk, .gc-over .gk')
    if (S.lit && S.lit !== card) { var o = S.lit; o.classList.add('gk-idle'); o.style.removeProperty('--rx'); o.style.removeProperty('--ry'); o.style.removeProperty('--lx'); o.style.removeProperty('--ly'); S.lit = null }
    if (!card || reduced()) return
    var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    card.classList.remove('gk-idle'); S.lit = card
    card.style.setProperty('--lx', (x * 100).toFixed(1) + '%'); card.style.setProperty('--ly', (y * 100).toFixed(1) + '%')
    card.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(2) + 'deg'); card.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg')
  }
  function onClick (e) {
    var b = e.target.closest('[data-act],.gc-hand .gk[data-inst]')
    if (!b) { var pk = e.target.closest('.gc-slot.op .gk'); if (pk && S.st && !S.busy && !S.root.querySelector('.gc-over')) peek(pk); return }
    if (!S.root.contains(b)) return
    var act = b.getAttribute('data-act')
    if (act === 'exit') return exit()
    if (act === 'pack') { var two = !!S.root.querySelector('[data-scr="team2"]'), pid = b.getAttribute('data-pid'); if (two) S.packs[1] = pid; else { S.save.pack = pid; store() } return showStart(two ? 'team2' : 'team') }
    if (act === 'team-next' || act === 'to-mode') { if (S.mode !== 'pvp') return showList(); S.packs[1] = S.packs[1] || pack().id; return showStart('team2') }
    if (act === 'start-team') return showStart('team')
    if (act === 'album') { S.prize = null; return showAlbum() }
    if (act === 'alb-card') return showCard(b.getAttribute('data-slug'), b)
    if (act === 'pk-flip') return flip(+b.getAttribute('data-i'))
    if (act === 'pk-tear') return tear()
    if (act === 'alb-gen') { S.albGen = +b.getAttribute('data-g') || 0; return S.root.querySelector('.gc-alb') ? albFill() : showAlbum() }
    if (act === 'fav') {
      var fs = b.getAttribute('data-slug'), F = favs(), now = !F[fs]
      if (now) F[fs] = 1; else delete F[fs]
      store()
      if (W.DuniaKit) W.DuniaKit.heart(b, now); else b.setAttribute('aria-pressed', String(now))
      var ft = S.root.querySelector('.gc-gen[data-g="' + FAV_TAB + '"] small'); if (ft) ft.textContent = Object.keys(F).length
      if ((S.albGen || 0) === FAV_TAB) albFill()
      var sl = S.root.querySelector('.gc-alb-slot[data-slug="' + fs + '"]'); if (sl) sl.classList.toggle('fav', now)
      return
    }
    if (act === 'pk-all') { S.prize.cards.forEach(function (c, i) { setTimeout(function () { flip(i) }, reduced() ? 0 : i * 260) }); return }
    if (act === 'pk-done') { var toCup = S.prize && S.prize.cup; S.prize = null; return toCup ? showCup() : showStart('mode') }
    if (act === 'mine') { S.pickMine = null; S.mineGen = 0; S.mineTypes = []; S.mineFrom = S.root.querySelector('[data-scr="team2"]') ? 'team2' : 'team'; return showMine() }
    if (act === 'mine-back') { S.pickMine = null; return showStart(S.mineFrom || 'team') }
    if (act === 'mine-pick') {
      var sl = b.getAttribute('data-slug'), at = S.pickMine.indexOf(sl), cap = mineNeed()
      if (at >= 0) S.pickMine.splice(at, 1)
      else if (S.pickMine.length < cap) S.pickMine.push(sl)
      else { var tr = S.root.querySelector('.gc-team'); anim(tr, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], 300); return mineSync('Timmu sudah ' + cap + '. Ketuk kartu di tim untuk mengeluarkannya.') }
      try { if (W.SFXEngine && soundOn()) W.SFXEngine.click() } catch (e) {}
      mineSync(); return
    }
    if (act === 'tsel') {
      var tk = b.getAttribute('data-k'), tp = +b.getAttribute('data-p') || 0
      if (S.mode === 'pvp') { S.tsel = S.tsel || []; S.tsel[tp] = tk } else { S.save.tsel = tk; store() }
      var row = b.closest('.gc-tdeck'); if (row) row.outerHTML = tdeckRow(tp)
      try { W.SFXEngine && W.SFXEngine.play && W.SFXEngine.play('click') } catch (e) {}
      return
    }
    if (act === 'deck') { S.deckFrom = S.root.querySelector('[data-scr="team2"]') ? 'team2' : 'team'; return showDeck(+b.getAttribute('data-p') || 0) }
    if (act === 'deck-back') return showStart(S.deckFrom || 'team')
    if (act === 'deck-preset') { S.deckEdit = C.PRESET[b.getAttribute('data-k')].ids.slice(); return deckSync('Dek ' + C.PRESET[b.getAttribute('data-k')].name + ' dimuat. Ubah sesukamu.') }
    if (act === 'deck-add' || act === 'deck-sub') {
      var did = b.getAttribute('data-id')
      if (act === 'deck-sub') { var at2 = S.deckEdit.lastIndexOf(did); if (at2 >= 0) S.deckEdit = S.deckEdit.slice(0, at2).concat(S.deckEdit.slice(at2 + 1)) }
      else if (!b.disabled) S.deckEdit = S.deckEdit.concat(did)
      try { W.SFXEngine && W.SFXEngine.play && W.SFXEngine.play('click') } catch (e) {}
      return deckSync()
    }
    if (act === 'deck-save') {
      if (C.deckCheck(S.deckEdit)) return deckSync()
      S.save.tdeck = S.deckEdit.slice()
      if (S.mode === 'pvp') { S.tsel = S.tsel || []; S.tsel[S.deckFor] = 'mine' } else S.save.tsel = 'mine'
      store(); return showStart(S.deckFrom || 'team')
    }
    if (act === 'mine-gen') { S.mineGen = +b.getAttribute('data-g') || 0; return mineFill() }
    if (act === 'mine-type') {
      var tt = b.getAttribute('data-t'), cur = (S.mineTypes || []).slice(), ti = cur.indexOf(tt)
      S.mineTypes = !tt ? [] : (ti >= 0 ? cur.filter(function (x) { return x !== tt }) : cur.concat(tt))
      try { W.SFXEngine && W.SFXEngine.play && W.SFXEngine.play('click') } catch (e) {}
      return mineFill()
    }
    if (act === 'mine-save') {
      S.save.mine = S.pickMine.slice(); S.pickMine = null
      if (S.mineFrom === 'team2') S.packs[1] = 'mine'; else S.save.pack = 'mine'
      store(); return showStart(S.mineFrom || 'team')
    }
    if (act === 'start-mode' || act === 'start-back') return showStart('mode')
    // back from a cup match's team pick: the match is not played, it stays next in the bracket
    if (act === 'start-names') { var cq = cupPlaying(); if (cq) { S.save.cup = W.GCCup.record(cq, cq.playing, null); store(); return showCup() } return showStart('names') }
    if (act === 'adv') { S.mode = 'adv'; return showStart('team') }
    if (act === 'pvp') { var cz = cupPlaying(); if (cz) { S.save.cup = W.GCCup.record(cz, cz.playing, null); store() } S.mode = 'pvp'; return showStart('names') }
    if (act === 'cup') { var cc = cupNow(); return cc && cc.champ == null ? showCup() : showCupNames() }
    if (act === 'cup-av') { readCupNames(); cupDraft()[+b.getAttribute('data-p')].av = b.getAttribute('data-av'); return showCupNames() }
    if (act === 'cup-go') { readCupNames(); S.save.cup = W.GCCup.create(cupDraft()); S.cupDraft = null; store(); return showCup() }
    if (act === 'cup-play') { var c0 = cupNow(); if (!c0 || W.GCCup.next(c0) < 0) return showCup(); S.save.cup = W.GCCup.start(c0, W.GCCup.next(c0)); store(); S.mode = 'pvp'; return showStart('team') }
    if (act === 'cup-new') { S.cupDraft = null; cupDraft(); S.save.cup = null; store(); return showCupNames() }
    if (act === 'av') { readNames(); pvpCfg().av[+b.getAttribute('data-p')] = b.getAttribute('data-av'); store(); return showStart('names') }
    if (act === 'names-next') { readNames(); store(); return showStart('team') }
    if (act === 'pvp-go') return startDuel(null, false, 'pvp')
    if (act === 'pick') { var ai2 = +b.getAttribute('data-i'); b.closest('.gc-over').remove(); return send({ type: 'attack', attack: ai2 }) }
    if (act === 'finale') { b.closest('.gc-over').remove(); return send({ type: 'finale' }) }
    if (act === 'list') return S.mode === 'pvp' ? showStart('mode') : showList()
    if (act === 'resume') return startDuel(S.save.battle.tid, true)
    if (act === 'gym') { var t = trainer(b.getAttribute('data-tid')); if (!t || !unlocked(t)) return; return showVs(t.id) }
    if (act === 'diff') return pickDiff(b.getAttribute('data-d'))
    if (act === 'start') return startDuel(b.getAttribute('data-tid'), false)
    if (act === 'again') return startDuel(S.tid, false, S.mode)
    if (act === 'quit') { store(); return S.mode === 'pvp' ? (cupPlaying() ? showCup() : showStart('mode')) : showList() }
    if (act === 'close') { var ov = b.closest('.gc-over'); if (ov && ov.__close) return ov.__close(); if (ov) ov.remove(); return }
    if (act === 'zone') return showZone(+b.getAttribute('data-p'))
    if (act === 'arena') return showZone(0, true)
    if (act === 'deck-tab') { S.deckTab = b.getAttribute('data-k') || ''; return deckTabs() }
    if (!S.st || S.busy) return
    if (S.mode === 'pvp') { var seat = seatOf(b); if (seat !== null && seat !== S.st.active) return } else if (S.st.active !== S.view) return
    if (act === 'atk') return attackPick(b)
    if (act === 'end') return send({ type: 'endTurn' })
    if (act === 'trash') return showTrash(+b.getAttribute('data-p'))
    if (act === 'use') { var inst = b.getAttribute('data-inst'), kind = b.getAttribute('data-kind'), tg = b.getAttribute('data-target'); b.closest('.gc-over').remove(); var uc = { type: kind, card: inst }; if (tg) uc.target = tg; return send(uc) }
    if (b.matches('.gc-hand .gk[data-inst]')) return preview(b.getAttribute('data-inst'), b)
  }
  // which seat a table control belongs to: a tray's own cards and Selesai, or a seat's card on the arena
  function seatOf (el) {
    var tray = el.closest('.gc-tray'); if (tray) return +tray.getAttribute('data-p')
    var slot = el.closest('.gc-slot'); if (slot) return slot.classList.contains('me') ? S.view : 1 - S.view
    return null
  }
  // PRD-87e: a Tebak Tipe choice in its type colour with a label that reads >= 4.5:1 (white on Listrik yellow was
  // 2.6:1, on Air blue 4.0:1): ink on a light colour; white on a dark one; a mid colour is darkened in 6 % steps
  // until white reads (same hue, a shade deeper)
  function chipColours (hex) {
    var n = parseInt(hex.slice(1), 16), rgb = [n >> 16, n >> 8 & 255, n & 255]
    var lum = function (c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]) }
    var L = lum(rgb)
    if ((L + 0.05) / 0.066 >= 4.5 && 1.05 / (L + 0.05) < 4.5 && L > 0.35) return { bg: hex, fg: 'var(--gc-ink)' }
    for (var k = 0; k < 12 && 1.05 / (lum(rgb) + 0.05) < 4.5; k++) rgb = rgb.map(function (v) { return Math.round(v * 0.94) })
    return { bg: 'rgb(' + rgb.join(',') + ')', fg: '#fff' }
  }
  function typeChoice (t) {
    var c = chipColours(C.TYPE_COLOR[t])
    return '<button type="button" class="gc-choice type" data-v="' + t + '" style="background:' + c.bg + ';color:' + c.fg + '">' + esc(typeName(t))
  }
  // PRD-100 §4.3: the rival's face-up Kartu Jaga that would answer this attack, as its own icon beside the number
  function hintBadge (st, i) {
    var g = E.guardHint ? E.guardHint(st, i) : null
    if (!g) return ''
    return '<span class="gc-hint" role="img" aria-label="Kartu Jaga lawan, ' + esc(g.name) + ', menjawab jurus ini" style="--t:' + (SUP_COLOR[g.effect] || '#777') + '"><svg viewBox="0 0 64 64" aria-hidden="true">' + (SUP_SVG[g.effect] || '') + '</svg></span>'
  }
  // tap my card: big attack buttons (the card's own rows are labels, too small for a finger)
  function attackPick (el) {
    var st = S.st, me = st.players[st.active], d = E.def(st, me.active.inst), f = me.active.form || {}, tip = S.tip
    var L = E.legal(st).filter(function (c) { return c.type === 'attack' }), fin = !E.finaleWhy(st)
    if (!L.length && !fin) return refuse(el, E.why(st, { type: 'attack', attack: 0, p: st.active }) || 'needStar')
    var ov = overlay('<div class="gc-atkpick" role="dialog" aria-label="Pilih jurus"><div class="gc-ql" style="color:#fff">' + esc(f.name || d.name) + ' · Bintang ' + me.active.star + '</div>' +
      d.attacks.map(function (a, i) {
        var pv = E.preview(st, i), can = L.some(function (c) { return c.attack === i })
        return '<button type="button" class="gc-atkbtn' + (tip && tip.type === 'attack' && tip.attack === i ? ' tip' : '') + '" data-act="pick" data-i="' + i + '"' + (can ? '' : ' disabled') + '>' +
          '<span class="gk-cost">' + pips(a.cost) + '</span><span class="gc-an2">' + atkName(a) + '<span class="gc-need">' + (can ? 'Cepat dan benar = ' + pv.right : 'Butuh ' + a.cost + ' bintang') + '</span></span>' + hintBadge(st, i) + '<b>' + pv.right + '</b></button>'
      }).join('') +
      // PRD-92 Jurus Pamungkas: only while it is open (LP <= FIN_LP, rival FIN_GAP+ ahead, once per duel)
      (fin ? '<button type="button" class="gc-atkbtn gc-fin' + (tip && tip.attack === -1 ? ' tip' : '') + '" data-act="finale"><span class="gk-cost gc-fin-ic" aria-hidden="true">' + finIcon() + '</span><span class="gc-an2">Jurus Pamungkas<span class="gc-need">3 soal beruntun, sekali per duel</span></span><b>' + E.RULES.FIN_ALL + '</b></button>' : '') +
      '<button type="button" class="gc-btn ghost" data-act="close">Batal</button></div>')
    fitText(ov)
  }
  // tap the rival's arena card: the same card, large (on a phone on its side it is ~78 px wide and cannot be read);
  // read-only, so it opens on either player's turn
  function peek (el) {
    var c = el.cloneNode(true)
    c.removeAttribute('data-act'); c.removeAttribute('role'); c.removeAttribute('tabindex'); c.style.removeProperty('--rx'); c.style.removeProperty('--ry')
    var ov = overlay('<div class="gc-peek" role="dialog" aria-label="Kartu lawan"></div>')
    ov.firstChild.appendChild(c)
    ov.firstChild.insertAdjacentHTML('beforeend', '<button type="button" class="gc-btn ghost" data-act="close">Tutup</button>')
    fitText(ov)
    ov.querySelector('[data-act="close"]').focus()
  }
  function refuse (el, why) {
    $('.gc-coach').textContent = WHY[why] || 'Belum bisa sekarang.'
    anim(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], 180, 'linear')
  }
  function preview (inst, el) {
    var d = E.def(S.st, inst), kind = d.cat === 'mon' ? 'playMon' : 'playSup'
    var why = E.why(S.st, { type: kind, card: inst, p: S.st.active })
    if (why) return refuse(el, why)
    var label = d.cat === 'mon' ? (S.st.players[S.st.active].active ? 'Ganti ke jagoan ini' : 'Turunkan ke arena') : 'Pakai kartu'
    // PRD-100 Sapu Bersih: the child chooses what to sweep away (one button per target that exists)
    var SAPU = { guard: 'Buang Kartu Jaga lawan', tool: 'Buang alat lawan', arena: 'Buang arena' }
    var go = d.effect === 'sapu' && E.sapuTargets
      ? '<div class="gc-sapu">' + E.sapuTargets(S.st, S.st.active).map(function (t) { return '<button type="button" class="gc-btn" data-act="use" data-kind="' + kind + '" data-inst="' + inst + '" data-target="' + t + '">' + SAPU[t] + '</button>' }).join('') + '</div>'
      : '<button type="button" class="gc-btn" data-act="use" data-kind="' + kind + '" data-inst="' + inst + '">' + label + '</button>'
    var ov = overlay(cardHTML(inst, {}) + '<div class="gc-row"><button type="button" class="gc-btn ghost" data-act="close">Batal</button>' + (d.effect === 'sapu' ? '' : go) + '</div>' + (d.effect === 'sapu' ? go : ''))
    fitText(ov)
    var t = ov.querySelector('[data-act="use"]'); if (t) t.focus()
    if (W.speak && d.text) { try { W.speak(d.name + '. ' + d.text) } catch (e) {} }
  }

  /* ── sending commands and the computer's turn ────────────────────────── */
  function send (cmd) {
    if (S.busy) return Promise.resolve()
    cmd.p = S.st.active; cmd.id = 'u' + (++S.uid) + '-' + S.st.turn
    snapActives(); var r = E.apply(S.st, cmd)
    if (!r.ok) { $('.gc-coach').textContent = WHY[r.reason] || 'Belum bisa sekarang.'; return Promise.resolve() }
    S.st = r.state; store()
    S.busy = true; holdView(); holdEvolution(r.events); S.th = trashDelta(r.events); render()
    return play(r.events).then(function () {
      S.busy = false
      return after()
    })
  }
  function after () {
    var st = S.st
    if (!st) return
    if (st.phase === 'over') return legend()
    if (S.mode === 'pvp' || st.active === S.view) {
      if (st.phase === 'challenge') return askMath()
      if (st.phase === 'typequiz') return askType()
      if (st.phase === 'wake') return askWake()
      if (st.phase === 'finale') return askFinale()
      if (st.phase === 'weather') return askWeather()
      if (st.phase === 'promote') return askPromote()
      render(); return
    }
    return aiLoop()
  }
  function aiLoop () {
    var t = trainer(S.tid), lvl = t ? gymLevel(t) : 'pemula'
    if (!S.st || S.st.phase === 'over' || S.st.active !== 1 || S.mode !== 'adv') return after()
    render()
    var cmd = E.ai(S.st, lvl, undefined, undefined, S.diff || undefined)
    var pre = S.st.phase === 'challenge' || S.st.phase === 'finale' ? thinking(t.name + ' menjawab...') : wait(reduced() ? 120 : 520)
    return pre.then(function () {
      cmd.id = 'a' + (++S.uid); snapActives(); var r = E.apply(S.st, cmd)
      if (!r.ok) { r = E.apply(S.st, { type: 'endTurn', p: 1, id: 'a' + (++S.uid) }) }
      S.st = r.state; store(); S.busy = true; holdEvolution(r.events); S.th = trashDelta(r.events)
      return play(r.events)
    }).then(function () { S.busy = false; return aiLoop() })
  }
  function thinking (text) {
    var mid = $('.gc-mid'); if (!mid) return wait(600)
    mid.innerHTML = '<div class="gc-q" style="width:auto;padding:12px 18px"><span class="gc-ql">' + esc(text) + '</span></div>'
    return wait(reduced() ? 200 : 900).then(function () { mid.innerHTML = '' })
  }

  /* ── questions ───────────────────────────────────────────────────────── */
  function level () { var n = Object.keys(S.save.badges).length; return Math.max(1, Math.floor(n / 4) + 1) }
  function mathQ () {
    if (typeof W.makeMathQuestion === 'function') { var q = W.makeMathQuestion(level(), 20, 'easy'); return { q: q.q, ans: q.ans, choices: q.choices } }
    var a = 1 + Math.floor(Math.random() * 5), b = 1 + Math.floor(Math.random() * 5), ans = a + b
    return { q: a + ' + ' + b + ' = ?', ans: ans, choices: [ans, ans + 1, ans - 1, ans + 2].sort(function () { return Math.random() - 0.5 }) }
  }
  function faceP2 () { return !!(S.st && S.mode === 'pvp' && S.st.active === 1 && S.st.phase !== 'over') }
  function overlay (html) { var ov = document.createElement('div'); ov.className = 'gc-over' + (faceP2() ? ' flip' : ''); ov.innerHTML = html; S.root.appendChild(ov); return ov }
  function askMath () {
    var q = mathQ(); S.ans = String(q.ans)   // test seam: GymCard.answer()
    var pv = E.preview(S.st, S.st.pending.attack), d = E.def(S.st, S.st.players[S.st.active].active.inst), atk = d.attacks[S.st.pending.attack]
    var R = E.RULES
    var ov = overlay('<div class="gc-q" role="dialog" aria-label="Soal"><div class="gc-ql">' + esc(atk.name) + ' · cepat dan benar = ' + pv.right + '</div>' +
      '<div class="gc-timer" aria-hidden="true"><i></i><span class="gc-tl">+' + R.SPEED_FAST + '</span></div>' +
      '<div class="gc-qt">' + esc(String(q.q).replace(/\s*=\s*\?\s*$/, '')) + ' = ?</div><div class="gc-choices">' +
      q.choices.map(function (c) { return '<button type="button" class="gc-choice" data-v="' + esc(c) + '">' + esc(c) + '</button>' }).join('') + '</div></div>')
    var t0 = performance.now(), bar = ov.querySelector('.gc-timer i'), tl = ov.querySelector('.gc-tl'), raf = 0
    ;(function tick () {
      var ms = performance.now() - t0, k = Math.max(0, 1 - ms / R.SPEED_OK_MS)
      bar.style.transform = 'scaleX(' + k + ')'
      var step = ms <= R.SPEED_FAST_MS ? 2 : (ms <= R.SPEED_OK_MS ? 1 : 0)
      ov.querySelector('.gc-timer').setAttribute('data-s', step); tl.textContent = '+' + step
      if (ov.isConnected && step) raf = requestAnimationFrame(tick)
    })()
    return new Promise(function (res) {
      ov.addEventListener('click', function h (e) {
        var b = e.target.closest('.gc-choice'); if (!b) return
        ov.removeEventListener('click', h); cancelAnimationFrame(raf)
        var ms = Math.round(performance.now() - t0)
        var right = String(b.getAttribute('data-v')) === String(q.ans)
        ov.querySelectorAll('.gc-choice').forEach(function (x) { if (String(x.getAttribute('data-v')) === String(q.ans)) x.classList.add('right'); else if (x === b) x.classList.add('wrong') })   // owner 2026-12-14: a wrong pick is red, in every game
        if (!right) ov.querySelector('.gc-ql').textContent = 'Jawabannya ' + q.ans + '. Hampir!'
        if (right) { var sp = E.speedBonus(ms); ov.querySelector('.gc-ql').textContent = sp === 2 ? 'Cepat sekali! +2' : (sp === 1 ? 'Benar! +1' : 'Benar!') }
        wait(right ? 420 : 1100).then(function () { ov.remove(); res(send({ type: 'answer', correct: right, ms: ms })) })
      })
    })
  }
  // PRD-92 sleep: the turn opens with a wake question; right = awake now (and may attack), wrong = asleep this turn
  function askWake () {
    var q = mathQ(); S.ans = String(q.ans)   // test seam: GymCard.answer()
    var me = S.st.players[S.st.active], nm = me.active ? (E.def(S.st, me.active.inst) || {}).name : 'Jagoan'
    var ov = overlay('<div class="gc-q gc-wake" role="dialog" aria-label="Soal bangun"><div class="gc-ql">' + esc(nm) + ' tertidur. Jawab benar untuk membangunkannya!</div>' +
      '<div class="gc-qt">' + esc(String(q.q).replace(/\s*=\s*\?\s*$/, '')) + ' = ?</div><div class="gc-choices">' +
      q.choices.map(function (c) { return '<button type="button" class="gc-choice" data-v="' + esc(c) + '">' + esc(c) + '</button>' }).join('') + '</div></div>')
    return new Promise(function (res) {
      ov.addEventListener('click', function h (e) {
        var b = e.target.closest('.gc-choice'); if (!b) return
        ov.removeEventListener('click', h)
        var right = String(b.getAttribute('data-v')) === String(q.ans)
        ov.querySelectorAll('.gc-choice').forEach(function (x) { if (String(x.getAttribute('data-v')) === String(q.ans)) x.classList.add('right'); else if (x === b) x.classList.add('wrong') })
        ov.querySelector('.gc-ql').textContent = right ? nm + ' bangun!' : 'Jawabannya ' + q.ans + '. ' + nm + ' masih tidur giliran ini.'
        wait(right ? 520 : 1200).then(function () { ov.remove(); res(send({ type: 'wake', correct: right })) })
      })
    })
  }
  // PRD-92 Jurus Pamungkas: FIN_Q quick questions in a row (one 'finAnswer' each); the pips show how far along it is
  function finIcon () { return '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="#FFD54A" stroke="#7A1A0C" stroke-width="1.4" stroke-linejoin="round"/></svg>' }
  function askFinale () {
    var q = mathQ(); S.ans = String(q.ans)   // test seam: GymCard.answer()
    var R = E.RULES, F = S.st.pending || { n: 0, right: 0, marks: [] }, n = F.n, mk = F.marks || []
    var pips = ''; for (var i = 0; i < R.FIN_Q; i++) pips += '<i class="' + (i < n ? (mk[i] ? 'ok' : 'no') : (i === n ? 'now' : '')) + '"></i>'
    var ov = overlay('<div class="gc-q gc-finq" role="dialog" aria-label="Jurus Pamungkas"><div class="gc-ql">Jurus Pamungkas · soal ' + (n + 1) + ' dari ' + R.FIN_Q + '</div>' +
      '<div class="gc-fin-pips" aria-label="' + F.right + ' benar dari ' + n + '">' + pips + '</div>' +
      '<div class="gc-qt">' + esc(String(q.q).replace(/\s*=\s*\?\s*$/, '')) + ' = ?</div><div class="gc-choices">' +
      q.choices.map(function (c) { return '<button type="button" class="gc-choice" data-v="' + esc(c) + '">' + esc(c) + '</button>' }).join('') + '</div></div>')
    return new Promise(function (res) {
      ov.addEventListener('click', function h (e) {
        var b = e.target.closest('.gc-choice'); if (!b) return
        ov.removeEventListener('click', h)
        var right = String(b.getAttribute('data-v')) === String(q.ans)
        ov.querySelectorAll('.gc-choice').forEach(function (x) { if (String(x.getAttribute('data-v')) === String(q.ans)) x.classList.add('right'); else if (x === b) x.classList.add('wrong') })
        var pi = ov.querySelectorAll('.gc-fin-pips i')[n]; if (pi) pi.className = right ? 'ok' : 'no'
        ov.querySelector('.gc-ql').textContent = right ? 'Benar!' : 'Jawabannya ' + q.ans + '.'
        wait(right ? 380 : 1000).then(function () { ov.remove(); res(send({ type: 'finAnswer', correct: right })) })
      })
    })
  }
  function askType () {
    var op = S.st.players[1 - S.st.active], od = op.active ? E.def(S.st, op.active.inst) : null, target = od ? od.type : 'normal'
    var good = C.TYPES.filter(function (t) { return calcTypeMult(t, target) >= 1.5 })
    var bad = C.TYPES.filter(function (t) { return calcTypeMult(t, target) <= 1 && good.indexOf(t) < 0 })
    var right = good[Math.floor(Math.random() * good.length)] || 'normal'
    var opts = [right].concat(bad.sort(function () { return Math.random() - 0.5 }).slice(0, 2)).sort(function () { return Math.random() - 0.5 })
    var ov = overlay('<div class="gc-q" role="dialog" aria-label="Tebak Tipe"><div class="gc-ql">Tebak Tipe</div><div class="gc-qt" style="font-size:26px">Mana yang menang lawan ' + esc(typeName(target)) + '?</div>' +
      '<div class="gc-choices" style="grid-template-columns:repeat(3,1fr)">' + opts.map(function (t) { return typeChoice(t) + '</button>' }).join('') + '</div></div>')
    return new Promise(function (res) {
      ov.addEventListener('click', function h (e) {
        var b = e.target.closest('.gc-choice'); if (!b) return
        ov.removeEventListener('click', h)
        var ok = b.getAttribute('data-v') === right
        ov.querySelectorAll('.gc-choice').forEach(function (x) { if (x.getAttribute('data-v') === right) x.classList.add('right'); else x.classList.add(x === b ? 'wrong' : 'was') })
        ov.querySelector('.gc-ql').textContent = ok ? 'Benar! Jurusmu +1 giliran ini.' : typeName(right) + ' menang lawan ' + typeName(target) + '. Ingat ya!'
        wait(ok ? 600 : 1300).then(function () { ov.remove(); res(send({ type: 'typeAnswer', correct: ok })) })
      })
    })
  }
  function askWeather () {
    var ov = overlay('<div class="gc-q" role="dialog" aria-label="Pilih cuaca"><div class="gc-qt" style="font-size:26px">Pilih cuaca</div><div class="gc-choices" style="grid-template-columns:1fr">' +
      Object.keys(C.WEATHER).map(function (k) { var w = C.WEATHER[k]; return '<button type="button" class="gc-choice" data-v="' + k + '" style="font-size:18px">' + esc(w.name) + ': ' + esc(w.rule) + '</button>' }).join('') + '</div></div>')
    return new Promise(function (res) {
      ov.addEventListener('click', function h (e) {
        var b = e.target.closest('.gc-choice'); if (!b) return
        ov.removeEventListener('click', h); ov.remove()
        res(send({ type: 'pickWeather', kind: b.getAttribute('data-v') }))
      })
    })
  }
  // owner 2026-12-13 "saat KO harusnya pemain bisa memilih Pokemon mana yang akan dikeluarkan": each jagoan in hand as
  // its own card (HP as it will come in, type, attacks); a tap sends it to the arena
  function benchLive (P, inst) {
    var d = E.def(S.st, inst), ev = (P.evo && P.evo[inst]) || { n: 0 }, max = d.hp + ev.n * E.RULES.EVO_HP
    return { hp: Math.max(1, max - ((P.wounds && P.wounds[inst]) || 0)), maxHp: max, star: 0, status: {}, evo: ev.n, form: E.formOf(d, ev.n) }
  }
  function askPromote (only) {   // only: a list of card instances (test seam _pick)
    render()
    var st = S.st, pi = st.active, P = st.players[pi], opts = only || P.hand.filter(function (x) { return E.def(st, x).cat === 'mon' })
    var foe = st.players[1 - pi].active, fd = foe && E.def(st, foe.inst)
    var ov = overlay('<div class="gc-q gc-pick" role="dialog" aria-label="Pilih jagoan berikutnya">' +
      (S.mode === 'pvp' ? '<div class="gc-ql">' + esc(P.name) + '</div>' : '') +
      '<div class="gc-qt">Pilih jagoan berikutnya</div>' + (fd ? '<div class="gc-muted">Lawanmu: ' + esc(fd.name) + ' (' + esc(typeName(fd.type)) + ')</div>' : '') +
      '<div class="gc-pick-row">' + opts.map(function (inst) {
        var d = E.def(st, inst), lv = benchLive(P, inst)
        return '<button type="button" class="gc-pick-card" data-v="' + esc(inst) + '" aria-label="' + esc(d.name) + ', HP ' + lv.hp + '">' + monCard(d, lv, { inst: inst }) + '</button>'
      }).join('') + '</div></div>')
    // fit the names now, again once laid out, and again when the web font arrives (CI: names cut when fitted early)
    var refit = function () { if (ov.isConnected) fitText(ov) }
    refit(); requestAnimationFrame(refit); setTimeout(refit, 300)
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit)
    return new Promise(function (res) {
      ov.addEventListener('click', function h (e) {
        var b = e.target.closest('.gc-pick-card'); if (!b) return
        ov.removeEventListener('click', h); ov.remove()
        res(send({ type: 'promote', card: b.getAttribute('data-v') }))
      })
    })
  }

  /* ── event playback (PRD-81 section 7) ───────────────────────────────── */
  function slotCard (p) { return $('.gc-slot.' + (p === S.view ? 'me' : 'op') + ' .gk') }
  function float (el, text, cls, sup) {
    if (!el || !S.root) return Promise.resolve()
    var c = center(el), f = document.createElement('div')
    f.className = 'gc-float ' + (cls || ''); f.innerHTML = (sup ? '<span class="gc-super">' + esc(sup) + '</span>' : '') + esc(text)
    f.style.left = (c.x - 30) + 'px'; f.style.top = (c.y - 30) + 'px'
    S.root.appendChild(f)
    return anim(f, [{ transform: 'translateY(8px) scale(.8)', opacity: 0 }, { transform: 'translateY(-20px) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-48px)', opacity: 0 }], 900).then(function () { f.remove() })
  }
  function banner (text, gold, flip, ms) {
    if (!S.root) return Promise.resolve()
    var b = document.createElement('div'); b.className = 'gc-banner' + (gold ? ' gold' : '') + (flip ? ' flip' : ''); b.innerHTML = '<span>' + esc(text) + '</span>'
    S.root.appendChild(b)
    return anim(b, [{ transform: 'translateX(-30%)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1, offset: 0.75 }, { transform: 'translateX(20%)', opacity: 0 }], ms || 1000).then(function () { b.remove() })
  }
  // owner 2026-12-13 "ada pokemon kalah itu ada banner lewat K.O, atau event-event lainnya": a wide slanted band with
  // speed stripes sweeps across the arena, big word plus one line. kind = ko | super | shield | combo | revive | bonus | weather | skip
  function sweep (big, sub, kind, flip) {
    if (!S.root) return Promise.resolve()
    var b = document.createElement('div'); b.className = 'gc-sweep ' + kind + (flip ? ' flip' : '')
    b.setAttribute('role', 'status')
    b.innerHTML = '<div class="gc-sw-band"><i class="gc-sw-lines" aria-hidden="true"></i><span class="gc-sw-txt"><b>' + esc(big) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></div>'
    S.root.appendChild(b)
    var band = b.firstChild, txt = band.lastChild
    if (reduced()) return anim(b, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], 1100).then(function () { b.remove() })
    // easing per segment (in fast, hold, out fast); a whole-timeline ease-out would start the exit early
    var IN = 'cubic-bezier(.2,.8,.2,1)', OUT = 'cubic-bezier(.6,0,.9,.4)'
    anim(txt, [{ transform: 'translateX(-40px) scale(1.25)', opacity: 0, easing: IN }, { transform: 'none', opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1, offset: 0.82, easing: OUT }, { transform: 'translateX(40px)', opacity: 0 }], 1400, 'linear')
    return anim(band, [{ transform: 'translateX(-110%) skewY(-6deg)', easing: IN }, { transform: 'translateX(0) skewY(-6deg)', offset: 0.2 }, { transform: 'translateX(1.5%) skewY(-6deg)', offset: 0.82, easing: OUT }, { transform: 'translateX(110%) skewY(-6deg)' }], 1400, 'linear')
      .then(function () { b.remove() })
  }
  function coin () {
    var first = S.st.active, mid = $('.gc-mid'); if (!mid) return Promise.resolve()
    mid.innerHTML = '<div class="gc-coin">' + esc(who(first)) + '</div>'
    var el = mid.firstChild
    return anim(el, [{ transform: 'translateY(-120px) rotateY(0deg)', opacity: 0 }, { transform: 'translateY(0) rotateY(1800deg)', opacity: 1, offset: 0.85 }, { transform: 'rotateY(2160deg)', opacity: 1 }], 1400, EASE5)
      .then(function () { mid.innerHTML = ''; return banner(who(first) + ' duluan!') })
  }
  // immersive hit (owner: the Pokemon and its attack must stand out): wind-up, the Pokemon leaps OUT of its card
  // toward the target, the shared VFX.Poke projectile + impact, a type-coloured flash, a shock ring, sparks, camera punch.
  function fxNode (cls, css) { var n = document.createElement('div'); n.className = cls; n.style.cssText = css; document.body.appendChild(n); return n }
  function sparks (x, y, col, n, big) {
    if (reduced()) return
    var g = gentle(); if (g) n = Math.ceil(n * 0.2)   // PRD-105 gentle: a fifth of the sparks, half as far
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, d = ((big ? 90 : 60) + Math.random() * (big ? 90 : 50)) * (g ? 0.5 : 1), sz = 6 + Math.random() * 8
      var sp = fxNode('gc-spark', 'left:' + (x - sz / 2) + 'px;top:' + (y - sz / 2) + 'px;width:' + sz + 'px;height:' + sz + 'px;color:' + col)
      ;(function (el) { anim(el, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.2)', opacity: 0 }], 520 + Math.random() * 260, EASE5).then(function () { el.remove() }) })(sp)
    }
  }
  function hit (ev) {
    var from = slotCard(ev.p), to = slotCard(1 - ev.p), d = E.def(S.st, ev.card)
    if (!from || !to) { render(); return Promise.resolve() }
    var type = d.type, P = W.VFX && W.VFX.Poke, col = C.TYPE_COLOR[type] || '#FFC53D', arena = $('.gc-arena')
    var art = from.querySelector('.gk-win img'), tier = E.vfxTier(ev), big = tier === 'big' || tier === 'ko'
    try { if (W.SFXEngine && W.SFXEngine.playMoveByType) W.SFXEngine.playMoveByType(type) } catch (e) {}
    if (ev.glancing) {
      // PRD-99 B: a miss still shows the attack flying, past the target (the small signature, no burst); the old whiff puff is the fallback
      try { if (P && P.ready && P.ready() && P.signature) P.signature(type, from, to, { miss: true, duration: 300, arena: arena }) || (P.whiff && P.whiff(type, from, to)); else if (P && P.whiff) P.whiff(type, from, to) } catch (e) {}
      // a miss nudges the card toward the target, whichever way the cards face (column on phones, row on wide screens)
      var gf = from.getBoundingClientRect(), gt = to.getBoundingClientRect(), gx = (gt.left + gt.width / 2) - (gf.left + gf.width / 2), gy = (gt.top + gt.height / 2) - (gf.top + gf.height / 2), gl = Math.hypot(gx, gy) || 1
      return anim(from, [{ transform: 'none' }, { transform: 'translate(' + (gx / gl * 16).toFixed(1) + 'px,' + (gy / gl * 16).toFixed(1) + 'px)' }, { transform: 'none' }], 420)
        .then(function () { render(); return float(slotCard(1 - ev.p), ev.dmg + ' meleset', 'small') })
    }
    // 1. wind-up: the card charges in its type colour
    try { if (P && P.windup) P.windup(type, from) } catch (e) {}
    var charge = anim(from, [{ transform: 'none', filter: 'none' }, { transform: 'scale(1.06)', filter: 'brightness(1.25) drop-shadow(0 0 18px ' + col + ')' }], 260, EASE)
    // 2. owner 2026-12-13 "pokemon jangan keluar dari frame saat menyerang, micro movement aja": the Pokemon stays inside
    // its card window and makes a small lunge toward the target (a few px, a slight scale), then settles back
    var pop = null, sig = null, ra = art && art.getBoundingClientRect(), rt = to.getBoundingClientRect()
    return charge.then(function () {
      if (ra && !reduced()) {
        var dx = (rt.left + rt.width / 2) - (ra.left + ra.width / 2), dy = (rt.top + rt.height / 2) - (ra.top + ra.height / 2), L = Math.hypot(dx, dy) || 1
        var lk = gentle() ? 3.5 : 7, ux = dx / L * lk, uy = dy / L * lk   // PRD-105 gentle: half the lunge
        anim(art, [{ transform: 'none' }, { transform: 'translate(' + (-ux * 0.4) + 'px,' + (-uy * 0.4) + 'px) scale(.97)', offset: 0.3 },
          { transform: 'translate(' + ux + 'px,' + uy + 'px) scale(1.06)', offset: 0.6 }, { transform: 'none' }], 520, EASE)
        return wait(300)
      }
    }).then(function () {
      // 3. the attack itself (shared VFX grammar) or a type ring as fallback
      // owner 2026-12-19 "projectile dan effect serangannya kurang cinematic": every type has its own signature attack
      // (VFX.Poke.signature); a K.O. or a big hit (super effective / fast answer) plays the full cinematic version.
      // The impact lands at sig.landMs: only then do HP and the number move (the order below), and the card is not
      // re-rendered before the rest of the effect (sig.ms) is over.
      var fx = false
      try {
        if (P && P.ready && P.ready()) {
          var opt = { duration: 300, superEff: ev.breakdown.superEff, crit: ev.breakdown.speed === 2, big: big, ko: ev.hpAfter === 0, arena: arena }
          sig = P.signature ? P.signature(type, pop || from, to, opt) : false
          fx = sig || P.launch(type, pop || from, to, opt)
        }
      } catch (e) {}
      return wait(sig ? sig.landMs : (fx ? 300 : 120))
    }).then(function () {
      // 4. impact: flash, ring, sparks, recoil, camera punch, number
      var c = to.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height * 0.45
      var calm = gentle()   // PRD-105 gentle: one soft glow (<= .35), the ring and a few sparks; no camera punch
      if (!reduced()) {
        var fl = fxNode('gc-flash', 'background:radial-gradient(circle at ' + cx + 'px ' + cy + 'px,' + col + ' 0,transparent 55%)')
        anim(fl, [{ opacity: calm ? 0.35 : (big ? 0.85 : 0.55) }, { opacity: 0 }], big ? 420 : 300).then(function () { fl.remove() })
        var R = big ? 70 : 50, ring = fxNode('gc-ring', 'left:' + (cx - R) + 'px;top:' + (cy - R) + 'px;width:' + 2 * R + 'px;height:' + 2 * R + 'px;color:' + col)
        anim(ring, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.8)', opacity: 0 }], 480, EASE5).then(function () { ring.remove() })
        sparks(cx, cy, col, big ? 22 : 12, big)
        if (arena && !calm) anim(arena, [{ transform: 'none' }, { transform: 'scale(1.035) translate(' + (ev.p === S.view ? 0 : 0) + 'px,' + (ev.p === S.view ? -6 : 6) + 'px)' }, { transform: 'none' }], big ? 360 : 260, EASE)
      }
      var dir = ev.p === S.view ? -1 : 1
      var kb = calm ? 0.5 : 1
      anim(to, [{ transform: 'none' }, { transform: 'translate(' + (dir * -16 * kb) + 'px,' + (dir * -10 * kb) + 'px) rotate(' + (dir * 5) + 'deg)', filter: 'brightness(2)' }, { transform: 'none', filter: 'none' }], 420)
      var tag = ev.breakdown.superEff ? 'SUPER!' : (ev.breakdown.speed === 2 ? 'CEPAT!' : '')
      // owner 2026-12-13 "kena serangan tapi healthbar tidak berkurang": a Perisai that takes the whole hit is said in
      // words, so an unchanged HP bar is never a mystery
      var tname = ((S.st && S.st.players[1 - ev.p].active && E.def(S.st, ev.target)) || {}).name || ''   // v66.27: this runs after the hit animation; the duel may be closed by then (CI qa-prd99 R6 "reading 'players'")
      var fp = ev.absorbed && !ev.dmg ? Promise.all([float(to, 'Perisai!', '', ''), sweep('DITAHAN!', 'Perisai ' + tname + ' menahan serangan', 'shield', S.mode === 'pvp' && ev.p === 1)])
        : float(to, ev.absorbed ? '-' + ev.dmg + ' (perisai tahan ' + ev.absorbed + ')' : String(ev.dmg), big ? 'big' : '', tag)
      // 5. the Pokemon returns into its card
      var back = pop ? anim(pop, [{ transform: getComputedStyle(pop).transform, opacity: 1 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], 360, EASE).then(function () { pop.remove(); if (art) art.style.opacity = '' }) : Promise.resolve()
      return Promise.all([fp, back, wait(sig ? Math.max(0, sig.ms - sig.landMs) : 0)]).then(function () { render() })
    })
  }
  // evolution: white-out silhouette, light column, the new form fades in, banner
  /* ── HUD: trainer face, LP with a damage trail, card HP bar ───────────── */
  function faceOf (pi) {
    if (S.mode === 'pvp') return avatar(pvpCfg().av[pi]).src
    var P = (S.st && S.st.players[pi]) || {}, t = S.mode === 'adv' && pi === 1 ? trainer(S.tid) : null
    try { if (t && W.trainerFaceSrc) return W.trainerFaceSrc(t) } catch (e) {}
    if (S.mode === 'adv' && pi === 0) return '../assets/Pokemon/trainer/player.webp'
    var lead = P.team && P.team[0]; if (!lead) { var pk = pi === 0 ? pack() : packById(S.packs[1]); lead = pk && pk.team[0] }
    return lead ? sprite(lead.slug) : ''
  }
  function lpTo (side, pi, lp) {
    var key = 'p' + pi, was = S.lpSeen[key], R = E.RULES.LP
    side.querySelector('.gc-lpbar .fl').style.setProperty('--k', lp / R)   // CSS picks scaleX or scaleY (upright HUD)
    var tr = side.querySelector('.gc-lpbar .tr'), num = side.querySelector('.gc-lp b')
    side.querySelector('.gc-lpbar').classList.toggle('low', lp / R <= 0.3)
    if (was === undefined || was === lp || reduced()) { tr.style.setProperty('--k', lp / R); num.textContent = lp; S.lpSeen[key] = lp; return }
    S.lpSeen[key] = lp
    var down = lp < was
    side.classList.remove('hit', 'heal'); void side.offsetWidth; side.classList.add(down ? 'hit' : 'heal')
    if (down) setTimeout(function () { tr.style.setProperty('--k', lp / R) }, 380)
    else tr.style.setProperty('--k', lp / R)
    var t0 = performance.now(), from = was
    ;(function tick (now) {
      var k = Math.min(1, ((now || performance.now()) - t0) / 600)
      num.textContent = Math.round(from + (lp - from) * (1 - Math.pow(1 - k, 3)))
      if (k < 1) requestAnimationFrame(tick)
    })()
  }
  function hpBar (who, inst, frac, hp, max) {
    S.hpSeen = S.hpSeen || {}
    var was = S.hpSeen[inst], lvl = frac > 0.5 ? 'ok' : (frac > 0.25 ? 'mid' : 'low')
    S.hpSeen[inst] = frac
    var trail = was !== undefined && was > frac && !reduced() ? was : frac
    return '<div class="gc-hpbar ' + lvl + '" data-who="' + who + '"><i class="tr" style="transform:scaleX(' + trail + ')"' + (trail !== frac ? ' data-to="' + frac + '"' : '') + '></i><i class="fl" style="transform:scaleX(' + frac + ')"></i>' +
      (max ? '<span class="gc-hpn">HP ' + hp + ' / ' + max + '</span>' : '') + '</div>'
  }
  function drainTrails () {
    var t = S.root && S.root.querySelectorAll('.gc-hpbar .tr[data-to]')
    if (t) Array.prototype.forEach.call(t, function (el) { var to = el.getAttribute('data-to'); el.removeAttribute('data-to'); setTimeout(function () { el.style.transform = 'scaleX(' + to + ')' }, 420) })
  }
  // owner 2026-12-12: an evolution starts with the trainer: a cut-in band slides across with the trainer and a call
  function cutIn (pi, line, col) {
    if (reduced()) return Promise.resolve()
    var el = document.createElement('div'); el.className = 'gc-cutin'; el.style.setProperty('--c', col || '#F5B400')
    el.innerHTML = '<div class="gc-cutin-band"><img alt="" src="' + esc(faceOf(pi)) + '"><b>' + esc(line) + '</b></div>'
    ;(S.root || document.body).appendChild(el)
    var band = el.firstChild
    // PRD-105 gentle: the trainer still calls, the band fades in where it rests and drifts 6 % instead of crossing the screen
    if (gentle()) return anim(band, [{ opacity: 0, transform: 'translateX(-6%) skewX(-12deg)' }, { opacity: 1, transform: 'translateX(0) skewX(-12deg)', offset: .18 }, { opacity: 1, transform: 'translateX(2%) skewX(-12deg)', offset: .84 }, { opacity: 0, transform: 'translateX(6%) skewX(-12deg)' }], 1600, 'ease-in-out').then(function () { el.remove() })
    return anim(band, [{ transform: 'translateX(-110%) skewX(-12deg)' }, { transform: 'translateX(0) skewX(-12deg)', offset: .18 }, { transform: 'translateX(3%) skewX(-12deg)', offset: .84 }, { transform: 'translateX(115%) skewX(-12deg)' }], 1600, 'cubic-bezier(.22,1,.36,1)')
      .then(function () { el.remove() })
  }
  function pi0 (ev) { return typeof ev.p === 'number' ? ev.p : S.st.active }
  function evolveFx (ev) {
    var card = slotCard(ev.p), f = ev.form || {}
    var oldName = (S.hold && S.hold.live.form.name) || (E.def(S.st, ev.card) || {}).name
    if (!card) { S.hold = null; render(); return Promise.resolve() }
    // owner 2026-12-13: a stage that is not a new species is not called an evolution and does not pretend to change
    // the picture; it is a power-up, said as such
    if (f.look === 'power') {
      S.hold = null; render()
      var pc = slotCard(ev.p), pr = pc && pc.getBoundingClientRect()
      if (pr && !reduced()) sparks(pr.left + pr.width / 2, pr.top + pr.height / 2, '#F5B400', 20, true)
      return sweep('KEKUATAN NAIK!', f.name + ': HP +' + E.RULES.EVO_HP + ', jurus +' + E.RULES.EVO_DMG, 'combo', S.mode === 'pvp' && pi0(ev) === 1)
    }
    var img = card.querySelector('.gk-win img'), c = card.getBoundingClientRect()
    var col = f.look === 'mega' ? '#FFE27A' : (f.look === 'gmax' ? '#FF4D6D' : (f.look === 'aura' ? '#FFD23F' : '#FFFFFF'))
    var pi = typeof ev.p === 'number' ? ev.p : S.st.active
    var chain = cutIn(pi, f.look === 'evo' ? 'Ayo, ' + oldName + '! Berevolusi!' : (f.look === 'mega' ? 'Mega evolusi!' : 'Kekuatan penuh!'), col === '#FFFFFF' ? '#2F7BE0' : col)
    if (!reduced()) chain = chain.then(function () {
      var beam = fxNode('gc-flash', 'background:radial-gradient(ellipse 30% 70% at ' + (c.left + c.width / 2) + 'px ' + (c.top + c.height / 2) + 'px,' + col + ',transparent 70%)')
      return Promise.all([
        anim(img, [{ filter: 'none', transform: 'scale(1)' }, { filter: 'brightness(0) invert(1) drop-shadow(0 0 16px ' + col + ')', transform: 'scale(1.1)', offset: 0.3 }, { filter: 'brightness(0) invert(1) drop-shadow(0 0 22px ' + col + ')', transform: 'scale(.9)', offset: 0.6 }, { filter: 'brightness(0) invert(1)', transform: 'scale(1.15)' }], 1100),
        anim(beam, [{ opacity: 0 }, { opacity: 0.9, offset: 0.7 }, { opacity: 1 }], 1100)
      ]).then(function () {
        S.hold = null; render(); sparks(c.left + c.width / 2, c.top + c.height / 2, col, 26, true)
        var nimg = slotCard(ev.p) && slotCard(ev.p).querySelector('.gk-win img')
        return Promise.all([anim(beam, [{ opacity: 1 }, { opacity: 0 }], 500).then(function () { beam.remove() }),
          nimg ? anim(nimg, [{ filter: 'brightness(0) invert(1)', transform: 'scale(1.15)' }, { filter: 'none', transform: 'scale(1)' }], 600, EASE5) : null])
      })
    })
    else chain = Promise.resolve().then(function () { S.hold = null; render() })
    return chain.then(function () {
      var txt = f.look === 'evo' ? oldName + ' berevolusi jadi ' + f.name + '!' : f.name + '!'
      return banner(txt, true)
    })
  }
  // owner 2026-12-13 "kartunya berganti padahal belum serang" and "pokemon ganti sebelum projectile": the engine answers
  // with the final state (damage taken, the fainted Pokemon already replaced). Each seat keeps showing its state from
  // before the command (S.vh) and each event moves it on: HP and LP drop when the hit lands, a fainted Pokemon stays at
  // HP 0 through the K.O. band, the slot stays empty until the next Pokemon is announced.
  function snapActives () { S.pre = S.st ? S.st.players.map(function (P) { return { act: P.active ? JSON.parse(JSON.stringify(P.active)) : null, lp: P.lp } }) : null; S.preZ = S.st ? zonesNow() : null }
  function holdView () {
    S.vh = S.pre ? { 0: { act: S.pre[0].act, lp: S.pre[0].lp }, 1: { act: S.pre[1].act, lp: S.pre[1].lp } } : null
    S.zv = S.preZ || null   // PRD-100: the guard, the arena and the tools show what they showed before the command until their event plays
    S.pre = null; S.preZ = null
  }
  // PRD-100 table zones: the face-up Kartu Jaga of each side, the arena, the tool on each active jagoan
  function zonesNow () {
    var st = S.st
    if (!st) return { g: [null, null], a: null, t: [null, null] }   // a redraw after the duel was closed (the prize screen)
    return { g: st.players.map(function (P) { return P.guard ? P.guard.inst : null }), a: st.arena ? { inst: st.arena.inst, id: st.arena.id, owner: st.arena.owner } : null,
      t: st.players.map(function (P) { return P.active && P.active.tool ? P.active.tool : null }) }
  }
  function zv () { return S.zv || zonesNow() }
  function sideOf (pi) { return pi === S.view ? 'me' : 'op' }
  function gzEl (pi) { return S.root && S.root.querySelector('.gc-zonebar .gc-gz[data-p="' + pi + '"]') }
  function zoneWord (pi) { return S.mode === 'pvp' ? 'P' + (pi + 1) : (pi === S.view ? 'KAMU' : 'LAWAN') }
  function zoneWho (pi) { return S.mode === 'pvp' && S.st ? S.st.players[pi].name : (pi === S.view ? 'kamu' : 'lawan') }
  function zoneRender (pi) {
    var z = zv(), inst = z.g[pi], b = gzEl(pi); if (!b) return
    var d = inst ? E.def(S.st, inst) : null
    var key = inst || ''
    if (b.getAttribute('data-inst') !== key + '|' + zoneWord(pi)) {
      b.setAttribute('data-inst', key + '|' + zoneWord(pi))
      b.innerHTML = d ? '<span class="gc-gz-ic" style="--t:' + (SUP_COLOR[d.effect] || '#777') + '"><svg viewBox="0 0 64 64" aria-hidden="true">' + (SUP_SVG[d.effect] || '') + '</svg></span><span class="gc-gz-w">' + zoneWord(pi) + '</span>'
        : '<span class="gc-gz-ic empty"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8 52 15v15c0 12-8 20-20 26C20 50 12 42 12 30V15z" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="6 6"/></svg></span><span class="gc-gz-w">' + zoneWord(pi) + '</span>'
    }
    b.classList.toggle('on', !!d)
    b.setAttribute('aria-label', 'Kartu Jaga ' + zoneWho(pi) + ': ' + (d ? d.name + ', menghadap atas' : 'kosong'))
  }
  function arenaRender (z) {
    var b = $('.gc-arenabar'); if (!b) return
    var d = z.a ? C.get(z.a.id) : null
    b.hidden = !d
    if (!d) { b.removeAttribute('data-id'); return }
    if (b.getAttribute('data-id') !== z.a.id) { b.setAttribute('data-id', z.a.id); b.innerHTML = '<span class="gc-ab-ic" style="--t:' + (SUP_COLOR[d.effect] || '#777') + '"><svg viewBox="0 0 64 64" aria-hidden="true">' + (SUP_SVG[d.effect] || '') + '</svg></span><span class="gc-gz-w">ARENA</span>' }
    b.setAttribute('aria-label', 'Arena: ' + d.name + ', dipasang ' + zoneWho(z.a.owner))
  }
  // the small sheet a child opens by tapping a Kartu Jaga (or the arena): the card, and what it does in one line
  function showZone (pi, arena) {
    if (!S.st) return
    var z = zv(), inst = arena ? (z.a && z.a.inst) : z.g[pi], d = inst ? E.def(S.st, inst) : null
    var rule = d && W.GCArt && W.GCArt.rule ? W.GCArt.rule[d.effect] : ''
    var html = d ? cardHTML(inst, {}) + '<p class="gc-muted">' + esc(rule || d.text) + '</p>'
      : '<p class="gc-muted">Belum ada Kartu Jaga. Kartu Jaga dipasang menghadap atas, jadi semua bisa melihatnya. Hanya satu yang boleh terpasang.</p>'
    var ov = overlay('<div class="gc-peek gc-zonesheet" role="dialog" aria-label="' + esc(d ? d.name : 'Kartu Jaga kosong') + '">' + html + '<button type="button" class="gc-btn" data-act="close">Tutup</button></div>')
    fitText(ov)
    var t = ov.querySelector('[data-act="close"]'); if (t) t.focus()
  }
  function vhSet (pi, hp, lp, card) {
    var v = S.vh && S.vh[pi]; if (!v) return
    if (v.act && hp !== undefined && (!card || v.act.inst === card)) v.act = Object.assign({}, v.act, { hp: hp })
    if (lp !== undefined) v.lp = lp
  }
  function vhFree (pi) { if (S.vh) delete S.vh[pi] }
  function lpEl (pi) { return $('.gc-side.' + (pi === S.view ? 'me' : 'op') + ' .gc-lp') }
  // owner 2026-12-14 "berubah sekilas ke mega, lalu balik, lalu evolusi": the engine state already holds the new form,
  // so the evolution hold must be in place before the FIRST render after a command, not only once the events play
  function holdEvolution (events) {
    if (S.hold) return
    var evo = events.filter(function (e) { return e.t === 'evolve' })[0]
    if (!evo) return
    var dd = E.def(S.st, evo.card), pf = E.formOf(dd, evo.stage - 1)
    S.hold = { inst: evo.card, live: { form: pf, evo: evo.stage - 1, maxHp: evo.maxHp - E.RULES.EVO_HP, hp: Math.max(1, evo.hp - E.RULES.EVO_HP) } }
  }
  function play (events) {
    var i = 0
    if (S.pre) holdView()
    holdEvolution(events)
    S.th = trashDelta(events)
    function step () {
      if (!S.root || !S.st) return Promise.resolve()
      if (i >= events.length) { S.vh = null; S.th = null; S.zv = null; render(); return Promise.resolve() }
      var ev = events[i++], p
      switch (ev.t) {
        case 'attack': vhSet(1 - ev.p, ev.hpAfter, ev.lp, ev.target); p = hit(ev).then(function () {
          var fl = S.mode === 'pvp' && ev.p === 1
          if (ev.finale) return sweep(ev.right === E.RULES.FIN_Q ? 'SEMPURNA! ' + ev.raw : 'PAMUNGKAS ' + ev.raw, ev.right + ' dari ' + E.RULES.FIN_Q + ' benar' + (ev.absorbed ? ', perisai menahan ' + ev.absorbed : ''), ev.right === E.RULES.FIN_Q ? 'super' : 'combo', fl)
          if (ev.dmg > 0 && ev.breakdown && ev.breakdown.superEff) return sweep('SANGAT EFEKTIF!', ev.name + ' kena telak', 'super', fl)
          if (ev.correct && ev.combo >= 3) return sweep('KOMBO ' + ev.combo + '!', who(ev.p) + ' benar ' + ev.combo + ' kali berturut-turut', 'combo', fl)
        }); break
        // owner 2026-12-13 "kartu saya tiba-tiba ganti": the fainted card falls grey with a long banner, then the next
        // Pokemon is announced by name before it turns in
        case 'ko': p = koFx(ev); break
        case 'promote': vhFree(ev.p); render(); p = Promise.all([banner(who(ev.p) + ': maju, ' + ((S.st.players[ev.p].active && E.def(S.st, S.st.players[ev.p].active.inst)) || {}).name + '!', false, S.mode === 'pvp' && ev.p === 1),
          anim(slotCard(ev.p), [{ transform: 'rotateY(90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600)]); break
        case 'playMon': vhFree(ev.p); render(); p = anim(slotCard(ev.p), [{ transform: 'translateY(' + (ev.p === S.view ? 60 : -60) + 'px) scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520)
          // a swap is said out loud: who went back, who came in (owner 2026-12-13 "kartunya berganti nggak jelas")
          if (ev.swap) p = Promise.all([p, sweep('GANTI JAGOAN!', who(ev.p) + ': ' + ((E.def(S.st, ev.swap) || {}).name || '') + ' mundur, ' + ((E.def(S.st, ev.card) || {}).name || '') + ' maju', 'bonus', S.mode === 'pvp' && ev.p === 1)])
          break
        case 'support': {
          // the played skill card rises to the middle, glows in its colour, then drops into its owner's Buangan
          var d = C.get(S.st.cards[ev.card]) || E.def(S.st, ev.card), fx = FXK()
          $('.gc-coach').textContent = who(ev.p) + ' memakai ' + d.name + ': ' + d.text
          // PRD-100: a guard flies to its zone, an arena to the arena bar, a tool onto its jagoan; the rest drops into the Buangan
          var zoneK = ev.kind === 'guard' || ev.kind === 'arena' || ev.kind === 'tool'
          var dest = ev.kind === 'guard' ? gzEl(ev.p) : (ev.kind === 'arena' ? ($('.gc-arenabar') || $('.gc-arena')) : (ev.kind === 'tool' ? slotCard(ev.p) : pileEl(ev.p, '.gc-trash')))
          var landed = function () { if (!zoneK) trashLand(ev.p, 1) }
          p = fx && !reduced() ? fx.showcase(supCard(d, {}), d.effect, { from: ev.p === 1 && S.mode !== 'pvp' ? $('.gc-side.op') : handEl(ev.p), to: dest }).then(landed)
            : banner((ev.p === S.view && S.mode === 'adv' ? '' : who(ev.p) + ': ') + d.name).then(landed)
          break
        }
        case 'star': render(); p = FXK() ? FXK().effect('star', slotCard(ev.p)) : wait(100); break
        case 'reshuffle': {
          // the empty deck takes the used skill cards back: they fly from the Buangan to the deck, then a band says so
          var fr = pileEl(ev.p, '.gc-trash'), to = pileEl(ev.p, '.gc-deck'), fl = []
          for (var k = 0; k < Math.min(ev.n, 5); k++) fl.push(FXK() ? FXK().fly(fr, to, cardBack(), { ms: 380, delay: k * 70, w: 60, arc: 30 }) : wait(0))
          p = Promise.all(fl).then(function () { trashLand(ev.p, -ev.n); return sweep('KOCOK ULANG!', who(ev.p) + ': ' + ev.n + ' kartu bantuan kembali ke dek', 'bonus', S.mode === 'pvp' && ev.p === 1) }); break
        }
        case 'draw': {
          // a drawn card leaves the deck socket for the hand (quick; it does not hold the next event long)
          if (ev.card == null || !FXK() || reduced()) { p = Promise.resolve(); break }
          var hd = handEl(ev.p), dk = pileEl(ev.p, '.gc-deck')
          p = hd && dk && (S.mode === 'pvp' || ev.p === S.view) ? FXK().fly(dk, hd, cardBack(), { ms: 340, w: 60, arc: 24, land: false }) : Promise.resolve(); break
        }
        case 'heal': vhSet(ev.p, ev.hp, ev.lp); render(); p = float(slotCard(ev.p), '+' + ev.amount, 'heal'); try { W.VFX && W.VFX.Poke && W.VFX.Poke.status('heal', slotCard(ev.p)) } catch (e) {} break
        case 'status': render(); if (ev.status === 'shield') { try { W.VFX && W.VFX.Poke && W.VFX.Poke.status('shield', slotCard(ev.p)) } catch (e) {} }
          p = Promise.all([wait(reduced() ? 60 : 260), FXK() && ev.status !== 'shield' ? FXK().effect(ev.status, slotCard(ev.p)) : null])
          // PRD-92: a condition is announced in a band; a hold says the card cannot attack next turn
          if (COND[ev.status]) {
            var cn = (E.def(S.st, ev.card) || {}).name || 'Jagoan', cx = COND[ev.status]
            var sub = ev.status === 'sleep' ? cn + ' tidak bisa menyerang sampai bangun' : (cx.side ? cn + ' tidak bisa menyerang giliran depan' : (ev.status === 'wet' ? cn + ': Bintang giliran depan hilang' : cn + ' -1 HP di awal ' + ev.value + ' gilirannya' + (ev.status === 'burn' ? ', jurus -1' : '')))
            p = Promise.all([p, sweep(cx.big, (ev.from === 'attack' ? 'Serangan cepat! ' : (ev.from === 'mirror' ? 'Berbalik! ' : '')) + sub, 'skip', S.mode === 'pvp' && ev.p === 1)])
          }
          break
        case 'statusEnd': render(); p = COND[ev.status] && COND[ev.status].side ? float(slotCard(ev.p), ev.status === 'sleep' ? 'Bangun!' : 'Lepas!', 'heal') : wait(reduced() ? 40 : 160); break
        case 'pay': vhSet(ev.p, undefined, ev.lp); render(); p = Promise.all([float(lpEl(ev.p), '-' + ev.amount + ' LP', 'small'), FXK() && FXK().coins ? FXK().coins(lpEl(ev.p), slotCard(1 - ev.p), ev.amount) : null]); break
        case 'mirror': render(); p = Promise.all([FXK() ? FXK().effect('mirror', slotCard(ev.p)) : null, sweep('DIPANTULKAN!', 'Cermin mengembalikan ' + ((COND[ev.cond] || {}).name || 'kondisi') + ' ke lawan', 'bonus', S.mode === 'pvp' && ev.p === 1)]); break
        case 'asleep': render(); p = sweep('TERTIDUR!', ((E.def(S.st, ev.card) || {}).name || 'Jagoan') + ' tidak bisa menyerang giliran ini', 'skip', S.mode === 'pvp' && ev.p === 1); break
        case 'wake': render(); p = ev.correct ? wait(60) : float(slotCard(ev.p), 'Masih ngantuk', 'small'); break
        case 'finale': render(); p = Promise.all([FXK() && FXK().effect ? FXK().effect('finale', slotCard(ev.p)) : null,
          sweep('JURUS PAMUNGKAS!', who(ev.p) + ': ' + ev.of + ' soal beruntun. Benar semua = ' + E.RULES.FIN_ALL, 'combo', S.mode === 'pvp' && ev.p === 1)]); break
        case 'finQ': p = S.mode === 'adv' && ev.p !== S.view ? float(slotCard(ev.p), ev.correct ? 'Benar' : 'Salah', ev.correct ? 'heal' : 'small') : wait(reduced() ? 20 : 80); break
        case 'starLost': render(); p = float(slotCard(ev.p), ev.why === 'seal' ? 'Bintang terkunci' : 'Bintang basah', 'small'); break
        case 'signature': render(); p = signature(ev); break
        case 'weather': render(); p = sweep('CUACA ' + C.WEATHER[ev.kind].name.toUpperCase() + '!', 'Medan berubah', 'weather', faceP2()); break
        case 'typeAnswer': render(); p = ev.correct ? float(slotCard(ev.p), 'Jurus +' + ev.value, 'heal') : wait(100); break
        case 'chip': vhSet(ev.p, ev.hp, ev.lp, ev.card); render(); p = float(slotCard(ev.p), '-' + ev.amount, 'small'); break
        case 'skipTurn': render(); p = sweep('TERTIDUR!', who(ev.p) + ' lewat 1 giliran', 'skip', S.mode === 'pvp' && ev.p === 1); break
        case 'turnStart': render(); p = S.st.phase === 'over' ? wait(40) : (S.mode === 'adv' ? (ev.p === 0 ? banner('Giliranmu!') : wait(reduced() ? 40 : 200)) : banner('Giliran ' + who(ev.p) + '!', false, ev.p === 1)); break
        case 'evolve': if (S.vh && S.vh[ev.p] && S.vh[ev.p].act) S.vh[ev.p].act = Object.assign({}, S.vh[ev.p].act, { hp: ev.hp, maxHp: ev.maxHp })
          // Batu Evolusi: the stone cracks into light on the jagoan before the evolution cut-in
          p = ev.stone && FXK() ? FXK().effect('stone', slotCard(ev.p)).then(function () { return evolveFx(ev) }) : evolveFx(ev); break
        case 'revive': render(); if (FXK()) FXK().fly(pileEl(ev.p, '.gc-trash'), handEl(ev.p), cardHTML(ev.card, {}), { ms: 520, w: 90, arc: 60 }).then(function () { trashLand(ev.p, -1) }); else trashLand(ev.p, -1)
          p = sweep('BANGKIT!', who(ev.p) + ': ' + (E.def(S.st, ev.card) || {}).name + ' kembali ke tangan', 'revive', S.mode === 'pvp' && ev.p === 1); break
        // PRD-100 Kartu Taktik baru
        case 'guardSet': if (S.zv) S.zv.g[ev.p] = ev.card; render(); p = Promise.all([float(gzEl(ev.p), 'Dipasang', 'heal'), wait(reduced() ? 40 : 180)]); break
        case 'guardFire': p = guardFx(ev); break
        case 'guardEnd': {
          if (S.zv) S.zv.g[ev.p] = null
          render(); trashLand(ev.p, 1)
          var gd = E.def(S.st, ev.card) || {}
          p = ev.why === 'expire' ? wait(reduced() ? 20 : 120) : float(gzEl(ev.p), ev.why === 'swept' ? 'Disapu' : 'Dibuang', 'small'); break
        }
        case 'attackCancel': render(); p = sweep('SERANGAN BATAL!', ev.name + ' tidak jadi. Jagoan itu bertahan satu giliran', 'skip', S.mode === 'pvp' && ev.p === 1); break
        case 'reflect': p = Promise.all([float(slotCard(ev.p), 'Memantul -' + ev.amount, 'small'), FXK() ? FXK().effect('mirror', slotCard(ev.p)) : null]); break
        case 'cancel': render(); if (ev.moved) trashLand(ev.p, 1); p = banner('KARTU BATAL!', false, S.mode === 'pvp' && ev.p === 1); break
        case 'arena': if (S.zv) S.zv.a = { inst: ev.card, id: ev.id, owner: ev.p }; render(); p = Promise.all([float($('.gc-arenabar'), 'Arena!', 'heal'), wait(reduced() ? 40 : 200)]); break
        case 'arenaEnd': if (S.zv) S.zv.a = null; render(); trashLand(ev.p, 1); p = wait(reduced() ? 20 : 160); break
        case 'toolOn': if (S.zv) S.zv.t[ev.p] = ev.card; render(); p = FXK() ? FXK().effect('star', slotCard(ev.p)) : wait(100); break
        case 'toolLost': if (S.zv) S.zv.t[ev.p] = null; render(); trashLand(ev.p, 1); p = ev.why === 'ko' ? wait(10) : float(slotCard(ev.p), 'Alat lepas', 'small'); break
        case 'sweep': p = wait(reduced() ? 20 : 160); break
        case 'koReward': render(); p = sweep('BONUS KARTU!', who(ev.p) + ' dapat 1 kartu karena K.O.', 'bonus', S.mode === 'pvp' && ev.p === 1); break
        default: p = Promise.resolve()
      }
      return p.then(step)
    }
    return step()
  }
  // PRD-100: a Kartu Jaga springs. The card leaves its zone for its jagoan, a light goes off, a band names it: under 1.2 s
  function guardFx (ev) {
    var t0, d = E.def(S.st, ev.card) || {}, zone = gzEl(ev.p), from = zone && zone.getBoundingClientRect(), host = slotCard(ev.p)
    var fl = from ? { left: from.left, top: from.top, width: from.width, height: from.height } : null
    if (S.zv) S.zv.g[ev.p] = null
    render(); trashLand(ev.p, 1)
    t0 = performance.now()   // the cinematic itself; the table redraw above is not part of it
    var fx = FXK(), col = (W.GCArt && W.GCArt.fx[d.effect] || {}).col
    var parts = [banner(d.name + '!', false, S.mode === 'pvp' && ev.p === 1, reduced() ? 90 : 600)]
    if (fx && !reduced()) {
      if (fl && host) parts.push(fx.fly(fl, host, supCard(d, {}), { ms: 360, w: 90, arc: 26, land: false }))
    }
    if (host && col) { host.style.setProperty('--gz', col) }
    return Promise.all(parts).then(function () { S.guardMs = Math.round(performance.now() - t0); S.guardLog = (S.guardLog || []).concat(S.guardMs) })
  }
  function koFx (ev) {
    var card = slotCard(ev.p), name = (E.def(S.st, ev.card) || {}).name, pv = S.mode === 'pvp'
    var line = name + ' pingsan!' + (pv || ev.p === 1 ? '' : ' Jagoanmu kalah.')
    var drop = card && !reduced() ? anim(card, [{ transform: 'none', filter: 'none', opacity: 1 }, { transform: 'translateY(10px) rotate(-6deg)', filter: 'grayscale(1) brightness(.8)', opacity: 1, offset: 0.4 },
      { transform: 'translateY(40px) rotate(-10deg) scale(.9)', filter: 'grayscale(1) brightness(.6)', opacity: 0 }], 900, 'ease-in') : wait(200)
    var cr = card && card.getBoundingClientRect(), ko = function () { trashLand(ev.p, 1) }
    drop = drop.then(function () { return W.GCTableFX && cr && cr.width ? W.GCTableFX.fly(cr, pileEl(ev.p, '.gc-trash'), cardHTML(ev.card, {}), { ms: 460, w: 90, rot: 10, arc: 20 }).then(ko) : ko() })
    return Promise.all([drop, sweep('K.O.!', line, 'ko', pv && ev.p === 1).then(function () { return wait(reduced() ? 100 : 300) })]).then(function () { if (S.vh && S.vh[ev.p]) S.vh[ev.p].act = null; if (card) card.style.opacity = '0'; render() })
  }
  function signature (ev) {
    var gt = S.st.gymType
    var dim = document.createElement('div'); dim.className = 'gc-dim'; S.root.appendChild(dim)
    var ov = overlay('<div class="gc-vs-sig" style="background:#fff;color:#13233A"><span class="gc-coin" style="width:64px;height:64px;font-size:14px">' + esc(typeName(gt)) + '</span><span><b style="color:#B45309">Kartu andalan: ' + esc(ev.name) + '</b><br>' + esc(ev.text) + '</span></div>')
    ov.style.background = 'transparent'
    var card = ov.firstChild
    return anim(card, [{ transform: 'rotateY(0deg) scale(.6)', opacity: 0 }, { transform: 'rotateY(360deg) scale(1)', opacity: 1 }], 900, EASE5)
      .then(function () { return wait(reduced() ? 300 : 1300) })
      .then(function () { return anim(card, [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.15)' }], 300) })
      .then(function () { ov.remove(); dim.remove(); $('.gc-coach').textContent = 'Tenang, kamu masih bisa menang.' })
  }

  /* ── result ──────────────────────────────────────────────────────────── */
  // PRD-83: the bonus round "Legenda Mengamuk" runs after every duel, before the result; it never changes the duel
  function monInfo (pi) {
    var st = S.st, P = st.players[pi], d = P && P.active ? E.def(st, P.active.inst) : null
    if (d) { var f = P.active.form || {}; return { img: sprite(f.slug || d.slug), type: d.type } }
    // the duel ended on a KO: the last Pokemon this side had in play, else the first one in its deck/hand
    var m = S.lastMon && S.lastMon[pi]
    if (m) return { img: sprite(m.slug), type: m.type }
    var all = P ? P.hand.concat(P.deck) : [], i
    for (i = 0; i < all.length; i++) { var dd = E.def(st, all[i]); if (dd && dd.cat === 'mon') return { img: sprite(dd.slug), type: dd.type } }
    return { img: '', type: st.gymType || 'normal' }
  }
  function legend () {
    var st = S.st, pvp = S.mode === 'pvp', t = trainer(S.tid)
    if (!W.GymLegend || S.legendFor === st) return result()
    S.legendFor = st
    var lg = S.save.legend = S.save.legend || { n: 0, crystals: 0, seen: [], best: 0 }
    var a = monInfo(0), b = monInfo(1)
    var players = [{ name: pvp ? st.players[0].name : 'Kamu', img: a.img, type: a.type },
      { name: pvp ? st.players[1].name : (t ? t.name : 'Lawan'), img: b.img, type: b.type, cpu: pvp ? null : (E.LEVELS[t ? gymLevel(t) : 'pemula'] || E.LEVELS.pemula) }]
    ;[].forEach.call(S.root.querySelectorAll('.gc-over'), function (o) { o.parentNode.removeChild(o) })
    var tb = $('.gc-table'), bg = tb ? tb.style.getPropertyValue('--gc-arena-bg') : ''
    return W.GymLegend.run({ host: S.root, bg: bg, players: players, type: pvp ? a.type : st.gymType, n: lg.n, pvp: pvp, mathQ: mathQ }).then(function (r) {
      lg.n++
      if (lg.seen.indexOf(r.slug) < 0) lg.seen.push(r.slug)
      lg.best = Math.max(lg.best || 0, r.scores[0] || 0)
      if (r.calmed && !pvp) lg.crystals++
      S.legendRes = r
      return result()
    })
  }
  function legendLine () {
    var r = S.legendRes, lg = S.save.legend
    if (!r || !lg) return ''
    return '<div class="gc-legend-line"><span class="gc-legend-art" style="background-image:url(../assets/legend/' + esc(r.slug) + '.webp)"></span>' +
      '<span>' + esc(r.name) + (r.calmed ? ' tenang' : ' pergi') + ' · skor bonus ' + r.scores[0] + (S.mode === 'adv' ? ' · Kristal Legenda ' + lg.crystals : '') + '</span></div>'
  }
  // owner 2026-12-13: after the legend round the match is over. The final count (LP left + the legend bonus) decides
  // the winner, the winner is celebrated for about 6 s, then the app goes back to the start menu by itself. No "main
  // lagi" button: the next match starts from the menu.
  var CELEBRATE_MS = 6000   // 3 s was gone before two children at one tablet had read who won (owner 2026-12-18)
  function tally () {
    var st = S.st, sc = (S.legendRes && S.legendRes.scores) || [0, 0]
    var rows = st.players.map(function (P, i) { var b = sc[i] || 0; return { name: S.mode === 'adv' && i === 0 ? 'Kamu' : P.name, lp: P.lp, bonus: b, total: P.lp + b } })
    var w = rows[0].total === rows[1].total ? st.winner : (rows[0].total > rows[1].total ? 0 : 1)
    return { rows: rows, winner: w }
  }
  function result () {
    // once per duel: a second call (the end path and a test seam, or two end events) drew a second set of ribbons and,
    // after the first one had cleared the duel, read players of null (v66.0k, gate 81b B15)
    if (!S.st || S.resultFor === S.st) return
    S.resultFor = S.st
    bgm(false)
    var st = S.st, me = st.players[0], t = trainer(S.tid), pvp = S.mode === 'pvp', fin = tally(), w = fin.winner
    var starsN = 0
    S.prize = null
    if (st.winner === 0 && !pvp) {
      // the gym badge still comes from winning the duel itself: won, mostly right, mostly fast
      starsN = 1 + (me.right >= 2 * me.wrong ? 1 : 0) + ((me.fast || 0) * 2 >= me.right && me.right > 0 ? 1 : 0)
      S.save.badges[S.tid] = Math.max(S.save.badges[S.tid] || 0, starsN)
      S.prize = reward(S.tid)   // PRD-81b: 3 cards from the beaten gym's team, opened after the celebration
    }
    // PRD-81c: a cup match's winner moves on; a draw is played again (a cup needs a winner)
    var cupC = pvp ? cupPlaying() : null, cupLine = ''
    if (pvp) { S.prize = rewardPvp(st, w); if (S.prize && cupC) S.prize.cup = true }
    if (cupC) { var ci = cupC.playing; S.save.cup = W.GCCup.record(cupC, ci, w); cupLine = w === null ? 'Seri: pertandingan ini diulang' : (ci === 2 ? 'Juara turnamen!' : CUP_STAGE[ci] + ' selesai') }
    S.save.battle = null; store()
    var head = w === null ? 'Seri!' : esc(fin.rows[w].name) + ' menang!'
    // owner 2026-12-18 "banner besar pemenangnya player berapa nggak kelihatan": the winner was a 22 px line in a small
    // card that faced only player 1. Now a wide ribbon with the winner's face and name; in Lawan Teman a second ribbon
    // turned to the player across the table, so both read it
    var fs = w === null ? '' : faceOf(w), ff = faceFit(fs)
    var crown = '<svg class="gc-winban-crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 3.5L12 4l4.5 7.5L21 8l-2 11H5z"/></svg>'
    var ban = function (flip) {
      return '<div class="gc-winban' + (flip ? ' flip' : '') + (w === null ? ' draw' : '') + '"' + (flip ? ' aria-hidden="true"' : '') + '><i class="gc-winban-rays" aria-hidden="true"></i>' +
        (w === null ? '' : '<span class="gc-winban-face">' + crown + '<span class="gc-winban-ring"><img alt="" class="' + ff.cls + '" style="' + ff.css + '" src="' + esc(fs) + '"></span></span>') + '<b>' + head + '</b></div>'
    }
    var ov = overlay((pvp ? ban(true) : '') + ban(false) + '<div class="gc-result gc-final" role="dialog" aria-label="Hasil akhir: ' + head + '" aria-live="polite">' +
      '<div class="gc-muted">Hasil akhir</div>' +
      '<div class="gc-tally">' + fin.rows.map(function (r, i) {
        return '<div class="gc-trow' + (i === w ? ' win' : '') + '"><b>' + esc(r.name) + '</b><span>LP ' + r.lp + ' + bonus ' + r.bonus + '</span><strong>' + r.total + '</strong></div>'
      }).join('') + '</div>' +
      (starsN ? '<div class="gc-muted">Lencana kartu ' + esc(t.name) + '</div><div class="gc-stars">' + stars(starsN, 3) + '</div>' : '') +
      (cupLine ? '<div class="gc-cup-line">' + esc(cupLine) + '</div>' : '') +
      legendLine() + '<div class="gc-final-bar" aria-hidden="true"><i></i></div></div>')
    if (!reduced()) {
      for (var i = 0; i < 28; i++) {
        var c = document.createElement('i'); c.className = 'gc-confetti'; c.style.cssText = 'position:absolute;top:2%;left:' + (6 + Math.random() * 88) + '%;width:10px;height:14px;border-radius:2px;pointer-events:none;background:' + ['#F5B400', '#1866C7', '#2BB673', '#E8541E'][i % 4]
        ov.appendChild(c)
        ;(function (el, d) { anim(el, [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(' + (200 + Math.random() * 200) + 'px) rotate(' + (Math.random() * 600) + 'deg)', opacity: 0 }], 1600 + d).then(function () { el.remove() }) })(c, Math.random() * 900)
      }
    }
    var bar = ov.querySelector('.gc-final-bar i')
    if (bar) anim(bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], CELEBRATE_MS, 'linear')
    // the same finished duel is still the one on screen (a new duel or the start screen replaces S.st)
    setTimeout(function () { if (S.root && S.st === st) { if (S.prize) showPack(); else if (cupC) showCup(); else showStart('mode') } }, CELEBRATE_MS)
  }

  /* ── open ────────────────────────────────────────────────────────────── */
  function open (o) {
    o = o || {}
    if (!E || !C) return
    S.onExit = o.onExit || null
    S.save = load()
    mount()
    loadNoise()
    albumSeed()
    try { W.VFX && W.VFX.Poke && W.VFX.Poke.prime && W.VFX.Poke.prime() } catch (e) {}
    showStart('mode')
  }
  W.GymCard = { open: open, state: function () { return S.st }, save: function () { return S.save }, send: function (c) { return send(c) },
    busy: function () { return S.busy }, view: function () { return S.view }, answer: function () { return S.ans }, cutIn: function (pi, line, col) { return cutIn(pi, line, col) }, noiseReady: function () { return !!S.fnl },
    // test seam (PRD-87 M6): the HTML of any card at any stage, without playing to an evolution
    _card: function (d, live, o) { return d.cat === 'mon' ? monCard(d, live, o) : supCard(d, o) },
    // test seam (PRD-87 M7b): the K.O. pick row with the current hand, without waiting for a K.O.
    _pick: function (only) { askPromote(only); return true },
    // test seam (PRD-90 W10): a real duel against one trainer, without walking the list
    _duel: function (tid, mode) { startDuel(tid, false, mode); return !!S.st },
    // test seam (PRD-99 B): the effect of one attack event on the table, for either side
    _hit: function (ev) { return hit(ev) },
    diff: function () { return S.diff },
    // test seam (PRD-100): how long each Kartu Jaga cinematic took, in ms
    guardMs: function () { return (S.guardLog || []).slice() },
    // test seam (PRD-92): change the duel state (a condition, a card in hand), then draw it
    _set: function (fn, ask) { fn(S.st); render(); if (ask) after(); return true },
    // test seam (PRD-87 M8t): the Tebak Tipe choice exactly as the overlay builds it
    _typeChoice: function (t) { return typeChoice(t) + '</button>' },
    // test seams (PRD-81b): the prize of a won gym exactly as result() gives it, and result() itself on a finished duel
    _reward: function (tid, wild) { S.prize = reward(tid || (trainers()[0] || {}).id, wild); showPack(); return S.prize }, _result: function () { return result() }, catalog: function () { return catalog().list.map(function (m) { return m.slug }) },
    // test seam: every catalogue card's type, forms included (they are not in GCDex)
    catalogTypes: function () { var o = {}; catalog().list.forEach(function (m) { o[m.slug] = m.type }); return o } }
})()
