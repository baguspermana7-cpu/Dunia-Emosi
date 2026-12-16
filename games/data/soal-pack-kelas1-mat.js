/* =============================================================================
 * soal-pack-kelas1-mat.js — grade-1 maths for the Kereta quiz (PRD-63 63C: C3, C4, C5).
 * Loads right after soal-pack-kereta.js and APPENDS to its place arrays (window.KeretaQuestions.items), so the
 * questions reach the child through the same packs ('kereta-sinyal' / 'kereta-loket' / 'kereta-muat'):
 *   sinyal  C3 bangun datar   topic 'bentuk'  object -> shape, name the shape, count sides / corners, pick the shape
 *   loket   C4 uang fase A    topic 'uang'    coins as SVG (the card draws `coins: [100, 500, 200]`), sums <= Rp1.000
 *   muat    C5 pengukuran     topic 'ukur'    two pictures, undisputed real-world order (RANK table below)
 * Pictures are database sprites or drawn shapes / coins, never emoji. There is no pentagon sprite in the database; the
 * card draws 'segi lima' itself (kereta-quiz.js shapeSvg, v66.0g), so it is asked at the end of this file (new ids
 * come last: the earlier ones stay as they were). Every sprite key below was checked against asset-index.js and on disk.
 * Load order: soal-engine.js, soal-pack-kereta.js, this file.
 * ==========================================================================*/
(function () {
  'use strict'
  var W = (typeof window !== 'undefined' ? window : globalThis)
  var SE = W.SoalEngine, KQ = W.KeretaQuestions
  if (!SE || !KQ || !KQ.items) return

  var seq = 0
  var OUT = { sinyal: [], loket: [], muat: [] }
  function add (place, kind, o) {
    o.id = 'k1m-' + kind + '-' + (++seq)
    o.kind = kind; o.level = 1; o.grade = 1
    o.theme = ['kereta']; o.place = place
    o.explain = o.explain || ('Jawabannya ' + o.answer + '.')
    KQ.items[place].push(o)
    OUT[place].push(o)
  }
  // three choices: the answer plus two wrong ones, the answer's slot and the wrong pair rotating with i
  function pick3 (answer, all, i) {
    var wrong = all.filter(function (x) { return x !== answer }), a = wrong[i % wrong.length], b = wrong[(i + 1 + Math.floor(i / wrong.length)) % wrong.length]
    if (a === b) b = wrong[(i + 2) % wrong.length]
    var out = [a, b]
    out.splice(i % 3, 0, answer)
    return out
  }
  function numChoices (n, off, min) { var s = Math.max(min, n - off); return [String(s), String(s + 1), String(s + 2)] }
  function rp (n) { return 'Rp' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') }

  /* ── C3 bangun datar ─────────────────────────────────────────────────────────────────────────────────── */
  var EDU = 'mojo-chase/edu/'
  var NAMES = ['lingkaran', 'persegi', 'segitiga', 'persegi-panjang', 'segi enam']
  var CLUE = {
    lingkaran: 'Pinggirnya bulat dan tidak ada sudut.',
    persegi: 'Ada empat sisi yang sama panjang.',
    segitiga: 'Ada tiga sisi dan tiga sudut.',
    'persegi-panjang': 'Ada empat sisi: dua panjang dan dua pendek.',
    'segi enam': 'Hitung sisinya satu per satu: ada enam.'
  }
  // [sprite, shape name, sides, corners, colour label]
  var SPR = [
    [EDU + 'blue-circle', 'lingkaran', 0, 0, 'Biru'], [EDU + 'red-circle', 'lingkaran', 0, 0, 'Merah'], [EDU + 'yellow-circle', 'lingkaran', 0, 0, 'Kuning'],
    [EDU + 'blue-square', 'persegi', 4, 4, 'Biru'], [EDU + 'red-square', 'persegi', 4, 4, 'Merah'], [EDU + 'yellow-square', 'persegi', 4, 4, 'Kuning'],
    [EDU + 'blue-triangle', 'segitiga', 3, 3, 'Biru'], [EDU + 'red-triangle', 'segitiga', 3, 3, 'Merah'], [EDU + 'yellow-triangle', 'segitiga', 3, 3, 'Kuning'],
    [EDU + 'blue-rectangle', 'persegi-panjang', 4, 4, 'Biru'], [EDU + 'orange-hexagon', 'segi enam', 6, 6, 'Oranye'],
    [EDU + 'green-diamond', 'belah ketupat', 4, 4, 'Hijau']
  ]
  // everyday objects whose outline is plain: [sprite, shape]
  var OBJ = [
    ['real/toys/soccer-ball', 'lingkaran'], ['real/toys/basketball', 'lingkaran'], ['toys/beach-ball', 'lingkaran'], ['real/things/wall-clock', 'lingkaran'],
    ['mojo-chase/items/coin', 'lingkaran'], ['game/coin-star', 'lingkaran'], ['real/indonesia/bola-takraw', 'lingkaran'],
    ['real/things/tablet', 'persegi-panjang'], ['real/things/smartphone', 'persegi-panjang'], ['real/things/envelope', 'persegi-panjang'],
    ['real/things/tv-remote', 'persegi-panjang'], ['real/school/dictionary', 'persegi-panjang'],
    ['mojo-prop/sign-yield', 'segitiga'], ['mojo-chase/signs/warning', 'segitiga']
  ]
  var n = 0
  OBJ.forEach(function (o, i) {
    add('sinyal', 'shape-benda', { prompt: 'Benda ini berbentuk apa?', pic: o[0], choices: pick3(o[1], NAMES.slice(0, 4), i), answer: o[1], hint1: CLUE[o[1]], topic: 'bentuk' })
  })
  SPR.forEach(function (s, i) {
    if (NAMES.indexOf(s[1]) < 0) return
    add('sinyal', 'shape-nama', { prompt: 'Bangun apa ini?', pic: s[0], choices: pick3(s[1], NAMES, i), answer: s[1], hint1: CLUE[s[1]], topic: 'bentuk' })
  })
  function sideCorner (extra, i, s) {
    if (s[2] > 0) add('sinyal', 'shape-sisi', Object.assign({ prompt: 'Berapa sisi bangun ini?', choices: numChoices(s[2], i % 3, 1), answer: String(s[2]), hint1: 'Sisi adalah garis lurus di pinggir bangun. Hitung satu per satu.', topic: 'bentuk' }, extra))
    add('sinyal', 'shape-sudut', Object.assign({ prompt: 'Berapa sudut bangun ini?', choices: numChoices(s[3], i % 3, 0), answer: String(s[3]), hint1: s[3] ? 'Sudut adalah ujung yang runcing, tempat dua sisi bertemu.' : 'Lingkaran bulat. Apakah ada ujung yang runcing?', topic: 'bentuk' }, extra))
  }
  SPR.forEach(function (s, i) { sideCorner({ pic: s[0] }, i, s) })
  ;[['persegi', 4, 4], ['segitiga', 3, 3], ['persegi-panjang', 4, 4], ['lingkaran', 0, 0]].forEach(function (s, i) { sideCorner({ shape: s[0] }, i + 1, [null, s[0], s[1], s[2]]) })

  // pick the shape out of three coloured shapes: the answer is the colour label
  var SQ3 = [EDU + 'blue-circle', EDU + 'red-circle', EDU + 'yellow-circle'], BY = {}
  SPR.forEach(function (s) { BY[s[1] + '|' + s[4]] = s[0] })
  var COLS = ['Biru', 'Merah', 'Kuning'], PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]
  function pickShape (target, shapes, cols, i) {
    var pics = {}, labels = shapes.map(function (sh, k) { var c = cols[k]; pics[c] = BY[sh + '|' + c]; return c })
    var answer = cols[shapes.indexOf(target)], rot = i % 3, ch = labels.slice(rot).concat(labels.slice(0, rot))
    add('sinyal', 'shape-pilih', { prompt: 'Mana yang berbentuk ' + target + '?', choices: ch, choicePics: pics, answer: answer, hint1: CLUE[target], topic: 'bentuk' })
  }
  ;['lingkaran', 'persegi', 'segitiga'].forEach(function (t) {
    PERMS.forEach(function (p, i) { pickShape(t, ['lingkaran', 'persegi', 'segitiga'], p.map(function (x) { return COLS[x] }), i) })
  })
  ;[['persegi-panjang', 'Biru', ['Merah', 'Kuning']], ['segi enam', 'Oranye', ['Biru', 'Merah']]].forEach(function (t) {
    var combos = [['lingkaran', 'persegi'], ['lingkaran', 'segitiga'], ['persegi', 'segitiga']], i = 0
    combos.forEach(function (cb) {
      ;[t[2], [t[2][1], t[2][0]]].forEach(function (cc) { pickShape(t[0], [t[0]].concat(cb), [t[1]].concat(cc), i++) })
    })
  })

  /* ── C4 uang fase A: the card draws the coins from `coins` (a note for 1000) ─────────────────────────── */
  var DEN = [100, 200, 500]
  function multisets (size, from, acc, out) {
    if (acc.length === size) { out.push(acc.slice()); return out }
    for (var i = from; i < DEN.length; i++) { acc.push(DEN[i]); multisets(size, i, acc, out); acc.pop() }
    return out
  }
  function sum (a) { return a.reduce(function (s, x) { return s + x }, 0) }
  function moneyChoices (total, i) {
    var pool = [], a = total
    ;[100, -100, 200, -200, 300, -300].forEach(function (d) { var v = a + d; if (v >= 100 && v <= 1000) pool.push(v) })
    var out = [pool[i % pool.length], pool[(i + 1) % pool.length]]
    if (out[0] === out[1]) out[1] = pool[(i + 2) % pool.length]
    out.splice(i % 3, 0, a)
    return out.map(rp)
  }
  var PROMPT = ['Berapa jumlah uang ini?', 'Adi punya uang seperti ini. Berapa jumlahnya?', 'Ibu memberi uang ini. Berapa rupiah semuanya?']
  function money (coins, p, i) {
    var t = sum(coins)
    add('loket', 'uang-jumlah', { prompt: PROMPT[p], coins: coins, choices: moneyChoices(t, i), answer: rp(t), hint1: 'Jumlahkan nilai uang dari kiri ke kanan, satu per satu.', topic: 'uang' })
  }
  var mi = 0
  ;[2, 3, 4].forEach(function (size) {
    multisets(size, 0, [], []).filter(function (c) { return sum(c) <= 1000 }).forEach(function (asc) {
      var desc = asc.slice().reverse(), rot = asc.slice(1).concat(asc[0]), seen = {}
      seen[asc.join()] = 1
      money(asc, 0, mi++)
      ;[[desc, 1], [rot, 2]].forEach(function (v) { if (!seen[v[0].join()]) { seen[v[0].join()] = 1; money(v[0], v[1], mi++) } })
    })
  })
  money([1000], 0, mi++)

  /* ── C5 pengukuran: two pictures with an undisputed real-world order ─────────────────────────────────── */
  // RANK[attr] = [[sprite, label, rank]]; only pictures whose ranks differ by 2 or more are ever paired
  var RANK = {
    berat: [
      ['animals/bee', 'Lebah', 1], ['animals/ladybug', 'Kepik', 1], ['animals/butterfly', 'Kupu-kupu', 1], ['animals/snail', 'Siput', 1],
      ['animals/frog', 'Katak', 2], ['animals/clownfish', 'Ikan badut', 2], ['animals/duckling', 'Anak bebek', 2],
      ['animals/cat', 'Kucing', 3], ['animals/rabbit', 'Kelinci', 3], ['animals/chicken', 'Ayam', 3], ['animals/owl', 'Burung hantu', 3], ['animals/monkey', 'Monyet', 3],
      ['animals/golden-retriever', 'Anjing', 4],
      ['animals/pig', 'Babi', 5], ['animals/panda', 'Panda', 5], ['animals/lion', 'Singa', 5],
      ['animals/cow', 'Sapi', 6], ['animals/zebra', 'Zebra', 6],
      ['animals/elephant', 'Gajah', 7]
    ],
    tinggi: [
      ['animals/bee', 'Lebah', 1], ['animals/ladybug', 'Kepik', 1], ['animals/butterfly', 'Kupu-kupu', 1], ['animals/snail', 'Siput', 1], ['animals/frog', 'Katak', 1],
      ['animals/duckling', 'Anak bebek', 2], ['animals/rabbit', 'Kelinci', 2], ['animals/cat', 'Kucing', 2], ['animals/chicken', 'Ayam', 2], ['animals/owl', 'Burung hantu', 2],
      ['animals/golden-retriever', 'Anjing', 3], ['animals/pig', 'Babi', 3], ['real/things/table', 'Meja', 3],
      ['animals/cow', 'Sapi', 4], ['animals/zebra', 'Zebra', 4], ['real/things/step-ladder', 'Tangga', 4],
      ['animals/elephant', 'Gajah', 5],
      ['animals/giraffe', 'Jerapah', 6], ['park/tree', 'Pohon', 6]
    ],
    panjang: [
      ['real/things/spoon', 'Sendok', 1], ['real/things/toothbrush', 'Sikat gigi', 1],
      ['real/things/broom', 'Sapu', 2],
      ['vehicles/bicycle', 'Sepeda', 3], ['vehicles/motorcycle', 'Sepeda motor', 3],
      ['vehicles/car-red', 'Mobil', 4],
      ['vehicles/school-bus', 'Bus', 5], ['vehicles/fire-truck', 'Mobil pemadam', 5], ['vehicles/dump-truck', 'Truk', 5],
      ['vehicles/airplane', 'Pesawat', 6],
      ['mojo-train/malivlak-rake', 'Kereta api', 7]
    ]
  }
  // [word, prompt, the higher rank answers?]
  var ASK = {
    berat: [['berat', 'Mana yang lebih berat?', true], ['ringan', 'Mana yang lebih ringan?', false]],
    tinggi: [['tinggi', 'Mana yang lebih tinggi?', true], ['pendek', 'Mana yang lebih pendek?', false]],
    panjang: [['panjang', 'Mana yang lebih panjang?', true], ['pendek', 'Mana yang lebih pendek?', false]]
  }
  var IMAGINE = { berat: 'Bayangkan kamu mengangkat keduanya, lalu bandingkan.', tinggi: 'Bayangkan keduanya berdiri berdampingan, lalu bandingkan.', panjang: 'Bayangkan keduanya berbaring berdampingan, lalu bandingkan.' }
  function h (s) { var x = 0; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x >>> 0 }
  var PER_ITEM = 4, SAME = { berat: 'Sama berat', tinggi: 'Sama tinggi', panjang: 'Sama panjang' }
  Object.keys(RANK).forEach(function (attr) {
    var list = RANK[attr], all = [], use = {}, k = 0
    list.forEach(function (a, i) { list.forEach(function (b, j) { if (i < j && Math.abs(a[2] - b[2]) >= 2) all.push([a, b]) }) })
    all.sort(function (p, q) { return h(attr + p[0][0] + p[1][0]) - h(attr + q[0][0] + q[1][0]) })
    all.forEach(function (pr) {
      if ((use[pr[0][0]] || 0) >= PER_ITEM || (use[pr[1][0]] || 0) >= PER_ITEM) return
      use[pr[0][0]] = (use[pr[0][0]] || 0) + 1; use[pr[1][0]] = (use[pr[1][0]] || 0) + 1
      if (k++ % 2) pr = [pr[1], pr[0]]
      ASK[attr].forEach(function (q) {
        var win = (pr[0][2] > pr[1][2]) === q[2] ? pr[0] : pr[1], pics = {}
        pics[pr[0][1]] = pr[0][0]; pics[pr[1][1]] = pr[1][0]
        add('muat', 'ukur-' + attr, { prompt: q[1], attr: attr, picA: pr[0][0], nA: 1, picB: pr[1][0], nB: 1, choices: [pr[0][1], pr[1][1], SAME[attr]], choicePics: pics, answer: win[1],
          hint1: IMAGINE[attr], topic: 'ukur' })
      })
    })
  })

  /* ── v66.0g segi lima: drawn by the card (shape: 'segi lima'), named and counted; appended so earlier ids stay ── */
  var PENTA = 'Hitung sisinya satu per satu: ada lima.'
  ;[['segi enam', 'segitiga'], ['persegi', 'lingkaran'], ['segi enam', 'persegi-panjang']].forEach(function (wrong, i) {
    var ch = wrong.slice(); ch.splice(i % 3, 0, 'segi lima')
    add('sinyal', 'shape-nama', { prompt: 'Bangun apa ini?', shape: 'segi lima', choices: ch, answer: 'segi lima', hint1: PENTA, topic: 'bentuk' })
  })
  ;[0, 1, 2].forEach(function (i) { sideCorner({ shape: 'segi lima' }, i, [null, 'segi lima', 5, 5]) })

  /* ── profile: the new topics need a weight, or the weighted topic draw never reaches them ────────────── */
  try {
    SE.extendGame('kereta', { topics: ['uang', 'ukur'], weights: { bentuk: 20, uang: 25, ukur: 25 } })   // PRD-72: one define, then extends
  } catch (e) {}
  W.KeretaGrade1Math = { items: OUT, rank: RANK }
})()
