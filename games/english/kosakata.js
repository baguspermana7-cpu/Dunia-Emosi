/* PRD-60 section 27: Kosakata, the vocabulary ladder (page). Logic lives in data/english-vocab-engine.js.
 * Interface patterns of good language apps (owner 2026-12-05: "belajar dari uiux duolingo ... adopt"): a winding
 * path of level nodes, one task per screen, a progress bar, one big button at the bottom edge, a green or red
 * feedback sheet, points and a day streak. Patterns only: no mascot, art or wording of another product.
 */
;(function () {
  'use strict'
  var E = window.VocabEngine, V = window.EnglishVocab, PICS = window.EnglishPics || {}, AUD = window.EnglishAudio || {}, ART = window.EnglishArt
  var $ = function (id) { return document.getElementById(id) }
  var KEY = 'english-kosakata-v1'
  var TOKEN = ((document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/)) || [])[1] || ''
  var Q = TOKEN ? '?v=' + TOKEN : ''
  var HUES = [205, 186, 152, 28, 340, 45, 104, 12, 228, 330], LIGHT = [40, 28, 30, 38, 44, 30, 30, 44, 44, 42]   /* PRD-69A: no violet (250-300 deg) */   // lightness per hue: white text keeps 4.5:1 (green, yellow and teal need a darker tone)                 // one colour per topic, in topic order
  var KIND = { meet: 'Kata baru', en2id: 'Apa artinya?', id2en: 'Pilih kata Inggrisnya', listen: 'Dengar, lalu pilih artinya', cloze: 'Lengkapi kalimat', spell: 'Susun hurufnya', typed: 'Ketik kata Inggrisnya', match: 'Pasangkan kata dan artinya', kilat: 'Kilat: benar atau salah?' }
  var ICON = {
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.200 9.400l6.100-.8z"/></svg>',
    say: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.500a5 5 0 0 1 0 7" fill="none"/></svg>',
    flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>'
  }
  var meta, idx, mode, les = null, DV = window.DuniaVoice
  /* the word bank (PRD-66B, owner 2026-12-06 "Kosakata kok masih 649 ... harus ada 15000-20000"): the curated topic
     words come first; every shipped bank level joins as its own unit ("Kata umum 1".."6") once its file has loaded.
     Each bank unit opens at its own first level, so a learner does not have to finish the topics first. */
  var BANK = window.EnglishBank, SHIP = (window.EnglishBankShipped || {}).levels || [], VOC = V, WINDOW = 4
  function isBank (topic) { return String(topic).indexOf('bank-') === 0 }
  function withBank () {
    var have = {}; V.words.forEach(function (r) { have[r[0].toLowerCase()] = 1 })
    var b = BANK.asVocab(0)
    return { topics: V.topics.concat(b.topics.map(function (t) { return [t[0], 'Kata umum ' + t[0].slice(5)] })),
      words: V.words.concat(b.words.filter(function (r) { return !have[r[0].toLowerCase()] })) }
  }
  function loadBank () {
    if (!BANK || !SHIP.length) return
    var p = Promise.resolve()
    SHIP.forEach(function (c, i) { p = p.then(function () { return BANK.load(i + 1) }) })   // in order: asVocab keeps the load order
    p.then(function () { VOC = withBank(); if (!les && !$('kv-map').hidden) map() })
      .catch(function () { /* offline before the bank was ever loaded: the topic words still work */ })
  }

  function load () {
    var s = null
    try { s = JSON.parse((window.avatarScopedGet ? window.avatarScopedGet(KEY, 'null') : localStorage.getItem(KEY)) || 'null') } catch (e) { s = null }
    if (!s || s.v !== 1 || !s.core) s = { v: 1, mode: 'sd', core: E.newState(), xp: 0, days: [], sound: true }
    return s
  }
  function save () {
    try { var t = JSON.stringify(meta); if (window.avatarScopedSet) window.avatarScopedSet(KEY, t); else localStorage.setItem(KEY, t) } catch (e) { /* storage full or blocked: the lesson still runs */ }
  }
  function today () { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000) }
  function streak () { var n = 0, t = today(); if (meta.days.indexOf(t) < 0) t--; while (meta.days.indexOf(t) >= 0) { n++; t-- } return n }
  function esc (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function hueOf (topic) { var i = VOC.topics.findIndex(function (t) { return t[0] === topic }), k = (i < 0 ? 0 : i) % HUES.length; return HUES[k] + ';--l:' + LIGHT[k] + '%' }   // goes into style="--h:…"

  /* the picture of a word: its photo, else a drawn actor (weather, feeling, person, colour, day), else a letter tile */
  function art (w) {
    var p = PICS[w.en.toLowerCase()], bw = BANK && isBank(w.topic) ? BANK.lookup(w.en) : null
    if (!p && bw && bw.pic) p = [bw.pic]
    if (p) return '<span class="kv-art"><img src="../' + p[0] + Q + '" alt="" decoding="async"></span>'
    var plan = ART ? ART.plan(w.en, {}) : []
    if (plan.length) return '<span class="kv-art en-scene">' + ART.html(plan.slice(0, 1), {}) + '</span>'
    return '<span class="kv-art kv-letter" style="--h:' + hueOf(w.topic) + '">' + esc(w.en.charAt(0).toUpperCase()) + '</span>'
  }
  function kid () { return mode !== 'dewasa' }
  // PRD-73 (owner 2026-12-07 "level anak itu juga kasih gambar atau dekorasi agar menarik"): a child's example sentence
  // carries its own picture INSIDE the sentence box, so the picture belongs to the sentence ("We go to school" shows a
  // school), never to the word ("to" is not a school). Hidden together with the sentence where the card is too short.
  function exArt (w) {
    if (!kid() || !ART || !w.ex) return ''
    var sp = ART.plan(w.ex, PICS).slice(0, 2)
    return sp.length ? '<span class="kv-ex-art" data-n="' + sp.length + '" aria-hidden="true">' + ART.html(sp, { base: '../', q: Q }) + '</span>' : ''
  }
  // PRD-73: each unit of a child's lesson has its own scene band at the top of the card (decoration, no words in it)
  var SCENES = ['park', 'sunrise', 'town', 'classroom', 'bedroom']   // daytime and calm: a night sky behind a sunny sentence picture reads wrong, a busy scene fights the word
  function sceneFor (topic) { var i = VOC.topics.findIndex(function (t) { return t[0] === topic }); return SCENES[(i < 0 ? 0 : i) % SCENES.length] }
  function decorate (topic) {
    var ls = $('kv-lesson'), on = kid() && !!topic   // on the section: step() rewrites the stage's class every step
    document.body.dataset.kid = kid() ? '1' : ''
    ls.dataset.deco = on ? '1' : ''
    ls.style.setProperty('--kv-scene', on ? 'url("' + new URL('../assets/spelling/scenes/' + sceneFor(topic) + '-land.webp' + Q, location.href).href + '")' : 'none')   // absolute: a url() inside a custom property resolves against the stylesheet that uses it
  }
  /* PRD-67: a unit head carries the picture of one of its own words: the first word with a photo, else a drawn actor */
  var UNIT_BADGE = { time: 'assets/db/lib/things/alarm-clock.webp', supermarket: 'bread', taxi: 'taxi', doctor: 'doctor', schooloffice: 'school',
    landlord: 'assets/db/lib/things/key-gold.webp', bank: 'assets/db/lib/mojo-prop/coin.webp', government: 'officer' }
  function unitPic (topic) {
    var ws = []
    idx.levels.forEach(function (l) { if (l.topic === topic) l.words.forEach(function (i) { ws.push(idx.words[i]) }) })
    var w = ws.find(function (x) { return PICS[x.en.toLowerCase()] })
    if (w) return '<span class="kv-unit-pic" aria-hidden="true"><img src="../' + PICS[w.en.toLowerCase()][0] + Q + '" alt="" decoding="async" loading="lazy"></span>'
    for (var k = 0; ART && k < ws.length; k++) { var plan = ART.plan(ws[k].en, {}), h = plan.length ? ART.html(plan.slice(0, 1), {}) : ''; if (/<(svg|img)\b/.test(h)) return '<span class="kv-unit-pic en-scene" aria-hidden="true">' + h + '</span>' }   // a drawn picture, not a text-only calendar leaf
    if (BANK && isBank(topic)) for (k = 0; k < ws.length; k++) { var bw = BANK.lookup(ws[k].en); if (bw && bw.pic) return '<span class="kv-unit-pic" aria-hidden="true"><img src="../' + bw.pic + Q + '" alt="" decoding="async" loading="lazy"></span>' }   // a bank unit: a word picture from the bank (Kata umum 5 had none of the others)
    var b = UNIT_BADGE[topic] || '', src = b.indexOf('/') >= 0 ? b : (PICS[b] ? PICS[b][0] : '')   // no word of the unit has a picture: the topic's badge
    return src ? '<span class="kv-unit-pic" aria-hidden="true"><img src="../' + src + Q + '" alt="" decoding="async" loading="lazy"></span>' : ''
  }
  // PRD-71A: every spoken word is a pre-made clip played through the shared DuniaVoice (no speechSynthesis). Muted =
  // nothing plays by itself; a tap on a word's own speaker plays that clip anyway (a direct request).
  function hasSound (w) { return !!AUD[w.en.toLowerCase()] }
  function say (en, force) {
    var clip = AUD[String(en).toLowerCase()]
    if (!clip || !DV) return
    if (!force && !DV.autoplay(mode !== 'dewasa')) return
    DV.play('../' + clip + Q, { force: !!force })   // no sound device or a blocked clip: the word is still on screen
  }
  function drawSound () { var b = $('kv-snd'), on = !DV.muted(); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Suara: nyala' : 'Suara: mati'); b.title = on ? 'Suara: nyala' : 'Suara: mati' }
  function show (id) { ['kv-map', 'kv-lesson', 'kv-done'].forEach(function (s) { $(s).hidden = s !== id }); document.body.dataset.scr = id; window.scrollTo(0, 0) }

  /* ── map ───────────────────────────────────────────────────────────────── */
  function chips () {
    var st = streak()
    $('kv-streak').innerHTML = ICON.flame + '<b>' + st + '</b>'; $('kv-streak').classList.toggle('on', st > 0)
    $('kv-xp').innerHTML = ICON.star + '<b>' + meta.xp + '</b>'
  }
  function map () {
    les = null
    document.body.dataset.kid = kid() ? '1' : ''
    idx = E.index(VOC, mode)
    var first = {}, part = {}
    idx.levels.forEach(function (l) {
      if (!(l.topic in first)) first[l.topic] = l.n
      if (isBank(l.topic)) {
        var k = part[l.topic] = (part[l.topic] || 0) + 1
        l.name = 'Kata umum ' + l.topic.slice(5) + ', bagian ' + k
        l.stage = Math.min(k <= 3 ? 1 : k <= 8 ? 2 : k <= 16 ? 3 : 4, mode === 'kecil' ? 3 : 4)   // a bank unit climbs the stages from its own start: new words are met before they are typed
      }
    })
    var openOf = function (l) { return E.unlocked(meta.core, mode, l.n) || (isBank(l.topic) && first[l.topic] === l.n) }
    var lastOpen = {}; idx.levels.forEach(function (l) { if (isBank(l.topic) && openOf(l)) lastOpen[l.topic] = l.n })
    document.querySelectorAll('.kv-mode').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)) })
    var s = E.stats(idx, meta.core), cur = 1
    while (cur < idx.levels.length && E.starsOf(meta.core, mode, cur) >= 1) cur++
    $('kv-title').textContent = 'Kosakata'; $('kv-bar').hidden = true; $('kv-combo').hidden = true; $('kv-streak').hidden = false; $('kv-xp').hidden = false
    $('kv-sum').innerHTML = '<div class="kv-sum-n"><b>' + s.seen + '</b> dari ' + s.total.toLocaleString('id-ID') + ' kata sudah dikenal, <b>' + s.strong + '</b> sudah kuat</div><span class="kv-meter"><i style="--p:' + (s.seen / s.total).toFixed(3) + '"></i><i class="kv-strong" style="--p:' + (s.strong / s.total).toFixed(3) + '"></i></span>'
    var nd = E.due(idx, meta.core, today()).length
    if (mode === 'dewasa') $('kv-sum').insertAdjacentHTML('beforeend', adultPanel())
    if (nd >= 3) $('kv-sum').insertAdjacentHTML('beforeend', '<button type="button" class="u-btn kv-review" id="kv-review">Ulangan hari ini: ' + Math.min(10, nd) + ' kata' + (nd > 10 ? ' (dari ' + nd + ')' : '') + '</button>')
    var html = '', topic = '', prevX = null
    var hidden = 0
    var flush = function () { if (hidden) html += '<p class="kv-more">' + hidden + ' level lagi di unit ini, terbuka satu per satu</p>'; hidden = 0 }
    idx.levels.forEach(function (l, i) {
      if (isBank(l.topic) && l.n > (lastOpen[l.topic] || 0) + WINDOW) { if (l.topic !== topic) { flush(); topic = l.topic } hidden++; return }   // far locked bank levels are not drawn: 1,000+ nodes would weigh on a tablet
      if (l.topic !== topic) {
        flush()
        topic = l.topic
        var name = VOC.topics.find(function (t) { return t[0] === topic })[1], n = idx.levels.filter(function (x) { return x.topic === topic }).length
        html += '<div class="kv-unit" style="--h:' + hueOf(topic) + '"><span class="kv-unit-txt"><b>' + esc(name) + '</b><span>' + n + ' level, tahap ' + E.STAGES[l.stage].name + '</span></span>' + unitPic(topic) + '</div>'
        prevX = null
      }
      var x = Math.round(Math.sin(i * 0.9) * 100)
      var stars = E.starsOf(meta.core, mode, l.n), open = openOf(l), state = !open ? 'lock' : l.n === cur ? 'cur' : stars ? 'done' : 'open'
      html += '<div class="kv-row' + (state === 'cur' ? ' kv-row-cur' : '') + '" style="--x:' + x + ';--h:' + hueOf(l.topic) + '">' +
        (prevX === null ? '' : '<svg class="kv-link" viewBox="-150 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path d="M' + (prevX - x) + ' 0C' + (prevX - x) + ' 55 0 45 0 100"/></svg>') +
        '<button type="button" class="kv-node kv-' + state + '" data-level="' + l.n + '"' + (open ? '' : ' disabled') + ' aria-label="Level ' + l.n + ', ' + esc(l.name) + (open ? ', ' + stars + ' bintang' : ', terkunci') + '">' +
        (state === 'lock' ? ICON.lock : '<span>' + l.n + '</span>') + '</button>' +
        (state === 'cur' ? '<span class="kv-bubble' + (x > 0 ? ' kv-bubble-l' : '') + '">Mulai</span>' : '') +
        '<span class="kv-node-stars" aria-hidden="true">' + [1, 2, 3].map(function (k) { return '<i class="' + (stars >= k ? 'on' : '') + '">' + ICON.star + '</i>' }).join('') + '</span></div>'
      prevX = x
    })
    flush()
    $('kv-path').innerHTML = html
    chips(); show('kv-map')
    // the first levels sit under the learner tabs: stay at the top. A due review is today's task: stay at the top too,
    // or the scene above the map (PRD-67) pushes the "Ulangan hari ini" button under the sticky top bar
    var node = document.querySelector('.kv-cur'); if (cur > 2 && !$('kv-review') && node && node.scrollIntoView) node.scrollIntoView({ block: 'center' })
  }
  function sheet (n) {
    var l = idx.levels[n - 1], st = E.STAGES[l.stage]
    $('kv-sheet-h').textContent = 'Level ' + n + ': ' + l.name
    $('kv-sheet-p').textContent = 'Tahap ' + l.stage + ' (' + st.name + '). ' + l.words.length + ' kata baru' + (st.old ? ', ' + st.old + ' kata lama diulang' : '') + '.'
    $('kv-sheet-words').innerHTML = l.words.map(function (i) { return '<span>' + esc(idx.words[i].en) + '</span>' }).join('')
    $('kv-sheet').hidden = false; $('kv-sheet').dataset.level = n; $('kv-start').focus()
  }

  /* ── adult track (PRD-70A): a 5-minute vocabulary-size test, then 20 new bank words a day from where it starts ── */
  var AP = window.AdultPlan
  function bankReady () { return !!(AP && BANK && SHIP.length && BANK.loaded().length === SHIP.length) }
  function adultPanel () {
    if (!bankReady()) return ''
    var pl = meta.place, t = today()
    if (!pl) return '<div class="kv-adult"><p><b>Tes ukuran kosakata</b> ' + AP.PER * SHIP.length + ' soal pilihan arti, sekitar ' + Math.round(AP.PER * SHIP.length * 5 / 60) + ' menit. Hasilnya: perkiraan jumlah kata yang sudah kamu kenal dan dari mana kamu mulai.</p><button type="button" class="u-btn u-btn-primary" id="kv-place">Mulai tes</button></div>'
    var doneToday = meta.dailyDay === t
    return '<div class="kv-adult"><p>Perkiraan: <b>' + pl.known.toLocaleString('id-ID') + '</b> kata sudah dikenal. Kata baru mulai dari <b>Kata umum ' + pl.start + '</b>.</p>' +
      '<button type="button" class="u-btn u-btn-primary" id="kv-daily"' + (doneToday ? ' disabled' : '') + '>' + (doneToday ? 'Sesi hari ini selesai' : 'Sesi hari ini: 20 kata baru') + '</button>' +
      '<button type="button" class="u-btn en-btn-ter" id="kv-place">Tes ulang</button></div>'
  }
  function placeStart () {
    les = { place: true, items: AP.items(BANK, SHIP, (Date.now() & 0x7fffffff) || 1, function (en) { return !!AUD[en.toLowerCase()] }), i: 0, ans: {}, t0: Date.now(), steps: [], log: [], done: true }
    $('kv-title').textContent = 'Tes ukuran kosakata'; $('kv-bar').hidden = false; $('kv-streak').hidden = true; $('kv-xp').hidden = true; $('kv-go').hidden = true
    decorate(null)
    show('kv-lesson'); placeStep()
  }
  function placeStep () {
    var it = les.items[les.i]
    $('kv-bar').firstElementChild.style.setProperty('--p', (les.i / les.items.length).toFixed(3))
    $('kv-kind').textContent = 'Apa artinya? (' + (les.i + 1) + ' dari ' + les.items.length + ')'; $('kv-lesson').dataset.kind = 'place'
    // owner 2026-12-14: "kok nggak ada sound button utk ini agar bisa tahu pronouncenya"
    var hear = AUD[it.en.toLowerCase()] ? '<button type="button" class="kv-say" data-say="' + esc(it.en) + '" aria-label="Dengar katanya">' + ICON.say + '</button>' : ''
    $('kv-stage').innerHTML = '<div class="kv-word"><b class="kv-en">' + esc(it.en) + '</b>' + hear + '</div>'
    les.marking = false; say(it.en)
    $('kv-answer').innerHTML = '<div class="kv-opts kv-n4">' + it.opts.map(function (o) { return '<button type="button" class="u-btn kv-opt" data-place="' + esc(o) + '">' + esc(o) + '</button>' }).join('') + '</div>' +
      '<button type="button" class="u-btn en-btn-ter kv-skip" data-place="">Belum tahu</button>'
  }
  // PRD-70A2: a meaning is chosen, nothing is self-rated. Owner 2026-12-14 overrode "no right/wrong mark": "Saat jawab
  // harusnya ada indikasi hijau atau merah ... Kamu itu sangat tidak konsisten". Every answer now shows green on the
  // right meaning and red on a wrong pick (as in the lessons), then the next word follows.
  function placeAnswer (pick) {
    if (les.marking) return
    var it = les.items[les.i]
    les.ans[it.en] = !pick ? 'skip' : pick === it.answer ? 'right' : 'wrong'
    les.marking = true
    document.querySelectorAll('#kv-answer [data-place]').forEach(function (b) {
      b.disabled = true
      if (b.dataset.place === it.answer) b.classList.add('right')
      else if (pick && b.dataset.place === pick) b.classList.add('wrong')
    })
    var res = les.ans[it.en]
    foot('', false, { cls: res === 'right' ? 'ok' : 'no', title: res === 'right' ? 'Benar!' : res === 'wrong' ? 'Belum tepat' : 'Tidak apa-apa', text: it.en + ' = ' + it.answer })
    $('kv-go').hidden = true
    var at = les.i
    setTimeout(function () { if (les && les.place && les.i === at) placeNext() }, res === 'right' ? 750 : 1400)
  }
  function placeNext () {
    foot('', false, null); $('kv-go').hidden = true
    var stop = AP.stopAfter(les.items, les.ans, les.i)
    les.i++
    if (les.i < les.items.length && !stop) return placeStep()
    var r = AP.estimate(les.items, les.ans, SHIP)
    meta.place = { known: r.known, start: r.start, right: r.right, asked: les.i, day: today() }; save()
    $('kv-go').hidden = false; $('kv-bar').firstElementChild.style.setProperty('--p', 1)
    $('kv-done-h').textContent = 'Perkiraan: ' + r.known.toLocaleString('id-ID') + ' kata'
    $('kv-stars').innerHTML = ''; $('kv-stars').setAttribute('aria-label', '')
    $('kv-tiles').innerHTML = r.perLevel.map(function (x) { return '<div><b>' + Math.round(x.p * 100) + ' %</b><span>Kata umum ' + x.level + '</span></div>' }).join('')
    $('kv-learned').innerHTML = '<span>Kata baru mulai dari <b>Kata umum ' + r.start + '</b>. ' + r.right + ' dari ' + les.i + ' soal benar' + (les.i < les.items.length ? '; tes berhenti lebih awal karena dua tingkat terakhir belum dikenal' : '') + '.</span>'
    $('kv-again').hidden = true; $('kv-next').hidden = false; $('kv-next').textContent = 'Mulai sesi hari ini'
    les.result = r; show('kv-done'); chips()
  }
  function startDaily () {
    if (!bankReady() || !meta.place) return map()
    var at = {}; idx.words.forEach(function (w) { at[w.en] = w.i })
    var order = BANK.words({ audience: 'dewasa' }).sort(function (a, b) { return a.rank - b.rank })
    var pick = AP.daily(order, function (en) { var s = meta.core.words[en]; return !!(s && s.seen) || at[en] == null }, meta.place.start, 20)
    if (!pick.length) return map()
    var n = idx.levels.length + 1
    idx.levels.push({ n: n, topic: 'daily', name: 'Sesi hari ini', words: pick.map(function (w) { return at[w.en] }), stage: 5 })
    var steps = E.session(idx, n, meta.core, (Date.now() & 0x7fffffff) || 1, { sound: hasSound })
    idx.levels.pop()
    les = { n: 0, daily: true, steps: steps, i: 0, log: [], combo: 0, best: 0, t0: Date.now(), pick: null, done: false, words: pick.map(function (w) { return at[w.en] }) }
    decorate(null)
    $('kv-title').textContent = 'Sesi hari ini'; $('kv-bar').hidden = false; $('kv-streak').hidden = true; $('kv-xp').hidden = true
    show('kv-lesson'); step()
  }

  /* ── lesson ────────────────────────────────────────────────────────────── */
  function start (n, seed) {
    $('kv-sheet').hidden = true
    var sd = seed || ((Date.now() & 0x7fffffff) || 1), steps = n ? E.session(idx, n, meta.core, sd, { sound: hasSound }) : E.review(idx, meta.core, today(), sd, { sound: hasSound })   // n 0 = today's review
    if (!steps.length) return map()
    les = { n: n, steps: steps, i: 0, log: [], combo: 0, best: 0, t0: Date.now(), pick: null, done: false }
    $('kv-title').textContent = n ? idx.levels[n - 1].name : 'Ulangan'; $('kv-bar').hidden = false; $('kv-streak').hidden = true; $('kv-xp').hidden = true
    decorate(n ? idx.levels[n - 1].topic : 'review')
    show('kv-lesson'); step()
  }
  function record (en, ok) {
    les.log.push({ en: en, ok: ok })
    les.combo = ok ? les.combo + 1 : 0; les.best = Math.max(les.best, les.combo)
    $('kv-combo').hidden = les.combo < 2; $('kv-combo').innerHTML = ICON.flame + '<b>' + les.combo + '</b>'
  }
  function foot (label, enabled, fb) {
    var go = $('kv-go'), box = $('kv-fb')
    go.textContent = label; go.disabled = !enabled
    box.hidden = !fb; $('kv-foot').className = 'kv-foot' + (fb ? ' ' + fb.cls : '')
    if (fb) box.innerHTML = '<b>' + esc(fb.title) + '</b>' + (fb.text ? '<span>' + esc(fb.text) + '</span>' : '')
  }
  function step () {
    var s = les.steps[les.i], w = s.w != null ? idx.words[s.w] : null, stage = $('kv-stage'), ans = $('kv-answer')
    les.pick = null; les.done = false
    $('kv-bar').firstElementChild.style.setProperty('--p', (les.i / les.steps.length).toFixed(3))
    $('kv-kind').textContent = KIND[s.t]; $('kv-lesson').dataset.kind = s.t
    stage.className = 'kv-stage kv-in'; void stage.offsetWidth
    ans.innerHTML = ''; foot('Periksa', false, null)
    var hear = w && !hasSound(w) ? '' : '<button type="button" class="kv-say" data-say="' + esc(s.en || '') + '" aria-label="Dengar katanya">' + ICON.say + '</button>'
    if (s.t === 'meet') {
      stage.innerHTML = art(w) + '<div class="kv-word"><b class="kv-en">' + esc(w.en) + '</b>' + hear + '</div><p class="kv-id">' + esc(w.id) + '</p>' +
        (w.ex ? '<p class="kv-ex">' + exArt(w) + '<span>' + esc(w.ex) + '</span><i>' + esc(w.exId) + '</i></p>' : '')
      foot('Lanjut', true, null); les.done = true; say(w.en)
    } else if (s.t === 'en2id' || s.t === 'listen' || s.t === 'id2en' || s.t === 'cloze') {
      if (s.t === 'en2id') { stage.innerHTML = '<div class="kv-word"><b class="kv-en">' + esc(w.en) + '</b>' + hear + '</div>'; say(w.en) }
      else if (s.t === 'listen') { stage.innerHTML = '<button type="button" class="kv-say kv-say-big" data-say="' + esc(w.en) + '" aria-label="Dengar katanya">' + ICON.say + '</button><p class="kv-id">Ketuk untuk mendengar lagi</p>'; say(w.en) }
      else if (s.t === 'id2en') stage.innerHTML = art(w) + '<p class="kv-ask">' + esc(w.id) + '</p>'
      else stage.innerHTML = '<p class="kv-sent">' + esc(s.gap.before) + '<span class="kv-gap"></span>' + esc(s.gap.after) + '</p><p class="kv-id">' + esc(s.gap.id) + '</p>'
      ans.innerHTML = '<div class="kv-opts kv-n' + s.opts.length + '">' + s.opts.map(function (o) { return '<button type="button" class="u-btn kv-opt" data-opt="' + esc(o) + '">' + esc(o) + '</button>' }).join('') + '</div>'
    } else if (s.t === 'spell') {
      stage.innerHTML = art(w) + '<p class="kv-ask">' + esc(w.id) + '</p>'
      // owner 2026-12-13: tap a placed letter to send it back; "Hapus" empties the word
      ans.innerHTML = '<div class="kv-slotrow"><div class="kv-slots" id="kv-slots">' + s.letters.map(function (c, k) { return '<button type="button" class="kv-slot" data-slot="' + k + '" disabled aria-label="Kotak ' + (k + 1) + ', kosong"></button>' }).join('') + '</div><button type="button" class="kv-clear" id="kv-clear" disabled aria-label="Hapus semua huruf">Hapus</button></div><div class="kv-bank" id="kv-bank">' + s.letters.map(function (c, i) { return '<button type="button" class="kv-tile" data-tile="' + i + '">' + esc(c) + '</button>' }).join('') + '</div>'
      les.pick = []
    } else if (s.t === 'typed') {
      stage.innerHTML = art(w) + '<p class="kv-ask">' + esc(w.id) + '</p>'
      ans.innerHTML = '<input id="kv-type" class="kv-type" type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Kata Inggrisnya" placeholder="ketik di sini">'
    } else if (s.t === 'match') {
      var right = E.shuffle(s.pairs, E.rng(les.i + les.n))
      stage.innerHTML = '<div class="kv-match"><div>' + s.pairs.map(function (p) { return '<button type="button" class="u-btn kv-pair" data-side="en" data-w="' + p.w + '">' + esc(p.en) + '</button>' }).join('') + '</div><div>' +
        right.map(function (p) { return '<button type="button" class="u-btn kv-pair" data-side="id" data-w="' + p.w + '">' + esc(p.id) + '</button>' }).join('') + '</div></div>'
      les.pick = { en: null, id: null, left: s.pairs.length, missed: {} }
      foot('Pasangkan semuanya', false, null)
    } else if (s.t === 'kilat') {
      les.pick = { k: 0, right: 0 }; kilat()
    }
  }
  function settle (ok, s, shown) {
    les.done = true
    record(s.en, ok)
    document.querySelectorAll('#kv-answer button, #kv-answer input').forEach(function (b) { b.disabled = true })
    foot('Lanjut', true, ok ? { cls: 'ok', title: les.combo >= 3 ? 'Benar, ' + les.combo + ' berturut-turut!' : 'Benar!', text: s.en + ' = ' + s.id } : { cls: 'no', title: 'Belum tepat', text: 'Jawaban: ' + (shown || s.answer) + (s.t === 'en2id' || s.t === 'listen' ? ' (' + s.en + ')' : ' = ' + s.id) })
    if (s.t !== 'en2id') say(s.en)
  }
  function check () {
    var s = les.steps[les.i]
    if (les.done) { les.i++; if (les.i >= les.steps.length) finish(); else step(); return }
    var resp = s.t === 'typed' ? $('kv-type').value : s.t === 'spell' ? les.pick.map(function (i) { return s.letters[i] }).join('') : les.pick
    var ok = E.grade(s, resp)
    document.querySelectorAll('.kv-opt').forEach(function (b) { if (b.dataset.opt === s.answer) b.classList.add('right'); else if (b.dataset.opt === les.pick) b.classList.add('wrong') })
    settle(ok, s)
  }
  function kilat () {
    var s = les.steps[les.i], c = s.cards[les.pick.k]
    if (!c) { les.done = true; foot('Lanjut', true, { cls: 'ok', title: 'Kilat selesai', text: les.pick.right + ' dari ' + s.cards.length + ' benar' }); $('kv-answer').innerHTML = ''; return }
    $('kv-stage').innerHTML = '<span class="kv-timer"><i style="animation-duration:' + s.pace + 's"></i></span><p class="kv-count">' + (les.pick.k + 1) + ' / ' + s.cards.length + '</p><div class="kv-flash"><b>' + esc(c.en) + '</b><span>=</span><b>' + esc(c.shown) + '</b></div>'
    $('kv-answer').innerHTML = '<div class="kv-opts kv-n2"><button type="button" class="u-btn kv-opt kv-yes" data-truth="1">Benar</button><button type="button" class="u-btn kv-opt kv-nope" data-truth="0">Salah</button></div>'
    foot('Jawab cepat', false, null)
    clearTimeout(les.timer); var at = les.pick.k
    les.timer = setTimeout(function () { if (les && les.steps[les.i] === s && les.pick.k === at) kilatAnswer(null) }, s.pace * 1000)
  }
  function kilatAnswer (truth) {
    var s = les.steps[les.i], c = s.cards[les.pick.k], ok = truth !== null && truth === c.truth
    clearTimeout(les.timer)
    record(c.en, ok); if (ok) les.pick.right++
    $('kv-stage').classList.remove('kv-good', 'kv-bad'); void $('kv-stage').offsetWidth; $('kv-stage').classList.add(ok ? 'kv-good' : 'kv-bad')
    les.pick.k++; setTimeout(function () { if (les && les.steps[les.i] === s) kilat() }, 260)
  }
  function pair (btn) {
    var p = les.pick, s = les.steps[les.i], side = btn.dataset.side
    document.querySelectorAll('.kv-pair[data-side="' + side + '"]').forEach(function (b) { b.classList.remove('sel') })
    btn.classList.add('sel'); p[side] = btn
    if (side === 'en') say(btn.textContent)
    if (!p.en || !p.id) return
    var a = p.en, b = p.id, word = s.pairs.find(function (x) { return String(x.w) === a.dataset.w })
    p.en = p.id = null
    if (a.dataset.w === b.dataset.w) {
      a.classList.remove('sel'); b.classList.remove('sel'); a.classList.add('matched'); b.classList.add('matched'); a.disabled = b.disabled = true
      record(word.en, !p.missed[word.en]); p.left--
      if (!p.left) { les.done = true; foot('Lanjut', true, { cls: 'ok', title: 'Semua berpasangan', text: '' }) }
    } else {
      p.missed[word.en] = 1
      ;[a, b].forEach(function (x) { x.classList.remove('sel'); x.classList.add('shake'); setTimeout(function () { x.classList.remove('shake') }, 400) })
    }
  }
  function finish () {
    clearTimeout(les.timer)
    var res = E.finish(idx, meta.core, les.n, les.log, today()), gain = res.right * 10 + res.stars * 20, t = today()
    meta.core = res.state; meta.xp += gain
    if (res.stars && meta.days.indexOf(t) < 0) meta.days = meta.days.concat(t).slice(-60)
    save()
    // PRD-63 B6: a topic whose levels all have a star gives one badge to the child's collection book (once per learner mode)
    var badge = ''
    if (les.n && res.stars) {
      var tp = idx.levels[les.n - 1].topic, whole = idx.levels.filter(function (x) { return x.topic === tp }).every(function (x) { return E.starsOf(meta.core, mode, x.n) >= 1 })
      var key = mode + '_' + tp; meta.badges = meta.badges || []
      if (whole && meta.badges.indexOf(key) < 0) {
        badge = 'Kosakata ' + VOC.topics.find(function (x) { return x[0] === tp })[1]
        meta.badges = meta.badges.concat(key); save()
        try { if (window.DuniaEmit) window.DuniaEmit('reward', { id: 'kosakata_' + key, kind: 'badge', src: 'kosakata', title: badge }) } catch (e) { /* the book is optional: the lesson result still shows */ }
      }
    }
    var l = les.n ? idx.levels[les.n - 1] : les.daily ? { words: les.words } : { words: idx.words.filter(function (w) { return les.log.some(function (e) { return e.en === w.en }) }).map(function (w) { return w.i }) }, secs = Math.round((Date.now() - les.t0) / 1000), next = les.n ? idx.levels[les.n] : null
    if (les.daily) { meta.dailyDay = t; save() }
    $('kv-done-h').textContent = les.daily ? 'Sesi hari ini selesai' : !les.n ? 'Ulangan selesai' : res.stars ? 'Level ' + les.n + ' selesai' : 'Belum lulus, coba lagi'
    $('kv-again').hidden = !les.n
    $('kv-stars').setAttribute('aria-label', res.stars + ' dari 3 bintang')
    $('kv-stars').innerHTML = [1, 2, 3].map(function (k) { return '<i class="' + (res.stars >= k ? 'on' : '') + '" style="--i:' + k + '">' + ICON.star + '</i>' }).join('')
    $('kv-tiles').innerHTML = '<div><b>' + Math.round(100 * res.right / Math.max(1, res.total)) + ' %</b><span>tepat</span></div><div><b>+' + gain + '</b><span>poin</span></div><div><b>' + les.best + '</b><span>beruntun</span></div><div><b>' + Math.floor(secs / 60) + ':' + ('0' + secs % 60).slice(-2) + '</b><span>waktu</span></div>'
    $('kv-learned').innerHTML = (badge ? '<span class="kv-badge" id="kv-badge">Lencana baru di buku koleksi: <b>' + esc(badge) + '</b></span>' : '') + l.words.map(function (i) { var w = idx.words[i], missed = les.log.some(function (e) { return e.en === w.en && !e.ok }); return '<span class="' + (missed ? 'miss' : '') + '"><b>' + esc(w.en) + '</b> ' + esc(w.id) + '</span>' }).join('')
    $('kv-next').hidden = !(res.stars && next); if (next) $('kv-next').textContent = 'Lanjut: level ' + next.n + ', ' + next.name
    $('kv-bar').firstElementChild.style.setProperty('--p', 1); $('kv-combo').hidden = true
    les.result = res; show('kv-done'); chips()
  }

  /* ── wiring ────────────────────────────────────────────────────────────── */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t) { if (ev.target.id === 'kv-sheet') $('kv-sheet').hidden = true; return }
    if (t.dataset.say) return say(t.dataset.say, true)
    if (t.dataset.mode) { mode = meta.mode = t.dataset.mode; save(); return map() }
    if (t.dataset.level) return sheet(+t.dataset.level)
    if (t.id === 'kv-review') return start(0)
    if (t.id === 'kv-place') return placeStart()
    if (t.id === 'kv-daily') return startDaily()
    if (t.dataset.place != null && les && les.place) return placeAnswer(t.dataset.place)
    if (t.id === 'kv-start') return start(+$('kv-sheet').dataset.level)
    if (t.id === 'kv-go') return check()
    if (t.id === 'kv-next') return les && les.place ? startDaily() : start(les.n + 1)
    if (t.id === 'kv-again') return start(les.n)
    if (t.id === 'kv-tomap') { $('kv-go').hidden = false; return map() }
    if (t.id === 'kv-snd') { DV.setMuted(!DV.muted()); drawSound(); return }
    if (t.id === 'kv-back') { if (!$('kv-sheet').hidden) { $('kv-sheet').hidden = true; return } if (les && $('kv-map').hidden) { clearTimeout(les.timer); $('kv-go').hidden = false; return map() } location.href = 'english-adventure.html'; return }
    if (!les || les.done) return
    var s = les.steps[les.i]
    if (t.dataset.truth) return kilatAnswer(t.dataset.truth === '1')
    if (t.dataset.opt != null) { les.pick = t.dataset.opt; document.querySelectorAll('.kv-opt').forEach(function (b) { b.classList.toggle('sel', b === t) }); foot('Periksa', true, null); return }
    if (t.dataset.side) return pair(t)
    if (t.dataset.tile != null || t.dataset.slot != null || t.id === 'kv-clear') {
      if (t.id === 'kv-clear') les.pick = []
      else if (t.dataset.slot != null) { if (les.pick[+t.dataset.slot] == null) return; les.pick.splice(+t.dataset.slot, 1) }
      else { var i = +t.dataset.tile, at = les.pick.indexOf(i); if (at >= 0) les.pick.splice(at, 1); else les.pick.push(i) }
      var slots = document.querySelectorAll('.kv-slot'); slots.forEach(function (el, k) { var on = les.pick[k] != null; el.textContent = on ? s.letters[les.pick[k]] : ''; el.classList.toggle('full', on); el.disabled = !on; el.setAttribute('aria-label', 'Kotak ' + (k + 1) + (on ? ', huruf ' + s.letters[les.pick[k]] + ', ketuk untuk mengembalikan' : ', kosong')) })
      $('kv-clear').disabled = !les.pick.length
      document.querySelectorAll('.kv-tile').forEach(function (b) { b.classList.toggle('used', les.pick.indexOf(+b.dataset.tile) >= 0) })
      foot('Periksa', les.pick.length === s.letters.length, null)
    }
  })
  document.addEventListener('input', function (ev) { if (ev.target.id === 'kv-type' && les && !les.done) foot('Periksa', ev.target.value.trim().length > 0, null) })
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && les && !$('kv-go').disabled && !$('kv-lesson').hidden) { ev.preventDefault(); check() } if (ev.key === 'Escape') $('kv-sheet').hidden = true })

  if (!E || !V) { document.querySelector('main').innerHTML = '<p class="u-warn-box" role="alert">Kosakata belum bisa dimuat. Periksa sambungan internet, lalu coba lagi.</p>'; return }
  meta = load(); mode = meta.mode
  if (!DV.isSet() && meta.sound === false) DV.setMuted(true)   // the page's old switch carries over once
  drawSound()
  map()
  loadBank()
  window.__kosakata = {
    state: function () { return { due: E.due(idx, meta.core, today()).length, mode: mode, screen: document.body.dataset.scr, xp: meta.xp, streak: streak(), levels: idx.levels.length, words: idx.words.length, lesson: les ? { n: les.n, i: les.i, steps: les.steps.length, kind: les.steps[les.i] && les.steps[les.i].t, done: les.done, combo: les.combo, log: les.log.length } : null } },
    step: function () { return les ? les.steps[les.i] : null },
    start: start,
    adult: function () { return { place: meta.place || null, dailyDay: meta.dailyDay || null, ready: bankReady(), les: les ? { place: !!les.place, daily: !!les.daily, i: les.i, n: (les.items || les.steps).length } : null } },
    placeAll: function (fn) { if (!les || !les.place) return; while (les.place && $('kv-done').hidden) { var it = les.items[les.i], r = fn(it); placeAnswer(r === true ? it.answer : r === false ? it.opts.find(function (o) { return o !== it.answer }) : '') } },
    bank: function () { return { shipped: SHIP.slice(), loaded: BANK ? BANK.loaded() : [], words: idx.words.length, levels: idx.levels.length, drawn: document.querySelectorAll('.kv-node').length } },
    stars: function (n) { return E.starsOf(meta.core, mode, n) },
    reset: function () { meta = { v: 1, mode: mode, core: E.newState(), xp: 0, days: [] }; save(); map() }
  }
})()
