/* ============================================================================
 * sd-cards-l23.js — G28 "Stinky & Dirty": level 2 and level 3 story cards (PRD-63 B2).
 *
 * Loaded AFTER sd-cards.js. Pushes into window.SDCards.CARDS (the same array that
 * byWorld() and find() read live), so ids resolve through SDCards.find().
 * 8 level-2 and 4 level-3 cards per world = 48 level-2 + 24 level-3 cards, Bahasa Indonesia.
 *   Level 2: two-step story, or one distractor that is mentioned in the story.
 *   Level 3: three beats, an inference or an order question.
 * Same card format as sd-cards.js (see its header). Every card uses only archetypes,
 * scenes and sprite keys that the level 1 cards of the SAME world already use (plus
 * drawn `shape:` / `text:` keys), and every card is answerable with the sound off.
 *
 * byWorld(k) keeps its old meaning "the level 1 cards of world k": the world map shows
 * "n/12" and the journey draws 12 stops. byWorld(k, level) returns that level instead.
 * Gating (who may see level 2 and 3) lives in sd-session.js.
 * ==========================================================================*/
(function () {
  'use strict'
  var W = (typeof window !== 'undefined' ? window : globalThis)
  var D = W.SDCards
  if (!D || !D.CARDS) return
  var C = D.CARDS
  function c2 (o) { o.level = 2; C.push(o) }
  function c3 (o) { o.level = 3; C.push(o) }
  D.byWorld = function (k, level) {
    var lv = level || 1
    return C.filter(function (c) { return c.world === k && c.level === lv })
  }

  /* ── 1. STORY FOREST · Listening ─ level 2 ─────────────────────────────── */
  c2({ id: 'LIS-L2-01', world: 'listening', family: 'Dua langkah', archetype: 'image', scene: 'g27:park',
    objective: 'Mengikuti dua kejadian berurutan dan tahu siapa memegang benda di akhir.',
    story: ['Rover membawa bola ke taman.', 'Rover bertemu Mimi, lalu memberikan bola itu kepada Mimi.'],
    beats: [{ t: 'show', id: 'rover', s: 'sd/rover', x: 20, y: 74, h: 28, from: 'left' }, { t: 'show', id: 'ball', s: 'toys/soccer-ball', x: 34, y: 82, h: 12, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'mimi', s: 'sd/mimi', x: 74, y: 74, h: 26, from: 'right' }, { t: 'move', id: 'ball', x: 62, y: 82, ms: 900 }, { t: 'say', i: 1 }],
    q: 'Siapa yang memegang bola sekarang?', options: [{ s: 'sd/mimi', l: 'Mimi' }, { s: 'sd/rover', l: 'Rover' }, { s: 'sd/pip', l: 'Pip' }], answer: 0,
    hintTarget: 'ball', hints: ['Lihat bola pindah ke mana.', 'Bola pindah dari Rover ke teman yang baru datang.'],
    explain: 'Rover memberikan bola kepada Mimi, jadi sekarang Mimi yang memegang bola.' })
  c2({ id: 'LIS-L2-02', world: 'listening', family: 'Urutan dua langkah', archetype: 'choice', scene: 'g27:park',
    objective: 'Menentukan kegiatan mana yang terjadi lebih dulu.',
    story: ['Koko membawa apel dan bola ke taman.', 'Koko makan apelnya di bangku, lalu ia bermain bola.'],
    beats: [{ t: 'show', id: 'koko', s: 'sd/koko', x: 22, y: 74, h: 28, from: 'left' }, { t: 'show', id: 'apple', s: 'food/apple', x: 40, y: 80, h: 11, from: 'fade' }, { t: 'show', id: 'ball', s: 'toys/soccer-ball', x: 50, y: 84, h: 12, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'bench', s: 'park/bench', x: 74, y: 74, h: 26, from: 'fade' }, { t: 'hop', id: 'koko' }, { t: 'say', i: 1 }],
    q: 'Apa yang Koko lakukan lebih dulu?', options: [{ l: 'Makan apel' }, { l: 'Bermain bola' }, { l: 'Tidur di tenda' }], answer: 0,
    hintTarget: 'apple', hints: ['Cari kata "lalu" di kalimat kedua.', 'Yang terjadi sebelum kata "lalu" adalah yang pertama.'],
    explain: 'Koko makan apel dulu, lalu bermain bola.' })
  c2({ id: 'LIS-L2-03', world: 'listening', family: 'Tempat dan teman', archetype: 'find', scene: 'g27:park',
    objective: 'Menghubungkan dua petunjuk tempat dengan tokoh yang tepat.',
    story: ['Ada pohon dan bangku di taman.', 'Mimi duduk di bawah pohon.', 'Rover duduk di bangku. Koko berdiri di samping bangku.'],
    beats: [{ t: 'show', id: 'tree', s: 'park/tree', x: 74, y: 52, h: 62, from: 'fade' }, { t: 'show', id: 'bench', s: 'park/bench', x: 26, y: 72, h: 24, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'mimi', s: 'sd/mimi', x: 72, y: 80, h: 22, from: 'up' }, { t: 'say', i: 1 },
      { t: 'show', id: 'rover', s: 'sd/rover', x: 26, y: 62, h: 22, from: 'up' }, { t: 'show', id: 'koko', s: 'sd/koko', x: 46, y: 80, h: 22, from: 'left' }, { t: 'say', i: 2 }],
    q: 'Ketuk teman yang ada di bawah pohon.', targets: ['mimi', 'rover', 'koko'], answer: 'mimi',
    hintTarget: 'tree', hints: ['Cari pohonnya dulu.', 'Hanya satu teman yang duduk di bawah pohon. Dua lainnya dekat bangku.'],
    explain: 'Mimi duduk di bawah pohon. Rover dan Koko ada di dekat bangku.' })
  c2({ id: 'LIS-L2-04', world: 'listening', family: 'Urutan kejadian', archetype: 'sequence', scene: 'g27:park',
    objective: 'Mengurutkan dua kejadian dan keadaan awalnya.',
    story: ['Koko membawa layang-layang ke taman.', 'Layang-layang terbang tinggi, lalu tersangkut di pohon.'],
    beats: [{ t: 'show', id: 'koko', s: 'sd/koko', x: 20, y: 74, h: 28, from: 'left' }, { t: 'show', id: 'kite', s: 'toys/kite', x: 34, y: 60, h: 16, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'tree', s: 'park/tree', x: 76, y: 52, h: 62, from: 'fade' }, { t: 'move', id: 'kite', x: 50, y: 22, ms: 800 }, { t: 'move', id: 'kite', x: 74, y: 30, ms: 800 }, { t: 'say', i: 1 }],
    q: 'Urutkan ceritanya: ketuk dari yang pertama.', options: [{ s: 'toys/kite', l: 'Terbang' }, { s: 'park/tree', l: 'Tersangkut' }, { s: 'sd/koko', l: 'Dibawa Koko' }], answer: [2, 0, 1],
    hintTarget: 'koko', hints: ['Siapa yang membawa layang-layang di awal?', 'Dibawa dulu, lalu terbang, lalu tersangkut.'],
    explain: 'Koko membawa layang-layang, layang-layang terbang, lalu tersangkut di pohon.' })

  /* ── 1. STORY FOREST · Listening ─ level 3 ─────────────────────────────── */
  c3({ id: 'LIS-L3-01', world: 'listening', family: 'Menyimpulkan sebab', archetype: 'choice', scene: 'world',
    objective: 'Menyimpulkan alasan dari tiga petunjuk cerita.',
    story: ['Rover membawa payung merah ke luar.', 'Mimi juga membawa payung.', 'Awan gelap datang di langit.'],
    beats: [{ t: 'show', id: 'rover', s: 'sd/rover', x: 24, y: 74, h: 28, from: 'left' }, { t: 'show', id: 'u1', s: 'things/umbrella-red', x: 24, y: 48, h: 20, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'mimi', s: 'sd/mimi', x: 52, y: 74, h: 26, from: 'left' }, { t: 'show', id: 'u2', s: 'things/umbrella-red', x: 52, y: 48, h: 20, from: 'fade' }, { t: 'say', i: 1 },
      { t: 'show', id: 'cl', s: 'nature/cloud', x: 80, y: 20, h: 24, from: 'right' }, { t: 'say', i: 2 }],
    q: 'Mengapa Rover dan Mimi membawa payung?', options: [{ l: 'Karena mungkin akan hujan' }, { l: 'Karena mau bermain bola' }, { l: 'Karena sudah mengantuk' }], answer: 0,
    hintTarget: 'cl', hints: ['Lihat langit di akhir cerita.', 'Awan gelap biasanya datang sebelum hujan.'],
    explain: 'Ada awan gelap, jadi mungkin akan hujan. Itu sebabnya mereka membawa payung.' })
  c3({ id: 'LIS-L3-02', world: 'listening', family: 'Urutan dari petunjuk', archetype: 'sequence', scene: 'world',
    objective: 'Menyusun urutan kedatangan dari kalimat yang acak.',
    story: ['Lulu tiba setelah Koko.', 'Koko tiba setelah Pip.', 'Pip tiba paling awal.'],
    beats: [{ t: 'show', id: 'lulu', s: 'sd/lulu', x: 22, y: 74, h: 26, from: 'left' }, { t: 'say', i: 0 }, { t: 'show', id: 'koko', s: 'sd/koko', x: 50, y: 74, h: 26, from: 'left' }, { t: 'say', i: 1 }, { t: 'show', id: 'pip', s: 'sd/pip', x: 78, y: 60, h: 22, from: 'up' }, { t: 'say', i: 2 }],
    q: 'Urutkan yang tiba: ketuk dari yang pertama.', options: [{ s: 'sd/lulu', l: 'Lulu' }, { s: 'sd/pip', l: 'Pip' }, { s: 'sd/koko', l: 'Koko' }], answer: [1, 2, 0],
    hintTarget: 'pip', hints: ['Cari kalimat yang bilang "paling awal".', 'Pip dulu, lalu Koko setelah Pip, lalu Lulu setelah Koko.'],
    explain: 'Pip tiba paling awal, lalu Koko, dan Lulu tiba terakhir.' })
  c3({ id: 'LIS-L3-03', world: 'listening', family: 'Menyingkirkan pilihan', archetype: 'find', scene: 'g27:park',
    objective: 'Menemukan tempat dengan menyingkirkan tempat yang salah.',
    story: ['Stinky menyembunyikan kunci emas di salah satu tempat.', 'Kunci tidak ada di bangku dan tidak ada di bawah pohon.', 'Di taman hanya ada bangku, pohon, dan tenda.'],
    beats: [{ t: 'show', id: 'stinky', s: 'g27:truck', x: 16, y: 72, h: 30, from: 'left' }, { t: 'say', i: 0 },
      { t: 'show', id: 'bench', s: 'park/bench', x: 38, y: 74, h: 24, from: 'fade' }, { t: 'show', id: 'tree', s: 'park/tree', x: 62, y: 52, h: 58, from: 'fade' }, { t: 'say', i: 1 },
      { t: 'show', id: 'tent', s: 'park/tent', x: 86, y: 72, h: 28, from: 'fade' }, { t: 'say', i: 2 }],
    q: 'Ketuk tempat kunci itu disembunyikan.', targets: ['bench', 'tree', 'tent'], answer: 'tent',
    hintTarget: 'tent', hints: ['Coret bangku. Coret juga pohon.', 'Tinggal satu tempat yang belum dicoret.'],
    explain: 'Bukan di bangku dan bukan di bawah pohon, jadi kuncinya ada di tenda.' })
  c3({ id: 'LIS-L3-04', world: 'listening', family: 'Siapa pemiliknya', archetype: 'image', scene: 'world',
    objective: 'Menemukan tokoh dengan menyingkirkan yang bukan.',
    story: ['Satu teman membawa layang-layang.', 'Teman itu bukan Pip dan bukan Rover.', 'Teman itu juga bukan Mimi.'],
    beats: [{ t: 'show', id: 'kite', s: 'toys/kite', x: 50, y: 24, h: 20, from: 'up' }, { t: 'say', i: 0 },
      { t: 'show', id: 'pip', s: 'sd/pip', x: 16, y: 74, h: 22, from: 'left' }, { t: 'show', id: 'rover', s: 'sd/rover', x: 38, y: 76, h: 24, from: 'left' }, { t: 'say', i: 1 },
      { t: 'show', id: 'mimi', s: 'sd/mimi', x: 60, y: 76, h: 24, from: 'right' }, { t: 'show', id: 'koko', s: 'sd/koko', x: 84, y: 76, h: 24, from: 'right' }, { t: 'say', i: 2 }],
    q: 'Siapa yang membawa layang-layang?', options: [{ s: 'sd/pip', l: 'Pip' }, { s: 'sd/mimi', l: 'Mimi' }, { s: 'sd/rover', l: 'Rover' }, { s: 'sd/koko', l: 'Koko' }], answer: 3,
    hintTarget: 'kite', hints: ['Coret nama yang disebut "bukan".', 'Ada empat teman. Tiga sudah dicoret.'],
    explain: 'Bukan Pip, bukan Rover, dan bukan Mimi. Jadi yang membawa layang-layang adalah Koko.' })

  /* ── 2. LOGIC LAB · Logical Thinking ─ level 2 ─────────────────────────── */
  c2({ id: 'LOG-L2-01', world: 'logic', family: 'Pola ABC', archetype: 'image', scene: 'world',
    objective: 'Melanjutkan pola yang berulang tiga bentuk.',
    story: ['Mesin Lab Logika mengeluarkan: lingkaran, segitiga, persegi, lingkaran, segitiga...', 'Bentuk apa yang keluar berikutnya?'],
    beats: [{ t: 'show', id: 'p1', s: 'shape:circle:#E53935', x: 12, y: 70, h: 15, from: 'up' }, { t: 'show', id: 'p2', s: 'shape:triangle:#1E88E5', x: 28, y: 70, h: 15, from: 'up' }, { t: 'show', id: 'p3', s: 'shape:square:#43A047', x: 44, y: 70, h: 15, from: 'up' }, { t: 'show', id: 'p4', s: 'shape:circle:#E53935', x: 60, y: 70, h: 15, from: 'up' }, { t: 'show', id: 'p5', s: 'shape:triangle:#1E88E5', x: 76, y: 70, h: 15, from: 'up' }, { t: 'show', id: 'q', s: 'shape:question', x: 90, y: 70, h: 15, from: 'up' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Apa selanjutnya?', options: [{ s: 'shape:circle:#E53935', l: 'Lingkaran' }, { s: 'shape:triangle:#1E88E5', l: 'Segitiga' }, { s: 'shape:square:#43A047', l: 'Persegi' }], answer: 2,
    hintTarget: 'p5', hints: ['Pola ini berulang setiap tiga bentuk.', 'Lingkaran, segitiga, persegi. Lalu mulai lagi. Setelah segitiga datang...'],
    explain: 'Polanya lingkaran, segitiga, persegi, lalu berulang. Setelah segitiga datang persegi.' })
  c2({ id: 'LOG-L2-02', world: 'logic', family: 'Mengelompokkan dua syarat', archetype: 'multi', scene: 'world',
    objective: 'Mengelompokkan hewan menurut jumlah kakinya.',
    story: ['Dirty menghitung kaki hewan di Lab Logika.', 'Hewan berkaki empat boleh masuk kandang. Mana saja?'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 14, y: 74, h: 30, from: 'left' }, { t: 'say', i: 0 },
      { t: 'show', id: 'a', s: 'animals/dog', x: 34, y: 74, h: 20, from: 'up' }, { t: 'show', id: 'b', s: 'animals/cat', x: 52, y: 74, h: 18, from: 'up' }, { t: 'show', id: 'c', s: 'animals/ladybug', x: 68, y: 80, h: 8, from: 'up' }, { t: 'show', id: 'd', s: 'animals/elephant', x: 86, y: 64, h: 40, from: 'up' }, { t: 'say', i: 1 }],
    q: 'Pilih SEMUA hewan berkaki empat.', options: [{ s: 'animals/dog', l: 'Anjing' }, { s: 'animals/cat', l: 'Kucing' }, { s: 'animals/ladybug', l: 'Kepik' }, { s: 'animals/elephant', l: 'Gajah' }], answer: [0, 1, 3],
    hintTarget: 'c', hints: ['Hitung kaki setiap hewan satu per satu.', 'Satu hewan kecil kakinya lebih banyak dari empat. Jangan pilih dia.'],
    explain: 'Anjing, kucing, dan gajah berkaki empat. Kepik berkaki enam.' })
  c2({ id: 'LOG-L2-03', world: 'logic', family: 'Urutan waktu', archetype: 'sequence', scene: 'world',
    objective: 'Mengurutkan keadaan langit dari pagi sampai malam.',
    story: ['Pagi hari, matahari bersinar.', 'Sore hari, awan datang menutupi langit.', 'Malam hari, bulan dan bintang muncul.'],
    beats: [{ t: 'show', id: 'a', s: 'nature/sun', x: 24, y: 34, h: 22, from: 'up' }, { t: 'say', i: 0 }, { t: 'show', id: 'b', s: 'nature/cloud', x: 50, y: 34, h: 20, from: 'right' }, { t: 'say', i: 1 }, { t: 'show', id: 'c', s: 'nature/moon-stars', x: 76, y: 34, h: 22, from: 'up' }, { t: 'say', i: 2 }],
    q: 'Urutkan dari pagi: ketuk dari yang pertama.', options: [{ s: 'nature/moon-stars', l: 'Malam' }, { s: 'nature/sun', l: 'Pagi' }, { s: 'nature/cloud', l: 'Sore' }], answer: [1, 2, 0],
    hintTarget: 'a', hints: ['Apa yang ada di langit saat pagi?', 'Pagi, sore, lalu malam.'],
    explain: 'Urutannya matahari di pagi hari, awan di sore hari, lalu bulan di malam hari.' })
  c2({ id: 'LOG-L2-04', world: 'logic', family: 'Jika-maka dua syarat', archetype: 'choice', scene: 'world',
    objective: 'Memilih tindakan dari dua aturan dan satu keadaan.',
    story: ['Jika hujan, Pip memakai payung.', 'Jika panas, Pip memakai topi.', 'Hari ini matahari bersinar terik.'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 22, y: 50, h: 22, from: 'up' }, { t: 'show', id: 'u', s: 'things/umbrella-red', x: 50, y: 64, h: 24, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'cap', s: 'things/cap', x: 72, y: 66, h: 16, from: 'fade' }, { t: 'say', i: 1 }, { t: 'show', id: 'sun', s: 'nature/sun', x: 84, y: 18, h: 22, from: 'up' }, { t: 'say', i: 2 }],
    q: 'Hari ini Pip memakai...', options: [{ l: 'Topi' }, { l: 'Payung' }, { l: 'Dua-duanya' }], answer: 0,
    hintTarget: 'sun', hints: ['Lihat cuaca hari ini.', 'Matahari terik artinya panas, bukan hujan.'],
    explain: 'Hari ini panas, jadi Pip memakai topi. Payung hanya dipakai kalau hujan.' })

  /* ── 2. LOGIC LAB · Logical Thinking ─ level 3 ─────────────────────────── */
  c3({ id: 'LOG-L3-01', world: 'logic', family: 'Menyingkirkan pilihan', archetype: 'image', scene: 'world',
    objective: 'Menemukan buah dari tiga petunjuk.',
    story: ['Pip menyimpan satu buah di dalam kotak.', 'Buahnya bukan apel dan bukan pisang.', 'Buahnya bulat dan berwarna oranye.'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 20, y: 40, h: 22, from: 'up' }, { t: 'show', id: 'box', s: 'game/question-block', x: 60, y: 60, h: 24, from: 'up' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }, { t: 'say', i: 2 }],
    q: 'Buah apa di dalam kotak?', options: [{ s: 'food/apple', l: 'Apel' }, { s: 'food/banana', l: 'Pisang' }, { s: 'food/orange', l: 'Jeruk' }, { s: 'food/grapes', l: 'Anggur' }], answer: 2,
    hintTarget: 'box', hints: ['Coret apel dan pisang dulu.', 'Dari yang tersisa, mana yang bulat dan oranye?'],
    explain: 'Bukan apel, bukan pisang, bulat dan oranye: buahnya jeruk.' })
  c3({ id: 'LOG-L3-02', world: 'logic', family: 'Membandingkan berantai', archetype: 'sequence', scene: 'world',
    objective: 'Mengurutkan ukuran dari tiga perbandingan.',
    story: ['Kucing lebih besar daripada kepik.', 'Anjing lebih besar daripada kucing.', 'Gajah lebih besar daripada anjing.'],
    beats: [{ t: 'show', id: 'b', s: 'animals/cat', x: 20, y: 76, h: 18, from: 'up' }, { t: 'show', id: 'a', s: 'animals/ladybug', x: 8, y: 82, h: 7, from: 'up' }, { t: 'say', i: 0 },
      { t: 'show', id: 'c', s: 'animals/dog', x: 40, y: 74, h: 22, from: 'up' }, { t: 'say', i: 1 }, { t: 'show', id: 'd', s: 'animals/elephant', x: 74, y: 62, h: 44, from: 'up' }, { t: 'say', i: 2 }],
    q: 'Urutkan dari yang paling kecil: ketuk dari yang pertama.', options: [{ s: 'animals/dog', l: 'Anjing' }, { s: 'animals/elephant', l: 'Gajah' }, { s: 'animals/ladybug', l: 'Kepik' }, { s: 'animals/cat', l: 'Kucing' }], answer: [2, 3, 0, 1],
    hintTarget: 'd', hints: ['Cari hewan yang selalu lebih kecil dari yang lain.', 'Kepik, kucing, anjing, lalu gajah.'],
    explain: 'Dari yang paling kecil: kepik, kucing, anjing, gajah.' })
  c3({ id: 'LOG-L3-03', world: 'logic', family: 'Aturan lampu', archetype: 'choice', scene: 'world',
    objective: 'Mengikuti dua aturan saat keadaan berubah.',
    story: ['Jika lampu merah, Stinky berhenti. Jika lampu hijau, Stinky berjalan.', 'Tadi lampunya merah, jadi Stinky berhenti.', 'Sekarang lampunya berubah menjadi hijau.'],
    beats: [{ t: 'show', id: 'stinky', s: 'g27:truck', x: 24, y: 72, h: 34, from: 'left' }, { t: 'say', i: 0 }, { t: 'show', id: 'red', s: 'shape:circle:#E53935', x: 74, y: 40, h: 18, from: 'fade' }, { t: 'say', i: 1 },
      { t: 'hide', id: 'red' }, { t: 'show', id: 'green', s: 'shape:circle:#43A047', x: 74, y: 40, h: 18, from: 'fade' }, { t: 'say', i: 2 }],
    q: 'Apa yang Stinky lakukan sekarang?', options: [{ l: 'Stinky berhenti' }, { l: 'Stinky berjalan' }, { l: 'Stinky tidur' }], answer: 1,
    hintTarget: 'green', hints: ['Lihat warna lampu yang sekarang.', 'Lampu hijau artinya boleh berjalan.'],
    explain: 'Lampunya sudah hijau, jadi Stinky berjalan.' })
  c3({ id: 'LOG-L3-04', world: 'logic', family: 'Memilih yang dibutuhkan', archetype: 'multi', scene: 'world',
    objective: 'Memilih semua benda yang cocok dengan dua kebutuhan.',
    story: ['Pip bersiap bermain di pantai.', 'Ia perlu sesuatu di kepala supaya tidak kepanasan.', 'Ia juga perlu sesuatu untuk melindungi mata dari silau.'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 24, y: 56, h: 24, from: 'up' }, { t: 'say', i: 0 }, { t: 'show', id: 'sun', s: 'nature/sun', x: 80, y: 18, h: 22, from: 'up' }, { t: 'say', i: 1 }, { t: 'say', i: 2 }],
    q: 'Pilih SEMUA yang Pip butuhkan.', options: [{ s: 'things/cap', l: 'Topi' }, { s: 'things/sunglasses', l: 'Kacamata hitam' }, { s: 'things/soccer-boot', l: 'Sepatu bola' }, { s: 'food/ice-cream', l: 'Es krim' }], answer: [0, 1],
    hintTarget: 'sun', hints: ['Ada dua kebutuhan: kepala dan mata.', 'Benda untuk kepala dan benda untuk mata. Dua saja.'],
    explain: 'Topi untuk kepala dan kacamata hitam untuk mata. Sepatu bola dan es krim tidak dibutuhkan.' })

  /* ── 3. MEMORY MOUNTAIN · Memory ─ level 2 ─────────────────────────────── */
  c2({ id: 'MEM-L2-01', world: 'memory', family: 'Ingat yang berpindah', archetype: 'image', scene: 'world',
    objective: 'Mengingat benda mana yang tersisa setelah satu benda berpindah.',
    story: ['Mimi membawa susu dan apel ke gunung.', 'Mimi memberikan apelnya kepada Rover.'],
    beats: [{ t: 'show', id: 'mimi', s: 'sd/mimi', x: 24, y: 70, h: 26, from: 'left' }, { t: 'show', id: 'milk', s: 'food/milk', x: 40, y: 56, h: 14, from: 'fade' }, { t: 'show', id: 'ap', s: 'food/apple', x: 40, y: 80, h: 12, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'rover', s: 'sd/rover', x: 84, y: 72, h: 26, from: 'right' }, { t: 'move', id: 'ap', x: 74, y: 80, ms: 900 }, { t: 'say', i: 1 }, { t: 'wait', ms: 1000 }, { t: 'cover', id: 'milk' }, { t: 'cover', id: 'ap' }],
    q: 'Apa yang masih dipegang Mimi?', options: [{ s: 'food/milk', l: 'Susu' }, { s: 'food/apple', l: 'Apel' }, { s: 'toys/soccer-ball', l: 'Bola' }], answer: 0,
    hintTarget: null, hints: ['Mimi punya dua benda. Satu diberikan.', 'Apel sudah diberikan kepada Rover.'],
    explain: 'Apel diberikan kepada Rover, jadi Mimi masih memegang susu.' })
  c2({ id: 'MEM-L2-02', world: 'memory', family: 'Hitung yang tersisa', archetype: 'count', scene: 'world',
    objective: 'Mengingat jumlah awal lalu mengurangi satu.',
    story: ['Ada tiga kucing dan dua anjing bermain di salju.', 'Satu kucing pulang ke rumah.'],
    beats: [{ t: 'show', id: 'c1', s: 'animals/cat', x: 14, y: 70, h: 16, from: 'up' }, { t: 'show', id: 'd1', s: 'animals/dog', x: 30, y: 78, h: 16, from: 'up' }, { t: 'show', id: 'c2', s: 'animals/cat', x: 46, y: 66, h: 16, from: 'up' }, { t: 'show', id: 'd2', s: 'animals/dog', x: 62, y: 80, h: 16, from: 'up' }, { t: 'show', id: 'c3', s: 'animals/cat', x: 80, y: 70, h: 16, from: 'up' }, { t: 'say', i: 0 },
      { t: 'move', id: 'c3', x: 112, y: 70, ms: 900 }, { t: 'hide', id: 'c3' }, { t: 'say', i: 1 }],
    q: 'Ada berapa kucing yang masih bermain?', answer: 2,
    hintTarget: 'c1', hints: ['Mulai dari tiga kucing.', 'Tiga kucing, satu pulang. Hitung yang masih ada.'],
    explain: 'Tiga kucing dikurangi satu kucing yang pulang, tersisa 2 kucing.' })
  c2({ id: 'MEM-L2-03', world: 'memory', family: 'Ulangi empat urutan', archetype: 'sequence', scene: 'world',
    objective: 'Mengulang urutan empat benda yang dilihat.',
    story: ['Empat makanan muncul satu per satu: apel, pisang, kue, lalu wortel.', 'Semuanya ditutup. Ulangi urutannya!'],
    beats: [{ t: 'show', id: 'a', s: 'food/apple', x: 16, y: 62, h: 16, from: 'up' }, { t: 'wait', ms: 500 }, { t: 'show', id: 'b', s: 'food/banana', x: 38, y: 62, h: 16, from: 'up' }, { t: 'wait', ms: 500 }, { t: 'show', id: 'c', s: 'food/cookie', x: 60, y: 62, h: 16, from: 'up' }, { t: 'wait', ms: 500 }, { t: 'show', id: 'd', s: 'food/carrot', x: 82, y: 62, h: 16, from: 'up' }, { t: 'say', i: 0 }, { t: 'wait', ms: 1000 },
      { t: 'cover', id: 'a' }, { t: 'cover', id: 'b' }, { t: 'cover', id: 'c' }, { t: 'cover', id: 'd' }, { t: 'say', i: 1 }],
    q: 'Ulangi urutannya: ketuk dari yang pertama.', options: [{ s: 'food/cookie', l: 'Kue' }, { s: 'food/apple', l: 'Apel' }, { s: 'food/carrot', l: 'Wortel' }, { s: 'food/banana', l: 'Pisang' }], answer: [1, 3, 0, 2],
    hintTarget: null, hints: ['Yang pertama muncul berwarna merah.', 'Apel, pisang, kue, lalu wortel.'],
    explain: 'Urutannya apel, pisang, kue, lalu wortel.' })
  c2({ id: 'MEM-L2-04', world: 'memory', family: 'Posisi berpindah', archetype: 'find', scene: 'world',
    objective: 'Mengingat tempat terakhir sebuah benda setelah dipindah.',
    story: ['Koko menaruh bintang di kotak paling kiri.', 'Lalu Koko memindahkan bintang itu ke kotak yang di tengah.'],
    beats: [{ t: 'show', id: 'b1', s: 'game/crate-wood', x: 24, y: 70, h: 22, from: 'up' }, { t: 'show', id: 'b2', s: 'game/crate-wood', x: 50, y: 70, h: 22, from: 'up' }, { t: 'show', id: 'b3', s: 'game/crate-wood', x: 76, y: 70, h: 22, from: 'up' },
      { t: 'show', id: 'st', s: 'game/star', x: 24, y: 34, h: 14, from: 'up' }, { t: 'say', i: 0 }, { t: 'move', id: 'st', x: 24, y: 62, ms: 800 }, { t: 'wait', ms: 500 }, { t: 'move', id: 'st', x: 50, y: 62, ms: 900 }, { t: 'hide', id: 'st' }, { t: 'say', i: 1 }],
    q: 'Ketuk kotak yang menyimpan bintang sekarang.', targets: ['b1', 'b2', 'b3'], answer: 'b2',
    hintTarget: null, hints: ['Bintang tidak tinggal di kotak pertama.', 'Bintang dipindahkan ke kotak yang di tengah.'],
    explain: 'Bintang dipindahkan dari kotak kiri ke kotak tengah, jadi sekarang ada di kotak tengah.' })

  /* ── 3. MEMORY MOUNTAIN · Memory ─ level 3 ─────────────────────────────── */
  c3({ id: 'MEM-L3-01', world: 'memory', family: 'Ingat yang tersisa', archetype: 'multi', scene: 'world',
    objective: 'Mengingat semua benda yang masih ada setelah satu dimakan.',
    story: ['Dirty membawa bekal: apel, kue, dan susu.', 'Lalu Dirty makan kuenya.', 'Sekarang bekalnya ditutup.'],
    beats: [{ t: 'show', id: 'a', s: 'food/apple', x: 28, y: 66, h: 16, from: 'up' }, { t: 'show', id: 'b', s: 'food/cookie', x: 50, y: 66, h: 16, from: 'up' }, { t: 'show', id: 'c', s: 'food/milk', x: 72, y: 66, h: 16, from: 'up' }, { t: 'say', i: 0 }, { t: 'wait', ms: 1400 },
      { t: 'hide', id: 'b' }, { t: 'say', i: 1 }, { t: 'cover', id: 'a' }, { t: 'cover', id: 'c' }, { t: 'say', i: 2 }],
    q: 'Pilih SEMUA bekal yang masih ada.', options: [{ s: 'food/apple', l: 'Apel' }, { s: 'food/cookie', l: 'Kue' }, { s: 'food/milk', l: 'Susu' }, { s: 'food/pizza', l: 'Pizza' }], answer: [0, 2],
    hintTarget: null, hints: ['Satu bekal sudah dimakan. Jangan pilih itu.', 'Pizza tidak pernah ada di bekal Dirty.'],
    explain: 'Bekal yang masih ada: apel dan susu. Kue sudah dimakan, dan tidak ada pizza.' })
  c3({ id: 'MEM-L3-02', world: 'memory', family: 'Tiga pasangan', archetype: 'match', scene: 'world',
    objective: 'Mengingat tiga pasangan tokoh dan benda yang disebut satu per satu.',
    story: ['Pip membawa layang-layang.', 'Mimi membawa susu.', 'Rover membawa kue.'],
    beats: [{ t: 'show', id: 'p', s: 'sd/pip', x: 20, y: 52, h: 20, from: 'up' }, { t: 'show', id: 'pa', s: 'toys/kite', x: 20, y: 78, h: 14, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'm', s: 'sd/mimi', x: 50, y: 52, h: 20, from: 'up' }, { t: 'show', id: 'ma', s: 'food/milk', x: 50, y: 78, h: 14, from: 'fade' }, { t: 'say', i: 1 },
      { t: 'show', id: 'r', s: 'sd/rover', x: 80, y: 52, h: 20, from: 'up' }, { t: 'show', id: 'ra', s: 'food/cookie', x: 80, y: 78, h: 12, from: 'fade' }, { t: 'say', i: 2 },
      { t: 'wait', ms: 1400 }, { t: 'cover', id: 'pa' }, { t: 'cover', id: 'ma' }, { t: 'cover', id: 'ra' }],
    q: 'Cocokkan tokoh dengan bendanya.', left: [{ s: 'sd/pip', l: 'Pip' }, { s: 'sd/mimi', l: 'Mimi' }, { s: 'sd/rover', l: 'Rover' }], right: [{ s: 'food/cookie', l: 'Kue' }, { s: 'toys/kite', l: 'Layang-layang' }, { s: 'food/milk', l: 'Susu' }], answer: [1, 2, 0],
    hintTarget: null, hints: ['Mulai dari Pip: bendanya bisa terbang.', 'Pip membawa layang-layang, Mimi membawa susu, Rover membawa kue.'],
    explain: 'Pip membawa layang-layang, Mimi membawa susu, dan Rover membawa kue.' })
  c3({ id: 'MEM-L3-03', world: 'memory', family: 'Urutan tiga langkah', archetype: 'sequence', scene: 'world',
    objective: 'Mengingat urutan tiga kegiatan yang disebut cerita.',
    story: ['Pertama, Raka memakai topi.', 'Lalu Raka memakai kacamata.', 'Terakhir, Raka memakai sepatu bot.'],
    beats: [{ t: 'show', id: 'raka', s: 'sd/explorer', x: 24, y: 64, h: 50, from: 'left' }, { t: 'show', id: 'a', s: 'things/cap', x: 50, y: 56, h: 16, from: 'up' }, { t: 'say', i: 0 }, { t: 'show', id: 'b', s: 'things/sunglasses', x: 66, y: 56, h: 14, from: 'up' }, { t: 'say', i: 1 }, { t: 'show', id: 'c', s: 'things/rain-boot', x: 82, y: 60, h: 18, from: 'up' }, { t: 'say', i: 2 },
      { t: 'wait', ms: 900 }, { t: 'cover', id: 'a' }, { t: 'cover', id: 'b' }, { t: 'cover', id: 'c' }],
    q: 'Ulangi urutannya: ketuk dari yang pertama.', options: [{ s: 'things/rain-boot', l: 'Sepatu bot' }, { s: 'things/cap', l: 'Topi' }, { s: 'things/sunglasses', l: 'Kacamata' }], answer: [1, 2, 0],
    hintTarget: null, hints: ['Benda yang pertama dipakai ada di kepala.', 'Topi, kacamata, lalu sepatu bot.'],
    explain: 'Raka memakai topi, lalu kacamata, dan terakhir sepatu bot.' })
  c3({ id: 'MEM-L3-04', world: 'memory', family: 'Jumlah yang lewat', archetype: 'count', scene: 'world',
    objective: 'Menjumlahkan benda dari tiga kejadian yang berurutan.',
    story: ['Dua koin lewat di depan Koko.', 'Lalu satu permata biru lewat.', 'Terakhir, satu koin lewat lagi.'],
    beats: [{ t: 'show', id: 'koko', s: 'sd/koko', x: 20, y: 76, h: 26, from: 'left' }, { t: 'show', id: 'c1', s: 'game/coin-star', x: -10, y: 40, h: 12, n: 2 }, { t: 'move', id: 'c1', x: 112, y: 40, ms: 1200 }, { t: 'say', i: 0 },
      { t: 'show', id: 'g', s: 'game/gem-blue', x: -10, y: 40, h: 12 }, { t: 'move', id: 'g', x: 112, y: 40, ms: 1200 }, { t: 'say', i: 1 },
      { t: 'show', id: 'c2', s: 'game/coin-star', x: -10, y: 40, h: 12 }, { t: 'move', id: 'c2', x: 112, y: 40, ms: 1200 }, { t: 'say', i: 2 }],
    q: 'Ada berapa koin yang lewat?', answer: 3,
    hintTarget: null, hints: ['Permata tidak dihitung. Hitung koin saja.', 'Dua koin, lalu satu koin lagi.'],
    explain: 'Dua koin ditambah satu koin jadi 3 koin. Permata tidak dihitung.' })

  /* ── 4. WORD VILLAGE · Language ─ level 2 ───────────────────────────────── */
  c2({ id: 'LNG-L2-01', world: 'language', family: 'Lawan kata', archetype: 'choice', scene: 'world',
    objective: 'Mencari lawan kata dari pasangan sifat dalam cerita.',
    story: ['Gajah itu BESAR dan BERAT.', 'Kepik itu KECIL dan RINGAN.'],
    beats: [{ t: 'show', id: 'e', s: 'animals/elephant', x: 30, y: 62, h: 46, from: 'fade' }, { t: 'say', i: 0 }, { t: 'show', id: 'l', s: 'animals/ladybug', x: 74, y: 82, h: 8, from: 'fade' }, { t: 'hop', id: 'l' }, { t: 'say', i: 1 }],
    q: 'Lawan kata RINGAN adalah...', options: [{ l: 'berat' }, { l: 'kecil' }, { l: 'cepat' }], answer: 0,
    hintTarget: 'e', hints: ['Lihat gajah. Ia besar dan ...', 'Kebalikan ringan adalah...'],
    explain: 'Lawan kata ringan adalah berat. Kecil bukan lawan kata ringan.' })
  c2({ id: 'LNG-L2-02', world: 'language', family: 'Kata depan', archetype: 'find', scene: 'world',
    objective: 'Memahami kata depan "di antara".',
    story: ['Mimi, Koko, dan Rover berdiri berjajar.', 'Koko berdiri DI ANTARA Mimi dan Rover.'],
    beats: [{ t: 'show', id: 'mimi', s: 'sd/mimi', x: 22, y: 76, h: 26, from: 'up' }, { t: 'show', id: 'koko', s: 'sd/koko', x: 50, y: 76, h: 26, from: 'up' }, { t: 'show', id: 'rover', s: 'sd/rover', x: 78, y: 76, h: 26, from: 'up' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Ketuk teman yang berdiri DI ANTARA dua teman.', targets: ['mimi', 'koko', 'rover'], answer: 'koko',
    hintTarget: 'koko', hints: ['"Di antara" artinya ada teman di kiri dan di kanan.', 'Siapa yang punya teman di sebelah kiri dan kanannya?'],
    explain: 'Koko berdiri di antara Mimi dan Rover.' })
  c2({ id: 'LNG-L2-03', world: 'language', family: 'Kelompok kata', archetype: 'multi', scene: 'world',
    objective: 'Mengelompokkan benda menurut sifat (dingin).',
    story: ['Desa Kata sedang mengadakan lomba kata.', 'Mimi bertanya: mana saja yang terasa DINGIN?'],
    beats: [{ t: 'show', id: 'mimi', s: 'sd/mimi', x: 24, y: 72, h: 28, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Pilih SEMUA yang terasa DINGIN.', options: [{ s: 'nature/snowman', l: 'Manusia salju' }, { s: 'food/ice-cream', l: 'Es krim' }, { s: 'park/campfire', l: 'Api unggun' }, { s: 'nature/sun', l: 'Matahari' }], answer: [0, 1],
    hintTarget: 'mimi', hints: ['Benda dingin sering berwarna putih dan bisa meleleh.', 'Api unggun dan matahari terasa panas. Jangan pilih.'],
    explain: 'Manusia salju dan es krim terasa dingin. Api unggun dan matahari terasa panas.' })
  c2({ id: 'LNG-L2-04', world: 'language', family: 'Sebab dan perasaan', archetype: 'choice', scene: 'world',
    objective: 'Memilih kata perasaan yang tepat setelah kegiatan.',
    story: ['Koko lapar sekali.', 'Koko makan apel, lalu ia merasa kenyang.'],
    beats: [{ t: 'show', id: 'koko', s: 'sd/koko', x: 26, y: 72, h: 28, from: 'left' }, { t: 'say', i: 0 }, { t: 'show', id: 'ap', s: 'food/apple', x: 62, y: 76, h: 14, from: 'fade' }, { t: 'hop', id: 'koko' }, { t: 'say', i: 1 }],
    q: 'Setelah makan apel, Koko merasa...', options: [{ l: 'kenyang' }, { l: 'lapar' }, { l: 'mengantuk' }], answer: 0,
    hintTarget: 'ap', hints: ['Koko tadi lapar. Lalu ia makan.', 'Setelah makan, perut terasa penuh.'],
    explain: 'Setelah makan apel, Koko merasa kenyang.' })

  /* ── 4. WORD VILLAGE · Language ─ level 3 ───────────────────────────────── */
  c3({ id: 'LNG-L3-01', world: 'language', family: 'Arti dari konteks', archetype: 'choice', scene: 'world',
    objective: 'Menebak arti kata TERANG dari tiga kejadian.',
    story: ['Pip membawa senter ke dalam gua.', 'Di dalam gua sangat GELAP.', 'Pip menyalakan senter, lalu semuanya jadi TERANG.'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 24, y: 60, h: 26, from: 'up' }, { t: 'show', id: 'fl', s: 'things/flashlight', x: 52, y: 70, h: 18, from: 'fade' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }, { t: 'hop', id: 'fl' }, { t: 'say', i: 2 }],
    q: 'Terang artinya...', options: [{ l: 'ada cahaya' }, { l: 'tidak ada cahaya' }, { l: 'sangat dingin' }], answer: 0,
    hintTarget: 'fl', hints: ['Gelap berubah jadi terang setelah senter menyala.', 'Senter memberi...'],
    explain: 'Terang artinya ada cahaya. Lawannya gelap, yaitu tidak ada cahaya.' })
  c3({ id: 'LNG-L3-02', world: 'language', family: 'Tebak benda', archetype: 'image', scene: 'g27:bedroom',
    objective: 'Menebak nama benda dari tiga petunjuk.',
    story: ['Benda ini ada di dekat tempat tidur Raka.', 'Benda ini berbunyi di pagi hari.', 'Raka mematikannya, lalu bangun.'],
    beats: [{ t: 'show', id: 'raka', s: 'sd/explorer', x: 32, y: 62, h: 52, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }, { t: 'say', i: 2 }],
    q: 'Benda apa itu?', options: [{ s: 'things/alarm-clock', l: 'Jam weker' }, { s: 'things/camera', l: 'Kamera' }, { s: 'things/flashlight', l: 'Senter' }], answer: 0,
    hintTarget: null, hints: ['Benda apa yang berbunyi untuk membangunkan kita?', 'Benda itu punya angka dan jarum.'],
    explain: 'Benda yang berbunyi di pagi hari dan dimatikan Raka adalah jam weker.' })
  c3({ id: 'LNG-L3-03', world: 'language', family: 'Kelompok kata', archetype: 'multi', scene: 'world',
    objective: 'Memilih benda yang memberi cahaya dari beberapa kata.',
    story: ['Mimi dan teman-temannya sedang bermain tebak kata.', 'Tebakannya: benda yang memberi cahaya.', 'Benda lain tidak memberi cahaya.'],
    beats: [{ t: 'show', id: 'mimi', s: 'sd/mimi', x: 24, y: 72, h: 28, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }, { t: 'say', i: 2 }],
    q: 'Pilih SEMUA yang memberi cahaya.', options: [{ s: 'things/flashlight', l: 'Senter' }, { s: 'nature/snowman', l: 'Manusia salju' }, { s: 'park/campfire', l: 'Api unggun' }, { s: 'nature/sun', l: 'Matahari' }], answer: [0, 2, 3],
    hintTarget: null, hints: ['Benda itu bisa menerangi tempat gelap.', 'Manusia salju tidak menyala. Jangan pilih.'],
    explain: 'Senter, api unggun, dan matahari memberi cahaya. Manusia salju tidak.' })
  c3({ id: 'LNG-L3-04', world: 'language', family: 'Kata kerja dan sifat', archetype: 'find', scene: 'g27:park',
    objective: 'Menemukan tokoh yang bergerak paling cepat dari tiga kalimat.',
    story: ['Rover berlari mengelilingi desa.', 'Mimi hanya berjalan pelan.', 'Koko duduk diam sambil makan pisang.'],
    beats: [{ t: 'show', id: 'rover', s: 'sd/rover', x: 12, y: 76, h: 24, from: 'left' }, { t: 'move', id: 'rover', x: 88, y: 76, ms: 800 }, { t: 'say', i: 0 },
      { t: 'show', id: 'mimi', s: 'sd/mimi', x: 30, y: 56, h: 22, from: 'left' }, { t: 'move', id: 'mimi', x: 44, y: 56, ms: 1400 }, { t: 'say', i: 1 },
      { t: 'show', id: 'koko', s: 'sd/koko', x: 68, y: 56, h: 22, from: 'fade' }, { t: 'show', id: 'bn', s: 'food/banana', x: 80, y: 62, h: 10, from: 'fade' }, { t: 'say', i: 2 }],
    q: 'Ketuk teman yang bergerak PALING CEPAT.', targets: ['rover', 'mimi', 'koko'], answer: 'rover',
    hintTarget: 'rover', hints: ['Berlari lebih cepat dari berjalan.', 'Duduk diam tidak bergerak sama sekali.'],
    explain: 'Rover berlari, Mimi berjalan pelan, dan Koko diam. Rover paling cepat.' })

  /* ── 5. NUMBER ISLAND · Early Mathematics ─ level 2 ────────────────────── */
  c2({ id: 'MAT-L2-01', world: 'math', family: 'Menambah dua kelompok', archetype: 'count', scene: 'world',
    objective: 'Menggabungkan dua kelompok benda dengan membilang.',
    story: ['Ada tiga ikan berenang di laut.', 'Dua ikan lagi datang berenang.'],
    beats: [{ t: 'show', id: 'f1', s: 'animals/clownfish', x: 14, y: 76, h: 13, from: 'left' }, { t: 'show', id: 'f2', s: 'animals/clownfish', x: 30, y: 84, h: 13, from: 'left' }, { t: 'show', id: 'f3', s: 'animals/clownfish', x: 46, y: 76, h: 13, from: 'left' }, { t: 'say', i: 0 },
      { t: 'show', id: 'f4', s: 'animals/clownfish', x: 62, y: 84, h: 13, from: 'right' }, { t: 'show', id: 'f5', s: 'animals/clownfish', x: 80, y: 76, h: 13, from: 'right' }, { t: 'say', i: 1 }],
    q: 'Sekarang ada berapa ikan?', answer: 5,
    hintTarget: 'f1', hints: ['Hitung ikan yang ada dulu, lalu ikan yang baru datang.', 'Tiga ditambah dua. Hitung satu per satu.'],
    explain: 'Tiga ikan ditambah dua ikan jadi 5 ikan.' })
  c2({ id: 'MAT-L2-02', world: 'math', family: 'Mengurangi sisa', archetype: 'choice', scene: 'world',
    objective: 'Mengurangi benda yang diberikan kepada teman.',
    story: ['Rover punya lima pisang.', 'Rover memberikan dua pisang kepada Mimi.'],
    beats: [{ t: 'show', id: 'r', s: 'sd/rover', x: 20, y: 72, h: 26, from: 'left' }, { t: 'show', id: 'a', s: 'food/banana', x: 36, y: 80, h: 11, n: 3, from: 'fade' }, { t: 'show', id: 'b', s: 'food/banana', x: 50, y: 80, h: 11, n: 2, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'm', s: 'sd/mimi', x: 86, y: 72, h: 26, from: 'right' }, { t: 'move', id: 'b', x: 76, y: 80, ms: 900 }, { t: 'say', i: 1 }],
    q: 'Berapa pisang Rover sekarang?', big: true, options: [{ l: '3' }, { l: '2' }, { l: '5' }], answer: 0,
    hintTarget: 'a', hints: ['Lihat pisang yang masih dekat Rover.', 'Lima dikurangi dua.'],
    explain: 'Lima pisang dikurangi dua pisang, sisa tiga pisang.' })
  c2({ id: 'MAT-L2-03', world: 'math', family: 'Angka dan jumlah', archetype: 'match', scene: 'world',
    objective: 'Mencocokkan angka 2, 4, dan 5 dengan banyak bintang.',
    story: ['Pip menghitung bintang di langit pulau.', 'Ada kelompok dua, empat, dan lima bintang.'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 50, y: 40, h: 22, from: 'up' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Cocokkan angka dengan gambarnya.', left: [{ l: '2', big: true }, { l: '4', big: true }, { l: '5', big: true }], right: [{ s: 'game/star', n: 4, l: 'Empat bintang' }, { s: 'game/star', n: 5, l: 'Lima bintang' }, { s: 'game/star', n: 2, l: 'Dua bintang' }], answer: [2, 0, 1],
    hintTarget: 'pip', hints: ['Mulai dari angka 2: cari kotak yang bintangnya paling sedikit.', 'Hitung bintang di setiap kotak satu per satu.'],
    explain: '2 dengan dua bintang, 4 dengan empat bintang, 5 dengan lima bintang.' })
  c2({ id: 'MAT-L2-04', world: 'math', family: 'Mengurutkan sampai enam', archetype: 'sequence', scene: 'world',
    objective: 'Mengurutkan angka dari terkecil sampai terbesar (2 sampai 6).',
    story: ['Kapal Stinky menurunkan papan bernomor.', 'Susun papan dari angka terkecil sampai terbesar.'],
    beats: [{ t: 'show', id: 'stinky', s: 'g27:truck', x: 24, y: 72, h: 34, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Ketuk angka dari yang terkecil.', big: true, options: [{ l: '5' }, { l: '2' }, { l: '6' }, { l: '4' }], answer: [1, 3, 0, 2],
    hintTarget: null, hints: ['Angka terkecil di sini adalah dua.', 'Dua, empat, lima, enam.'],
    explain: 'Urutannya 2, 4, 5, 6.' })

  /* ── 5. NUMBER ISLAND · Early Mathematics ─ level 3 ────────────────────── */
  c3({ id: 'MAT-L3-01', world: 'math', family: 'Tambah lalu kurang', archetype: 'count', scene: 'world',
    objective: 'Menambah lalu mengurangi dalam satu cerita (3 + 2 - 1).',
    story: ['Ada tiga apel di keranjang.', 'Rover menaruh dua apel lagi.', 'Lalu Mimi mengambil satu apel.'],
    beats: [{ t: 'show', id: 'bk', s: 'things/picnic-basket', x: 50, y: 80, h: 22, from: 'fade' }, { t: 'show', id: 'a', s: 'food/apple', x: 50, y: 64, h: 11, n: 3, from: 'up' }, { t: 'say', i: 0 },
      { t: 'show', id: 'r', s: 'sd/rover', x: 14, y: 72, h: 24, from: 'left' }, { t: 'show', id: 'b', s: 'food/apple', x: 24, y: 40, h: 11, n: 2, from: 'fade' }, { t: 'move', id: 'b', x: 50, y: 54, ms: 700 }, { t: 'say', i: 1 },
      { t: 'show', id: 'm', s: 'sd/mimi', x: 88, y: 72, h: 24, from: 'right' }, { t: 'hide', id: 'a' }, { t: 'hide', id: 'b' }, { t: 'show', id: 'c', s: 'food/apple', x: 50, y: 64, h: 11, n: 4, from: 'fade' }, { t: 'say', i: 2 }],
    q: 'Sekarang ada berapa apel di keranjang?', answer: 4,
    hintTarget: 'bk', hints: ['Hitung dari awal: tiga, lalu tambah dua.', 'Setelah itu kurangi satu apel yang diambil Mimi.'],
    explain: 'Tiga ditambah dua jadi lima. Lima dikurangi satu, sisa 4 apel.' })
  c3({ id: 'MAT-L3-02', world: 'math', family: 'Membandingkan berantai', archetype: 'choice', scene: 'world',
    objective: 'Menyimpulkan siapa yang paling banyak dari dua perbandingan.',
    story: ['Rover punya lebih banyak pisang daripada Mimi.', 'Mimi punya lebih banyak pisang daripada Koko.', 'Koko punya tiga pisang.'],
    beats: [{ t: 'show', id: 'r', s: 'sd/rover', x: 20, y: 72, h: 26, from: 'left' }, { t: 'show', id: 'm', s: 'sd/mimi', x: 50, y: 72, h: 26, from: 'up' }, { t: 'say', i: 0 }, { t: 'say', i: 1 },
      { t: 'show', id: 'k', s: 'sd/koko', x: 80, y: 72, h: 26, from: 'right' }, { t: 'show', id: 'bn', s: 'food/banana', x: 80, y: 88, h: 9, n: 3, from: 'fade' }, { t: 'say', i: 2 }],
    q: 'Siapa yang pisangnya PALING BANYAK?', options: [{ l: 'Rover' }, { l: 'Mimi' }, { l: 'Koko' }], answer: 0,
    hintTarget: 'k', hints: ['Mulai dari Koko. Ia paling sedikit.', 'Mimi lebih banyak dari Koko, dan Rover lebih banyak dari Mimi.'],
    explain: 'Koko paling sedikit, lalu Mimi, lalu Rover. Rover paling banyak.' })
  c3({ id: 'MAT-L3-03', world: 'math', family: 'Melompat dua-dua', archetype: 'sequence', scene: 'world',
    objective: 'Menyusun angka yang dilompati kalau setiap lompatan naik dua.',
    story: ['Pip mulai melompat dari batu angka 2.', 'Setiap lompatan naik dua angka.', 'Pip berhenti di batu angka 8.'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 20, y: 44, h: 22, from: 'up' }, { t: 'show', id: 'a', s: 'text:2', x: 20, y: 76, h: 16 }, { t: 'say', i: 0 }, { t: 'hop', id: 'pip' }, { t: 'say', i: 1 }, { t: 'show', id: 'z', s: 'text:8', x: 80, y: 76, h: 16 }, { t: 'say', i: 2 }],
    q: 'Ketuk batu yang dilompati Pip, dari yang pertama.', big: true, options: [{ l: '6' }, { l: '2' }, { l: '8' }, { l: '4' }], answer: [1, 3, 0, 2],
    hintTarget: 'a', hints: ['Mulai dari batu angka 2.', 'Dua, empat, enam, delapan.'],
    explain: 'Pip melompat dari 2 ke 4, ke 6, lalu ke 8.' })
  c3({ id: 'MAT-L3-04', world: 'math', family: 'Bentuk dari ciri', archetype: 'image', scene: 'world',
    objective: 'Mengenal persegi dari dua ciri.',
    story: ['Koko mencari satu bentuk di pasir.', 'Bentuk itu punya empat sisi.', 'Semua sisinya sama panjang.'],
    beats: [{ t: 'show', id: 'koko', s: 'sd/koko', x: 24, y: 72, h: 28, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }, { t: 'say', i: 2 }],
    q: 'Mana bentuk yang dicari Koko?', options: [{ s: 'shape:circle:#1E88E5', l: 'Lingkaran' }, { s: 'shape:triangle:#43A047', l: 'Segitiga' }, { s: 'shape:square:#FB8C00', l: 'Persegi' }], answer: 2,
    hintTarget: null, hints: ['Hitung sisi setiap bentuk.', 'Lingkaran tidak punya sisi lurus. Segitiga hanya punya tiga sisi.'],
    explain: 'Persegi punya empat sisi yang sama panjang.' })

  /* ── 6. DETECTIVE CITY · Observation ─ level 2 ──────────────────────────── */
  c2({ id: 'OBS-L2-01', world: 'observation', family: 'Cari dekat tempat', archetype: 'find', scene: 'g27:town',
    objective: 'Menemukan benda dari petunjuk letak (dekat semak).',
    story: ['Detektif Dirty melihat semak dan pohon di kota.', 'Ada bola di dekat semak. Ada apel di dekat pohon.'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 14, y: 74, h: 28, from: 'left' }, { t: 'show', id: 'bush', s: 'g27:bush', x: 36, y: 82, h: 18, from: 'fade' }, { t: 'show', id: 'tree', s: 'park/tree', x: 80, y: 52, h: 58, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'ball', s: 'toys/soccer-ball', x: 46, y: 86, h: 11, from: 'fade' }, { t: 'show', id: 'apple', s: 'food/apple', x: 70, y: 86, h: 11, from: 'fade' }, { t: 'show', id: 'cone', s: 'things/traffic-cone', x: 58, y: 62, h: 12, from: 'fade' }, { t: 'say', i: 1 }],
    q: 'Ketuk benda yang ada di dekat semak.', targets: ['ball', 'apple', 'cone'], answer: 'ball',
    hintTarget: 'bush', hints: ['Cari semaknya dulu.', 'Benda bulat itu dekat semak. Apel dekat pohon.'],
    explain: 'Bola ada di dekat semak. Apel ada di dekat pohon.' })
  c2({ id: 'OBS-L2-02', world: 'observation', family: 'Yang hilang', archetype: 'image', scene: 'world',
    objective: 'Menemukan benda yang hilang dengan membandingkan dua keadaan.',
    story: ['Di meja ada tiga buah: apel, pisang, dan anggur.', 'Dirty makan satu buah. Sekarang tinggal apel dan anggur.'],
    beats: [{ t: 'show', id: 'a', s: 'food/apple', x: 30, y: 60, h: 16, from: 'fade' }, { t: 'show', id: 'b', s: 'food/banana', x: 50, y: 60, h: 16, from: 'fade' }, { t: 'show', id: 'c', s: 'food/grapes', x: 70, y: 60, h: 16, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'dirty', s: 'g27:digger', x: 16, y: 80, h: 26, from: 'left' }, { t: 'hide', id: 'b' }, { t: 'say', i: 1 }],
    q: 'Buah mana yang dimakan Dirty?', options: [{ s: 'food/apple', l: 'Apel' }, { s: 'food/banana', l: 'Pisang' }, { s: 'food/grapes', l: 'Anggur' }], answer: 1,
    hintTarget: 'dirty', hints: ['Bandingkan buah tadi dengan buah yang tinggal.', 'Yang tinggal apel dan anggur. Siapa yang tidak ada lagi?'],
    explain: 'Yang tinggal apel dan anggur, jadi pisang yang dimakan Dirty.' })
  c2({ id: 'OBS-L2-03', world: 'observation', family: 'Memilih tindakan baik', archetype: 'choice', scene: 'g27:town',
    objective: 'Memilih tindakan yang baik setelah tidak sengaja menjatuhkan sesuatu.',
    story: ['Rover berlari di jalan lalu menabrak kerucut lalu lintas.', 'Kerucut itu jatuh dan menghalangi jalan.'],
    beats: [{ t: 'show', id: 'cone', s: 'things/traffic-cone', x: 60, y: 76, h: 16, from: 'fade' }, { t: 'show', id: 'rover', s: 'sd/rover', x: 14, y: 74, h: 26, from: 'left' }, { t: 'move', id: 'rover', x: 48, y: 74, ms: 800 }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Apa yang sebaiknya Rover lakukan?', options: [{ l: 'Menegakkan kerucut itu lagi' }, { l: 'Pergi tanpa peduli' }, { l: 'Menendang kerucut lagi' }], answer: 0,
    hintTarget: 'cone', hints: ['Kerucut yang jatuh menghalangi jalan.', 'Perbuatan baik: memperbaiki apa yang kita jatuhkan.'],
    explain: 'Rover sebaiknya menegakkan kerucut lagi supaya jalan tidak terhalang.' })
  c2({ id: 'OBS-L2-04', world: 'observation', family: 'Menyortir warna', archetype: 'drag', scene: 'g27:town',
    objective: 'Menyortir benda menurut warna (merah).',
    story: ['Detektif Dirty mengumpulkan bukti berwarna.', 'Hanya buah berwarna merah yang boleh masuk keranjang.'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 16, y: 74, h: 30, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Seret SEMUA buah merah ke keranjang.', target: { s: 'things/picnic-basket', l: 'Keranjang' }, options: [{ s: 'food/apple', l: 'Apel' }, { s: 'food/strawberry', l: 'Stroberi' }, { s: 'food/banana', l: 'Pisang' }], answer: [0, 1],
    hintTarget: null, hints: ['Pilih buah yang warnanya seperti tomat.', 'Pisang berwarna kuning. Biarkan di luar.'],
    explain: 'Apel dan stroberi berwarna merah. Pisang berwarna kuning.' })

  /* ── 6. DETECTIVE CITY · Observation ─ level 3 ──────────────────────────── */
  c3({ id: 'OBS-L3-01', world: 'observation', family: 'Menyingkirkan tempat', archetype: 'find', scene: 'g27:town',
    objective: 'Menemukan tempat sembunyi dengan menyingkirkan dua tempat.',
    story: ['Detektif Dirty mencari Mimi si kucing.', 'Mimi tidak ada di balik semak dan tidak di dekat kerucut.', 'Di kota hanya ada semak, kerucut, dan mobil merah.'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 14, y: 74, h: 28, from: 'left' }, { t: 'say', i: 0 },
      { t: 'show', id: 'bush', s: 'g27:bush', x: 40, y: 82, h: 18, from: 'fade' }, { t: 'show', id: 'cone', s: 'things/traffic-cone', x: 58, y: 80, h: 14, from: 'fade' }, { t: 'say', i: 1 },
      { t: 'show', id: 'car', s: 'vehicles/car-red', x: 82, y: 76, h: 22, from: 'fade' }, { t: 'say', i: 2 }],
    q: 'Ketuk tempat Mimi bersembunyi.', targets: ['bush', 'cone', 'car'], answer: 'car',
    hintTarget: 'car', hints: ['Coret semak dan kerucut.', 'Tinggal satu tempat yang belum dicoret.'],
    explain: 'Bukan di semak dan bukan di dekat kerucut, jadi Mimi bersembunyi di mobil merah.' })
  c3({ id: 'OBS-L3-02', world: 'observation', family: 'Banyak petunjuk', archetype: 'image', scene: 'world',
    objective: 'Menggabungkan tiga petunjuk untuk menemukan pencuri wortel.',
    story: ['Wortel di kebun hilang.', 'Pencurinya hewan berbulu yang suka makan wortel.', 'Ada jejak lompatan di tanah.'],
    beats: [{ t: 'show', id: 'c', s: 'food/carrot', x: 30, y: 74, h: 18, from: 'fade' }, { t: 'say', i: 0 }, { t: 'show', id: 'q', s: 'game/question-block', x: 66, y: 54, h: 26, from: 'up' }, { t: 'say', i: 1 }, { t: 'say', i: 2 }],
    q: 'Hewan apa pencurinya?', options: [{ s: 'animals/cat', l: 'Kucing' }, { s: 'animals/rabbit', l: 'Kelinci' }, { s: 'animals/clownfish', l: 'Ikan' }], answer: 1,
    hintTarget: 'q', hints: ['Ikan tidak berbulu dan tidak melompat di tanah.', 'Hewan berbulu yang melompat dan suka wortel...'],
    explain: 'Kelinci berbulu, suka wortel, dan meninggalkan jejak lompatan.' })
  c3({ id: 'OBS-L3-03', world: 'observation', family: 'Memperkirakan', archetype: 'choice', scene: 'world',
    objective: 'Membandingkan dua menara kotak dan memperkirakan yang jatuh.',
    story: ['Dirty menumpuk kotak: yang besar di bawah, yang kecil di atas.', 'Stinky menumpuk kotak: yang kecil di bawah, yang besar di atas.', 'Angin bertiup kencang.'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 10, y: 86, h: 14, from: 'left' }, { t: 'show', id: 'b1', s: 'game/crate-wood', x: 26, y: 78, h: 24, from: 'up' }, { t: 'show', id: 'b2', s: 'game/crate-wood', x: 26, y: 60, h: 16, from: 'up' }, { t: 'show', id: 'b3', s: 'game/crate-wood', x: 26, y: 47, h: 10, from: 'up' }, { t: 'say', i: 0 },
      { t: 'show', id: 'stinky', s: 'g27:truck', x: 56, y: 86, h: 14, from: 'right' }, { t: 'show', id: 'c1', s: 'game/crate-wood', x: 76, y: 84, h: 10, from: 'up' }, { t: 'show', id: 'c2', s: 'game/crate-wood', x: 76, y: 72, h: 16, from: 'up' }, { t: 'show', id: 'c3', s: 'game/crate-wood', x: 76, y: 52, h: 24, from: 'up' }, { t: 'say', i: 1 }, { t: 'say', i: 2 }],
    q: 'Menara siapa yang lebih mungkin jatuh?', options: [{ l: 'Menara Dirty' }, { l: 'Menara Stinky' }, { l: 'Tidak ada yang jatuh' }], answer: 1,
    hintTarget: 'c3', hints: ['Lihat kotak yang paling besar. Ada di mana?', 'Kotak besar di atas membuat menara berat sebelah.'],
    explain: 'Menara Stinky berat di atas, jadi lebih mudah jatuh. Menara Dirty kokoh karena kotak besar ada di bawah.' })
  c3({ id: 'OBS-L3-04', world: 'observation', family: 'Menyortir hewan', archetype: 'drag', scene: 'g27:park',
    objective: 'Menyortir hewan yang hidup di darat dari hewan yang hidup di air.',
    story: ['Detektif Dirty mengamati hewan di kota.', 'Ada hewan yang hidup di darat dan ada yang hidup di air.', 'Hewan darat berkumpul di bawah pohon.'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 14, y: 76, h: 28, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }, { t: 'show', id: 'tree', s: 'park/tree', x: 78, y: 52, h: 58, from: 'fade' }, { t: 'say', i: 2 }],
    q: 'Seret SEMUA hewan darat ke pohon.', target: { s: 'park/tree', l: 'Pohon' }, options: [{ s: 'animals/cat', l: 'Kucing' }, { s: 'animals/rabbit', l: 'Kelinci' }, { s: 'animals/clownfish', l: 'Ikan' }], answer: [0, 1],
    hintTarget: null, hints: ['Ikan hidup di dalam air.', 'Kucing dan kelinci hidup di darat.'],
    explain: 'Kucing dan kelinci hidup di darat. Ikan hidup di air.' })

  /* ── level 2, cards 05-08 of each world (the gate needs 8 level-2 cards per world) ── */
  c2({ id: 'LIS-L2-05', world: 'listening', family: 'Dua langkah', archetype: 'choice', scene: 'g27:park',
    objective: 'Menjawab apa yang dipotret dari dua kejadian.',
    story: ['Lala menaruh kameranya di atas bangku.', 'Lalu Lala mengambil kameranya dan memotret bunga matahari.'],
    beats: [{ t: 'show', id: 'bench', s: 'park/bench', x: 26, y: 74, h: 26, from: 'fade' }, { t: 'show', id: 'cam', s: 'things/camera', x: 26, y: 58, h: 12, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'lala', s: 'tk-char/hijab-girl-camera', x: 52, y: 79, h: 50, from: 'left' }, { t: 'show', id: 'flw', s: 'nature/sunflower', x: 82, y: 70, h: 34, from: 'fade' }, { t: 'say', i: 1 }],
    q: 'Apa yang dipotret Lala?', options: [{ l: 'Bunga matahari' }, { l: 'Bangku' }, { l: 'Payung' }], answer: 0,
    hintTarget: 'flw', hints: ['Dengar kalimat kedua.', 'Bangku hanya tempat menaruh kamera.'],
    explain: 'Lala memotret bunga matahari. Bangku hanya tempat menaruh kamera.' })
  c2({ id: 'LIS-L2-06', world: 'listening', family: 'Tempat bertemu', archetype: 'image', scene: 'g27:park',
    objective: 'Memahami tempat dari dua kejadian berurutan.',
    story: ['Pip terbang dari pohon ke bangku.', 'Di bangku, Pip bertemu Mimi.'],
    beats: [{ t: 'show', id: 'tree', s: 'park/tree', x: 22, y: 52, h: 60, from: 'fade' }, { t: 'show', id: 'bench', s: 'park/bench', x: 74, y: 74, h: 26, from: 'fade' }, { t: 'show', id: 'pip', s: 'sd/pip', x: 22, y: 30, h: 18, from: 'up' }, { t: 'say', i: 0 },
      { t: 'move', id: 'pip', x: 70, y: 56, ms: 900 }, { t: 'show', id: 'mimi', s: 'sd/mimi', x: 84, y: 76, h: 22, from: 'right' }, { t: 'say', i: 1 }],
    q: 'Di mana Pip bertemu Mimi?', options: [{ s: 'park/bench', l: 'Di bangku' }, { s: 'park/tree', l: 'Di pohon' }, { s: 'park/tent', l: 'Di tenda' }], answer: 0,
    hintTarget: 'bench', hints: ['Pip terbang ke tempat lain dulu.', 'Pip bertemu Mimi di tujuan terbangnya.'],
    explain: 'Pip terbang ke bangku dan bertemu Mimi di bangku.' })
  c2({ id: 'LIS-L2-07', world: 'listening', family: 'Bertukar benda', archetype: 'find', scene: 'g27:park',
    objective: 'Mengikuti dua kejadian untuk tahu siapa membawa benda setelah bertukar.',
    story: ['Rover membawa layang-layang. Koko membawa bola.', 'Lalu mereka bertukar benda.'],
    beats: [{ t: 'show', id: 'rover', s: 'sd/rover', x: 22, y: 76, h: 26, from: 'left' }, { t: 'show', id: 'kite', s: 'toys/kite', x: 22, y: 54, h: 16, from: 'fade' }, { t: 'show', id: 'koko', s: 'sd/koko', x: 78, y: 76, h: 26, from: 'right' }, { t: 'show', id: 'ball', s: 'toys/soccer-ball', x: 78, y: 58, h: 12, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'move', id: 'kite', x: 78, y: 54, ms: 900 }, { t: 'move', id: 'ball', x: 22, y: 58, ms: 900 }, { t: 'say', i: 1 }],
    q: 'Ketuk teman yang sekarang membawa layang-layang.', targets: ['rover', 'koko'], answer: 'koko',
    hintTarget: 'kite', hints: ['Layang-layang tadi dibawa Rover.', 'Mereka bertukar, jadi layang-layang pindah ke teman yang lain.'],
    explain: 'Mereka bertukar benda, jadi sekarang Koko yang membawa layang-layang.' })
  c2({ id: 'LIS-L2-08', world: 'listening', family: 'Urutan kejadian', archetype: 'sequence', scene: 'world',
    objective: 'Mengurutkan tiga kejadian dari dua kalimat.',
    story: ['Awan gelap datang dan salju turun.', 'Koko keluar rumah, lalu membuat manusia salju.'],
    beats: [{ t: 'show', id: 'cl', s: 'nature/cloud', x: 50, y: 18, h: 24, from: 'right' }, { t: 'say', i: 0 }, { t: 'show', id: 'koko', s: 'sd/koko', x: 24, y: 74, h: 28, from: 'left' }, { t: 'show', id: 'sm', s: 'nature/snowman', x: 72, y: 70, h: 34, from: 'fade' }, { t: 'say', i: 1 }],
    q: 'Urutkan ceritanya: ketuk dari yang pertama.', options: [{ s: 'sd/koko', l: 'Koko keluar' }, { s: 'nature/snowman', l: 'Manusia salju' }, { s: 'nature/cloud', l: 'Salju turun' }], answer: [2, 0, 1],
    hintTarget: 'cl', hints: ['Apa yang terjadi di langit lebih dulu?', 'Salju turun, Koko keluar, lalu manusia salju jadi.'],
    explain: 'Salju turun dulu, lalu Koko keluar rumah, lalu ia membuat manusia salju.' })
  c2({ id: 'LOG-L2-05', world: 'logic', family: 'Yang tersisa', archetype: 'image', scene: 'world',
    objective: 'Menentukan benda yang tersisa setelah satu diberikan.',
    story: ['Dirty punya apel dan jeruk.', 'Dirty memberikan apelnya kepada Pip.'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 18, y: 72, h: 32, from: 'left' }, { t: 'show', id: 'ap', s: 'food/apple', x: 40, y: 62, h: 14, from: 'fade' }, { t: 'show', id: 'or', s: 'food/orange', x: 40, y: 80, h: 14, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'pip', s: 'sd/pip', x: 84, y: 44, h: 22, from: 'right' }, { t: 'move', id: 'ap', x: 78, y: 58, ms: 900 }, { t: 'say', i: 1 }],
    q: 'Buah apa yang masih ada pada Dirty?', options: [{ s: 'food/apple', l: 'Apel' }, { s: 'food/orange', l: 'Jeruk' }, { s: 'food/banana', l: 'Pisang' }], answer: 1,
    hintTarget: 'or', hints: ['Dirty punya dua buah. Satu diberikan.', 'Yang diberikan adalah apel. Tinggal...'],
    explain: 'Apel sudah diberikan kepada Pip, jadi Dirty masih punya jeruk.' })
  c2({ id: 'LOG-L2-06', world: 'logic', family: 'Dipakai di tubuh', archetype: 'multi', scene: 'world',
    objective: 'Mengelompokkan benda yang dipakai di tubuh.',
    story: ['Pip mau pergi bermain.', 'Benda apa saja yang dipakai Pip di tubuhnya?'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 24, y: 56, h: 26, from: 'up' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Pilih SEMUA yang dipakai di tubuh.', options: [{ s: 'things/cap', l: 'Topi' }, { s: 'things/soccer-boot', l: 'Sepatu bola' }, { s: 'things/sunglasses', l: 'Kacamata hitam' }, { s: 'things/picnic-basket', l: 'Keranjang' }], answer: [0, 1, 2],
    hintTarget: 'pip', hints: ['Pikirkan kepala, mata, dan kaki.', 'Keranjang dibawa, bukan dipakai.'],
    explain: 'Topi, sepatu bola, dan kacamata hitam dipakai di tubuh. Keranjang dibawa.' })
  c2({ id: 'LOG-L2-07', world: 'logic', family: 'Urutan ukuran', archetype: 'sequence', scene: 'world',
    objective: 'Mengurutkan tiga hewan dari yang paling kecil.',
    story: ['Tiga hewan masuk ke Lab Logika satu per satu.', 'Kepik paling kecil dan gajah paling besar. Kucing ada di antaranya.'],
    beats: [{ t: 'show', id: 'a', s: 'animals/cat', x: 24, y: 76, h: 20, from: 'left' }, { t: 'show', id: 'b', s: 'animals/elephant', x: 56, y: 62, h: 44, from: 'left' }, { t: 'show', id: 'c', s: 'animals/ladybug', x: 86, y: 82, h: 8, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Urutkan dari yang paling kecil: ketuk dari yang pertama.', options: [{ s: 'animals/cat', l: 'Kucing' }, { s: 'animals/elephant', l: 'Gajah' }, { s: 'animals/ladybug', l: 'Kepik' }], answer: [2, 0, 1],
    hintTarget: 'c', hints: ['Mulai dari yang paling kecil.', 'Kepik, lalu kucing, lalu gajah.'],
    explain: 'Dari yang paling kecil: kepik, kucing, gajah.' })
  c2({ id: 'LOG-L2-08', world: 'logic', family: 'Jika-maka ciri', archetype: 'choice', scene: 'world',
    objective: 'Menyimpulkan jenis hewan dari ciri-cirinya.',
    story: ['Hewan yang punya sayap dan bulu adalah burung.', 'Pip punya sayap dan bulu biru.'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 50, y: 50, h: 28, from: 'up' }, { t: 'say', i: 0 }, { t: 'hop', id: 'pip' }, { t: 'say', i: 1 }],
    q: 'Pip adalah...', options: [{ l: 'burung' }, { l: 'kucing' }, { l: 'ikan' }], answer: 0,
    hintTarget: 'pip', hints: ['Baca aturan di kalimat pertama.', 'Pip punya sayap dan bulu. Itu ciri...'],
    explain: 'Pip punya sayap dan bulu, jadi Pip adalah burung.' })
  c2({ id: 'MEM-L2-05', world: 'memory', family: 'Ingat waktu', archetype: 'choice', scene: 'world',
    objective: 'Mengingat apa yang terjadi pada siang hari.',
    story: ['Pagi hari, Raka memakai topi.', 'Siang hari, Raka melepas topinya dan makan es krim.'],
    beats: [{ t: 'show', id: 'raka', s: 'sd/explorer', x: 28, y: 62, h: 52, from: 'left' }, { t: 'show', id: 'cap', s: 'things/cap', x: 28, y: 30, h: 12, from: 'up' }, { t: 'say', i: 0 }, { t: 'hide', id: 'cap' }, { t: 'show', id: 'ic', s: 'food/ice-cream', x: 70, y: 66, h: 22, from: 'fade' }, { t: 'say', i: 1 }, { t: 'wait', ms: 900 }, { t: 'cover', id: 'ic' }],
    q: 'Apa yang Raka makan pada siang hari?', options: [{ l: 'Es krim' }, { l: 'Apel' }, { l: 'Kue' }], answer: 0,
    hintTarget: null, hints: ['Ingat kalimat kedua.', 'Makanannya dingin dan manis.'],
    explain: 'Siang hari Raka makan es krim.' })
  c2({ id: 'MEM-L2-06', world: 'memory', family: 'Yang masih ada', archetype: 'multi', scene: 'world',
    objective: 'Mengingat benda yang masih ada setelah satu diambil.',
    story: ['Dirty melihat tiga mainan: bola, layang-layang, dan drum.', 'Lalu Rover mengambil bolanya.'],
    beats: [{ t: 'show', id: 'a', s: 'toys/soccer-ball', x: 28, y: 66, h: 16, from: 'up' }, { t: 'show', id: 'b', s: 'toys/kite', x: 50, y: 66, h: 18, from: 'up' }, { t: 'show', id: 'c', s: 'toys/drum', x: 72, y: 66, h: 16, from: 'up' }, { t: 'say', i: 0 }, { t: 'wait', ms: 1400 },
      { t: 'show', id: 'rover', s: 'sd/rover', x: 14, y: 76, h: 22, from: 'left' }, { t: 'hide', id: 'a' }, { t: 'say', i: 1 }, { t: 'cover', id: 'b' }, { t: 'cover', id: 'c' }],
    q: 'Pilih SEMUA mainan yang masih ada.', options: [{ s: 'toys/kite', l: 'Layang-layang' }, { s: 'toys/drum', l: 'Drum' }, { s: 'toys/soccer-ball', l: 'Bola' }, { s: 'toys/guitar', l: 'Gitar' }], answer: [0, 1],
    hintTarget: null, hints: ['Satu mainan sudah diambil Rover.', 'Gitar tidak ada dalam cerita.'],
    explain: 'Yang masih ada: layang-layang dan drum. Bola diambil Rover, dan tidak ada gitar.' })
  c2({ id: 'MEM-L2-07', world: 'memory', family: 'Dua pasangan', archetype: 'match', scene: 'world',
    objective: 'Mengingat pasangan tokoh dan makanannya.',
    story: ['Koko makan pisang.', 'Lulu makan wortel.'],
    beats: [{ t: 'show', id: 'k', s: 'sd/koko', x: 28, y: 52, h: 22, from: 'up' }, { t: 'show', id: 'ka', s: 'food/banana', x: 28, y: 78, h: 14, from: 'fade' }, { t: 'say', i: 0 }, { t: 'show', id: 'l', s: 'sd/lulu', x: 70, y: 52, h: 22, from: 'up' }, { t: 'show', id: 'la', s: 'food/carrot', x: 70, y: 78, h: 14, from: 'fade' }, { t: 'say', i: 1 }, { t: 'wait', ms: 1400 }, { t: 'cover', id: 'ka' }, { t: 'cover', id: 'la' }],
    q: 'Cocokkan tokoh dengan makanannya.', left: [{ s: 'sd/koko', l: 'Koko' }, { s: 'sd/lulu', l: 'Lulu' }], right: [{ s: 'food/carrot', l: 'Wortel' }, { s: 'food/banana', l: 'Pisang' }], answer: [1, 0],
    hintTarget: null, hints: ['Mulai dari Koko.', 'Koko makan pisang, Lulu makan wortel.'],
    explain: 'Koko makan pisang dan Lulu makan wortel.' })
  c2({ id: 'MEM-L2-08', world: 'memory', family: 'Hitung yang tersisa', archetype: 'count', scene: 'world',
    objective: 'Mengingat jumlah bintang setelah sebagian diberikan.',
    story: ['Koko menyimpan empat bintang.', 'Koko memberikan dua bintang kepada Lulu.'],
    beats: [{ t: 'show', id: 'koko', s: 'sd/koko', x: 20, y: 74, h: 26, from: 'left' }, { t: 'show', id: 'a', s: 'game/star', x: 40, y: 58, h: 13, n: 2, from: 'up' }, { t: 'show', id: 'b', s: 'game/star', x: 56, y: 58, h: 13, n: 2, from: 'up' }, { t: 'say', i: 0 },
      { t: 'show', id: 'lulu', s: 'sd/lulu', x: 86, y: 74, h: 26, from: 'right' }, { t: 'move', id: 'b', x: 76, y: 58, ms: 900 }, { t: 'say', i: 1 }],
    q: 'Berapa bintang yang masih dipegang Koko?', answer: 2,
    hintTarget: 'a', hints: ['Mulai dari empat bintang.', 'Empat dikurangi dua.'],
    explain: 'Empat bintang dikurangi dua bintang yang diberikan, tersisa 2 bintang.' })
  c2({ id: 'LNG-L2-05', world: 'language', family: 'Tebak benda', archetype: 'image', scene: 'world',
    objective: 'Menebak nama benda dari dua petunjuk.',
    story: ['Mimi mencari benda untuk memotret.', 'Benda itu punya lensa.'],
    beats: [{ t: 'show', id: 'mimi', s: 'sd/mimi', x: 26, y: 72, h: 28, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Benda apa itu?', options: [{ s: 'things/camera', l: 'Kamera' }, { s: 'things/gift', l: 'Hadiah' }, { s: 'things/alarm-clock', l: 'Jam' }], answer: 0,
    hintTarget: 'mimi', hints: ['Benda itu dipakai untuk membuat foto.', 'Benda yang punya lensa bulat di depannya.'],
    explain: 'Kamera punya lensa dan dipakai untuk memotret.' })
  c2({ id: 'LNG-L2-06', world: 'language', family: 'Sama arti', archetype: 'choice', scene: 'world',
    objective: 'Mengenal kata yang artinya hampir sama (senang dan gembira).',
    story: ['Lulu senang sekali.', 'Lulu gembira karena mendapat hadiah.'],
    beats: [{ t: 'show', id: 'lulu', s: 'sd/lulu', x: 30, y: 72, h: 28, from: 'left' }, { t: 'say', i: 0 }, { t: 'show', id: 'gift', s: 'things/gift', x: 66, y: 74, h: 18, from: 'fade' }, { t: 'hop', id: 'lulu' }, { t: 'say', i: 1 }],
    q: 'Kata yang artinya sama dengan SENANG adalah...', options: [{ l: 'gembira' }, { l: 'sedih' }, { l: 'marah' }], answer: 0,
    hintTarget: 'gift', hints: ['Lulu mendapat hadiah. Bagaimana perasaannya?', 'Pilih kata yang perasaannya sama dengan senang.'],
    explain: 'Gembira artinya sama dengan senang.' })
  c2({ id: 'LNG-L2-07', world: 'language', family: 'Kanan dan kiri kotak', archetype: 'find', scene: 'world',
    objective: 'Memahami "di sebelah kanan" dari dua kalimat.',
    story: ['Mimi ada di sebelah kiri kotak.', 'Rover ada di sebelah kanan kotak.'],
    beats: [{ t: 'show', id: 'box', s: 'game/crate-wood', x: 50, y: 74, h: 26, from: 'up' }, { t: 'show', id: 'mimi', s: 'sd/mimi', x: 20, y: 76, h: 24, from: 'left' }, { t: 'say', i: 0 }, { t: 'show', id: 'rover', s: 'sd/rover', x: 80, y: 76, h: 24, from: 'right' }, { t: 'say', i: 1 }],
    q: 'Ketuk teman di sebelah KANAN kotak.', targets: ['mimi', 'rover'], answer: 'rover',
    hintTarget: 'box', hints: ['Lihat kotaknya dulu.', 'Kanan adalah sisi yang berlawanan dengan kiri.'],
    explain: 'Rover ada di sebelah kanan kotak. Mimi ada di sebelah kiri.' })
  c2({ id: 'LNG-L2-08', world: 'language', family: 'Fungsi benda', archetype: 'choice', scene: 'g27:bedroom',
    objective: 'Memahami kegunaan benda (senter).',
    story: ['Pip membawa senter.', 'Senter menyala saat kamar gelap.'],
    beats: [{ t: 'show', id: 'pip', s: 'sd/pip', x: 28, y: 60, h: 26, from: 'up' }, { t: 'say', i: 0 }, { t: 'show', id: 'fl', s: 'things/flashlight', x: 62, y: 70, h: 18, from: 'fade' }, { t: 'hop', id: 'fl' }, { t: 'say', i: 1 }],
    q: 'Senter dipakai untuk...', options: [{ l: 'menerangi tempat gelap' }, { l: 'membersihkan gigi' }, { l: 'melihat jam' }], answer: 0,
    hintTarget: 'fl', hints: ['Senter menyala saat gelap.', 'Cahaya dari senter membuat tempat jadi terang.'],
    explain: 'Senter dipakai untuk menerangi tempat yang gelap.' })
  c2({ id: 'MAT-L2-05', world: 'math', family: 'Paling sedikit', archetype: 'image', scene: 'world',
    objective: 'Membandingkan tiga jumlah dan memilih yang paling sedikit.',
    story: ['Mimi punya tiga kue. Rover punya lima kue.', 'Koko punya dua kue.'],
    beats: [{ t: 'show', id: 'm', s: 'sd/mimi', x: 20, y: 62, h: 22, from: 'up' }, { t: 'show', id: 'mc', s: 'food/cookie', x: 20, y: 84, h: 9, n: 3, from: 'fade' }, { t: 'show', id: 'r', s: 'sd/rover', x: 50, y: 62, h: 22, from: 'up' }, { t: 'show', id: 'rc', s: 'food/cookie', x: 50, y: 84, h: 9, n: 5, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'k', s: 'sd/koko', x: 82, y: 62, h: 22, from: 'up' }, { t: 'show', id: 'kc', s: 'food/cookie', x: 82, y: 84, h: 9, n: 2, from: 'fade' }, { t: 'say', i: 1 }],
    q: 'Siapa yang kuenya PALING SEDIKIT?', options: [{ s: 'sd/mimi', l: 'Mimi' }, { s: 'sd/rover', l: 'Rover' }, { s: 'sd/koko', l: 'Koko' }], answer: 2,
    hintTarget: 'kc', hints: ['Hitung kue setiap teman.', 'Tiga, lima, dan dua. Mana yang paling kecil?'],
    explain: 'Koko punya dua kue, paling sedikit dibanding tiga dan lima.' })
  c2({ id: 'MAT-L2-06', world: 'math', family: 'Pola angka', archetype: 'choice', scene: 'world',
    objective: 'Melanjutkan pola angka 2, 4, 2, 4.',
    story: ['Pip melompat di batu: 2, 4, 2, 4, 2...', 'Batu berikutnya angka berapa?'],
    beats: [{ t: 'show', id: 'a', s: 'text:2', x: 12, y: 72, h: 18 }, { t: 'show', id: 'b', s: 'text:4', x: 26, y: 72, h: 18 }, { t: 'show', id: 'c', s: 'text:2', x: 40, y: 72, h: 18 }, { t: 'show', id: 'd', s: 'text:4', x: 54, y: 72, h: 18 }, { t: 'show', id: 'e', s: 'text:2', x: 68, y: 72, h: 18 }, { t: 'show', id: 'q', s: 'shape:question', x: 86, y: 72, h: 16 }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Angka berikutnya?', big: true, options: [{ l: '2' }, { l: '4' }, { l: '6' }], answer: 1,
    hintTarget: 'e', hints: ['Angkanya bergantian.', 'Setelah 2 selalu datang...'],
    explain: 'Polanya 2, 4, 2, 4... jadi setelah 2 datang 4.' })
  c2({ id: 'MAT-L2-07', world: 'math', family: 'Menambah sampai enam', archetype: 'count', scene: 'world',
    objective: 'Menjumlahkan 4 + 2 dengan gambar.',
    story: ['Mimi punya empat kue.', 'Koko memberi Mimi dua kue lagi.'],
    beats: [{ t: 'show', id: 'm', s: 'sd/mimi', x: 24, y: 72, h: 26, from: 'left' }, { t: 'show', id: 'a', s: 'food/cookie', x: 42, y: 80, h: 10, n: 4, from: 'fade' }, { t: 'say', i: 0 },
      { t: 'show', id: 'k', s: 'sd/koko', x: 88, y: 72, h: 26, from: 'right' }, { t: 'show', id: 'b', s: 'food/cookie', x: 74, y: 80, h: 10, n: 2, from: 'fade' }, { t: 'move', id: 'b', x: 58, y: 80, ms: 800 }, { t: 'say', i: 1 }],
    q: 'Sekarang Mimi punya berapa kue?', answer: 6,
    hintTarget: 'a', hints: ['Hitung kue Mimi dulu, lalu kue yang baru.', 'Empat ditambah dua.'],
    explain: 'Empat kue ditambah dua kue jadi 6 kue.' })
  c2({ id: 'MAT-L2-08', world: 'math', family: 'Bentuk dan cirinya', archetype: 'match', scene: 'world',
    objective: 'Mencocokkan bentuk dengan ciri sisinya.',
    story: ['Dirty mengumpulkan bentuk di pasir.', 'Cocokkan setiap bentuk dengan cirinya.'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 50, y: 72, h: 34, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Cocokkan bentuk dengan cirinya.', left: [{ s: 'shape:circle:#1E88E5', l: 'Lingkaran' }, { s: 'shape:triangle:#43A047', l: 'Segitiga' }, { s: 'shape:square:#FB8C00', l: 'Persegi' }], right: [{ l: 'Tiga sisi' }, { l: 'Empat sisi' }, { l: 'Tanpa sudut' }], answer: [2, 0, 1],
    hintTarget: 'dirty', hints: ['Mulai dari bentuk yang bulat.', 'Segitiga punya tiga sisi, persegi punya empat sisi.'],
    explain: 'Lingkaran tanpa sudut, segitiga punya tiga sisi, persegi punya empat sisi.' })
  c2({ id: 'OBS-L2-05', world: 'observation', family: 'Di atas kotak', archetype: 'find', scene: 'g27:town',
    objective: 'Menemukan benda yang berada di atas kotak.',
    story: ['Ada kotak kayu di kota.', 'Bola ada DI ATAS kotak. Apel ada di samping kotak.'],
    beats: [{ t: 'show', id: 'box', s: 'game/crate-wood', x: 50, y: 74, h: 26, from: 'up' }, { t: 'say', i: 0 }, { t: 'show', id: 'ball', s: 'toys/soccer-ball', x: 50, y: 52, h: 12, from: 'up' }, { t: 'show', id: 'apple', s: 'food/apple', x: 76, y: 84, h: 11, from: 'fade' }, { t: 'say', i: 1 }],
    q: 'Ketuk benda yang ada DI ATAS kotak.', targets: ['ball', 'apple'], answer: 'ball',
    hintTarget: 'box', hints: ['Lihat kotaknya dulu.', '"Di atas" artinya lebih tinggi dari kotak.'],
    explain: 'Bola ada di atas kotak. Apel ada di samping kotak.' })
  c2({ id: 'OBS-L2-06', world: 'observation', family: 'Cari perbedaan', archetype: 'image', scene: 'world',
    objective: 'Menemukan perbedaan antara dua baris buah.',
    story: ['Baris atas: apel, pisang, jeruk.', 'Baris bawah: apel, pisang, anggur.'],
    beats: [{ t: 'show', id: 'a1', s: 'food/apple', x: 30, y: 40, h: 14 }, { t: 'show', id: 'a2', s: 'food/banana', x: 50, y: 40, h: 14 }, { t: 'show', id: 'a3', s: 'food/orange', x: 70, y: 40, h: 14 }, { t: 'say', i: 0 },
      { t: 'show', id: 'b1', s: 'food/apple', x: 30, y: 72, h: 14 }, { t: 'show', id: 'b2', s: 'food/banana', x: 50, y: 72, h: 14 }, { t: 'show', id: 'b3', s: 'food/grapes', x: 70, y: 72, h: 14 }, { t: 'say', i: 1 }],
    q: 'Buah mana di baris bawah yang BERBEDA?', options: [{ s: 'food/grapes', l: 'Anggur' }, { s: 'food/apple', l: 'Apel' }, { s: 'food/banana', l: 'Pisang' }], answer: 0,
    hintTarget: 'b3', hints: ['Bandingkan buah di ujung kanan.', 'Di atas jeruk, di bawah...'],
    explain: 'Di atas ada jeruk, di bawah ada anggur. Itu bedanya.' })
  c2({ id: 'OBS-L2-07', world: 'observation', family: 'Memilih jalan', archetype: 'choice', scene: 'g27:town',
    objective: 'Memilih jalan lain saat jalan ditutup.',
    story: ['Stinky melihat jalan di depan ditutup kerucut.', 'Ada jalan lain yang terbuka di sebelahnya.'],
    beats: [{ t: 'show', id: 'stinky', s: 'g27:truck', x: 16, y: 72, h: 30, from: 'left' }, { t: 'show', id: 'c1', s: 'things/traffic-cone', x: 56, y: 62, h: 14, from: 'fade' }, { t: 'show', id: 'c2', s: 'things/traffic-cone', x: 66, y: 62, h: 14, from: 'fade' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Apa yang sebaiknya Stinky lakukan?', options: [{ l: 'Lewat jalan yang terbuka' }, { l: 'Menabrak kerucut' }, { l: 'Diam di tengah jalan' }], answer: 0,
    hintTarget: 'c1', hints: ['Jalan yang ada kerucutnya sedang ditutup.', 'Pilih jalan yang aman dan terbuka.'],
    explain: 'Stinky sebaiknya lewat jalan yang terbuka, bukan jalan yang ditutup kerucut.' })
  c2({ id: 'OBS-L2-08', world: 'observation', family: 'Menyortir makanan', archetype: 'drag', scene: 'g27:town',
    objective: 'Menyortir benda yang bisa dimakan.',
    story: ['Detektif Dirty merapikan bukti.', 'Hanya benda yang bisa dimakan boleh masuk keranjang.'],
    beats: [{ t: 'show', id: 'dirty', s: 'g27:digger', x: 16, y: 74, h: 30, from: 'left' }, { t: 'say', i: 0 }, { t: 'say', i: 1 }],
    q: 'Seret SEMUA yang bisa dimakan ke keranjang.', target: { s: 'things/picnic-basket', l: 'Keranjang' }, options: [{ s: 'food/apple', l: 'Apel' }, { s: 'food/carrot', l: 'Wortel' }, { s: 'toys/soccer-ball', l: 'Bola' }], answer: [0, 1],
    hintTarget: null, hints: ['Pilih yang bisa dimakan, bukan dimainkan.', 'Bola tidak bisa dimakan.'],
    explain: 'Apel dan wortel bisa dimakan. Bola tidak.' })

  /* The engine shows options in written order, and 17 of 22 level-2 choice cards were written with the right answer
     first. Rotate each choice/image card by a number fixed by its id, so the right answer is spread over the places
     and a card always looks the same. */
  C.forEach(function (c) {
    if (c.level < 2 || (c.archetype !== 'choice' && c.archetype !== 'image') || typeof c.answer !== 'number' || !Array.isArray(c.options)) return
    var n = c.options.length, h = 0
    for (var k = 0; k < c.id.length; k++) h = (h * 31 + c.id.charCodeAt(k)) % 9973
    var r = h % n
    c.options = c.options.slice(n - r).concat(c.options.slice(0, n - r))
    c.answer = (c.answer + r) % n
  })
})()
