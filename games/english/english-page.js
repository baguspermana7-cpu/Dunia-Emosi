/* PRD-60B English Adventure: the screens. All rules (levels, repeats, exercises, grading) live in the pure engine
   games/data/english-engine.js; this file only draws, listens and saves. No speech (PRD-55), no emoji. */
(function () {
  'use strict'
  var E = window.EnglishEngine
  if (!E) return
  var KEY = 'dunia-g27-english-v1'
  var TOKEN = ((document.currentScript || {}).src || '').split('?v=')[1] || ''
  var MODE = { kecil: ['Anak kecil', '4 sampai 7 tahun'], sd: ['Anak SD', 'kelas 2 sampai 6'], dewasa: ['Dewasa', 'percakapan di UAE'] }
  var DIFF = {
    mudah: ['Mudah', '3 pilihan, terjemahan selalu terlihat, 8 soal.'],
    sedang: ['Sedang', '4 pilihan, Bantuan 3 kali, 10 soal.'],
    sulit: ['Sulit', 'Ketik sendiri, arti sesudahnya, 12 soal.']
  }
  var USUAL = { kecil: 'mudah', sd: 'sedang', dewasa: 'sedang' }   // the help level a learner starts with; it can be changed after
  var PICS = window.EnglishPics || {}
  var AUD = window.EnglishAudio || {}   // key word -> spoken clip (PRD-60C stage 1), each one checked by ASR
  var KIND = { choose: 'Pilih kata untuk gambar ini', cloze: 'Pilih kata yang hilang', typed: 'Ketik kata yang hilang', spell: 'Susun huruf kata yang hilang', order: 'Susun kata menjadi kalimat', reply: 'Pilih balasan yang cocok', compose: 'Susun dalam bahasa Inggris' }
  var SCREENS = ['scr-mode', 'scr-path', 'scr-lesson', 'scr-done']
  var STAR = 'M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z'

  function $ (id) { return document.getElementById(id) }
  function esc (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function plain (o) { return !!o && typeof o === 'object' && !Array.isArray(o) }
  function star (on) { return '<svg class="en-star' + (on ? ' on' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR + '"/></svg>' }
  function stars (n) { return star(n >= 1) + star(n >= 2) + star(n >= 3) }

  /* ── saved progress (per child) ─────────────────────────────────────── */
  function load () {
    var s = null
    try { s = JSON.parse(window.avatarScopedGet(KEY, 'null')) } catch (e) { s = null }
    if (!plain(s) || s.v !== 1 || E.MODES.indexOf(s.mode) < 0 || E.DIFFS.indexOf(s.diff) < 0) s = E.newState('sd', 'sedang')
    var out = {}
    Object.keys(s).forEach(function (k) { out[k] = s[k] })
    ;['items', 'levels', 'placed', 'where'].forEach(function (k) { if (!plain(out[k])) out[k] = {} })
    return out
  }
  var state = load()
  function put (changes) {
    var next = {}
    Object.keys(state).forEach(function (k) { next[k] = state[k] })
    Object.keys(changes).forEach(function (k) { next[k] = changes[k] })
    state = next
    window.avatarScopedSet(KEY, JSON.stringify(state))
  }

  /* ── corpus: one file per situation, loaded when a level needs it ───── */
  var loading = {}, idx = null
  function loadUnit (u) {
    if (loading[u]) return loading[u]
    loading[u] = new Promise(function (ok, no) {
      var s = document.createElement('script')
      s.src = 'data/english-corpus/' + u + '.js' + (TOKEN ? '?v=' + TOKEN : '')
      s.onload = function () { ok() }
      s.onerror = function () { loading[u] = null; no(new Error('unit ' + u)) }
      document.head.appendChild(s)
    })
    return loading[u]
  }
  /* ── no internet later: once the page is idle it fetches every sentence file and picture, so the service worker
     keeps them and a lesson starts with the network gone (PRD-60, gate tools/qa-prd60-offline.mjs). Skipped when the
     browser asks to save data. Three at a time; a file that fails is counted, not retried. */
  var warmed = { done: 0, total: 0, failed: 0, on: false }
  function warm () {
    if (warmed.on || !window.fetch || !navigator.serviceWorker || !navigator.serviceWorker.controller) return
    if (navigator.connection && navigator.connection.saveData) return
    warmed.on = true
    var q = TOKEN ? '?v=' + TOKEN : '', urls = [], seen = {}
    E.MODES.forEach(function (m) { for (var l = 1; l <= 30; l++) { var inf = E.levelInfo(m, l); (inf ? inf.units : []).forEach(function (u) { if (!seen[u]) { seen[u] = 1; urls.push('data/english-corpus/' + u + '.js' + q) } }) } })
    Object.keys(PICS).forEach(function (k) { var u = '../' + PICS[k][0] + q; if (!seen[u]) { seen[u] = 1; urls.push(u) } })
    Object.keys(AUD).forEach(function (k) { var u = '../' + AUD[k] + q; if (!seen[u]) { seen[u] = 1; urls.push(u) } })
    Object.keys(TOPIC_PIC).forEach(function (k) { var v = TOPIC_PIC[k], u = '../' + v + q; if (v.indexOf('/') >= 0 && !seen[u]) { seen[u] = 1; urls.push(u) } })
    warmed.total = urls.length
    var i = 0
    function next () { if (i >= urls.length) return; var u = urls[i++]; fetch(u).then(function (r) { if (!r.ok) warmed.failed++ }, function () { warmed.failed++ }).then(function () { warmed.done++; next() }) }
    next(); next(); next()
  }
  function need (units) { return Promise.all(units.map(loadUnit)).then(function () { idx = E.indexCorpus(window.EnglishCorpus) }) }
  /* where[sid] = first letter of the mode + unit, so a repeat that is due can load its own file */
  function dueOf (mode, today) {
    var tag = mode.charAt(0), units = {}, n = 0
    Object.keys(state.items).forEach(function (id) {
      var it = state.items[id], w = state.where[id]
      if (!it || it.box < 1 || it.due > today || typeof w !== 'string' || w.charAt(0) !== tag) return
      n++; units[w.slice(1)] = (units[w.slice(1)] || 0) + 1
    })
    return { n: n, units: Object.keys(units).sort(function (a, b) { return units[b] - units[a] || (a < b ? -1 : 1) }).slice(0, 3) }
  }

  /* ── screens ────────────────────────────────────────────────────────── */
  var L = null
  function show (id) {
    SCREENS.forEach(function (s) { $(s).hidden = s !== id })
    var inLesson = id === 'scr-lesson'
    $('en-prog').hidden = !inLesson; $('en-set').hidden = id !== 'scr-mode'
    $('en-title').classList.toggle('u-vh', inLesson)   // PRD-69A: in a lesson the progress bar takes the top bar; the level name stays for a screen reader
    $('en-title').textContent = inLesson && L ? (L.placement ? 'Tes penempatan' : 'Level ' + L.level + ', ' + E.levelInfo(L.mode, L.level).name) : 'English Adventure'
    window.scrollTo(0, 0)
  }
  function renderMode () {
    $('en-modes').innerHTML = E.MODES.map(function (m) {
      return '<button type="button" class="u-btn en-mode" data-mode="' + m + '" aria-pressed="' + (state.mode === m) + '"><b>' + MODE[m][0] + '</b><span>' + MODE[m][1] + '</span></button>'
    }).join('')
    $('en-diffs').innerHTML = E.DIFFS.map(function (d) {
      return '<button type="button" class="u-btn u-chip" data-diff="' + d + '" aria-pressed="' + (state.diff === d) + '">' + DIFF[d][0] + '</button>'
    }).join('')
    $('en-diff-say').textContent = DIFF[state.diff][1]
    $('en-who').innerHTML = WHO + '<span>' + MODE[state.mode][0] + ' &middot; ' + DIFF[state.diff][0] + '</span><span class="u-vh">, ubah pengaturan</span>'
    var lv = E.highestUnlocked(state, state.mode), due = dueOf(state.mode, E.dayNumber()).n
    $('en-go').innerHTML = contCard(state.mode, lv)
    var hue = UNIT_HUE[E.levelInfo(state.mode, lv).units[0]] || 205
    $('en-go').style.setProperty('--h', hue); $('en-go').style.setProperty('--l', HUE_L[hue] + '%')
    $('en-go').dataset.level = lv
    var pl = $('en-place'); if (pl) pl.hidden = state.mode === 'kecil'   // a small child is never tested: no failing
    $('en-due').textContent = due ? due + ' kalimat menunggu diulang hari ini.' : ''
  }
  /* PRD-69A: who learns and the help level live in a sheet opened from the gear (top bar) or from the chip under the card */
  var WHO = '<svg aria-hidden="true" class="u-icon" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/></svg>'
  function drawVoice () {
    var auto = V.autoplay(state.mode !== 'dewasa'), r = V.rate()
    ;[].forEach.call($('en-auto').querySelectorAll('[data-auto]'), function (b) { b.setAttribute('aria-pressed', String((b.dataset.auto === '1') === auto)) })
    ;[].forEach.call($('en-rate').querySelectorAll('[data-rate]'), function (b) { b.setAttribute('aria-pressed', String(+b.dataset.rate === r)) })
  }
  function openSettings () { var d = $('en-settings'); drawVoice(); if (!d.open) d.showModal() }
  /* the lesson progress in the top bar: one segment per question, done ones filled, the current one marked */
  function drawProg (answered) {
    var n = L.list.length, h = ''
    for (var k = 0; k < n; k++) h += '<i class="' + (k < L.i + (answered ? 1 : 0) ? 'on' : k === L.i ? 'cur' : '') + '"></i>'
    var b = $('en-prog'); b.innerHTML = h
    b.setAttribute('aria-valuemax', n); b.setAttribute('aria-valuenow', L.i + 1); b.setAttribute('aria-label', 'Soal ' + (L.i + 1) + ' dari ' + n)
  }
  /* PRD-67: the continue card names the unit of the next level, shows its picture and how many of its levels have a star */
  var UNIT_HUE = { greetings: 205, family: 199, feelings: 340, school: 28, food: 12, home: 174, shopping: 330, health: 152, transport: 222, time: 45, weather: 45 }   // PRD-69A: no violet hue
  var HUE_L = { 205: 40, 199: 38, 152: 30, 28: 38, 340: 44, 45: 30, 174: 30, 12: 44, 222: 46, 330: 42 }   // lightness per hue: white text keeps 4.5:1 (as in Kosakata)
  function contCard (mode, lv) {
    var info = E.levelInfo(mode, lv), unit = info.units[0], pic = topicOf({ unit: unit }).src, mine = 0, done = 0
    for (var l = 1; l <= E.MAX_LEVEL; l++) if (E.levelInfo(mode, l).units[0] === unit) { mine++; if (E.starsOf(state, mode, l) > 0) done++ }
    return '<span class="en-cont-txt"><span class="en-cont-k">Lanjut: level ' + lv + '<span class="u-vh">, </span></span>' +
      '<b class="en-cont-name">' + esc(info.name) + '</b>' +
      '<span class="en-cont-bar" aria-hidden="true"><i style="--p:' + (mine ? done / mine : 0).toFixed(3) + '"></i></span>' +
      '<span class="en-cont-n">' + done + ' dari ' + mine + ' level unit ini selesai</span></span>' +
      (pic ? '<span class="en-cont-pic" aria-hidden="true"><img src="../' + pic + (TOKEN ? '?v=' + TOKEN : '') + '" alt="" decoding="async"></span>' : '')
  }
  function renderPath () {
    var mode = state.mode
    $('en-path-say').textContent = MODE[mode][0] + ', tingkat ' + DIFF[state.diff][0].toLowerCase() + '. Satu bintang membuka level berikutnya.'
    var html = ''
    for (var l = 1; l <= E.MAX_LEVEL; l++) {
      var info = E.levelInfo(mode, l), open = E.isUnlocked(state, mode, l), st = E.starsOf(state, mode, l)
      html += '<li><button type="button" class="u-btn en-lv" data-level="' + l + '"' + (open ? '' : ' disabled') +
        ' aria-label="Level ' + l + ', ' + esc(info.name) + ', ' + (open ? st + ' bintang' : 'terkunci') + '">' +
        '<span class="en-n">' + l + '</span><span class="en-name">' + esc(info.name) + '</span>' +
        '<span class="en-sub">' + (open ? stars(st) : 'Terkunci') + '</span></button></li>'
    }
    $('en-path').innerHTML = html
  }
  function home () { L = null; renderMode(); show('scr-mode') }

  /* ── a lesson ───────────────────────────────────────────────────────── */
  function start (level) {
    var mode = state.mode, diff = state.diff, today = E.dayNumber(), info = E.levelInfo(mode, level)
    if (!info || !E.isUnlocked(state, mode, level)) return
    var units = info.units.slice()
    dueOf(mode, today).units.forEach(function (u) { if (units.indexOf(u) < 0) units.push(u) })
    $('en-err').hidden = true
    need(units).then(function () {
      var runs = (state.levels[mode + ':' + level] || {}).runs || 0, seed = today * 100 + runs, rnd = E.rng(seed), list = []
      E.pickSession(idx, state, { mode: mode, level: level, diff: diff, today: today, seed: seed }).forEach(function (row) {
        var type = E.pickType(mode, diff, row, rnd), d = diff
        if (!type) return
        // "choose" asks for the word of a picture (60D); a key word without a picture is asked as a sentence with a gap
        if (type === 'choose' && !PICS[row.kw]) { type = 'cloze'; if (d === 'sulit') d = 'sedang' }
        list.push({ row: row, ex: E.makeExercise(idx, row, type, d, seed) })
      })
      if (!list.length) throw new Error('empty lesson')
      L = { level: level, mode: mode, diff: diff, today: today, list: list, i: 0, right: 0, hints: 0, helpLeft: E.DIFF_CFG[diff].hints }
      show('scr-lesson'); ask()
    }).catch(function () { $('en-err').hidden = false; $('en-err').scrollIntoView({ block: 'center' }) })
  }
  /* test seams, each acts only with its exact query; without it: nothing.
     ?ex=compose&tier=N (N 1-5): a short sd lesson of compose exercises of that tier, taken from the level where the
     engine asks that tier (tools/qa-prd66a-compose-page.mjs).
     ?ex=spell&w=WORD: one spell exercise (hard: with decoy letters) of the sentence whose key word is WORD
     (tools/qa-prd60-english.mjs, law S6: a long word fits the screen). */
  var SEAM_LEVEL = [0, 1, 4, 11, 19, 27]
  function seamSpell (word) {
    var units = []
    E.MODES.forEach(function (m) { for (var l = 1; l <= E.MAX_LEVEL; l++) { var inf = E.levelInfo(m, l); (inf ? inf.units : []).forEach(function (u) { if (units.indexOf(u) < 0) units.push(u) }) } })
    need(units).then(function () {
      var row = idx.rows.filter(function (r) { return r.kw === word }).sort(function (x, y) { return (y.mode === 'dewasa') - (x.mode === 'dewasa') })[0]
      if (!row) throw new Error('no row for ' + word)
      L = { level: row.level, mode: row.mode, diff: 'sulit', today: E.dayNumber(), list: [{ row: row, ex: E.makeExercise(idx, row, 'spell', 'sulit', 1) }], i: 0, right: 0, hints: 0, helpLeft: E.DIFF_CFG.sulit.hints }
      show('scr-lesson'); ask()
    }).catch(function () { $('en-err').hidden = false })
  }
  function seamCompose (tier) {
    var level = SEAM_LEVEL[tier], today = E.dayNumber()
    need(E.levelInfo('sd', level).units).then(function () {
      var list = (idx.byLevel.sd[level] || []).filter(function (r) { return E.composeTier(r) === tier }).slice(0, 3).map(function (row) { return { row: row, ex: E.makeExercise(idx, row, 'compose', 'sedang', today) } })
      if (!list.length) throw new Error('no compose tier ' + tier)
      L = { level: level, mode: 'sd', diff: 'sedang', today: today, list: list, i: 0, right: 0, hints: 0, helpLeft: E.DIFF_CFG.sedang.hints }
      show('scr-lesson'); ask()
    }).catch(function () { $('en-err').hidden = false })
  }
  /* ── placement test (PRD-60 2.5, 60E): 12 questions, two per level; a level counts when both are right, and the
     first level that does not count ends the test. Nothing goes into the repeat boxes; no help, one try. ── */
  var PLACE_LEVELS = [3, 6, 9, 12, 15, 18]
  function startPlacement () {
    var mode = state.mode, units = []
    PLACE_LEVELS.forEach(function (l) { E.levelInfo(mode, l).units.forEach(function (u) { if (units.indexOf(u) < 0) units.push(u) }) })
    $('en-err').hidden = true
    need(units).then(function () {
      var seed = E.dayNumber() * 100 + ((state.placed && state.placed.tests) || 0), rnd = E.rng('place|' + seed), list = []
      PLACE_LEVELS.forEach(function (l) {
        var rows = E.shuffle((idx.byLevel[mode][l] || []).filter(function (r) { return E.kwIndex(r) >= 0 }), rnd).slice(0, 2)
        rows.forEach(function (row) { var ex = E.makeExercise(idx, row, 'cloze', 'sedang', seed); ex.typed = false; if (!ex.options) ex = E.makeExercise(idx, row, 'cloze', 'mudah', seed); ex.help.showId = 'never'; list.push({ row: row, ex: ex }) })
      })
      if (list.length < 12) throw new Error('placement list')
      L = { placement: true, answers: [], level: 0, mode: mode, diff: 'sedang', today: E.dayNumber(), list: list, i: 0, right: 0, hints: 0, helpLeft: 0 }
      show('scr-lesson'); ask()
    }).catch(function () { $('en-err').hidden = false; $('en-err').scrollIntoView({ block: 'center' }) })
  }
  function placementDone () {
    var mode = L.mode, got = E.placement(L.answers), placed = Object.assign({}, state.placed)
    placed[mode] = Math.max(placed[mode] || 0, got); placed.tests = (placed.tests || 0) + 1
    put({ placed: placed })
    var startAt = Math.min(E.MAX_LEVEL, (placed[mode] || 0) + 1)
    $('en-done-h').textContent = 'Tes penempatan selesai'
    $('en-stars').hidden = true
    $('en-done-say').textContent = 'Benar ' + L.right + ' dari ' + L.answers.length + ' soal. ' + (got >= placed[mode] && got ? 'Level 1 sampai ' + got + ' dianggap sudah dikuasai.' : placed[mode] ? 'Hasil tes sebelumnya tetap dipakai: level 1 sampai ' + placed[mode] + '.' : 'Mulai dari awal supaya dasarnya kuat.')
    $('en-done-next').hidden = false; $('en-done-next').textContent = 'Mulai level ' + startAt; $('en-done-next').dataset.level = startAt
    $('en-done-again').hidden = true
    show('scr-done'); $('en-done-next').focus({ preventScroll: true })
  }
  function gapText (row) {
    var t = E.tokenize(row.en), i = E.kwIndex(row), core = E.stripPunct(t[i])
    return t.map(function (w, k) { return k === i ? esc(w.slice(0, w.indexOf(core))) + '<span class="en-gap">&nbsp;</span>' + esc(w.slice(w.indexOf(core) + core.length)) : esc(w) }).join(' ')
  }
  /* PRD-60 section 24: a badge per topic, for a question whose word has no picture of its own. A key word's picture
     where the topic has one, else a named library picture. Decoration: the caption says "Topik". */
  var TOPIC_PIC = { greetings: 'teacher', family: 'grandmother', feelings: 'happy', school: 'book', food: 'banana', home: 'house', shopping: 'shirt',
    health: 'medicine', transport: 'bus', time: 'assets/db/lib/things/alarm-clock.webp', weather: 'sunny', supermarket: 'bread', taxi: 'taxi', doctor: 'doctor',
    schooloffice: 'school', landlord: 'assets/db/lib/things/key-gold.webp', bank: 'assets/db/lib/mojo-prop/coin.webp', government: 'officer' }
  var TOPIC_NAME = { greetings: 'Salam', family: 'Keluarga', feelings: 'Perasaan', school: 'Sekolah', food: 'Makan', home: 'Rumah', shopping: 'Belanja', health: 'Sehat',
    transport: 'Perjalanan', time: 'Waktu', weather: 'Cuaca', supermarket: 'Supermarket', taxi: 'Taksi', doctor: 'Dokter', schooloffice: 'Kantor sekolah',
    landlord: 'Pemilik rumah', bank: 'Bank', government: 'Kantor pemerintah' }
  function topicOf (row) {
    var v = TOPIC_PIC[row.unit] || ''
    return { name: TOPIC_NAME[row.unit] || '', src: v.indexOf('/') >= 0 ? v : (PICS[v] ? PICS[v][0] : '') }
  }
  function ask () {
    var q = L.list[L.i], ex = q.ex, kind = ex.type === 'cloze' && ex.typed ? 'typed' : ex.type
    L.q = { kind: kind, tries: 0, helped: false, close: false, done: false, built: [] }
    drawProg(false)
    $('en-kind').textContent = KIND[kind]
    // PRD-60 section 24: a gap, a word to spell or type, words to put in order: without the meaning nobody can know
    // which word or sentence is wanted, so the Indonesian sentence is always there. Only a reply question (the
    // prompt is a whole English sentence) keeps its translation as a help.
    var meaning = kind === 'spell' || kind === 'typed' || kind === 'cloze' || kind === 'order' || kind === 'compose'
    var always = meaning || (!L.placement && (ex.help.showId === 'always' || L.mode === 'kecil'))
    var pic = kind === 'choose' ? PICS[q.row.kw] : null
    var wordPic = pic || ((kind === 'spell' || kind === 'typed') ? PICS[q.row.kw] : null)
    var kwLow = String(q.row.kw || '').toLowerCase()
    var listen = (kind === 'spell' || kind === 'typed') && AUD[kwLow] ? '<button type="button" class="u-btn en-hear en-listen" id="en-listen" data-hear="' + esc(kwLow) + '">' + EAR + '<span>Dengar katanya</span></button>' : ''
    if (kind === 'compose') listen = '<span id="en-listen-slot"></span>'   // PRD-75: filled when the sentence has a clip
    var en = pic ? '' : kind === 'reply' ? esc(ex.prompt.en) : kind === 'order' || kind === 'compose' ? '' : gapText(q.row)
    var first = kind === 'spell' && ex.help.firstLetter ? '<div class="en-id" id="en-first">Huruf pertama: <b>' + esc(ex.answer.charAt(0)) + '</b></div>' : ''
    // the picture has no alt text: the alt would be the answer. The Indonesian meaning of the word is the help.
    // the left panel: the picture of the word when it has one, else the badge of the topic (decoration, named as such)
    var tp = topicOf(q.row), q2 = TOKEN ? '?v=' + TOKEN : ''
    // PRD-60 section 25: the picture is built from the sentence itself (english-art.js); the topic badge is the last resort
    // PRD-66A compose: the Indonesian sentence is the whole question; a picture drawn from the English sentence would give words away
    var actors = (kind !== 'choose' && kind !== 'compose' && window.EnglishArt) ? EnglishArt.plan(q.row.en, PICS) : []
    var teach = PICS.teacher ? '<div class="en-teacher"><img src="../' + esc(PICS.teacher[0]) + q2 + '" alt="" width="112" height="112" decoding="async"></div>' : ''
    var art = kind === 'compose' ? teach : actors.length ? '<div class="en-art en-scene" data-actors="' + actors.map(function (a) { return a.t }).join(' ') + '">' + EnglishArt.html(actors, { base: '../', q: q2 }) + '</div>' : wordPic
      ? '<div class="en-art"><div class="en-pics' + (wordPic[2] ? ' en-pics-n' : '') + '">' + new Array((wordPic[2] || 1) + 1).join('<img class="en-pic" src="../' + esc(wordPic[0]) + q2 + '" alt="" width="160" height="160" decoding="async">') + '</div></div>'
      : tp.src ? '<div class="en-art en-art-topic"><img class="en-pic en-topic" src="../' + esc(tp.src) + q2 + '" alt="" width="96" height="96" decoding="async"><span class="en-art-cap">Topik: ' + esc(tp.name) + '</span></div>' : ''
    $('en-prompt').innerHTML = art + '<div class="en-say' + (kind === 'compose' ? ' en-bubble' : '') + '">' + (en ? '<div class="en-en" lang="en">' + en + '</div>' : '') +
      '<div class="en-id' + (kind === 'compose' ? ' en-rk-id' : '') + '" id="en-tr" lang="id"' + (always ? '' : ' hidden') + '>' + esc(pic ? pic[1] : kind === 'compose' ? ex.prompt.id : q.row.id) + '</div>' + first + listen + '</div>'
    $('en-prompt').classList.toggle('en-noart', !art)
    $('en-prompt').classList.toggle('en-rk', kind === 'compose')
    if (kind === 'compose') offerSentence(q.row.en)
    var a = $('en-answer')
    if (kind === 'cloze' || kind === 'reply' || kind === 'choose') {
      a.innerHTML = '<div class="en-opts">' + ex.options.map(function (o, k) { return '<button type="button" class="u-btn en-opt" lang="en" data-opt="' + k + '">' + esc(o) + '</button>' }).join('') + '</div>'
    } else if (kind === 'typed') {
      a.innerHTML = '<input class="en-type" id="en-type" type="text" lang="en" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="Kata yang hilang">'
    } else {
      var tiles = kind === 'spell' ? ex.letters : ex.tiles
      a.innerHTML = '<div class="' + (kind === 'spell' ? 'en-slots' : kind === 'compose' ? 'en-line en-rk-line' : 'en-line') + '" id="en-line" aria-label="Jawabanmu"></div><div class="en-bank' + (kind === 'spell' ? ' en-letters' : '') + '" id="en-bank">' +
        tiles.map(function (t, k) { return '<button type="button" class="u-btn en-tile" lang="en" data-tile="' + k + '">' + esc(t) + '</button>' }).join('') + '</div>'
      a.style.setProperty('--en-n', kind === 'spell' ? ex.answer.length : 1)
      a.style.setProperty('--en-t', kind === 'spell' ? ex.letters.length : 1)   // the letter tray sizes its tiles from their count
      if (kind === 'compose' && ex.typeAt >= 0) {   // R5: the key word is typed in a box that sits at its place on the line
        var inp = document.createElement('input')
        inp.className = 'en-type en-rk-type'; inp.id = 'en-rk-type'; inp.type = 'text'; inp.lang = 'en'
        ;['autocomplete', 'off', 'autocapitalize', 'none', 'autocorrect', 'off', 'spellcheck', 'false', 'aria-label', 'Ketik kata ke-' + (ex.typeAt + 1), 'placeholder', 'kata ke-' + (ex.typeAt + 1)].forEach(function (v, k, arr) { if (k % 2 === 0) inp.setAttribute(v, arr[k + 1]) })
        L.q.inp = inp
      }
      drawLine()
    }
    var needsCheck = kind !== 'cloze' && kind !== 'reply' && kind !== 'choose'
    $('en-check').hidden = !needsCheck; $('en-check').disabled = needsCheck
    helpButton()
    $('en-fb').hidden = true; $('en-next').hidden = true
    if (kind === 'typed') $('en-type').focus({ preventScroll: true })
  }
  /* help shows the translation; for a typed or spelled word it also gives the first letter */
  function canHelp () {
    var ex = L.list[L.i].ex, k = L.q.kind, tr = $('en-tr')
    return !L.q.helped && !L.q.done && ((tr && (tr.hidden || tr.dataset.hint)) || ((k === 'typed' || k === 'spell') && !$('en-first')))
  }
  function helpButton () {
    var b = $('en-help'), on = !L.placement && canHelp()
    b.hidden = !on
    b.disabled = L.helpLeft < 1
    b.textContent = L.helpLeft > 50 ? 'Bantuan' : 'Bantuan (' + L.helpLeft + ')'
  }
  function help () {
    if (!canHelp() || L.helpLeft < 1) return
    var q = L.list[L.i], tr = $('en-tr'), k = L.q.kind
    L.helpLeft--; L.q.helped = true
    tr.hidden = false
    if ((k === 'typed' || k === 'spell') && !$('en-first')) tr.insertAdjacentHTML('afterend', '<div class="en-id" id="en-first">Huruf pertama: <b>' + esc(q.ex.answer.charAt(0)) + '</b></div>')
    helpButton()
  }
  /* ── sound (PRD-60C stage 1, PRD-71A): the key word is spoken after an answer, through the shared DuniaVoice.
     The top-bar switch mutes every voice for this family member, in every game. A "Dengar" button is always drawn
     when the word has a clip, and a tap on it plays that clip even while muted: it is a direct request (K2). ── */
  var V = window.DuniaVoice
  function soundOn () { return !V.muted() }
  function drawSound () { var b = $('en-snd'), on = soundOn(); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Suara: nyala' : 'Suara: mati'); b.title = on ? 'Suara: nyala' : 'Suara: mati' }
  function stopClip () { V.stop() }
  function hear (word, force) {
    var u = AUD[word]
    if (u) V.play('../' + u + (TOKEN ? '?v=' + TOKEN : ''), { force: !!force })   // a missing or blocked clip is silence, never an error
  }
  var EAR = '<svg aria-hidden="true" class="u-icon" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 010 7"/></svg>'
  // owner 2026-12-14 ("Suara itu harusnya utk 1 kalimat"): after an answer the whole sentence is spoken when it has a
  // clip checked by Whisper (PRD-75 clips); the key-word button stays beside it. Without a sentence clip: the word.
  function offerHear (row) {
    var w = String(row.kw || '').toLowerCase(), mine = L && L.list[L.i], auto = V.autoplay(state.mode !== 'dewasa')
    if (AUD[w]) $('en-fb').insertAdjacentHTML('beforeend', '<button type="button" class="u-btn en-hear" id="en-hear" data-hear="' + esc(w) + '">' + EAR + '<span>Dengar: <span class="en-hear-w" lang="en">' + esc(w) + '</span></span></button>')
    sha12(row.en).then(function (k) {
      if (!L || L.list[L.i] !== mine || !$('en-fb') || $('en-hear-s')) return   // the child already moved on
      if (k && sentKeys()[k]) {
        var b = '<button type="button" class="u-btn en-hear en-hear-s" id="en-hear-s" data-sent="' + k + '">' + EAR + '<span>Dengar kalimatnya</span></button>'
        var wb = $('en-hear'); if (wb) wb.insertAdjacentHTML('beforebegin', b); else $('en-fb').insertAdjacentHTML('beforeend', b)
        if (auto) V.play('../assets/english/audio/sentences/' + k + '.webm')
      } else if (auto && AUD[w]) hear(w)
    })
  }
  /* PRD-75 (owner 2026-12-07: "soalnya sulit perlu di kasih hint tapi bentuknya suara aja. Jadi sekalian belajar
     listening"): a compose question offers its English sentence as sound only, never as text. The button shows only
     when the sentence has a clip checked by Whisper (games/data/english-sentence-audio.js); a tap plays it even
     while muted (a direct request, PRD-71 K2), as often as the child wants; it does not use up "Bantuan". After the
     answer it stays, so the right sentence can be heard again. */
  var SENT = null
  function sentKeys () {
    if (SENT === null && typeof window.EnglishSentenceAudio === 'string') { SENT = {}; for (var i = 0; i < window.EnglishSentenceAudio.length; i += 12) SENT[window.EnglishSentenceAudio.substr(i, 12)] = 1 }
    return SENT || {}
  }
  function sha12 (text) {
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.resolve('')
    return crypto.subtle.digest('SHA-1', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? '0' : '') + b.toString(16) }).join('').slice(0, 12)
    }, function () { return '' })
  }
  function offerSentence (text) {
    var mine = L && L.list[L.i]
    sha12(text).then(function (k) {
      var slot = $('en-listen-slot')
      if (!k || !sentKeys()[k] || !slot || !L || L.list[L.i] !== mine) return   // no clip, or the child already moved on
      slot.outerHTML = '<button type="button" class="u-btn en-hear en-listen en-listen-s" id="en-listen" data-sent="' + k + '">' + EAR + '<span>Dengar kalimatnya</span></button>'
    })
  }
  function hearSentence (k) { if (/^[0-9a-f]{12}$/.test(k)) V.play('../assets/english/audio/sentences/' + k + '.webm', { force: true }) }
  var TICK = '<svg aria-hidden="true" class="en-fb-ic" viewBox="0 0 24 24"><path d="M5 12.5l4.6 4.6L19.5 7"/></svg>'
  function say (ok, title, en, id) {
    var f = $('en-fb')
    f.className = 'en-fb ' + (ok ? 'ok' : 'no')
    f.innerHTML = '<b class="en-fb-t">' + (ok ? TICK : CROSS) + esc(title) + '</b>' + (en ? '<div class="en-en" lang="en">' + esc(en) + '</div>' : '') + (id ? '<div class="en-id">' + esc(id) + '</div>' : '')
    f.hidden = false
  }
  function response () {
    var k = L.q.kind
    if (k === 'typed') return $('en-type').value
    if (k === 'compose') return composeFull()
    return L.q.built.map(function (b) { return b.text })
  }
  function answer (resp, optButton) {
    if (!L || L.q.done) return
    var q = L.list[L.i], g = E.grade(q.ex, resp)
    if (g.correct) return finish(L.q.tries || L.q.helped ? 'hint' : 'right')
    if (g.close && !L.q.close) { L.q.close = true; return say(false, 'Hampir benar', '', 'Periksa ejaannya, lalu coba sekali lagi.') }
    L.q.tries++
    // a small child gets a second try; the wrong choice is taken away
    if (L.mode === 'kecil' && L.q.tries < 2) {
      if (optButton) optButton.disabled = true
      return say(false, 'Belum tepat', '', 'Coba sekali lagi.')
    }
    finish('wrong')
  }
  function finish (outcome) {
    var q = L.list[L.i], ex = q.ex, ok = outcome !== 'wrong', where = {}
    L.q.done = true
    drawProg(true)
    if (ok) L.right++
    if (L.placement) {
      L.answers.push({ level: q.row.level, correct: outcome === 'right' })
      var same = L.answers.filter(function (a) { return a.level === q.row.level })
      L.stop = same.length >= 2 && !same.every(function (a) { return a.correct })   // this level does not count: the test ends
      say(ok, ok ? 'Benar' : 'Jawaban yang benar', q.row.en, q.row.id)
      offerHear(q.row)
      $('en-answer').querySelectorAll('button, input').forEach(function (b) { b.disabled = true })
      $('en-check').hidden = true; $('en-help').hidden = true
      var pn = $('en-next'); pn.textContent = L.stop || L.i + 1 >= L.list.length ? 'Lihat hasil' : 'Lanjut'; pn.hidden = false; pn.focus({ preventScroll: true }); pn.scrollIntoView({ block: 'nearest' })
      return
    }
    if (outcome === 'hint') L.hints++
    Object.keys(state.where).forEach(function (k) { where[k] = state.where[k] })
    where[q.row.sid] = L.mode.charAt(0) + q.row.unit
    var next = E.review(state, q.row.sid, outcome, L.today)
    put({ items: next.items, where: where })
    if (window.DuniaBus) window.DuniaBus.emit('answer', { domain: 'inggris', skill: 'kalimat-' + L.q.kind, item: q.row.sid, ok: outcome === 'right', tries: L.q.tries + 1, ms: null })
    var en = ex.type === 'reply' ? ex.prompt.en + ' ' + ex.answer : q.row.en
    var id = ex.type === 'reply' ? q.row.id + ' ' + (ex.answerId || '') : q.row.id
    say(ok, ok ? 'Benar' : 'Jawaban yang benar', en, id)
    if (L.q.kind === 'compose') composeResult(ok)
    offerHear(q.row)
    if (L.q.kind === 'spell') {   // the boxes end on the right word; no loose letters are left lying about
      $('en-line').innerHTML = ex.answer.split('').map(function (c) { return '<span class="en-slot on ' + (ok ? 'good' : 'fix') + '" lang="en">' + esc(c) + '</span>' }).join('')
      $('en-bank').hidden = true
    }
    var lb = $('en-listen'); if (lb && !lb.dataset.sent) lb.remove()   // the sentence clip stays after the answer (PRD-75)
    $('en-answer').querySelectorAll('button, input').forEach(function (b) { b.disabled = true })
    $('en-check').hidden = true; $('en-help').hidden = true
    var n = $('en-next')
    n.textContent = L.i + 1 < L.list.length ? 'Lanjut' : 'Lihat hasil'
    n.hidden = false; n.focus({ preventScroll: true })
    n.scrollIntoView({ block: 'nearest' })
  }
  function done () {
    if (L.placement) return placementDone()
    $('en-stars').hidden = false; $('en-done-again').hidden = false
    var total = L.list.length, res = { correct: L.right, total: total, hints: L.hints }, s = E.starsFor(res.correct, res.total, res.hints)
    put({ levels: E.levelResult(state, L.mode, L.level, res).levels })
    var nextOpen = L.level < E.MAX_LEVEL && E.isUnlocked(state, L.mode, L.level + 1)
    $('en-done-h').textContent = 'Level ' + L.level + ' selesai'
    $('en-stars').innerHTML = stars(s); $('en-stars').setAttribute('aria-label', s + ' dari 3 bintang')
    $('en-done-say').textContent = 'Benar ' + res.correct + ' dari ' + total + '.' + (s ? '' : ' Perlu 60% benar untuk satu bintang.') +
      (L.level < E.MAX_LEVEL ? (nextOpen ? ' Level ' + (L.level + 1) + ' terbuka.' : ' Level berikutnya masih terkunci.') : '')
    // PRD-63 B6: level 1 and every fifth level give one badge to the child's collection book (the book refuses a repeat)
    if (s && (L.level === 1 || L.level % 5 === 0)) {
      var bid = 'english_' + L.mode + '_' + L.level, who = { kecil: 'Anak kecil', sd: 'Anak SD', dewasa: 'Dewasa' }[L.mode] || L.mode
      var had = false; try { had = !!window.RewardBook && window.RewardBook.list().some(function (e) { return e.src === 'english' && e.id === bid }) } catch (e) { had = false }
      if (!had) {
        try { if (window.DuniaEmit) window.DuniaEmit('reward', { id: bid, kind: 'badge', src: 'english', title: 'English level ' + L.level + ' (' + who + ')' }) } catch (e) { /* the book is optional: the result still shows */ }
        $('en-done-say').textContent += ' Lencana baru di buku koleksi.'
      }
    }
    $('en-done-next').hidden = !nextOpen
    $('en-done-next').textContent = 'Lanjut ke level ' + (L.level + 1)
    $('en-done-next').dataset.level = L.level + 1
    $('en-done-again').dataset.level = L.level
    show('scr-done')
    ;($('en-done-next').hidden ? $('en-done-again') : $('en-done-next')).focus({ preventScroll: true })
  }

  /* ── compose (PRD-66A): the words before `fixed` are already on the line and stay there; on R5 the word at
     `typeAt` is typed. The sentence the child built = those words, the placed tiles, the typed word at its place. ── */
  var LOCK = '<svg aria-hidden="true" class="en-rk-ic" viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0110 0v2h1v11H6V10zm2 0h6V8a3 3 0 00-6 0z"/></svg>'
  var CROSS = '<svg aria-hidden="true" class="en-rk-ic" viewBox="0 0 24 24"><path d="M6.4 4.9L12 10.6l5.6-5.7 1.5 1.5-5.7 5.6 5.7 5.6-1.5 1.5-5.6-5.7-5.6 5.7-1.5-1.5 5.7-5.6-5.7-5.6z"/></svg>'
  function composeNeed (ex) { return ex.answer.length - ex.fixed - (ex.typeAt >= 0 ? 1 : 0) }
  function composeFull () {
    var ex = L.list[L.i].ex, full = ex.answer.slice(0, ex.fixed).concat(L.q.built.map(function (b) { return b.text }))
    if (ex.typeAt >= 0) full.splice(Math.min(ex.typeAt, full.length), 0, L.q.inp.value.trim())
    return full
  }
  function composeReady () {
    var ex = L.list[L.i].ex
    return L.q.built.length === composeNeed(ex) && (ex.typeAt < 0 || !!L.q.inp.value.trim())
  }
  function drawCompose () {
    var ex = L.list[L.i].ex, line = $('en-line')
    var items = ex.answer.slice(0, ex.fixed).map(function (w) { return '<span class="en-fixed" lang="en" aria-label="' + esc(w) + ', sudah terpasang">' + LOCK + esc(w) + '</span>' })
      .concat(L.q.built.map(function (b, k) { return '<button type="button" class="u-btn en-tile" lang="en" data-back="' + k + '">' + esc(b.text) + '</button>' }))
    for (var k = L.q.built.length; k < composeNeed(ex); k++) items.push('<span class="en-uslot" aria-hidden="true"></span>')   // PRD-69A: one empty underline per word still to place
    if (L.q.inp) items.splice(Math.min(ex.typeAt, items.length), 0, '<span id="en-rk-slot"></span>')
    line.innerHTML = items.join('')
    if (L.q.inp) $('en-rk-slot').replaceWith(L.q.inp)
    $('en-check').disabled = !composeReady()
  }
  function meaningOf (w) { var p = PICS[E.stripPunct(w).toLowerCase()]; return p ? p[1] : '' }
  // after the answer: every word of the child's sentence marked right or wrong (a cross and an underline, not colour
  // alone); when wrong, the right sentence comes word by word and a word with a known meaning shows it when tapped
  function composeResult (ok) {
    var q = L.list[L.i], ex = q.ex, full = composeFull()
    $('en-line').innerHTML = full.map(function (w, k) {
      var good = E.stripPunct(w).toLowerCase() === E.stripPunct(ex.answer[k] || '').toLowerCase()
      return '<span class="en-rk-out ' + (good ? 'good' : 'bad') + '" lang="en">' + (good ? '' : CROSS + '<span class="en-rk-sr u-vh">salah: </span>') + esc(w || '...') + '</span>'
    }).join('')
    $('en-bank').hidden = true
    if (ok) return
    var en = $('en-fb').querySelector('.en-en')
    if (!en) return
    en.innerHTML = E.tokenize(q.row.en).map(function (w, k) {
      var m = meaningOf(w)
      return m ? '<button type="button" class="u-btn en-rk-word" data-mean="' + k + '">' + esc(w) + '</button>' : '<span class="en-rk-word">' + esc(w) + '</span>'
    }).join(' ')
    if (en.querySelector('[data-mean]')) en.insertAdjacentHTML('afterend', '<div class="en-id en-rk-mean" id="en-rk-mean" aria-live="polite">Ketuk kata untuk melihat artinya.</div>')
  }

  /* ── tiles: tap a tile to put it on the line, tap it on the line to take it back ── */
  function drawLine () {
    if (L.q.kind === 'compose') return drawCompose()
    if (L.q.kind === 'spell') {   // one box per letter of the word: its length is part of the question
      var n = L.list[L.i].ex.answer.length, h = ''
      for (var k = 0; k < n; k++) { var b = L.q.built[k]; h += b ? '<button type="button" class="en-slot on" lang="en" data-back="' + k + '" aria-label="Kembalikan huruf ' + esc(b.text) + '">' + esc(b.text) + '</button>' : '<span class="en-slot" aria-hidden="true"></span>' }
      $('en-line').innerHTML = h
      $('en-check').disabled = L.q.built.length < n
      return
    }
    $('en-line').innerHTML = L.q.built.map(function (b, k) { return '<button type="button" class="u-btn en-tile" lang="en" data-back="' + k + '">' + esc(b.text) + '</button>' }).join('')
    $('en-check').disabled = !L.q.built.length
  }

  /* ── events ─────────────────────────────────────────────────────────── */
  $('en-modes').addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (b) { put({ mode: b.dataset.mode, diff: USUAL[b.dataset.mode] }); renderMode(); $('en-modes').querySelector('[aria-pressed="true"]').focus() } })
  $('en-auto').addEventListener('click', function (e) { var b = e.target.closest('[data-auto]'); if (b) { V.setAutoplay(b.dataset.auto === '1'); drawVoice() } })
  $('en-rate').addEventListener('click', function (e) { var b = e.target.closest('[data-rate]'); if (b) { V.setRate(+b.dataset.rate); drawVoice() } })
  $('en-diffs').addEventListener('click', function (e) { var b = e.target.closest('[data-diff]'); if (b) { put({ diff: b.dataset.diff }); renderMode(); $('en-diffs').querySelector('[aria-pressed="true"]').focus() } })
  $('en-set').addEventListener('click', openSettings)
  $('en-who').addEventListener('click', openSettings)
  $('en-set-done').addEventListener('click', function () { $('en-settings').close() })
  $('en-settings').addEventListener('click', function (e) { if (e.target === this) this.close() })   // a tap on the dimmed backdrop shuts the sheet
  $('en-go').addEventListener('click', function () { start(+$('en-go').dataset.level) })
  if ($('en-place')) $('en-place').addEventListener('click', startPlacement)
  $('en-map').addEventListener('click', function () { renderPath(); show('scr-path') })
  $('en-path').addEventListener('click', function (e) { var b = e.target.closest('[data-level]'); if (b && !b.disabled) start(+b.dataset.level) })
  $('en-answer').addEventListener('click', function (e) {
    if (!L || L.q.done) return
    var o = e.target.closest('[data-opt]'), t = e.target.closest('[data-tile]'), back = e.target.closest('[data-back]')
    if (o && !o.disabled) return answer(L.list[L.i].ex.options[+o.dataset.opt], o)
    if (t && !t.disabled && L.q.kind === 'spell' && L.q.built.length >= L.list[L.i].ex.answer.length) return   // every box is full
    if (t && !t.disabled && L.q.kind === 'compose' && L.q.built.length >= composeNeed(L.list[L.i].ex)) return   // the line has all its words
    if (t && !t.disabled) { t.disabled = true; L.q.built = L.q.built.concat([{ text: t.textContent, tile: t.dataset.tile }]); drawLine() }
    if (back) {
      var b = L.q.built[+back.dataset.back]
      L.q.built = L.q.built.filter(function (x) { return x !== b })
      $('en-bank').querySelector('[data-tile="' + b.tile + '"]').disabled = false
      drawLine()
    }
  })
  $('en-answer').addEventListener('input', function (e) { if (e.target.id === 'en-type') $('en-check').disabled = !e.target.value.trim(); if (e.target.id === 'en-rk-type') $('en-check').disabled = !composeReady() })
  $('en-answer').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'en-type' && e.target.value.trim()) answer(response()); if (e.key === 'Enter' && e.target.id === 'en-rk-type' && composeReady()) answer(response()) })
  $('en-check').addEventListener('click', function () { answer(response()) })
  $('en-fb').addEventListener('click', function (e) {
    var b = e.target.closest('[data-hear]'); if (b) hear(b.dataset.hear, true)
    var sb = e.target.closest('[data-sent]'); if (sb) hearSentence(sb.dataset.sent)
    var m = e.target.closest('[data-mean]'), out = $('en-rk-mean')
    if (m && out) { out.innerHTML = '<b lang="en">' + esc(E.stripPunct(m.textContent)) + '</b> = ' + esc(meaningOf(m.textContent)); [].forEach.call($('en-fb').querySelectorAll('[data-mean]'), function (x) { x.setAttribute('aria-pressed', String(x === m)) }) }
  })
  $('en-prompt').addEventListener('click', function (e) { var b = e.target.closest('[data-hear]'); if (b) hear(b.dataset.hear, true); var s = e.target.closest('[data-sent]'); if (s) hearSentence(s.dataset.sent) })
  $('en-snd').addEventListener('click', function () { V.setMuted(soundOn()); drawSound() })
  $('en-help').addEventListener('click', help)
  $('en-next').addEventListener('click', function () { if (!L) return; stopClip(); L.i++; if (L.i < L.list.length && !L.stop) { ask(); window.scrollTo(0, 0) } else done() })
  $('en-done-next').addEventListener('click', function () { start(+$('en-done-next').dataset.level) })
  $('en-done-again').addEventListener('click', function () { start(+$('en-done-again').dataset.level) })
  $('en-done-map').addEventListener('click', function () { L = null; renderPath(); show('scr-path') })
  $('en-back').addEventListener('click', function () { if ($('scr-mode').hidden) return home()
    // back to the game that led here (Spelling Adventure, Stinky and Dirty), or to the map
    var from = ''
    try { from = new URL(document.referrer).origin } catch (e) { from = '' }
    if (from === location.origin && history.length > 1) history.back(); else location.href = '../index.html' })

  window.__english = { state: function () { return state }, lesson: function () { return L }, warm: function () { return warmed } }
  if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 4000 }); else setTimeout(warm, 2500)
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('controllerchange', function () { setTimeout(warm, 1500) })
  if (!V.isSet() && typeof state.sound === 'boolean') V.setMuted(!state.sound)   // the page's old switch carries over once
  drawSound()
  // PRD-66B: Kosakata holds the topic words plus the word bank; the tile shows that count, not the old 649
  try { var nk = (window.EnglishBankShipped || {}).kosakata; if (nk) $('en-vocab-n').textContent = nk.toLocaleString('id-ID') + ' kata bertingkat' } catch (e) {}
  renderMode()
  var seam = /^\?ex=compose&tier=([1-5])$/.exec(location.search), seamW = /^\?ex=spell&w=([a-z][a-z'-]{0,30})$/.exec(location.search)
  if (seam) seamCompose(+seam[1])
  if (seamW) seamSpell(seamW[1])
})()
