/* ============================================================================
 * gc-cards.js — window.GCCards. Duel Kartu (Gym, PRD-81) card definitions.
 *
 * Jagoan (creature) cards are BUILT from the gym's own team data (PLAYER_PACKAGES / TRAINERS in
 * gym-pokemon.html): name, slug, type, hp. Nothing is hand-typed per creature.
 * Support cards reuse the effect vocabulary of Garasi Tempur (gt-cards.js) plus two new ones
 * (weather, typeQuiz). Signature cards: one per gym TYPE, written as small "ops" the engine runs.
 * Numbers are the PRD-81 starting values, tuned by the simulation in tools/test-gym-card-engine.mjs.
 * ES5, no build step.
 * ==========================================================================*/
(function () {
  'use strict'
  var W = (typeof window !== 'undefined' ? window : globalThis)

  var TYPES = ['normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground', 'flying',
    'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy']
  var TYPE_ID = { normal: 'Normal', fire: 'Api', water: 'Air', grass: 'Rumput', electric: 'Listrik', ice: 'Es',
    fighting: 'Petarung', poison: 'Racun', ground: 'Tanah', flying: 'Terbang', psychic: 'Psikis', bug: 'Serangga',
    rock: 'Batu', ghost: 'Hantu', dragon: 'Naga', dark: 'Gelap', steel: 'Baja', fairy: 'Peri' }
  var TYPE_COLOR = { normal: '#8A8F6A', fire: '#E8541E', water: '#2F7FE0', grass: '#3E9B3A', electric: '#C99A00', ice: '#2FA6B8',
    fighting: '#C0392B', poison: '#8A2D5F', ground: '#B07A2A', flying: '#5B7BD5', psychic: '#E0457B', bug: '#7A9A12',
    rock: '#9A8540', ghost: '#2D5F63', dragon: '#136B4F', dark: '#3E3631', steel: '#6E8494', fairy: '#D9579E' }
  // attack names when a team entry has no moves (gym trainers): [light, strong]
  var MOVE_BY_TYPE = {
    normal: ['Tubrukan', 'Hantaman Besar'], fire: ['Bara Api', 'Semburan Api'], water: ['Semprotan Air', 'Ombak Kencang'],
    grass: ['Cambuk Sulur', 'Badai Daun'], electric: ['Sambaran Petir', 'Petir Besar'], ice: ['Angin Es', 'Badai Salju'],
    fighting: ['Tinju Cepat', 'Tendangan Kuat'], poison: ['Sengat Racun', 'Bom Lumpur'], ground: ['Lempar Pasir', 'Gempa Kecil'],
    flying: ['Kepakan Sayap', 'Terjang Udara'], psychic: ['Gelombang Pikiran', 'Ledakan Psikis'], bug: ['Gigitan Serangga', 'Dengung Sayap'],
    rock: ['Lempar Batu', 'Longsor Batu'], ghost: ['Jilatan Bayang', 'Bola Bayangan'], dragon: ['Napas Naga', 'Cakar Naga'],
    dark: ['Gigitan', 'Serbuan Gelap'], steel: ['Ekor Baja', 'Kepala Baja'], fairy: ['Angin Peri', 'Kilau Bulan']
  }
  // owner 2026-12-16: the card names an attack in English (the name the anime and games use) with the Indonesian
  // name small under it. The official English move for each fallback above, same order
  var MOVE_EN = {
    normal: ['Take Down', 'Giga Impact'], fire: ['Ember', 'Flamethrower'], water: ['Water Gun', 'Surf'],
    grass: ['Vine Whip', 'Leaf Storm'], electric: ['Thunder Shock', 'Thunder'], ice: ['Icy Wind', 'Blizzard'],
    fighting: ['Mach Punch', 'Mega Kick'], poison: ['Poison Sting', 'Sludge Bomb'], ground: ['Sand Attack', 'Bulldoze'],
    flying: ['Wing Attack', 'Air Slash'], psychic: ['Confusion', 'Psychic'], bug: ['Bug Bite', 'Bug Buzz'],
    rock: ['Rock Throw', 'Rock Slide'], ghost: ['Lick', 'Shadow Ball'], dragon: ['Dragon Breath', 'Dragon Claw'],
    dark: ['Bite', 'Dark Pulse'], steel: ['Iron Tail', 'Iron Head'], fairy: ['Fairy Wind', 'Moonblast']
  }

  // support: 10 kinds. effect names match gt-engine.js where the rule is the same.
  var SUPPORT = [
    { id: 'gc-ramuan',   name: 'Ramuan',         effect: 'heal',     value: 3, icon: 'ramuan',   text: 'Pulihkan 3 HP jagoanmu' },
    { id: 'gc-perisai',  name: 'Perisai Cahaya', effect: 'shield',   value: 2, icon: 'perisai',  text: 'Tahan 2 kerusakan berikutnya' },
    { id: 'gc-semangat', name: 'Semangat',       effect: 'boost',    value: 2, icon: 'semangat', text: 'Giliran ini jurus +2' },
    { id: 'gc-ngantuk',  name: 'Lagu Ngantuk',   effect: 'skip',     value: 1, icon: 'ngantuk',  text: 'Lawan lewat 1 giliran' },
    { id: 'gc-pusing',   name: 'Pusing',         effect: 'stun',     value: 1, icon: 'pusing',   text: 'Jagoan lawan tak bisa menyerang giliran depan' },
    { id: 'gc-lemas',    name: 'Serbuk Lemas',   effect: 'down',     value: 2, icon: 'lemas',    text: 'Jurus lawan berikutnya -2' },
    { id: 'gc-tukar',    name: 'Ayo Ganti',      effect: 'swapIn',   value: 1, icon: 'tukar',    text: 'Ganti jagoan dari tangan, gratis' },
    { id: 'gc-bintang',  name: 'Bintang Ekstra', effect: 'star',     value: 1, icon: 'bintang',  text: 'Bintang Tenaga +1' },
    { id: 'gc-cuaca',    name: 'Ubah Cuaca',     effect: 'weather',  value: 3, icon: 'cuaca',    text: 'Ganti medan selama 3 giliran' },
    { id: 'gc-tebak',    name: 'Tebak Tipe',     effect: 'typeQuiz', value: 1, icon: 'tebak',    text: 'Jawab soal tipe: benar = jurus +1 giliran ini' },
    { id: 'gc-bangkit',  name: 'Bangkit',        effect: 'revive',   value: 1, icon: 'bangkit',  text: 'Kembalikan 1 jagoan pingsan ke tanganmu' },
    { id: 'gc-cari',     name: 'Cari Kartu',     effect: 'draw',     value: 2, icon: 'cari',     text: 'Ambil 2 kartu dari dek' },
    // PRD-92 Kartu Taktik (owner 2026-12-18 "kartu non pokemon ... bener2 lbh bervariasi dan balance agar ada suatu meta")
    { id: 'gc-batu',     name: 'Batu Evolusi',   effect: 'stone',    value: 0, icon: 'batu',     text: 'Jagoanmu langsung berevolusi 1 tahap' },
    { id: 'gc-segel',    name: 'Segel Rantai',   effect: 'seal',     value: 2, icon: 'segel',    text: 'Bayar 2 LP: jagoan lawan tak bisa menyerang dan tak dapat Bintang giliran depan' },
    { id: 'gc-tidur',    name: 'Lagu Tidur',     effect: 'sleep',    value: 2, icon: 'tidur',    text: 'Jagoan lawan tertidur sampai menjawab soal bangun' },
    { id: 'gc-racun',    name: 'Serbuk Racun',   effect: 'poison',   value: 3, icon: 'racun',    text: 'Jagoan lawan -1 HP di awal 3 gilirannya' },
    { id: 'gc-penawar',  name: 'Penawar',        effect: 'cure',     value: 1, icon: 'penawar',  text: 'Hapus kondisi jagoanmu dan pulihkan 1 HP' },
    { id: 'gc-cermin',   name: 'Cermin',         effect: 'mirror',   value: 1, icon: 'cermin',   text: 'Kondisi berikutnya berbalik ke lawan' },
    { id: 'gc-jaring',   name: 'Jaring Tarik',   effect: 'pull',     value: 1, icon: 'jaring',   text: 'Lawan menukar jagoannya; yang ditarik kembali ke bentuk awal' },
    { id: 'gc-panggil',  name: 'Panggil Teman',  effect: 'call',     value: 1, icon: 'panggil',  text: 'Ambil 1 jagoan dan 1 kartu lain dari dek' },
    // PRD-100 Kartu Taktik baru (owner 2026-12-20: "kartu non pokemon kurang banyak ... ada kartu trap bisa dipasang, 1 aja").
    // No hidden trap: a Kartu Jaga is played FACE UP into the one guard zone, fires once on the other side's next turn.
    // kind: guard (zone, one per player) | quick (free, one per turn) | arena (one for both sides) | tool (sticks to the jagoan)
    { id: 'gc-pantul',   name: 'Dinding Pantul',  kind: 'guard', trig: 'hitStrong', effect: 'pantul',   value: 3, icon: 'pantul',   text: 'Jurus kuat lawan memantul: dia kena separuhnya' },
    { id: 'gc-bertahan', name: 'Sikap Bertahan',  kind: 'guard', trig: 'declare',   effect: 'bertahan', value: 3, icon: 'bertahan', text: 'Serangan lawan batal. Jagoannya jadi bertahan' },
    { id: 'gc-jubah',    name: 'Jubah Redam',     kind: 'guard', trig: 'hit',       effect: 'jubah',    value: 3, icon: 'jubah',    text: 'Serangan lawan giliran depan jadi separuh' },
    { id: 'gc-tumbuh',   name: 'Jerat Tumbuh',    kind: 'guard', trig: 'evolve',    effect: 'tumbuh',   value: 2, icon: 'tumbuh',   text: 'Evolusi lawan batal satu kali' },
    { id: 'gc-peluit',   name: 'Peluit Larangan', kind: 'guard', trig: 'tactic',    effect: 'peluit',   value: 2, icon: 'peluit',   text: 'Bayar 2 LP: kartu taktik lawan batal' },
    { id: 'gc-tameng',   name: 'Tameng Terakhir', kind: 'guard', trig: 'lethal',    effect: 'tameng',   value: 1, icon: 'tameng',   text: 'Pukulan mematikan: jagoanmu sisa 1 HP' },
    { id: 'gc-licin',    name: 'Lubang Licin',    kind: 'guard', trig: 'enter',     effect: 'licin',    value: 3, icon: 'licin',    text: 'Jagoan lawan yang masuk kena 3 kerusakan' },
    { id: 'gc-sapu',     name: 'Sapu Bersih',     kind: 'quick', effect: 'sapu',   value: 2, icon: 'sapu',   text: 'Bayar 2 LP: buang kartu jaga, arena, atau alat lawan' },
    { id: 'gc-kejar',    name: 'Kejar Poin',      kind: 'quick', effect: 'kejar',  value: 3, icon: 'kejar',  text: 'LP-mu kalah 8: pulih 3 HP dan Bintang +1' },
    { id: 'gc-taman',    name: 'Taman Pemulih',   kind: 'arena', effect: 'taman',  value: 1, icon: 'taman',  text: 'Tiap awal giliran, jagoan yang terluka pulih 1 HP' },
    { id: 'gc-sunyi',    name: 'Gelanggang Sunyi', kind: 'arena', effect: 'sunyi', value: 0, icon: 'sunyi',  text: 'Kartu jaga tidak bisa dipasang atau menyala' },
    { id: 'gc-sabuk',    name: 'Sabuk Tekad',     kind: 'tool',  effect: 'sabuk',  value: 1, icon: 'sabuk',  text: 'Semua jurus jagoan ini +1' },
    { id: 'gc-gelang',   name: 'Gelang Penangkal', kind: 'tool', effect: 'gelang', value: 0, icon: 'gelang', text: 'Jagoan ini kebal lumpuh, segel, tidur, bertahan' }
  ]
  // FAIR duel (owner 2026-12-12: "super adil", only speed, right/wrong and a minor element effect decide).
  // Both decks hold the SAME 10 support cards and the engine deals them in the SAME order to both sides.
  // Cards that changed damage or took a turn away (semangat, ngantuk, pusing, lemas, cuaca) are out of the mix;
  // their definitions stay so an old saved duel still loads.
  var MIX = { 'gc-ramuan': 2, 'gc-perisai': 2, 'gc-bintang': 2, 'gc-tukar': 1, 'gc-tebak': 1, 'gc-bangkit': 1, 'gc-cari': 1 }
  // PRD-92 Dek Taktik: each side picks DECK_N tactic cards worth at most DECK_PTS points, at most DECK_COPY of one kind.
  // Both sides have the same budget (owner 2026-12-18 "balance agar ada suatu meta": the old rule dealt the same cards to
  // both sides, which leaves nothing to choose). Points come from tools/test-prd92-engine.mjs (each card's worth to a deck).
  var PTS = { 'gc-ramuan': 3, 'gc-perisai': 3, 'gc-racun': 3, 'gc-semangat': 2, 'gc-bintang': 2, 'gc-jaring': 2, 'gc-tidur': 2,
    'gc-cermin': 2, 'gc-penawar': 2, 'gc-segel': 2, 'gc-batu': 2, 'gc-tebak': 1, 'gc-cari': 1, 'gc-tukar': 1, 'gc-lemas': 1,
    'gc-bangkit': 1, 'gc-panggil': 1,
    // PRD-100 (starting values; the simulation in tools/test-prd100-engine.mjs / qa-prd100-kartu-taktik.mjs may move them)
    'gc-pantul': 3, 'gc-bertahan': 3, 'gc-jubah': 3, 'gc-tumbuh': 2, 'gc-peluit': 3, 'gc-tameng': 2, 'gc-licin': 1,
    'gc-sapu': 2, 'gc-kejar': 2, 'gc-taman': 2, 'gc-sunyi': 2, 'gc-sabuk': 3, 'gc-gelang': 2 }
  // PRD-100: at most 3 Kartu Jaga, 2 Arena, 2 Alat in one deck (the old decks hold none, so they stay valid)
  var KIND_MAX = { guard: 3, arena: 2, tool: 2 }, KIND_CODE = { guard: 'guards', arena: 'arenas', tool: 'tools' }
  var DECK_N = 10, DECK_PTS = 20, DECK_COPY = 2
  // ready-made decks: one per play style. Seimbang = the old mirror mix. The gyms use the style of their type.
  var PRESET = {
    seimbang: { name: 'Seimbang', text: 'Pulih, penawar, Bintang, semangat', ids: ['gc-ramuan', 'gc-ramuan', 'gc-perisai', 'gc-penawar', 'gc-bintang', 'gc-bintang', 'gc-semangat', 'gc-tukar', 'gc-bangkit', 'gc-cari'] },
    kendali:  { name: 'Kendali',  text: 'Segel, tidur, dan racun', ids: ['gc-segel', 'gc-segel', 'gc-tidur', 'gc-tidur', 'gc-racun', 'gc-racun', 'gc-lemas', 'gc-cari', 'gc-tukar', 'gc-tebak'] },
    bertahan: { name: 'Bertahan', text: 'Penawar, cermin, perisai', ids: ['gc-penawar', 'gc-penawar', 'gc-cermin', 'gc-cermin', 'gc-perisai', 'gc-perisai', 'gc-ramuan', 'gc-bangkit', 'gc-cari', 'gc-tebak'] },
    evolusi:  { name: 'Evolusi',  text: 'Batu evolusi dan jurus kuat', ids: ['gc-batu', 'gc-batu', 'gc-semangat', 'gc-semangat', 'gc-bintang', 'gc-bintang', 'gc-cari', 'gc-cari', 'gc-jaring', 'gc-tebak'] },
    // PRD-100: three Kartu Jaga and the Sapu that answers a rival's (16 points; tuned in tools/test-prd92-engine.mjs M1 so the five decks stay within 45-55 %)
    jaga:     { name: 'Jaga',     text: 'Kartu jaga dan sapu bersih', ids: ['gc-pantul', 'gc-tumbuh', 'gc-peluit', 'gc-sapu', 'gc-cari', 'gc-cari', 'gc-tukar', 'gc-bangkit', 'gc-bangkit', 'gc-tebak'] }
  }
  // PRD-100 M3b (v66.29): the trap gyms ghost and bug play Jaga, so the computer uses the Kartu Jaga too (M3 still in band)
  var GYM_STYLE = { psychic: 'kendali', ghost: 'jaga', poison: 'kendali', dark: 'kendali', bug: 'jaga',
    rock: 'bertahan', steel: 'bertahan', ground: 'bertahan', fairy: 'bertahan', water: 'bertahan', ice: 'bertahan',
    dragon: 'evolusi', fire: 'evolusi', fighting: 'evolusi', electric: 'evolusi', flying: 'evolusi' }
  function kindOf (id) { for (var i = 0; i < SUPPORT.length; i++) if (SUPPORT[i].id === id) return SUPPORT[i].kind || null; return null }
  // a tactic deck is valid when it has DECK_N known cards, at most DECK_COPY of each, within DECK_PTS points
  function deckCheck (ids) {
    if (!Array.isArray(ids)) return 'notAList'
    if (ids.length !== DECK_N) return 'count'
    var n = {}, pts = 0, k = {}
    for (var i = 0; i < ids.length; i++) {
      if (!PTS[ids[i]]) return 'unknown'
      n[ids[i]] = (n[ids[i]] || 0) + 1
      if (n[ids[i]] > DECK_COPY) return 'copies'
      pts += PTS[ids[i]]
      var kd = kindOf(ids[i]); if (kd && KIND_MAX[kd]) { k[kd] = (k[kd] || 0) + 1; if (k[kd] > KIND_MAX[kd]) return KIND_CODE[kd] }
    }
    return pts > DECK_PTS ? 'points' : null
  }
  function deckPts (ids) { return (ids || []).reduce(function (a, id) { return a + (PTS[id] || 0) }, 0) }
  var TEAM_SIZE = 6                       // both sides field exactly 6 jagoan (short teams repeat)
  var MON_HP = 14                         // every jagoan: same HP ... (owner 2026-12-13: 8 = one strong hit, no time to evolve)
  var ATTACKS = [{ cost: 1, dmg: 3 }, { cost: 2, dmg: 8 }]   // ... and the same two attacks; best hit 8 + 2 speed = 10 < 14, so no jagoan falls to one hit

  // signature cards: one per gym type. ops run by gc-engine.js (applySig). self = the gym leader, opp = the child.
  var SIGNATURE = {
    water:    { name: 'Ombak Besar',    text: 'Bintang Tenaga lawan -1',                ops: [['oppStar', -1]] },
    fire:     { name: 'Kobaran',        text: 'Jurus berikutnya +3',                    ops: [['boost', 3]] },
    grass:    { name: 'Akar Kuat',      text: 'Pulihkan 4 HP',                          ops: [['heal', 4]] },
    electric: { name: 'Sengatan',       text: 'Jagoan lawan pusing 1 giliran',          ops: [['stun', 1]] },
    rock:     { name: 'Benteng Batu',   text: 'Perisai 3',                              ops: [['shield', 3]] },
    ground:   { name: 'Gempa',          text: 'Lawan membuang 1 kartu bantuan',         ops: [['discard', 1]] },
    psychic:  { name: 'Pikiran Kacau',  text: 'Jurus lawan berikutnya -2',              ops: [['down', 2]] },
    ghost:    { name: 'Bayangan',       text: 'Jurus lawan berikutnya -3',              ops: [['down', 3]] },
    ice:      { name: 'Beku',           text: 'Lawan lewat 1 giliran',                  ops: [['skip', 1]] },
    dragon:   { name: 'Raungan Naga',   text: 'Jurus berikutnya +2 dan perisai 1',      ops: [['boost', 2], ['shield', 1]] },
    poison:   { name: 'Kabut Racun',    text: 'Jagoan lawan -1 HP di awal 3 gilirannya', ops: [['poison', 3]] },
    bug:      { name: 'Jaring',         text: 'Lawan tak bisa ganti jagoan 2 giliran',   ops: [['noSwap', 2]] },
    flying:   { name: 'Angin Kencang',  text: 'Bintang lawan -1, jurus berikutnya +1',  ops: [['oppStar', -1], ['boost', 1]] },
    fighting: { name: 'Kuda-Kuda',      text: 'Perisai 2, jurus berikutnya +1',         ops: [['shield', 2], ['boost', 1]] },
    steel:    { name: 'Lapisan Baja',   text: 'Jurus lawan -2, perisai 1',              ops: [['down', 2], ['shield', 1]] },
    fairy:    { name: 'Kilau Peri',     text: 'Pulihkan 3 HP dan hapus status buruk',   ops: [['heal', 3], ['cleanse', 1]] },
    dark:     { name: 'Curi Kartu',     text: 'Lawan membuang 1 kartu bantuan, jurus +1', ops: [['discard', 1], ['boost', 1]] },
    normal:   { name: 'Teriakan',       text: 'Bintang +1, jurus berikutnya +1',        ops: [['star', 1], ['boost', 1]] }
  }

  // gym field per main type: plus / minus per attacking type, plus one extra rule (PRD-81 5.6)
  var FIELD_GROUP = {
    water: 'wet', ice: 'wet', fire: 'hot', grass: 'green', bug: 'green', electric: 'volt',
    rock: 'hard', ground: 'hard', steel: 'hard', fighting: 'hard', psychic: 'mind', ghost: 'mind', fairy: 'mind', dark: 'mind'
  }
  var FIELD = {
    wet:   { plus: ['water', 'ice'], minus: ['fire'], rule: 'Air dan Es +1, Api -1' },
    hot:   { plus: ['fire'], minus: ['grass', 'ice'], rule: 'Api +1, Rumput dan Es -1' },
    green: { plus: ['grass', 'bug'], minus: [], heal: 1, rule: 'Rumput dan Serangga +1, Ramuan +1' },
    volt:  { plus: ['electric'], minus: [], starOnRight: 1, rule: 'Listrik +1, jawaban benar Bintang +1' },
    hard:  { plus: ['rock', 'ground', 'steel', 'fighting'], minus: [], shield: 1, rule: 'Batu, Tanah, Baja, Petarung +1, Perisai +1' },
    mind:  { plus: ['psychic', 'ghost', 'fairy', 'dark'], minus: [], quiz: 1, rule: 'Psikis, Hantu, Peri, Gelap +1, Tebak Tipe +4' },
    plain: { plus: [], minus: [], rule: '' }
  }
  var WEATHER = {
    sun:  { name: 'Cerah', plus: ['fire'], minus: ['water'], rule: 'Api +1, Air -1' },
    rain: { name: 'Hujan', plus: ['water'], minus: ['fire'], rule: 'Air +1, Api -1' },
    sand: { name: 'Badai Pasir', plus: ['rock', 'ground', 'steel'], minus: [], chip: 1, rule: 'Batu, Tanah, Baja +1; yang lain -1 HP tiap giliran' }
  }
  function field (gymType) {
    var g = FIELD_GROUP[gymType]
    if (g) return { key: g, def: FIELD[g] }
    var f = { plus: [gymType], minus: [], rule: (TYPE_ID[gymType] || gymType) + ' +1' }
    return { key: 'own-' + gymType, def: f }
  }

  function clampInt (v, lo, hi) { v = Math.round(Number(v) || 0); return Math.max(lo, Math.min(hi, v)) }
  function moveName (m) {
    var n = m && (m.name || m)
    if (!n) return null
    try { if (typeof W.moveID === 'function') { var t = W.moveID(n); if (t) return t } } catch (e) {}
    return n
  }
  // one jagoan card from a team entry. tier 1-3.
  function mon (p, tier, side) {
    var type = String(p.type || 'normal').toLowerCase()
    if (!TYPE_ID[type]) type = 'normal'
    tier = clampInt(tier, 1, 3)
    var moves = (p.moves || []).filter(function (m) { return m && m.name })
    var own = moves.filter(function (m) { return String(m.type).toLowerCase() === type })[0] || moves[0]
    var other = moves.filter(function (m) { return m !== own })[0]
    var names = MOVE_BY_TYPE[type], en = MOVE_EN[type]
    var a1 = (own && moveName(own)) || names[0], e1 = own ? String(own.name) : en[0]
    var a2 = (other && moveName(other)) || names[1], e2 = other ? String(other.name) : en[1]
    if (a2 === a1) { a2 = names[1]; e2 = en[1] }
    return {
      id: 'm:' + side + ':' + p.slug, cat: 'mon', name: p.name, slug: p.slug, type: type, tier: tier,
      hp: MON_HP,                         // tier is the card's look only; it never changes a number
      attacks: [
        { name: a1, en: e1, cost: ATTACKS[0].cost, dmg: ATTACKS[0].dmg },   // name: Indonesian (banners, log); en: card title
        { name: a2, en: e2, cost: ATTACKS[1].cost, dmg: ATTACKS[1].dmg }
      ]
    }
  }
  // a deck: exactly TEAM_SIZE jagoan (a short team repeats its members) + the support mix.
  // returns { defs: {id: def}, ids: [id...] } with the jagoan first, then the supports in MIX order.
  function deck (team, tier, side, tactic) {
    var defs = {}, ids = [], seen = {}, uniq = []
    ;(team || []).forEach(function (p) { if (p && p.slug && !seen[p.slug]) { seen[p.slug] = 1; uniq.push(p) } })
    if (!uniq.length) uniq = [{ slug: 'pikachu', name: 'Pikachu', type: 'electric' }]
    for (var k = 0; k < TEAM_SIZE; k++) {
      var p = uniq[k % uniq.length], d = mon(p, tier, side)
      if (k >= uniq.length) d.id += ':' + k
      defs[d.id] = d; ids.push(d.id)
    }
    if (tactic && !deckCheck(tactic)) tactic.forEach(function (id) { ids.push(id) })
    else Object.keys(MIX).forEach(function (id) { for (var i = 0; i < MIX[id]; i++) ids.push(id) })
    return { defs: defs, ids: ids }
  }
  // the gym's main type: the most frequent type in its team (ties: first seen)
  function mainType (team) {
    var n = {}, best = 'normal', bn = 0
    ;(team || []).forEach(function (p) { var t = String(p.type || 'normal').toLowerCase(); n[t] = (n[t] || 0) + 1; if (n[t] > bn) { bn = n[t]; best = t } })
    return TYPE_ID[best] ? best : 'normal'
  }

  var BY = {}
  SUPPORT.forEach(function (c) { c.cat = 'sup'; BY[c.id] = c })
  Object.keys(SIGNATURE).forEach(function (t) { var s = SIGNATURE[t]; s.id = 'sig:' + t; s.type = t; s.cat = 'sig'; BY[s.id] = s })

  W.GCCards = { MOVE_EN: MOVE_EN, MOVE_BY_TYPE: MOVE_BY_TYPE, TEAM_SIZE: TEAM_SIZE, MON_HP: MON_HP, ATTACKS: ATTACKS, TYPES: TYPES, TYPE_ID: TYPE_ID, TYPE_COLOR: TYPE_COLOR, SUPPORT: SUPPORT, MIX: MIX, SIGNATURE: SIGNATURE,
    PTS: PTS, KIND_MAX: KIND_MAX, kindOf: kindOf, DECK_N: DECK_N, DECK_PTS: DECK_PTS, DECK_COPY: DECK_COPY, PRESET: PRESET, GYM_STYLE: GYM_STYLE, deckCheck: deckCheck, deckPts: deckPts,
    FIELD: FIELD, WEATHER: WEATHER, field: field, mon: mon, deck: deck, mainType: mainType,
    get: function (id) { return BY[id] || null } }
  if (typeof module !== 'undefined' && module.exports) module.exports = W.GCCards
})()
