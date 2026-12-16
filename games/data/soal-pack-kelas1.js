/* =============================================================================
 * soal-pack-kelas1.js — PRD-63 63C: three grade-1 question kinds for the Kereta maze quiz, each with pictures.
 *   C6 suku kata     picture -> the FIRST syllable of its name                      (topic 'bahasa', kind 'suku-kata')
 *   C7 kalimat       read "Ini seekor kucing." -> pick the picture                  (topic 'bahasa', kind 'kalimat')
 *   C8 emosi         a small scene -> the face that matches the feeling             (topic 'emosi',  kind 'emosi')
 * The items are served by the signal box ('kereta-sinyal'): this file appends them to KeretaQuestions.items.sinyal
 * and widens the 'kereta' profile with the topics 'bahasa' and 'emosi' (a topic outside the profile is never drawn).
 * Load order: soal-engine.js, soal-pack-kereta.js, this file.
 *
 * Why the tables are embedded: the maze page does not load super-quiz-data.js or emoji-map.js. The rows below were
 * taken from SQDATA.WORDBANK + EmojiMap; tools/test-prd58c-curriculum.mjs regenerates them from those sources and fails
 * when they drift. Only words whose sprite belongs to exactly ONE word are kept (a shared sprite = an ambiguous picture).
 * Sprite keys: 'cat/name' is an AssetIndex key (assets/db/lib/); '../cat/NNN' reaches assets/db/cat/NNN.webp through
 * KeretaArt.src(), which prefixes assets/db/lib/ to any key AssetIndex does not know.
 * C7 shows the choices as A-D (the word under a picture would give the answer away); C7 only NAMES things ("Ini ...").
 * ==========================================================================*/
(function () {
  'use strict'
  var W = (typeof window !== 'undefined' ? window : globalThis)
  var SE = W.SoalEngine, KQ = W.KeretaQuestions
  if (!SE || !KQ || !KQ.items || !KQ.items.sinyal) return

  // class -> [word, syllables, sprite key]
  var ROWS = {
    hewan: [
      ['kucing', 'ku-cing', '../misc/019'], ['anjing', 'an-jing', '../creatures/012'], ['sapi', 'sa-pi', '../creatures/037'],
      ['kambing', 'kam-bing', '../creatures/038'], ['kuda', 'ku-da', '../creatures/034'], ['ayam', 'a-yam', '../creatures/001'],
      ['bebek', 'be-bek', '../creatures/002'], ['ikan', 'i-kan', '../creatures/051'],
      ['kelinci', 'ke-lin-ci', '../creatures/013'], ['tikus', 'ti-kus', '../creatures/014'],
      ['gajah', 'ga-jah', '../creatures/031'], ['harimau', 'ha-ri-mau', '../creatures/029'],
      ['singa', 'si-nga', '../creatures/028'], ['monyet', 'mo-nyet', '../creatures/042'],
      ['beruang', 'be-ru-ang', '../creatures/024'], ['katak', 'ka-tak', '../creatures/058'],
      ['kupu', 'ku-pu', 'animals/butterfly'], ['lebah', 'le-bah', 'animals/bee'], ['buaya', 'bu-a-ya', '../creatures/059'],
      ['kura', 'ku-ra', '../creatures/057'], ['domba', 'dom-ba', '../creatures/040'], ['rusa', 'ru-sa', '../creatures/047'],
      ['zebra', 'ze-bra', '../creatures/033'], ['jerapah', 'je-ra-pah', '../creatures/032'],
      ['panda', 'pan-da', '../creatures/026'], ['koala', 'ko-a-la', '../creatures/027'],
      ['kanguru', 'kan-gu-ru', '../creatures/044'], ['paus', 'pa-us', '../misc/018'], ['lumba', 'lum-ba', '../creatures/053'],
      ['hiu', 'hi-u', '../creatures/052'], ['gurita', 'gu-ri-ta', '../creatures/054'], ['siput', 'si-put', '../creatures/060'],
      ['angsa', 'ang-sa', '../creatures/003'], ['rubah', 'ru-bah', '../creatures/021'],
      ['serigala', 'se-ri-ga-la', '../creatures/023'], ['babi', 'ba-bi', '../creatures/041'],
      ['merak', 'me-rak', '../creatures/008'], ['kerang', 'ke-rang', '../extra/034']
    ],
    buah: [
      ['pisang', 'pi-sang', '../objects/002'], ['mangga', 'mang-ga', '../objects/004'],
      ['semangka', 'se-mang-ka', '../objects/006'], ['nanas', 'na-nas', '../objects/007'],
      ['stroberi', 'stro-be-ri', '../objects/008'], ['ceri', 'ce-ri', '../objects/011'], ['pir', 'pir', '../objects/010'],
      ['kelapa', 'ke-la-pa', '../objects/016'], ['alpukat', 'al-pu-kat', '../objects/013'], ['kiwi', 'ki-wi', '../objects/012'],
      ['tomat', 'to-mat', '../words2/003']
    ],
    kendaraan: [
      ['mobil', 'mo-bil', '../vehicles/041'], ['motor', 'mo-tor', '../vehicles/030'], ['sepeda', 'se-pe-da', '../vehicles/028'],
      ['bus', 'bus', '../misc/031'], ['kereta', 'ke-re-ta', '../vehicles/051'], ['pesawat', 'pe-sa-wat', '../vehicles/057'],
      ['kapal', 'ka-pal', '../vehicles/055'], ['perahu', 'pe-ra-hu', '../vehicles/054'], ['truk', 'truk', '../vehicles/046'],
      ['taksi', 'tak-si', '../vehicles/004'], ['ambulans', 'am-bu-lans', '../vehicles/010'],
      ['traktor', 'trak-tor', '../vehicles/023'], ['becak', 'be-cak', '../extra/041'], ['roket', 'ro-ket', '../vehicles/060'],
      ['helikopter', 'he-li-kop-ter', '../vehicles/058']
    ],
    makanan: [
      ['roti', 'ro-ti', '../objects/021'], ['telur', 'te-lur', '../objects/030'], ['keju', 'ke-ju', '../objects/033'],
      ['kue', 'ku-e', '../objects/022'], ['coklat', 'cok-lat', '../objects/027'], ['biskuit', 'bis-ku-it', 'food/cookie'],
      ['donat', 'do-nat', '../objects/023'], ['pizza', 'piz-za', '../objects/028'], ['burger', 'bur-ger', '../objects/029'],
      ['kentang', 'ken-tang', '../words2/004'], ['wortel', 'wor-tel', '../words2/001'], ['bayam', 'ba-yam', '../words2/002'],
      ['jagung', 'ja-gung', '../words2/005'], ['cabai', 'ca-bai', '../words2/008'], ['bawang', 'ba-wang', '../words2/015'],
      ['terong', 'te-rong', '../words2/007'], ['timun', 'ti-mun', '../words2/009'], ['brokoli', 'bro-ko-li', '../words2/006']
    ],
    tubuh: [
      ['mata', 'ma-ta', '../words2/034'], ['hidung', 'hi-dung', '../words2/035'], ['telinga', 'te-li-nga', '../words2/036'],
      ['tangan', 'ta-ngan', '../words2/032'], ['gigi', 'gi-gi', '../words2/038'], ['jari', 'ja-ri', '../ui/030']
    ],
    benda: [
      ['lampu', 'lam-pu', '../objects/047'], ['jam', 'jam', '../objects/046'], ['sendok', 'sen-dok', '../objects/045'],
      ['payung', 'pa-yung', '../objects/049'], ['tas', 'tas', '../objects/050'], ['kotak', 'ko-tak', '../misc/025'],
      ['bola', 'bo-la', '../objects/041'], ['gitar', 'gi-tar', '../words2/060'], ['kamera', 'ka-me-ra', 'things/camera'],
      ['rumah', 'ru-mah', '../ui/012'], ['sepatu', 'se-pa-tu', '../objects/052'], ['topi', 'to-pi', 'things/cap']
    ],
    alam: [
      ['gunung', 'gu-nung', '../science/017'], ['pantai', 'pan-tai', '../extra/003'], ['hutan', 'hu-tan', 'mojo-prop/tree-pine']
    ],
    sekolah: [
      ['gunting', 'gun-ting', '../objects/056'], ['sekolah', 'se-ko-lah', '../extra/005'], ['peta', 'pe-ta', '../ui/013'],
      ['kalender', 'ka-len-der', '../ui/038']
    ],
    pakaian: [
      ['kacamata', 'ka-ca-ma-ta', '../objects/054']
    ]
  }
  // the WORDBANK stores the stem of a doubled word; the sentence needs the whole word
  var FULL = { kupu: 'kupu-kupu', kura: 'kura-kura', lumba: 'lumba-lumba' }
  // C7 frame per word class: the noun is always the last word, and the frame only names ("Ini ...")
  var FRAME = { hewan: 'Ini seekor ', buah: 'Ini buah ', kendaraan: 'Ini sebuah ' }
  // PRD-62 emotion faces: assets/db/emo/NNN.webp (ui-sprites.js names them by position)
  var FACE = { senang: '../emo/001', sedih: '../emo/002', marah: '../emo/003', takut: '../emo/004', terkejut: '../emo/005',
    malu: '../emo/006', bahagia: '../emo/007', bosan: '../emo/008', kesal: '../emo/009', kagum: '../emo/010' }
  // faces a child could fairly confuse never appear together as answer + wrong choice
  var NEAR = [['senang', 'bahagia', 'kagum'], ['marah', 'kesal'], ['takut', 'terkejut', 'kaget']]
  // v66.0g: a feeling word whose face is another word's face (same meaning): 'kaget' = 'terkejut'. Its items come last,
  // so the ids of the earlier items stay; NEAR keeps terkejut out of a kaget item (two choices, one picture)
  var SAME_FACE = { kaget: 'terkejut' }
  // SQDATA.EMO_SCENARIOS, same order [scene, feeling]; a feeling without a face is skipped, not faked
  var SCENES = [
    ['Kamu dapat hadiah ulang tahun.', 'senang'], ['Mainanmu hilang di taman.', 'sedih'],
    ['Adikmu merusak gambarmu dengan sengaja.', 'marah'], ['Lampu tiba-tiba mati saat malam.', 'takut'],
    ['Temanmu muncul dari balik pintu dan berteriak "Dor!".', 'terkejut'], ['Kamu jatuh di depan banyak teman.', 'malu'],
    ['Kamu duduk lama tanpa ada yang bisa dilakukan.', 'bosan'], ['Kamu berhasil naik sepeda tanpa jatuh.', 'bangga'],
    ['Ibu memelukmu erat sebelum tidur.', 'cinta'], ['Balon di tanganmu tiba-tiba meletus.', 'kaget'],
    ['Kamu mendapat nilai bagus di sekolah.', 'bangga'], ['Kucing kesayanganmu pergi dan tidak pulang.', 'sedih'],
    ['Kamu makan es krim rasa kesukaanmu.', 'senang'], ['Ada suara guntur yang sangat keras.', 'takut'],
    ['Kakakmu mengambil mainanmu tanpa izin.', 'marah'], ['Kamu lupa membawa buku ke sekolah.', 'malu'],
    ['Kamu menunggu bus yang sangat lama.', 'bosan'], ['Kamu memeluk anjing lucu yang jinak.', 'cinta'],
    ['Teman baikmu pindah ke kota lain.', 'sedih'], ['Kamu memenangkan lomba lari di sekolah.', 'bangga'],
    ['Ada laba-laba besar di kamarmu.', 'takut'], ['Kamu diberi kejutan pesta oleh keluarga.', 'terkejut'],
    ['Kamu bermain seharian dengan sahabatmu.', 'senang'], ['Seseorang mendorongmu sampai jatuh.', 'marah'],
    ['Ibu membuatkan kue kesukaanmu.', 'cinta'], ['Kamu menang saat bermain petak umpet.', 'senang'],
    ['Gambar yang kamu buat dipuji guru.', 'bangga'], ['Kamu tersesat di pasar yang ramai.', 'takut'],
    ['Es krimmu jatuh ke tanah.', 'sedih'], ['Kamu menonton film yang sudah kamu tonton berkali-kali.', 'bosan'],
    ['Kamu melihat pelangi setelah hujan.', 'senang'], ['Ada suara pintu berdebum keras di belakangmu.', 'kaget'],
    ['Kamu memberi bunga kepada nenek.', 'cinta'], ['Kamu menumpahkan air di baju di depan kelas.', 'malu'],
    ['Kamu menemukan mainan yang lama hilang.', 'terkejut'], ['Adikmu mencoret bukumu.', 'marah'],
    ['Kamu menyelesaikan puzzle yang sulit sendiri.', 'bangga'], ['Kamu berada sendirian di ruangan gelap.', 'takut'],
    ['Kamu duduk di kelas tanpa kegiatan apa pun.', 'bosan'], ['Kamu bermain di pantai bersama keluarga.', 'senang'],
    ['Kamu lupa lirik lagu saat tampil di panggung.', 'malu'], ['Kamu mendengar suara ledakan mendadak.', 'kaget'],
    ['Ikan peliharaanmu mati.', 'sedih'], ['Kamu membantu ibu dan dipuji.', 'bangga'],
    ['Kamu naik roller coaster untuk pertama kali.', 'takut'], ['Kamu memeluk ayah yang baru pulang kerja.', 'cinta'],
    ['Teman-teman membuatkanmu kartu ucapan.', 'terkejut'], ['Kamu mengerjakan tugas yang sama berulang kali.', 'bosan']
  ]

  function rng (seed) {
    var s = seed | 0
    return function () {
      var t = (s = (s + 0x6D2B79F5) | 0)
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  function shuffled (a, r) { var b = a.slice(); for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t } return b }
  function cap (s) { return s.charAt(0).toUpperCase() + s.slice(1) }
  var out = [], n = { suku: 0, kalimat: 0, emosi: 0, skipped: 0 }
  function add (o) {
    o.id = 'k1-' + o.kind + '-' + (out.length + 1)
    o.level = 1; o.grade = 1; o.theme = ['kereta']; o.place = 'sinyal'
    out.push(o)
  }

  var all = []
  Object.keys(ROWS).forEach(function (c) { ROWS[c].forEach(function (r) { all.push({ w: r[0], syl: r[1].split('-'), key: r[2], c: c }) }) })

  /* ── C6 suku kata: picture -> first syllable ─────────────────────────────────────────────────────── */
  var multi = all.filter(function (x) { return x.syl.length >= 2 })
  var firsts = []
  multi.forEach(function (x) { if (firsts.indexOf(x.syl[0]) < 0) firsts.push(x.syl[0]) })
  multi.forEach(function (x, i) {
    var a = x.syl[0], r = rng(1000 + i)
    // a wrong syllable never equals the answer and never starts the same word (ma / mang for mangga)
    var pool = firsts.filter(function (d) { return x.w.indexOf(d) !== 0 && a.indexOf(d) !== 0 && d.indexOf(a) !== 0 })
    var wrong = shuffled(pool, r).slice(0, 3)
    var choices = shuffled([a].concat(wrong), r)
    add({ prompt: 'Suku kata pertama gambar ini?', pic: x.key, choices: choices, answer: a, word: x.w,
      hint1: 'Ucapkan nama gambar ini pelan-pelan. Bunyi yang pertama kamu dengar adalah jawabannya.',
      explain: cap(FULL[x.w] || x.w) + ' dibaca ' + x.syl.join('-') + '.', topic: 'bahasa', kind: 'suku-kata' })
    n.suku++
  })

  /* ── C7 kalimat: read the sentence -> pick its picture ───────────────────────────────────────────── */
  var LETTERS = ['A', 'B', 'C', 'D']
  all.filter(function (x) { return FRAME[x.c] }).forEach(function (x, i) {
    var r = rng(5000 + i), name = FULL[x.w] || x.w, sentence = FRAME[x.c] + name + '.'
    var others = all.filter(function (y) { return y.c === x.c && y.key !== x.key && y.w !== x.w })
    var set = shuffled([x].concat(shuffled(others, r).slice(0, 3)), r), pics = {}, ans = ''
    set.forEach(function (y, j) { pics[LETTERS[j]] = y.key; if (y === x) ans = LETTERS[j] })
    add({ prompt: 'Baca: "' + sentence + '" Mana gambarnya?', choices: LETTERS.slice(0, set.length), choicePics: pics, answer: ans, word: x.w,
      hint1: 'Baca pelan-pelan. Kata yang terakhir adalah nama gambarnya.', explain: sentence, topic: 'bahasa', kind: 'kalimat' })
    n.kalimat++
  })

  /* ── C8 emosi bergambar ──────────────────────────────────────────────────────────────────────────── */
  var faces = Object.keys(FACE)
  var later = []
  function emo (sc, i) {
    var e = sc[1], r = rng(9000 + i)
    var group = NEAR.filter(function (g) { return g.indexOf(e) >= 0 })[0] || [e]
    var pool = faces.filter(function (f) { return group.indexOf(f) < 0 })
    var choices = shuffled([e].concat(shuffled(pool, r).slice(0, 2)), r), pics = {}
    choices.forEach(function (c) { pics[c] = FACE[c] || FACE[SAME_FACE[c]] })
    add({ prompt: sc[0] + ' Bagaimana perasaanmu?', choices: choices, choicePics: pics, answer: e,
      hint1: 'Bayangkan kamu ada di sana. Wajah mana yang cocok?', explain: 'Kamu merasa ' + e + '.', topic: 'emosi', kind: 'emosi' })
    n.emosi++
  }
  SCENES.forEach(function (sc, i) {
    var e = sc[1]
    if (FACE[e]) emo(sc, i)
    else if (FACE[SAME_FACE[e]]) later.push([sc, i])
    else n.skipped++
  })
  later.forEach(function (x) { emo(x[0], x[1]) })

  // reach the child: the items join the signal-box pack; the profile may now draw the two new topics
  out.forEach(function (o) { KQ.items.sinyal.push(o) })
  SE.extendGame('kereta', { topics: ['bahasa', 'emosi'], weights: { bahasa: 12, emosi: 6 } })   // PRD-72: one define, then extends
  W.KeretaKelas1 = { items: out.slice(), counts: n, rows: ROWS, scenes: SCENES, face: FACE, sameFace: SAME_FACE }
})()
