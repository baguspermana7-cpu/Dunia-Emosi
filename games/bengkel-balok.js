;(function () {
  'use strict'

  const $ = id => document.getElementById(id)
  const core = globalThis.BengkelCore
  const canvas = $('world')
  const ctx = canvas.getContext('2d')
  const catalogue = $('catalog-dialog')
  const saveDialog = $('save-dialog')
  const faceDialog = $('face-dialog')
  const SAVE_KEY = 'bengkel-balok-v1'
  // v66.23 (owner 2026-12-20: "7 slot, kalau penuh harus tindih existing"): seven places. Places 1-3 stay in the old key
  // with its old shape (3 entries), places 4-7 live in EXTRA_KEY: a page cached before v66.23 still reads and writes
  // only its three places, so it can never wipe the other four (it would, if it found 7 entries it does not accept).
  const SLOT_COUNT = 7, OLD_COUNT = 3, EXTRA_KEY = 'bengkel-balok-extra'
  const ZOOM_MIN = 12, ZOOM_MAX = 72
  const POP_MS = 160, FADE_MS = 140, GLIDE_MS = 180, BLINK_EVERY = 4200, BLINK_MS = 160, SETTLE_MS = 110, FALL_MS = 420, SQUASH_MS = 120, FX_MS = 260, TWEEN_MS = 140, CHIP_MS = 1100
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const born = new WeakMap()   // stamp -> time it was placed (for the pop)
  const drawAssets = new Map()
  const camera = { x: 0, y: 0, zoom: 20 }
  const pointers = new Map()
  const toolNames = { erase: 'Penghapus', dropper: 'Penetes', pan: 'Penggeser bidang', move: 'Pemindah balok', tower: 'Pemindah menara', split: 'Pembelah tokoh', number: 'Angka', accessory: 'Aksesori' }
  const TOOL_BUTTON = { stamp: 'stamp', erase: 'erase', dropper: 'dropper', pan: 'pan', face: 'wajah', move: 'pindah', tower: 'menara', split: 'belah', number: 'angka', accessory: 'aksesori' }
  let state = core.create(), entries = [], active = 0, rotation = 0
  let tool = 'stamp', hue = 12, brightness = 0, grid = true, night = false
  let pointer = null, hovering = false, gesture = null, clearTimer, noticeTimer, audio
  let slot = 0, slots = Array(SLOT_COUNT).fill(null), groups = []
  let width = 0, height = 0, fitted = false
  let gone = [], glide = null, animUntil = 0, raf = 0, blinkKey = ''
  // PRD-62 section 11: pattern for the next block; living characters (a block group that carries a face)
  const PATTERNS = ['polos', 'garis', 'bintik', 'pelangi', 'kilau']
  let pattern = 0, living = [], alive = new Set(), hops = new WeakMap(), gaze = null, liveRaf = 0
  const posed = new Map(), performs = new Map(), performView = new Map()   // PRD-97 phase 4: held accessories at play, this frame
  let clockPin = null   // test seam: a fixed animation clock (ms)
  // PRD-82: face tool state. selectedFace is a stamp object (stamps are replaced, never edited, so it is re-found after every edit)
  let selectedFace = null, pendingFace = null, mixParts = { eye: 'round', mouth: 'smile', brow: 'raised', topper: 'none', cheek: 'blush' }
  let fx = [], settle = null, fall = null, lastFall = null, towerChip = null, tween = null, handleKey = ''

  const icons = {
    home: 'M3 11l9-7 9 7M6 10v10h12V10m-8 10v-6h4v6',
    sound: 'M4 9h4l5-4v14l-5-4H4zM16 8q5 4 0 8m3-10q7 6 0 12',
    silent: 'M4 9h4l5-4v14l-5-4H4zM16 9l5 6m0-6-5 6',
    stamp: 'M5 14h14v6H5zm3 0 2-4V5h4v5l2 4',
    erase: 'M4 14l9-10 7 7-8 9H9zM8 10l8 7m-4 3h9',
    dropper: 'M5 19l1-5 8-8m-2-2 8 8m-4-6 2-2 3 3-2 2M5 19l5-1 8-8',
    pan: 'M7 13V7q2-3 4 0v5-7q2-3 4 0v7-5q2-3 4 0v9l-4 5H9l-5-7q0-4 3-1z',
    rotate: 'M18 8a7 7 0 1 0 1 7M18 3v5h-5',
    undo: 'M9 5l-5 5 5 5m-5-5h10q6 0 6 7',
    search: 'M20 20l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    prev: 'M6 5v14m12-13-7 6 7 6z',
    next: 'M18 5v14M6 6l7 6-7 6z',
    left: 'M19 12H5m6-6-6 6 6 6',
    right: 'M5 12h14m-6-6 6 6-6 6',
    up: 'M12 19V5m-6 6 6-6 6 6',
    down: 'M12 5v14m-6-6 6 6 6-6',
    centre: 'M12 2v5m0 10v5M2 12h5m10 0h5m-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0z',
    grid: 'M8 3v18m8-18v18M3 8h18M3 16h18',
    night: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z',
    save: 'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6',
    close: 'M6 6l12 12M18 6 6 18',
    move: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
    tower: 'M5 20h14M7 20v-5h10v5M9 15v-5h6v5M11 10V6h2v4M12 2v2',
    face: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8.5 10v.01M15.5 10v.01M8 15q4 3 8 0',
    flip: 'M12 3v18M8 7l-4 5 4 5M16 7l4 5-4 5',
    gravity: 'M12 3v12m-5-5 5 5 5-5M4 21h16',
    split: 'M12 3v4m0 3v4m0 3v4M4 7h5v10H4zM15 7h5v10h-5z',
    number: 'M4 6h16v12H4zM9 9.5l2-1.5v8M14 9h3l-2.5 3.5Q17 12.5 17 14.5t-3 1.5',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
    music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    // v66.17 PRD-97 accessories: the library (three shapes) and the handle's turn, copy and layer buttons
    accessory: 'M7.5 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M17 3l4 7h-8zM4 14h7v7H4zM17.5 13.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z',
    rotl: 'M4 4v6h6M5 10a8 8 0 1 1 2 6',
    rotr: 'M20 4v6h-6M19 10a8 8 0 1 0-2 6',
    dup: 'M8 8h12v12H8zM4 16V4h12',
    front: 'M9 9h11v11H9zM4 4h11v3M4 4v11h3',
    forward: 'M12 20V7M6 12l6-6 6 6M5 3h14',
    backward: 'M12 4v13M6 12l6 6 6-6M5 21h14',
    back: 'M4 4h11v11H4zM9 17v3h11V9h-3'
  }

  function icon(element, key) {
    if (element.children.length && !element.querySelector('svg')) return element.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="' + icons[key] + '"/></svg>')   // a labelled menu button keeps its words
    element.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="' + icons[key] + '"/></svg>'
  }

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
  // hue 101 = neutral (PRD-88 17.6, owner 2026-12-14: white and black pots): no saturation, a wider lightness range
  const NEUTRAL = 101
  // PRD-62 section 12: saturated, toy-bright. PRD-88 8.9: greens (75-165 degrees) at 58 % saturation, never neon.
  // Hue 66-83 (violet) is no longer reachable from the slider or the base pots; the owner's own "Ungu terang" pot
  // (17.6) and blocks saved before stay as they were, so this function does not bend them.
  const color = (h, b) => {
    if (h === NEUTRAL) return 'hsl(30 6% ' + clamp(50 + b, 6, 97) + '%)'
    const deg = Math.round(h * 3.59)
    return 'hsl(' + deg + ' ' + (deg >= 75 && deg <= 165 ? 58 : 92) + '% ' + clamp(54 + b * .7, 18, 92) + '%)'
  }
  // the Warna slider skips the violet band: slider value v -> hue (66 -> 84, 82 -> 100), and back
  const sliderHue = v => v < 66 ? v : v + 18
  const hueSlider = h => h < 66 ? h : h >= 84 ? h - 18 : 66
  const cellAt = (p, view = camera) => ({
    x: Math.floor((p.x - view.x) / view.zoom),
    y: Math.floor((p.y - view.y) / view.zoom)
  })
  const cursor = () => cellAt(pointer || { x: width / 2, y: height / 2 })
  const chosen = () => entries[active]

  function shape(entry) {
    let cells = entry.cells
    for (let i = 0; i < rotation; i++) {
      const bottom = Math.max(...cells.map(cell => cell[1]))
      cells = cells.map(([x, y]) => [bottom - y, x])
    }
    return { ...entry, cells }
  }

  // PRD-62 section 10: twelve original faces drawn in a 1x1 box. Each row: eyes, where they look, brows, mouth, cheeks.
  const FACES = [
    { eye: 'round', mouth: 'grin', cheeks: true },                                  // riang
    { eye: 'lid', mouth: 'smile' },                                                 // teduh
    { eye: 'round', look: [.25, -.3], brow: [-.5, .1], mouth: 'o-small' },          // penasaran
    { eye: 'wide', brow: [-.25, -.25], mouth: 'o' },                                // kaget
    { eye: 'round', look: [.35, 0], glasses: true, mouth: 'flat' },                 // jeli
    { eye: 'round', look: [-.1, .4], mouth: 'wavy', cheeks: true, blush: .75 },     // malu
    { eye: 'lid', low: true, mouth: 'yawn' },                                       // kantuk
    { eye: 'arc', brow: [.1, .1], mouth: 'smirk' },                                 // bangga
    { eye: 'squeeze', mouth: 'laugh', cheeks: true },                               // geli
    { eye: 'wink', mouth: 'smile', tilt: .12 },                                     // santai
    { eye: 'uneven', brow: [-.35, .35], mouth: 'wavy' },                            // bingung
    { eye: 'round', brow: [.4, .4], mouth: 'firm' }                                 // sigap
  ]
  const INK = '#2b1d14', WHITE = '#fffaf0'

  // ---- PRD-82: original faces made of combinable parts, and the way they come alive ---------------------------------
  // Every part is a vector path in a 0..1 box, drawn with the game's one engine (Canvas 2D), in the app palette.
  const PART_NAMES = {
    eye: { round: 'Bulat', oval: 'Oval', sleepy: 'Ngantuk', wink: 'Kedip', star: 'Bintang', glasses: 'Kacamata' },
    mouth: { smile: 'Senyum', grin: 'Cengar', o: 'O', tongue: 'Lidah', cat: 'Kucing', flat: 'Datar' },
    brow: { none: 'Tanpa alis', straight: 'Lurus', raised: 'Terangkat', tilted: 'Miring', furrowed: 'Berkerut' },
    topper: { none: 'Tanpa hiasan', hat: 'Topi', cap: 'Cap', crown: 'Mahkota', flower: 'Bunga', propeller: 'Baling-baling', headband: 'Ikat kepala' },
    cheek: { blush: 'Merona', none: 'Tanpa pipi', freckles: 'Bintik', nose: 'Hidung bulat', plaster: 'Plester' }
  }
  // PRD-88 17.2: the new parts' names
  Object.assign(PART_NAMES.eye, { heart: 'Hati', sparkle: 'Berbinar', dot: 'Titik', bold: 'Tegas', shades: 'Kacamata hitam', bigsmall: 'Besar kecil' })
  Object.assign(PART_NAMES.mouth, { bunny: 'Gigi kelinci', laugh: 'Tertawa', frown: 'Cemberut', mustache: 'Kumis', whistle: 'Siul' })
  Object.assign(PART_NAMES.brow, { thick: 'Tebal', wavy: 'Bergelombang' })
  Object.assign(PART_NAMES.topper, { spiky: 'Rambut jabrik', beanie: 'Kupluk', hardhat: 'Helm proyek', antenna: 'Antena', tophat: 'Topi tinggi', bowler: 'Topi bundar', beret: 'Baret', ranger: 'Topi rimba' })
  Object.assign(PART_NAMES.cheek, { clown: 'Hidung badut' })
  // PRD-88 18.8 (owner 2026-12-14 "20-30 variasi wajah yang benar-benar berbeda")
  Object.assign(PART_NAMES.eye, { spiral: 'Pusing', goggles: 'Kacamata selam', eyepatch: 'Penutup mata', mask: 'Topeng', three: 'Tiga mata', cross: 'Mata silang' })
  Object.assign(PART_NAMES.mouth, { fangs: 'Taring', zigzag: 'Gugup', grill: 'Robot', beard: 'Berjenggot', smirk: 'Senyum miring', gap: 'Ompong' })
  Object.assign(PART_NAMES.topper, { catears: 'Telinga kucing', bearears: 'Telinga beruang', bunnyears: 'Telinga kelinci', horns: 'Tanduk', halo: 'Lingkaran cahaya', chef: 'Topi koki', cowboy: 'Topi koboi', pirate: 'Topi bajak laut', wizard: 'Topi penyihir', viking: 'Helm viking', party: 'Topi pesta', sprout: 'Tunas', headphones: 'Headphone', grad: 'Topi wisuda' })
  Object.assign(PART_NAMES.cheek, { whiskers: 'Kumis kucing', sweat: 'Keringat', tears: 'Air mata', stars: 'Pipi bintang' })
  const FACE_PRESETS = [
    ['round', 'grin', 'raised', 'none', 'Riang'], ['sleepy', 'smile', 'none', 'none', 'Teduh'],
    ['round', 'o', 'raised', 'none', 'Penasaran'], ['round', 'o', 'furrowed', 'none', 'Kaget'],
    ['glasses', 'flat', 'tilted', 'none', 'Jeli'], ['round', 'tongue', 'none', 'none', 'Malu'],
    ['sleepy', 'o', 'none', 'none', 'Kantuk'], ['round', 'smile', 'straight', 'crown', 'Bangga'],
    ['wink', 'grin', 'raised', 'none', 'Geli'], ['wink', 'smile', 'none', 'none', 'Santai'],
    ['round', 'flat', 'furrowed', 'none', 'Bingung'], ['round', 'flat', 'straight', 'cap', 'Sigap'],
    ['star', 'grin', 'raised', 'propeller', 'Ceria'], ['round', 'cat', 'none', 'headband', 'Kucing'],
    ['oval', 'smile', 'raised', 'flower', 'Manis'], ['round', 'tongue', 'raised', 'hat', 'Jenaka'],
    ['sleepy', 'flat', 'none', 'none', 'Bosan'], ['star', 'o', 'raised', 'none', 'Takjub'],
    ['round', 'grin', 'none', 'crown', 'Raja'], ['oval', 'cat', 'tilted', 'none', 'Cerdik'],
    ['wink', 'tongue', 'none', 'cap', 'Usil'], ['glasses', 'smile', 'none', 'headband', 'Pintar'],
    ['round', 'flat', 'raised', 'hat', 'Rapi'], ['star', 'cat', 'tilted', 'flower', 'Unik'],
    // PRD-88 17.2: twelve characters made with the new parts
    ['round', 'smile', 'thick', 'hardhat', 'Tukang', 'none'], ['dot', 'flat', 'none', 'antenna', 'Robot', 'none'],
    ['sleepy', 'mustache', 'thick', 'none', 'Kakek', 'nose'], ['bold', 'grin', 'furrowed', 'headband', 'Jagoan', 'plaster'],
    ['round', 'bunny', 'raised', 'none', 'Kelinci', 'blush'], ['heart', 'smile', 'none', 'flower', 'Penyayang', 'blush'],
    ['round', 'frown', 'tilted', 'none', 'Sedih', 'none'], ['wink', 'laugh', 'raised', 'none', 'Tertawa', 'blush'],
    ['oval', 'whistle', 'straight', 'beanie', 'Bersiul', 'freckles'], ['sparkle', 'o', 'raised', 'none', 'Berbinar', 'blush'],
    ['bold', 'smile', 'straight', 'spiky', 'Petualang', 'freckles'], ['dot', 'cat', 'none', 'beanie', 'Lucu', 'nose'],
    // PRD-88 18.7: general parts drawn in our own vectors
    ['shades', 'grin', 'none', 'bowler', 'Keren', 'none'], ['round', 'smile', 'wavy', 'tophat', 'Pesulap', 'blush'],
    ['bigsmall', 'o', 'raised', 'none', 'Heran', 'none'], ['oval', 'grin', 'straight', 'beret', 'Pelukis', 'blush'],
    ['round', 'laugh', 'wavy', 'none', 'Badut', 'clown'], ['sleepy', 'smile', 'thick', 'ranger', 'Penjelajah', 'freckles'],
    // PRD-88 18.8: thirty characters that share almost nothing
    ['cross', 'zigzag', 'none', 'none', 'Pusing Kepala', 'sweat'], ['spiral', 'o', 'raised', 'propeller', 'Linglung', 'stars'],
    ['goggles', 'grin', 'none', 'none', 'Penyelam', 'freckles'], ['eyepatch', 'smirk', 'furrowed', 'pirate', 'Kapten', 'none'],
    ['mask', 'smirk', 'none', 'none', 'Si Topeng', 'none'], ['three', 'fangs', 'none', 'horns', 'Monster Ramah', 'none'],
    ['dot', 'grill', 'none', 'antenna', 'Robo Kotak', 'none'], ['sleepy', 'beard', 'thick', 'viking', 'Viking', 'blush'],
    ['round', 'cat', 'none', 'catears', 'Meong', 'whiskers'], ['oval', 'smile', 'raised', 'bearears', 'Beruang', 'nose'],
    ['sparkle', 'bunny', 'none', 'bunnyears', 'Kelinci Lompat', 'blush'], ['round', 'gap', 'raised', 'party', 'Ulang Tahun', 'stars'],
    ['heart', 'grin', 'none', 'halo', 'Malaikat Kecil', 'blush'], ['bold', 'fangs', 'furrowed', 'horns', 'Naga Kecil', 'none'],
    ['oval', 'whistle', 'straight', 'chef', 'Koki', 'blush'], ['wink', 'smirk', 'tilted', 'cowboy', 'Koboi', 'freckles'],
    ['star', 'o', 'raised', 'wizard', 'Penyihir', 'stars'], ['round', 'grin', 'straight', 'grad', 'Wisudawan', 'none'],
    ['sleepy', 'smile', 'none', 'headphones', 'Penyuka Lagu', 'none'], ['round', 'o', 'raised', 'sprout', 'Tunas Kecil', 'blush'],
    ['round', 'frown', 'tilted', 'none', 'Cengeng', 'tears'], ['bigsmall', 'zigzag', 'wavy', 'none', 'Gugup', 'sweat'],
    ['shades', 'beard', 'thick', 'cowboy', 'Jagoan Gurun', 'none'], ['goggles', 'laugh', 'none', 'hardhat', 'Insinyur', 'plaster'],
    ['three', 'o', 'raised', 'antenna', 'Alien', 'stars'], ['cross', 'tongue', 'none', 'party', 'Kelelahan', 'none'],
    ['eyepatch', 'gap', 'thick', 'none', 'Bajak Laut', 'freckles'], ['mask', 'grin', 'raised', 'catears', 'Kucing Malam', 'whiskers'],
    ['spiral', 'laugh', 'wavy', 'headphones', 'Penari', 'sweat'], ['dot', 'beard', 'none', 'wizard', 'Kakek Bijak', 'nose']
  ].map(([eye, mouth, brow, topper, name, cheek]) => ({ parts: cheek ? { eye, mouth, brow, topper, cheek } : { eye, mouth, brow, topper }, name }))
  const CALM = { blink: 1, pupil: 0, brow: 0, open: 0, mood: 'calm', spin: 0 }
  const TAU = Math.PI * 2
  // PRD-88 88a: the canvas cannot read var(); paint() copies the tokens (games/data/dunia-material.css) once at start
  // and when Malam is toggled, never per frame
  let GOLD = '#f59e0b', SKY = '#2f86d6', GREEN = '#22c55e', ROSE = '#ff7d94'
  const MOUTH = '#7a1730'
  const PAINT = { paper: '#fbf1dc', line: '#e7d8b8', groundLine: '#8a5a33', groundFill: 'rgba(138, 90, 51, .16)', medalRim: '#6e4b0a', dust: '#a8743f' }
  function paint() {
    const cs = getComputedStyle(document.documentElement), v = name => cs.getPropertyValue(name).trim()
    if (!v('--bb-paper')) return PAINT   // the token sheet did not load: keep the built-in values
    PAINT.paper = v('--bb-paper'); PAINT.line = v('--bb-paper-line'); PAINT.groundLine = v('--bb-ground-line'); PAINT.groundFill = v('--bb-ground-fill')
    PAINT.medalRim = v('--gc-gold-4') || PAINT.medalRim   // PRD-88 8.8: the falling medal's rim is dark gold, not ink
    PAINT.dust = v('--bb-wood-hi') || PAINT.dust
    GOLD = v('--bb-fx-gold'); ROSE = v('--bb-fx-rose'); GREEN = v('--bb-fx-green'); SKY = v('--bb-fx-sky')
    return PAINT
  }
  const HEART = '#e0405a', HAIR = '#6b4423', SKIN_LID = '#e3cfa8'   // PRD-88 17.2
  const HAT = '#2e2925', BERET = '#c0392b', RANGER = '#3e6b34'   // PRD-88 18.7
  const MASK = '#3b3f52', CREAM = '#fff4dc', IVORY = '#f3e2b8', IRON = '#8a8f8c', TEAR = '#5fb4e8'   // PRD-88 18.8

  function drawEye(g, style, side, x, y, a, look) {
    if (style === 'shades') {   // PRD-88 18.7: dark rounded lenses with a bridge; they hide the blink
      g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = .04
      g.beginPath(); g.roundRect(x - .15, y - .1, .3, .2, .07); g.fill()
      g.fillStyle = 'rgba(255, 236, 190, .55)'; g.beginPath(); g.ellipse(x - .06, y - .045, .05, .022, -.4, 0, TAU); g.fill()
      if (side < 0) { g.beginPath(); g.moveTo(x + .15, y - .03); g.quadraticCurveTo(.5, y - .08, x + .25, y - .03); g.stroke() }
      return
    }
    if (style === 'eyepatch' && side > 0) {   // PRD-88 18.8: a patch on the right eye, its strap across the forehead
      g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = .035
      g.beginPath(); g.moveTo(.06, .14); g.lineTo(.94, .3); g.stroke()
      g.beginPath(); g.ellipse(x, y + .01, .15, .13, 0, 0, TAU); g.fill(); return
    }
    if (style === 'mask' && side < 0) {   // a soft band across both eyes, drawn under them
      g.fillStyle = MASK; g.beginPath(); g.roundRect(.04, y - .19, .92, .38, .16); g.fill()
    }
    if (style === 'cross') {   // two short crossed strokes, worn out but funny
      g.strokeStyle = INK; g.lineWidth = .055; g.beginPath()
      g.moveTo(x - .08, y - .08); g.lineTo(x + .08, y + .08); g.moveTo(x + .08, y - .08); g.lineTo(x - .08, y + .08); g.stroke(); return
    }
    if (style === 'spiral') {   // a dizzy spiral in a white eye
      g.fillStyle = WHITE; g.strokeStyle = INK; g.lineWidth = .04
      g.beginPath(); g.arc(x, y, .14, 0, TAU); g.fill(); g.stroke()
      g.lineWidth = .028; g.beginPath(); for (let t = 0; t < 12; t += .25) g.lineTo(x + Math.cos(t + side) * t * .0105, y + Math.sin(t + side) * t * .0105); g.stroke(); return
    }
    if (style === 'three' && side > 0) {   // a third, smaller eye above the middle
      g.fillStyle = WHITE; g.strokeStyle = INK; g.lineWidth = .04
      g.beginPath(); g.arc(.5, .17, .085, 0, TAU); g.fill(); g.stroke()
      g.fillStyle = INK; g.beginPath(); g.arc(.5 + look[0] * .03, .17 + look[1] * .02, .04, 0, TAU); g.fill()
    }
    const r = .155 * (style === 'bigsmall' ? (side < 0 ? 1.28 : .74) : style === 'three' ? .85 : 1)
    g.strokeStyle = INK; g.lineWidth = .05
    if (a.mood === 'happy' || (style === 'wink' && side > 0)) {   // a closed, smiling arc
      g.beginPath(); g.arc(x, y + .07, .12, Math.PI * 1.1, Math.PI * 1.9); g.stroke()
      return
    }
    const sleepy = style === 'sleepy' || a.mood === 'sleepy', wide = a.mood === 'surprised'
    const rx = style === 'oval' ? r * .82 : r, ry = style === 'oval' ? r * 1.4 : r * (wide ? 1.3 : 1.12)
    g.save()
    g.translate(x, y); g.scale(1, a.blink); g.translate(-x, -y)   // a blink is scaleY about the eye's centre
    if (style === 'heart') {   // PRD-88 17.2: a heart for an eye
      const h = r * 1.15
      g.fillStyle = HEART
      g.beginPath(); g.moveTo(x, y + h * .9)
      g.bezierCurveTo(x - h * 1.5, y - h * .1, x - h * .6, y - h * 1.1, x, y - h * .35)
      g.bezierCurveTo(x + h * .6, y - h * 1.1, x + h * 1.5, y - h * .1, x, y + h * .9)
      g.closePath(); g.fill(); g.stroke(); g.restore(); return
    }
    if (style === 'dot') {   // a small black dot, no white
      g.fillStyle = INK; g.beginPath(); g.arc(x + look[0] * .03, y + look[1] * .03, r * .48, 0, TAU); g.fill(); g.restore(); return
    }
    g.fillStyle = WHITE
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); g.stroke()
    const pr = Math.min(rx, ry) * (wide ? .46 : .68), px = x + look[0] * (rx - pr), py = y + look[1] * (ry - pr) + (sleepy ? ry * .2 : 0)
    g.fillStyle = INK
    g.beginPath()
    if (style === 'star') for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? pr * .5 : pr * 1.08; g.lineTo(px + Math.cos(t) * d, py + Math.sin(t) * d) }
    else g.arc(px, py, pr, 0, TAU)
    g.closePath(); g.fill()
    g.fillStyle = WHITE
    g.beginPath(); g.arc(px - pr * .36, py - pr * .38, pr * (style === 'sparkle' ? .42 : .3), 0, TAU); g.fill()
    if (style === 'sparkle') { g.beginPath(); g.arc(px + pr * .38, py + pr * .34, pr * .18, 0, TAU); g.fill() }
    if (style === 'bold') {   // a firm lid across the top of the eye
      g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); g.fillStyle = SKIN_LID; g.beginPath(); g.moveTo(x - rx * 1.1, y - ry * (side < 0 ? .75 : .35)); g.lineTo(x + rx * 1.1, y - ry * (side < 0 ? .35 : .75)); g.lineTo(x + rx * 1.1, y - ry * 1.3); g.lineTo(x - rx * 1.1, y - ry * 1.3); g.closePath(); g.fill(); g.restore()
      g.lineWidth = .05; g.beginPath(); g.moveTo(x - rx * 1.05, y - ry * (side < 0 ? .72 : .38)); g.lineTo(x + rx * 1.05, y - ry * (side < 0 ? .38 : .72)); g.stroke()
    }
    if (sleepy) {   // a heavy upper lid
      g.save()
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip()
      g.fillStyle = '#e3cfa8'; g.fillRect(x - rx, y - ry * 1.2, rx * 2, ry * 1.2 + ry * .12)
      g.restore()
      g.lineWidth = .04; g.beginPath(); g.moveTo(x - rx, y + ry * .12); g.lineTo(x + rx, y + ry * .12); g.stroke()
    }
    if (style === 'goggles') {   // swim goggles: a thick tinted ring, a strap to the edge
      g.fillStyle = 'rgba(47, 134, 214, .28)'; g.strokeStyle = INK; g.lineWidth = .06
      g.beginPath(); g.arc(x, y, r * 1.5, 0, TAU); g.fill(); g.stroke()
      g.lineWidth = .05; g.beginPath(); g.moveTo(x + side * r * 1.5, y); g.lineTo(side < 0 ? .02 : .98, y - .02); g.stroke()
      if (side < 0) { g.beginPath(); g.moveTo(x + r * 1.5, y); g.lineTo(.5 + .2 - r * 1.5, y); g.stroke() }
    }
    if (style === 'glasses') {
      g.lineWidth = .04
      g.beginPath(); g.arc(x, y, r * 1.45, 0, TAU); g.stroke()
      if (side < 0) { g.beginPath(); g.moveTo(x + r * 1.45, y); g.lineTo(.5, y); g.stroke() }
    }
    g.restore()
  }

  function drawBrow(g, style, side, x, y, a) {
    if (style === 'none' && a.mood !== 'surprised') return   // a surprised face lifts brows it does not wear
    if (style === 'none') style = 'raised'
    const by = y - .21 - a.brow * .06, w = .1
    g.strokeStyle = INK; g.lineWidth = style === 'thick' ? .1 : .05
    g.beginPath()
    if (style === 'wavy') { g.lineWidth = .06; g.moveTo(x - w * 1.1, by + .02); g.bezierCurveTo(x - w * .4, by - .06, x + w * .1, by + .06, x + w * 1.1, by - .01) }
    else if (style === 'thick') { g.moveTo(x - w * 1.1, by + .01); g.quadraticCurveTo(x, by - .03, x + w * 1.1, by + .01) }
    else if (style === 'straight') { g.moveTo(x - w, by); g.lineTo(x + w, by) }
    else if (style === 'raised') { g.moveTo(x - w, by + .03); g.quadraticCurveTo(x, by - .05, x + w, by + .03) }
    else if (style === 'tilted') { g.moveTo(x - w, by - side * .04); g.lineTo(x + w, by + side * .04) }
    else { g.moveTo(x - w, by + side * .04); g.lineTo(x + w, by - side * .04) }
    g.stroke()
  }

  function openMouth(g, my, rx, ry) {
    g.beginPath(); g.ellipse(.5, my + .03, rx, ry, 0, 0, TAU)
    g.fillStyle = MOUTH; g.fill(); g.stroke()
  }

  function drawMouth(g, style, a) {
    const my = .72
    g.strokeStyle = INK; g.lineWidth = .05
    if (a.mood === 'surprised') return openMouth(g, my, .085, .11)
    if (a.open > .04) return openMouth(g, my, .075 + .02 * (1 - a.open), .02 + .1 * a.open)
    const s = a.mood === 'happy' && style !== 'mustache' ? 'grin' : a.mood === 'sleepy' ? 'flat' : style
    g.beginPath()
    if (s === 'o') return openMouth(g, my, .085, .11)
    if (s === 'whistle') return openMouth(g, my - .01, .045, .05)
    if (s === 'zigzag') { g.moveTo(.3, my + .02); for (let i = 1; i <= 6; i++) g.lineTo(.3 + i * .067, my + (i % 2 ? -.04 : .03)); g.stroke(); return }
    if (s === 'smirk') { g.moveTo(.36, my + .04); g.quadraticCurveTo(.56, my + .08, .7, my - .06); g.stroke(); return }
    if (s === 'grill') {   // a robot speaker grill
      g.fillStyle = MOUTH; g.lineWidth = .04; g.beginPath(); g.roundRect(.3, my - .05, .4, .14, .04); g.fill(); g.stroke()
      g.lineWidth = .025; g.beginPath(); for (let i = 1; i < 5; i++) { g.moveTo(.3 + i * .08, my - .05); g.lineTo(.3 + i * .08, my + .09) } g.stroke(); return
    }
    if (s === 'fangs') {   // a smile with two small fangs
      g.moveTo(.28, my - .04); g.quadraticCurveTo(.5, my + .14, .72, my - .04); g.stroke()
      g.fillStyle = WHITE; g.lineWidth = .025
      for (const fx of [.4, .6]) { g.beginPath(); g.moveTo(fx - .035, my + .03); g.lineTo(fx + .035, my + .03); g.lineTo(fx, my + .11); g.closePath(); g.fill(); g.stroke() }
      return
    }
    if (s === 'beard') {   // a round brown beard under a small smile
      g.fillStyle = HAIR; g.lineWidth = .035
      g.beginPath(); g.moveTo(.16, my - .06); g.quadraticCurveTo(.5, 1.16, .84, my - .06); g.quadraticCurveTo(.5, my + .1, .16, my - .06); g.fill(); g.stroke()
      g.strokeStyle = CREAM; g.lineWidth = .04; g.beginPath(); g.moveTo(.4, my); g.quadraticCurveTo(.5, my + .06, .6, my); g.stroke(); return
    }
    if (s === 'gap') {   // a grin with one tooth missing
      g.moveTo(.27, my - .05); g.quadraticCurveTo(.5, my + .26, .73, my - .05); g.closePath(); g.fillStyle = MOUTH; g.fill()
      g.save(); g.clip(); g.fillStyle = WHITE; g.fillRect(.27, my - .06, .19, .06); g.fillRect(.54, my - .06, .19, .06); g.restore()
      g.beginPath(); g.moveTo(.27, my - .05); g.quadraticCurveTo(.5, my + .26, .73, my - .05); g.closePath(); g.stroke(); return
    }
    if (s === 'frown') { g.moveTo(.32, my + .08); g.quadraticCurveTo(.5, my - .08, .68, my + .08); g.stroke(); return }
    if (s === 'bunny') {   // a smile with two front teeth
      g.fillStyle = WHITE; g.lineWidth = .03
      g.beginPath(); g.rect(.44, my + .02, .06, .08); g.rect(.5, my + .02, .06, .08); g.fill(); g.stroke()
      g.lineWidth = .05; g.beginPath(); g.moveTo(.3, my - .04); g.quadraticCurveTo(.5, my + .08, .7, my - .04); g.stroke(); return
    }
    if (s === 'laugh') {   // a wide open D with a tongue
      g.moveTo(.24, my - .07); g.lineTo(.76, my - .07); g.quadraticCurveTo(.74, my + .26, .5, my + .26); g.quadraticCurveTo(.26, my + .26, .24, my - .07); g.closePath()
      g.fillStyle = MOUTH; g.fill()
      g.save(); g.clip(); g.fillStyle = ROSE; g.beginPath(); g.ellipse(.5, my + .22, .14, .08, 0, 0, TAU); g.fill(); g.restore()
      g.beginPath(); g.moveTo(.24, my - .07); g.lineTo(.76, my - .07); g.quadraticCurveTo(.74, my + .26, .5, my + .26); g.quadraticCurveTo(.26, my + .26, .24, my - .07); g.closePath(); g.stroke(); return
    }
    if (s === 'mustache') {   // a small smile under a brown moustache
      g.moveTo(.38, my + .04); g.quadraticCurveTo(.5, my + .12, .62, my + .04); g.stroke()
      g.fillStyle = HAIR; g.lineWidth = .03
      g.beginPath(); g.moveTo(.5, my - .06)
      g.bezierCurveTo(.42, my - .13, .26, my - .1, .22, my + .02); g.bezierCurveTo(.3, my - .01, .42, my + .02, .5, my - .02)
      g.bezierCurveTo(.58, my + .02, .7, my - .01, .78, my + .02); g.bezierCurveTo(.74, my - .1, .58, my - .13, .5, my - .06)
      g.closePath(); g.fill(); g.stroke(); return
    }
    if (s === 'grin' || s === 'tongue') {
      const deep = s === 'grin' ? .26 : .2
      g.moveTo(.27, my - .05); g.quadraticCurveTo(.5, my + deep, .73, my - .05); g.closePath()
      g.fillStyle = MOUTH; g.fill()
      g.save(); g.clip()
      if (s === 'grin') { g.fillStyle = WHITE; g.fillRect(.27, my - .06, .46, .05) }
      else { g.fillStyle = ROSE; g.beginPath(); g.ellipse(.5, my + .1, .11, .07, 0, 0, TAU); g.fill() }
      g.restore()
      g.beginPath(); g.moveTo(.27, my - .05); g.quadraticCurveTo(.5, my + deep, .73, my - .05); g.closePath(); g.stroke()
    } else if (s === 'cat') { g.moveTo(.3, my - .02); g.quadraticCurveTo(.4, my + .1, .5, my - .01); g.quadraticCurveTo(.6, my + .1, .7, my - .02); g.stroke() }
    else if (s === 'flat') { g.moveTo(.38, my + .03); g.lineTo(.62, my + .03); g.stroke() }
    else { g.moveTo(.3, my - .04); g.quadraticCurveTo(.5, my + .15, .7, my - .04); g.stroke() }
  }

  // toppers sit on the top edge of the block and reach up out of its box
  function drawTopper(g, style, a) {
    if (style === 'none') return
    g.strokeStyle = INK; g.lineWidth = .04
    g.beginPath()
    if (style === 'hat') {
      g.fillStyle = SKY
      g.rect(.33, -.26, .34, .28); g.fill(); g.stroke()
      g.fillStyle = GOLD; g.fillRect(.33, -.06, .34, .06)
      g.beginPath(); g.ellipse(.5, .03, .28, .06, 0, 0, TAU); g.fillStyle = SKY; g.fill(); g.stroke()
    } else if (style === 'cap') {
      g.fillStyle = GREEN
      g.arc(.5, .05, .27, Math.PI, TAU); g.closePath(); g.fill(); g.stroke()
      g.beginPath(); g.rect(.5, .0, .38, .06); g.fillStyle = '#15803d'; g.fill(); g.stroke()
    } else if (style === 'crown') {
      g.fillStyle = GOLD
      g.moveTo(.24, .04); g.lineTo(.24, -.2); g.lineTo(.37, -.08); g.lineTo(.5, -.24); g.lineTo(.63, -.08); g.lineTo(.76, -.2); g.lineTo(.76, .04); g.closePath(); g.fill(); g.stroke()
      g.fillStyle = ROSE; g.beginPath(); g.arc(.5, -.07, .035, 0, TAU); g.fill()
    } else if (style === 'flower') {
      for (let i = 0; i < 5; i++) { const t = i * TAU / 5 - Math.PI / 2; g.fillStyle = ROSE; g.beginPath(); g.arc(.74 + Math.cos(t) * .07, -.04 + Math.sin(t) * .07, .055, 0, TAU); g.fill(); g.stroke() }
      g.fillStyle = GOLD; g.beginPath(); g.arc(.74, -.04, .04, 0, TAU); g.fill()
    } else if (style === 'propeller') {
      g.fillStyle = GREEN; g.beginPath(); g.arc(.5, .02, .09, Math.PI, TAU); g.fill(); g.stroke()
      g.beginPath(); g.moveTo(.5, .02); g.lineTo(.5, -.1); g.stroke()
      g.save(); g.translate(.5, -.1); g.scale(Math.cos(a.spin), 1)   // the blades spin: a squash across one axis
      g.fillStyle = SKY
      for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * .14, 0, .13, .035, 0, 0, TAU); g.fill(); g.stroke() }
      g.restore()
    } else if (style === 'spiky') {   // PRD-88 17.2: short spiky hair
      g.fillStyle = HAIR
      g.moveTo(.14, .1); for (let i = 0; i < 5; i++) { const x0 = .14 + i * .144; g.lineTo(x0 + .072, -.16 + (i % 2) * .06); g.lineTo(x0 + .144, .1) }
      g.closePath(); g.fill(); g.stroke()
    } else if (style === 'beanie') {   // a knitted cap with a bobble
      g.fillStyle = SKY; g.arc(.5, .1, .3, Math.PI, TAU); g.closePath(); g.fill(); g.stroke()
      g.beginPath(); g.rect(.19, .04, .62, .09); g.fillStyle = GOLD; g.fill(); g.stroke()
      g.beginPath(); g.arc(.5, -.22, .06, 0, TAU); g.fillStyle = GOLD; g.fill(); g.stroke()
    } else if (style === 'hardhat') {   // a yellow site helmet with a brim and a ridge
      g.fillStyle = GOLD; g.arc(.5, .08, .27, Math.PI, TAU); g.closePath(); g.fill(); g.stroke()
      g.beginPath(); g.rect(.15, .05, .7, .06); g.fill(); g.stroke()
      g.beginPath(); g.moveTo(.5, -.19); g.lineTo(.5, .05); g.stroke()
    } else if (style === 'antenna') {   // two antennae with round tips
      for (const d of [-1, 1]) {
        g.beginPath(); g.moveTo(.5 + d * .12, .04); g.lineTo(.5 + d * .2, -.2); g.stroke()
        g.beginPath(); g.arc(.5 + d * .2, -.22, .05, 0, TAU); g.fillStyle = d < 0 ? ROSE : GOLD; g.fill(); g.stroke()
      }
    } else if (style === 'catears' || style === 'bearears' || style === 'bunnyears') {   // PRD-88 18.8: ears on the top corners
      g.fillStyle = style === 'bearears' ? HAIR : style === 'bunnyears' ? CREAM : '#e08a3c'
      for (const d of [-1, 1]) {
        const cx = .5 + d * .3
        g.beginPath()
        if (style === 'catears') { g.moveTo(cx - .12, .06); g.lineTo(cx + d * .04, -.2); g.lineTo(cx + .12, .06); g.closePath() }
        else if (style === 'bearears') g.arc(cx, .0, .12, 0, TAU)
        else g.ellipse(cx - d * .06, -.18, .07, .2, d * .15, 0, TAU)
        g.fill(); g.stroke()
        g.fillStyle = ROSE; g.beginPath()
        if (style === 'catears') { g.moveTo(cx - .06, .04); g.lineTo(cx + d * .03, -.12); g.lineTo(cx + .06, .04); g.closePath() }
        else if (style === 'bearears') g.arc(cx, .0, .06, 0, TAU)
        else g.ellipse(cx - d * .06, -.18, .035, .13, d * .15, 0, TAU)
        g.fill()
        g.fillStyle = style === 'bearears' ? HAIR : style === 'bunnyears' ? CREAM : '#e08a3c'
      }
    } else if (style === 'horns') {   // two blunt ivory horns
      g.fillStyle = IVORY
      for (const d of [-1, 1]) { g.beginPath(); g.moveTo(.5 + d * .14, .04); g.quadraticCurveTo(.5 + d * .3, -.04, .5 + d * .34, -.22); g.quadraticCurveTo(.5 + d * .2, -.08, .5 + d * .26, .04); g.closePath(); g.fill(); g.stroke() }
    } else if (style === 'halo') {   // a gold ring floating above
      g.strokeStyle = GOLD; g.lineWidth = .06; g.beginPath(); g.ellipse(.5, -.12, .24, .06, 0, 0, TAU); g.stroke()
      g.strokeStyle = INK; g.lineWidth = .02; g.beginPath(); g.ellipse(.5, -.12, .28, .09, 0, 0, TAU); g.stroke()
    } else if (style === 'chef') {   // a puffy cream chef's hat
      g.fillStyle = CREAM
      g.beginPath(); g.rect(.3, -.1, .4, .14); g.fill(); g.stroke()
      for (const [cx, cy, rr] of [[.34, -.18, .1], [.5, -.24, .13], [.66, -.18, .1]]) { g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.fill(); g.stroke() }
      g.fillRect(.31, -.17, .38, .1)
    } else if (style === 'cowboy') {   // a brown hat with a curled brim
      g.fillStyle = '#9a5b2a'
      g.beginPath(); g.moveTo(.06, .0); g.quadraticCurveTo(.5, .12, .94, .0); g.quadraticCurveTo(.9, .07, .5, .08); g.quadraticCurveTo(.1, .07, .06, .0); g.fill(); g.stroke()
      g.beginPath(); g.moveTo(.3, .03); g.quadraticCurveTo(.28, -.24, .5, -.18); g.quadraticCurveTo(.72, -.24, .7, .03); g.closePath(); g.fill(); g.stroke()
      g.fillStyle = HAIR; g.fillRect(.31, -.04, .38, .05)
    } else if (style === 'pirate') {   // a black three-cornered hat with gold trim (no skull)
      g.fillStyle = HAT; g.moveTo(.08, .04); g.quadraticCurveTo(.5, -.36, .92, .04); g.quadraticCurveTo(.5, -.06, .08, .04); g.fill(); g.stroke()
      g.strokeStyle = GOLD; g.lineWidth = .03; g.beginPath(); g.moveTo(.14, .01); g.quadraticCurveTo(.5, -.1, .86, .01); g.stroke()
    } else if (style === 'wizard') {   // a tall blue cone with gold dots
      g.fillStyle = SKY; g.moveTo(.22, .04); g.lineTo(.56, -.4); g.lineTo(.78, .04); g.closePath(); g.fill(); g.stroke()
      g.fillStyle = GOLD; for (const [cx, cy] of [[.45, -.1], [.6, -.2], [.55, -.02]]) { g.beginPath(); g.arc(cx, cy, .025, 0, TAU); g.fill() }
    } else if (style === 'viking') {   // an iron helmet with two horns
      g.fillStyle = IVORY; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(.5 + d * .22, -.02); g.quadraticCurveTo(.5 + d * .42, -.08, .5 + d * .4, -.28); g.quadraticCurveTo(.5 + d * .34, -.12, .5 + d * .18, -.1); g.closePath(); g.fill(); g.stroke() }
      g.fillStyle = IRON; g.beginPath(); g.arc(.5, .06, .26, Math.PI, TAU); g.closePath(); g.fill(); g.stroke()
      g.beginPath(); g.rect(.24, .0, .52, .07); g.fillStyle = '#514b45'; g.fill(); g.stroke()
    } else if (style === 'party') {   // a striped party cone with a bobble
      g.save(); g.beginPath(); g.moveTo(.36, .04); g.lineTo(.5, -.34); g.lineTo(.64, .04); g.closePath(); g.fillStyle = ROSE; g.fill(); g.clip()
      g.strokeStyle = GOLD; g.lineWidth = .05; for (let k = -.3; k < .1; k += .1) { g.beginPath(); g.moveTo(.3, k); g.lineTo(.7, k + .08); g.stroke() }
      g.restore(); g.strokeStyle = INK; g.lineWidth = .04; g.beginPath(); g.moveTo(.36, .04); g.lineTo(.5, -.34); g.lineTo(.64, .04); g.closePath(); g.stroke()
      g.fillStyle = GOLD; g.beginPath(); g.arc(.5, -.36, .045, 0, TAU); g.fill(); g.stroke()
    } else if (style === 'sprout') {   // a stem with two leaves
      g.beginPath(); g.moveTo(.5, .04); g.lineTo(.5, -.16); g.stroke()
      g.fillStyle = GREEN; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(.5 + d * .09, -.18, .09, .045, d * -.5, 0, TAU); g.fill(); g.stroke() }
    } else if (style === 'headphones') {   // a band over the top, cups on both sides
      g.lineWidth = .06; g.beginPath(); g.arc(.5, .22, .44, Math.PI * 1.08, Math.PI * 1.92); g.stroke()
      g.fillStyle = ROSE; g.lineWidth = .04; for (const d of [-1, 1]) { g.beginPath(); g.roundRect(.5 + d * .42 - .07, .14, .14, .24, .06); g.fill(); g.stroke() }
    } else if (style === 'grad') {   // a mortarboard with a tassel
      g.fillStyle = HAT; g.beginPath(); g.moveTo(.5, -.2); g.lineTo(.9, -.08); g.lineTo(.5, .04); g.lineTo(.1, -.08); g.closePath(); g.fill(); g.stroke()
      g.beginPath(); g.rect(.33, -.04, .34, .09); g.fill(); g.stroke()
      g.strokeStyle = GOLD; g.lineWidth = .03; g.beginPath(); g.moveTo(.5, -.08); g.lineTo(.78, -.04); g.lineTo(.8, .12); g.stroke()
    } else if (style === 'tophat') {   // PRD-88 18.7: a tall hat with a gold band
      g.fillStyle = HAT; g.rect(.33, -.36, .34, .38); g.fill(); g.stroke()
      g.fillStyle = GOLD; g.fillRect(.33, -.06, .34, .06)
      g.beginPath(); g.ellipse(.5, .03, .3, .055, 0, 0, TAU); g.fillStyle = HAT; g.fill(); g.stroke()
    } else if (style === 'bowler') {   // a round crown on a short brim
      g.fillStyle = HAT; g.arc(.5, .03, .2, Math.PI, TAU); g.closePath(); g.fill(); g.stroke()
      g.beginPath(); g.ellipse(.5, .04, .29, .05, 0, 0, TAU); g.fill(); g.stroke()
    } else if (style === 'beret') {   // a soft flat cap leaning to one side, with a stalk
      g.fillStyle = BERET; g.ellipse(.43, .02, .3, .11, -.12, 0, TAU); g.fill(); g.stroke()
      g.beginPath(); g.moveTo(.43, -.09); g.lineTo(.47, -.16); g.stroke()
    } else if (style === 'ranger') {   // a wide-brimmed hat with a feather
      g.fillStyle = RANGER; g.moveTo(.3, .02); g.quadraticCurveTo(.33, -.22, .5, -.2); g.quadraticCurveTo(.67, -.22, .7, .02); g.closePath(); g.fill(); g.stroke()
      g.beginPath(); g.ellipse(.5, .04, .36, .06, 0, 0, TAU); g.fill(); g.stroke()
      g.fillStyle = GOLD; g.beginPath(); g.ellipse(.68, -.12, .035, .12, .5, 0, TAU); g.fill(); g.stroke()
    } else if (style === 'headband') {
      g.lineCap = 'butt'
      g.beginPath(); g.moveTo(.13, .17); g.quadraticCurveTo(.5, -.1, .87, .17)
      g.lineWidth = .1; g.strokeStyle = INK; g.stroke()
      g.lineWidth = .06; g.strokeStyle = ROSE; g.stroke()
      g.lineCap = 'round'
    }
  }

  // ---- picture faces (owner's sheets, 2026-12-19): versions B and C, cut by tools/bengkel-faces/, drawn from two
  // lossless atlases so every colour is the sheet's own. Each one lives: the lids close over the eyes (the lid is the
  // eye's own frame colour), the pupils glance as far as the white allows, the mouth stretches down when it talks.
  // The number is the face's name in the sheet; it is shown in the picker and never drawn on a block.
  const PIC = globalThis.BengkelPicFaces || { atlas: {}, faces: [] }
  const picById = new Map(PIC.faces.map(row => [row[0], row]))
  const picAtlas = {}
  const picLabel = id => id.slice(1)
  // an atlas comes in pieces (each under 1 MB); a face is drawn once every piece of its version has loaded
  function atlasFor(id) {
    const key = id[0]
    let parts = picAtlas[key]
    if (!parts && PIC.atlas[key]) {
      parts = picAtlas[key] = PIC.atlas[key].map(([src, y0]) => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => { render(); if (faceDialog.open && !$('face-presets').hidden) facePresets() }   // thumbs drawn before it came
        img.src = src
        return { img, y0 }
      })
    }
    return parts && parts.every(p => p.img.complete && p.img.naturalWidth) ? parts : null
  }
  // one sprite from the atlas: the piece that holds its first row (no sprite crosses a cut)
  function blit(g, parts, sx, sy, sw, sh, dx, dy, dw, dh) {
    let p = parts[0]
    for (const q of parts) if (sy >= q.y0) p = q
    g.drawImage(p.img, sx, sy - p.y0, sw, sh, dx, dy, dw, dh)
  }
  function drawPicFace(g, id, a) {
    const row = picById.get(id), img = row && atlasFor(id)
    if (!img) return
    const [, , w, h, bx, by, mouth, eyes] = row
    const k = .98 / Math.max(w, h)
    const lid = a.mood === 'sleepy' ? Math.max(.45, (1 - a.blink) / .9) : Math.min(1, Math.max(0, (1 - a.blink) / .9))
    const look = Math.max(-1, Math.min(1, (drawFace.look?.[0] ?? 0) + a.pupil * .85))
    const open = a.mood === 'surprised' ? .6 : a.mood === 'happy' ? Math.max(a.open, .3) : a.open
    g.save()
    g.translate(.5 - w * k / 2, .5 - h * k / 2)
    g.scale(k, k)
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'high'
    blit(g, img, bx, by, w, h, 0, 0, w, h)
    if (mouth && open > .01) {
      const [x, y, mw, mh, ax, ay] = mouth
      blit(g, img, ax, ay, mw, mh, x, y, mw, mh * (1 + .45 * Math.min(1, open)))   // from its top edge, so it covers itself
    }
    for (const e of eyes) {
      const [px, py, pw, ph, pax, pay, lx, ly, lw, lh, lax, lay, room] = e
      if (room > 0) blit(g, img, pax, pay, pw, ph, px + look * room, py, pw, ph)
      if (lid > .02) { const cut = Math.max(1, lh * lid); blit(g, img, lax, lay, lw, cut, lx, ly, lw, cut) }
    }
    g.restore()
  }

  function drawFaceParts(g, p, a) {
    if (p.pic) { drawPicFace(g, p.pic, a); return }
    const look = [Math.max(-1, Math.min(1, (drawFace.look?.[0] ?? 0) + a.pupil * .7)), drawFace.look?.[1] ?? 0]
    g.lineCap = g.lineJoin = 'round'
    const cheek = p.cheek || 'blush'   // a face saved before PRD-88 has no cheek part and keeps its blush
    if (cheek === 'blush' || a.mood === 'happy') {
      g.fillStyle = 'rgba(255, 92, 120, ' + (a.mood === 'happy' ? .8 : .55) + ')'
      for (const x of [.13, .87]) { g.beginPath(); g.ellipse(x, .64, .1, .065, 0, 0, TAU); g.fill() }
    }
    if (cheek === 'freckles') { g.fillStyle = HAIR; for (const x of [.12, .2, .8, .88]) for (const dy of [0, .06]) { g.beginPath(); g.arc(x + dy * .5, .6 + dy, .018, 0, TAU); g.fill() } }
    if (cheek === 'plaster') {
      g.save(); g.translate(.84, .6); g.rotate(-.5); g.fillStyle = '#e8b98a'; g.strokeStyle = INK; g.lineWidth = .025
      g.beginPath(); g.rect(-.1, -.035, .2, .07); g.fill(); g.stroke(); g.strokeRect(-.03, -.035, .06, .07); g.restore()
    }
    for (const side of [-1, 1]) {
      const x = .5 + side * .2, y = .38
      drawEye(g, p.eye, side, x, y, a, look)
      drawBrow(g, p.brow, side, x, y, a)
    }
    drawMouth(g, p.mouth, a)
    if (cheek === 'whiskers') { g.strokeStyle = INK; g.lineWidth = .025; g.beginPath(); for (const d of [-1, 1]) for (const k of [-.04, 0, .04]) { g.moveTo(.5 + d * .2, .6 + k * .5); g.lineTo(.5 + d * .46, .58 + k * 1.6) } g.stroke() }
    if (cheek === 'sweat') { g.fillStyle = TEAR; g.strokeStyle = INK; g.lineWidth = .025; g.beginPath(); g.moveTo(.86, .1); g.quadraticCurveTo(.94, .24, .86, .27); g.quadraticCurveTo(.78, .24, .86, .1); g.fill(); g.stroke() }
    if (cheek === 'tears') { g.fillStyle = TEAR; for (const x of [.3, .7]) { g.beginPath(); g.moveTo(x - .05, .5); g.quadraticCurveTo(x - .07, .64, x - .03, .66); g.quadraticCurveTo(x + .01, .6, x - .05, .5); g.fill() } }
    if (cheek === 'stars') { g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = .02; for (const x of [.14, .86]) { g.beginPath(); for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? .025 : .06; g.lineTo(x + Math.cos(t) * d, .64 + Math.sin(t) * d) } g.closePath(); g.fill(); g.stroke() } }
    if (cheek === 'clown') { g.fillStyle = '#e0302a'; g.strokeStyle = INK; g.lineWidth = .04; g.beginPath(); g.arc(.5, .56, .1, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(255, 236, 190, .7)'; g.beginPath(); g.arc(.47, .52, .03, 0, TAU); g.fill() }
    if (cheek === 'nose') { g.fillStyle = ROSE; g.strokeStyle = INK; g.lineWidth = .04; g.beginPath(); g.arc(.5, .56, .065, 0, TAU); g.fill(); g.stroke() }
    drawTopper(g, p.topper, a)
  }

  // How alive a face is right now. Blink = scaleY of the eyes, glance = a pupil shift, mouth = a small opening;
  // each face keeps its own beat (a hash of where it stands) so two faces never blink together.
  const SLEEP_AFTER = Number(new URLSearchParams(location.search).get('sleep')) || 20000
  const joy = new WeakMap(), laughs = new WeakMap()
  const LAUGH_MS = 1300   // a face that has just been stuck on laughs: squeezed eyes, the mouth going ha-ha-ha
  let lastTouch = performance.now()
  const cheer = stamps => { const until = performance.now() + 700; for (const s of stamps) if (isFace(s)) joy.set(s, until) }
  // PRD-88 F7: a face that was just split looks surprised for a moment; a face that is counting talks
  const shock = new WeakMap(), talk = new WeakMap()
  const mix32 = (a, b) => { let h = Math.imul(a | 0, 0x85ebca6b) ^ Math.imul((b | 0) + 0x27d4eb2f, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return h >>> 0 }
  // the idle schedule, a pure function of where the face stands and the clock
  function beat(stamp, now) {
    const seed = mix32(stamp.x, stamp.y)
    // one blink in every 4 s slot, at a random moment of its first 2 s: gaps between blinks are 2 to 6 s
    const bt = now + seed % 4000, bs = Math.floor(bt / 4000), bk = bt - (bs * 4000 + mix32(seed, bs) % 2000)
    let blink = bk >= 0 && bk < BLINK_MS ? 1 - .9 * Math.sin(Math.PI * bk / BLINK_MS) : 1
    // a glance sideways now and then (700 ms), a few words (1.4 s), a yawn (1.6 s) very rarely
    const gt = now + seed % 5000, gs = Math.floor(gt / 5000), gk = (gt - (gs * 5000 + mix32(seed, gs + 7) % 3000)) / 700
    const pupil = gk >= 0 && gk < 1 ? Math.sin(Math.PI * gk) * (mix32(seed, gs + 3) & 1 ? 1 : -1) : 0
    const tt = now + seed % 7000, ts = Math.floor(tt / 7000), tk = (tt - (ts * 7000 + mix32(seed, ts + 11) % 4500)) / 1400
    let open = tk >= 0 && tk < 1 ? .38 * Math.sin(Math.PI * tk) * Math.abs(Math.sin(tk * Math.PI * 3)) : 0
    const yt = now + seed % 17000, ys = Math.floor(yt / 17000), yk = (yt - (ys * 17000 + mix32(seed, ys + 19) % 12000)) / 1600
    if (yk >= 0 && yk < 1) { open = Math.max(open, .95 * Math.sin(Math.PI * yk)); blink = Math.min(blink, 1 - .5 * Math.sin(Math.PI * yk)) }
    return { blink, pupil, open }
  }
  function faceState(stamp, now) {
    const laughing = (laughs.get(stamp) ?? 0) > now
    const mood = gesture?.drag?.set?.has(stamp) || (shock.get(stamp) ?? 0) > now ? 'surprised' : laughing || (joy.get(stamp) ?? 0) > now ? 'happy' : (talk.get(stamp) ?? 0) > now ? 'calm' : now - lastTouch > SLEEP_AFTER ? 'sleepy' : 'calm'
    const talking = (talk.get(stamp) ?? 0) > now
    const brow = mood === 'surprised' ? 1 : mood === 'happy' ? .5 : mood === 'sleepy' ? -.6 : 0
    if (reduced()) return { ...CALM, blink: beat(stamp, now / 2).blink, brow, mood, ...(talking ? { open: .3 } : {}) }   // PRD-104 gentle: a slow blink twice as rare, no other idle loop (a laugh is the happy face)
    const b = beat(stamp, now)
    if (laughing && mood === 'happy') return { blink: .25, pupil: 0, brow, open: .3 + .65 * Math.abs(Math.sin(now / 75)), mood, spin: now / 140 }
    return { blink: b.blink, pupil: b.pupil, brow, open: talking ? .15 + .35 * Math.abs(Math.sin(now / 95)) : mood === 'calm' ? b.open : 0, mood: talking ? 'talk' : mood, spin: now / 140 }
  }
  globalThis.bengkelBeat = beat   // read by tools/qa-prd82-bengkel-wajah.mjs: the schedule over simulated minutes

  function drawFace(g, variant, shut) {
    const f = FACES[variant % FACES.length], look = drawFace.look || f.look || [0, 0]
    g.lineCap = g.lineJoin = 'round'
    if (f.cheeks) {
      g.fillStyle = 'rgba(255, 92, 120, ' + (f.blush || .55) + ')'
      for (const x of [.13, .87]) { g.beginPath(); g.ellipse(x, .64, .1, .065, 0, 0, Math.PI * 2); g.fill() }
    }
    for (const side of [-1, 1]) {
      const x = .5 + side * .2, y = .38, r = f.eye === 'wide' ? .175 : f.eye === 'uneven' ? (side < 0 ? .165 : .115) : .155
      const closed = shut || f.eye === 'arc' || f.eye === 'squeeze' || (f.eye === 'wink' && side > 0)
      g.strokeStyle = INK
      g.lineWidth = .05
      if (closed) {
        g.beginPath()
        if (f.eye === 'squeeze' && !shut) { g.moveTo(x - side * .12, y - .1); g.lineTo(x + side * .1, y); g.lineTo(x - side * .12, y + .1) }
        else if (f.eye === 'arc' && !shut) g.arc(x, y + .07, .13, Math.PI * 1.1, Math.PI * 1.9)
        else g.arc(x, y - .07, .13, Math.PI * .15, Math.PI * .85)
        g.stroke()
      } else {
        g.fillStyle = WHITE
        g.beginPath(); g.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); g.fill(); g.stroke()
        const pr = f.eye === 'wide' ? r * .42 : r * .6, px = x + look[0] * (r - pr), py = y + look[1] * (r - pr) + (f.eye === 'lid' ? r * .25 : 0)
        g.fillStyle = INK
        g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill()
        g.fillStyle = WHITE
        g.beginPath(); g.arc(px - pr * .36, py - pr * .38, pr * .36, 0, Math.PI * 2); g.fill()
        g.beginPath(); g.arc(px + pr * .38, py + pr * .34, pr * .16, 0, Math.PI * 2); g.fill()   // second, small sparkle
        if (f.eye === 'lid') {   // a heavy upper lid
          const drop = f.low ? r * .38 : 0
          g.save()
          g.beginPath(); g.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); g.clip()
          g.fillStyle = '#e3cfa8'
          g.fillRect(x - r, y - r * 1.2, r * 2, r * 1.2 + drop)
          g.restore()
          g.strokeStyle = INK; g.lineWidth = .04
          g.beginPath(); g.moveTo(x - r, y + drop); g.lineTo(x + r, y + drop); g.stroke()
          g.beginPath(); g.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); g.stroke()
        }
      }
      if (f.glasses) {
        g.strokeStyle = INK; g.lineWidth = .04
        g.beginPath(); g.arc(x, y, .19, 0, Math.PI * 2); g.stroke()
        if (side < 0) { g.beginPath(); g.moveTo(.5 - .04, y); g.lineTo(.5 + .04, y); g.stroke() }
      }
      if (f.brow) {
        const lean = f.brow[side < 0 ? 0 : 1] * side * .09, by = Math.max(.07, y - r * 1.12 - .06)
        g.strokeStyle = INK; g.lineWidth = .05
        g.beginPath(); g.moveTo(x - .09, by + lean); g.lineTo(x + .09, by - lean); g.stroke()
      }
    }
    g.strokeStyle = INK
    g.lineWidth = .05
    const my = .74, m = f.mouth
    g.beginPath()
    if (m === 'grin' || m === 'laugh') {
      const deep = m === 'laugh' ? .3 : .25
      g.moveTo(.25, my - .06); g.quadraticCurveTo(.5, my + deep, .75, my - .06); g.closePath()
      g.fillStyle = '#7a1730'; g.fill()
      g.save(); g.clip()
      g.fillStyle = WHITE; g.fillRect(.25, my - .07, .5, .055)                                     // teeth
      g.fillStyle = '#ff7d94'; g.beginPath(); g.ellipse(.5, my + deep * .5, .12, .07, 0, 0, Math.PI * 2); g.fill()   // tongue
      g.restore()
      g.beginPath(); g.moveTo(.25, my - .06); g.quadraticCurveTo(.5, my + deep, .75, my - .06); g.closePath(); g.stroke()
      return
    }
    if (m === 'o' || m === 'o-small' || m === 'yawn') {
      const rx = m === 'o' ? .085 : m === 'yawn' ? .075 : .05, ry = m === 'o' ? .11 : m === 'yawn' ? .1 : .055
      g.ellipse(.5, my + .03, rx, ry, 0, 0, Math.PI * 2)
      g.fillStyle = '#7a1730'; g.fill(); g.stroke()
      return
    }
    if (m === 'smile') { g.moveTo(.3 + (f.tilt || 0), my - .04); g.quadraticCurveTo(.5 + (f.tilt || 0), my + .15, .7 + (f.tilt || 0), my - .04 - (f.tilt || 0)) }
    else if (m === 'flat') { g.moveTo(.38, my + .03); g.quadraticCurveTo(.5, my + .06, .62, my + .03) }
    else if (m === 'firm') { g.moveTo(.37, my + .02); g.quadraticCurveTo(.5, my + .09, .63, my + .02) }
    else if (m === 'smirk') { g.moveTo(.34, my + .04); g.quadraticCurveTo(.52, my + .12, .68, my - .05) }
    else { g.moveTo(.33, my + .04); g.bezierCurveTo(.41, my - .05, .45, my + .11, .5, my + .03); g.bezierCurveTo(.55, my - .05, .6, my + .11, .67, my + .02) }
    g.stroke()
  }

  const reduced = () => globalThis.DuniaMotion ? DuniaMotion.gentle() : calm.matches   // PRD-105: gentle, never frozen
  const faceNo = stamp => stamp.vector.startsWith('face-') && stamp.vector !== 'face-custom' ? Number(stamp.vector.slice(5)) : -1
  const isFace = stamp => stamp.vector === 'face-custom' || stamp.vector.startsWith('face-')
  // each face blinks on its own beat (offset from where it stands), never while motion is reduced
  const shutNow = (stamp, now = performance.now()) => Number.isInteger(stamp.x) && isFace(stamp) &&   // PRD-104: gentle blinks too, half as often
    ((reduced() ? now / 2 : now) + ((stamp.x * 7 + stamp.y * 13) % 17 + 17) % 17 * 240) % BLINK_EVERY < BLINK_MS

  function drawTrim(g, variant) {
    const sides = 3 + variant % 7
    g.fillStyle = ['#bd582a', '#447a67', '#71526e', '#cf9b43', '#3e596d'][variant % 5]
    g.strokeStyle = '#382422'
    g.lineWidth = .035
    g.beginPath()
    for (let i = 0; i < sides * 2; i++) {
      const angle = i * Math.PI / sides + variant * .17
      const radius = i % 2 ? .17 + (variant % 4) * .05 : .38
      g.lineTo(.5 + radius * Math.cos(angle), .5 + radius * Math.sin(angle))
    }
    g.closePath()
    g.fill()
    g.stroke()
    g.fillStyle = '#fff2d4'
    g.beginPath()
    g.arc(.5, .5, .065 + variant % 3 * .022, 0, Math.PI * 2)
    g.fill()
  }

  function drawMark(g, vector, shut, parts, anim) {
    const glyphs = { plus: '+', minus: '−', times: '×', divide: '÷', equals: '=' }
    if (vector === 'face-custom') { if (parts) drawFaceParts(g, parts, anim || CALM) }
    else if (vector.startsWith('face-')) drawFace(g, Number(vector.slice(5)), shut)
    else if (vector.startsWith('trim-')) drawTrim(g, Number(vector.slice(5)))
    else {
      g.fillStyle = '#573328'
      g.font = 'bold .84px system-ui'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(glyphs[vector] || '•', .5, .53)
    }
  }

  function drawDecoration(g, stamp, x, y, size) {
    if (stamp.vector === 'num') return   // v66.14: number tags are drawn by drawNums, above everything on the board
    if (stamp.vector === 'acc') return drawAcc(g, stamp, x, y, size)   // v66.17 PRD-97: free accessories
    const asset = drawAssets.get(stamp.key)
    g.save()
    g.translate(x, y)
    g.scale(size, size)
    if (asset?.naturalWidth) {
      const w = Math.max(...stamp.cells.map(cell => cell[0])) + 1
      const h = Math.max(...stamp.cells.map(cell => cell[1])) + 1
      g.drawImage(asset, 0, 0, w, h)
    } else {
      const isFace = stamp.vector === 'face-custom' || stamp.vector.startsWith('face-')
      if (isFace) {
        const w = Math.max(...stamp.cells.map(cell => cell[0])) + 1, h = Math.max(...stamp.cells.map(cell => cell[1])) + 1, side = Math.min(w, h)
        g.translate((w - side) / 2 + (stamp.fx || 0), (h - side) / 2 + (stamp.fy || 0))   // v66.20: free position
        g.scale(side, side)
        let scale = stamp.scale || 1
        if (tween && tween.stamp === stamp) scale = tween.from + (tween.to - tween.from) * ease(Math.min(1, (performance.now() - tween.t) / TWEEN_MS))
        if (scale !== 1) {   // PRD-82: face size (pinch or buttons), about the face's centre
          g.translate(.5, .5); g.scale(scale, scale); g.translate(-.5, -.5)
        }
        if (stamp.flip) {   // L2 PRD-85: mirror left-right, about the face's centre
          g.translate(.5, .5); g.scale(-1, 1); g.translate(-.5, -.5)
        }
      }
      drawMark(g, stamp.vector, shutNow(stamp), stamp.parts, stamp.vector === 'face-custom' && !stamp.still ? faceState(stamp, performance.now()) : CALM)
    }
    g.restore()
  }

  // a pressed tile: a side wall under the lowest cells, a face, a light along the top, a soft shade at the foot
  // PRD-88 section 18.4 steps 3, 5, 6 (phase 88-1): every cell is a bevelled tile lit from the top left: the top and
  // left faces about 10 % L lighter, the bottom and right faces about 14 % L darker, a thin highlight on the top edge
  // and a 3 % grain. A tile is drawn once per (colour, zoom) into a small canvas and stamped after that, so the bevel
  // costs one drawImage per cell per frame (it replaced three fills per cell).
  const tiles = new Map()
  function tile(h, b, z) {
    const key = h + '|' + b + '|' + z.toFixed(2)
    let t = tiles.get(key)
    if (t) return t
    if (tiles.size > 600) tiles.clear()
    const r = Math.min(2, devicePixelRatio || 1), n = Math.ceil((z + .25) * r)   // PRD-88 8.11: DPR <= 2
    t = document.createElement('canvas'); t.width = t.height = n
    const g = t.getContext('2d'), bev = Math.max(1.5, z * .13)
    g.scale(r, r)
    g.fillStyle = color(h, b); g.fillRect(0, 0, z + .25, z + .25)
    g.fillStyle = color(h, b + 14)   // light faces: top and left
    g.beginPath(); g.moveTo(0, 0); g.lineTo(z, 0); g.lineTo(z - bev, bev); g.lineTo(bev, bev); g.lineTo(bev, z - bev); g.lineTo(0, z); g.closePath(); g.fill()
    g.fillStyle = color(h, b - 20)   // shade faces: bottom and right
    g.beginPath(); g.moveTo(z + .25, 0); g.lineTo(z + .25, z + .25); g.lineTo(0, z + .25); g.lineTo(bev, z - bev); g.lineTo(z - bev, z - bev); g.lineTo(z - bev, bev); g.closePath(); g.fill()
    g.fillStyle = color(h, b + 24)   // the top-edge highlight: a light band inside the cell, never a white outline
    g.fillRect(bev * .6, bev * .35, z - bev * 1.2, Math.max(1, z * .035))
    g.fillStyle = 'rgba(43, 29, 20, .03)'   // grain: the same 14 specks in every tile (seeded, so nothing shimmers)
    for (let i = 0; i < 14; i++) { const a = (i * 7919) % 97 / 97, c = (i * 104729) % 89 / 89; g.fillRect(bev + a * (z - bev * 2), bev + c * (z - bev * 2), Math.max(1, z * .05), Math.max(1, z * .05)) }
    tiles.set(key, t)
    return t
  }
  function drawBlocks(g, cells, view) {
    const z = view.zoom, wall = Math.max(2, z * .16)
    for (const { x, y, stamp } of cells.values()) {
      if (cells.has(x + ',' + (y + 1))) continue
      g.fillStyle = color(stamp.hue, stamp.brightness - 26)
      g.fillRect(view.x + x * z, view.y + y * z + wall, z + .25, z)
    }
    for (const { x, y, stamp } of cells.values()) {
      const px = view.x + x * z, py = view.y + y * z
      const t = tile(stamp.pattern === 3 ? (stamp.hue + (x + y) * 9 + 1000) % 100 : stamp.hue, stamp.brightness, z)
      g.drawImage(t, px, py, z + .25, z + .25)
      if (stamp.pattern === 1 || stamp.pattern === 4) {   // stripes; shimmer = one bright band that travels
        g.save(); g.beginPath(); g.rect(px, py, z, z); g.clip()
        g.strokeStyle = stamp.pattern === 1 ? color(stamp.hue, stamp.brightness + 22) : '#ffffffaa'
        g.lineWidth = z * (stamp.pattern === 1 ? .13 : .2)
        const shift = stamp.pattern === 4 ? ((reduced() ? .35 : (performance.now() / 1400 + (x + y) * .12) % 1) * 2.4 - .7) * z : 0
        for (let k = stamp.pattern === 1 ? -1 : 0; k < (stamp.pattern === 1 ? 3 : 1); k++) {
          const o = stamp.pattern === 1 ? k * z * .42 : shift
          g.beginPath(); g.moveTo(px + o - z * .1, py + z * 1.1); g.lineTo(px + o + z * .7, py - z * .1); g.stroke()
        }
        g.restore()
      } else if (stamp.pattern === 2) {
        g.fillStyle = color(stamp.hue, stamp.brightness + 24)
        for (const [dx, dy] of [[.27, .3], [.73, .3], [.5, .56], [.27, .8], [.73, .8]]) { g.beginPath(); g.arc(px + dx * z, py + dy * z, z * .075, 0, Math.PI * 2); g.fill() }
      }
      // step 4, contact shade: a cell with a neighbour above or to the left darkens its inner corner a little
      if (cells.has(x + ',' + (y - 1)) || cells.has((x - 1) + ',' + y)) { g.fillStyle = 'rgba(43, 29, 20, .08)'; g.fillRect(px, py, z * .22, z * .22) }
    }
    for (const { x, y } of cells.values()) {
      const px = view.x + x * z, py = view.y + y * z
      for (const [dx, dy, sx, sy, ex, ey] of [
        [0, -1, 0, 0, 1, 0], [-1, 0, 0, 0, 0, 1],
        [0, 1, 0, 1, 1, 1], [1, 0, 1, 0, 1, 1]
      ]) {
        const adjacent = cells.has((x + dx) + ',' + (y + dy))
        if (adjacent && (dx < 0 || dy < 0)) continue
        g.strokeStyle = adjacent ? '#2b1d14b0' : '#2b1d14'   // G2: the seam between two cells of one block stays countable
        g.lineWidth = adjacent ? Math.max(1.4, z * .045) : Math.max(1.6, z * .07)
        g.beginPath()
        g.moveTo(px + sx * z, py + sy * z)
        g.lineTo(px + ex * z, py + ey * z)
        g.stroke()
      }
    }
  }
  // G4: a soft floor shadow under every column that stands on the ground; a floating block casts none
  function drawShadows(stamps) {
    const z = camera.zoom, gy = camera.y + core.GROUND_Y * z, cols = new Set()
    for (const { x, y } of core.occupied({ stamps }).values()) if (y === core.GROUND_Y - 1) cols.add(x)
    if (!cols.size || gy > height + z) return
    ctx.fillStyle = night ? 'rgba(0, 0, 0, .30)' : 'rgba(80, 52, 30, .22)'
    for (const x of cols) { ctx.beginPath(); ctx.ellipse(camera.x + (x + .5) * z, gy + z * .1, z * .62, z * .16, 0, 0, TAU); ctx.fill() }
  }

  function drawStamps(g, stamps, view) {
    drawBlocks(g, core.occupied({ stamps }), view)
    for (const stamp of stamps) {
      if (stamp.vector === 'block' || stamp.vector === 'acc') continue
      drawDecoration(g, stamp, view.x + stamp.x * view.zoom, view.y + stamp.y * view.zoom, view.zoom)
    }
    for (const stamp of accOrder(stamps)) drawDecoration(g, stamp, view.x + stamp.x * view.zoom, view.y + stamp.y * view.zoom, view.zoom)   // PRD-97: above faces, by layer
  }

  function drawGrid() {
    const z = camera.zoom
    ctx.strokeStyle = PAINT.line
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = camera.x % z; x < width; x += z) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
    }
    for (let y = camera.y % z; y < height; y += z) {
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
    }
    ctx.stroke()
  }

  // PRD-86: the ground row. Blocks rest on the row above this line; the band says where the floor is.
  function drawGround() {
    const y = camera.y + core.GROUND_Y * camera.zoom
    if (y >= height) return
    ctx.fillStyle = PAINT.groundFill
    ctx.fillRect(0, Math.max(0, y), width, height - Math.max(0, y))
    ctx.strokeStyle = PAINT.groundLine; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke()
  }

  function preview() {
    const entry = chosen()
    return hovering && tool === 'stamp' && entry && !gesture
      ? { ...shape(entry), ...cursor(), hue, brightness, ...(pattern ? { pattern } : {}) } : null
  }

  const ease = k => 1 - Math.pow(1 - k, 3)
  // the cells a body really has in one row: [left, right) in cells. Owner 2026-12-13: on a shape that is not a box
  // the hands floated in the air, because they hung on the bounding box. The nearest row with cells is used.
  function rowSpan(body, row) {
    for (let d = 0; d <= body.y1 - body.y0; d++) for (const r of d ? [row + d, row - d] : [row]) {
      const xs = body.cells.filter(cell => cell.y === r).map(cell => cell.x)
      if (xs.length) return [Math.min(...xs), Math.max(...xs) + 1]
    }
    return [body.x0, body.x1]
  }
  // where the limbs join the body, in cells: two shoulders on the arm row, two hips over the bottom row
  function limbs(body) {
    const armAt = Math.min(body.faces[0].y + 1.1, body.y1 - .35), arm = rowSpan(body, Math.floor(armAt)), base = rowSpan(body, body.y1 - 1)
    const mid = (base[0] + base[1]) / 2, spread = Math.min(.28, (base[1] - base[0]) * .28)
    return { armAt, shoulders: [[arm[0], armAt], [arm[1], armAt]], feet: [[mid - spread, body.y1], [mid + spread, body.y1]] }
  }
  // v66.23 (owner 2026-12-20, two reference pictures): a limb is not a line. It is thin where it grows from the body and
  // swells to a round end (the hand, the foot), and it takes the colour of the block it grows from, a shade darker,
  // with a darker edge. Widths in cells: [at the joint, at the end].
  const ARM_W = [.09, .27], LEG_W = [.12, .34]
  const limbView = new Map()   // face stamp -> the limbs drawn last frame (test seam)
  function blockTone(body, x, y) {   // the block under cell (x, y) of this body, else the body's own colour
    const b = body.stamps.find(stamp => stamp.vector === 'block' && stamp.cells.some(([dx, dy]) => stamp.x + dx === x && stamp.y + dy === y))
    const h = b ? b.hue : body.hue, v = b ? b.brightness : body.brightness
    return { fill: color(h, v - 9), edge: color(h, v - 30), hue: h }
  }
  function limbTones(body, joints) {
    const row = Math.floor(joints.armAt)
    return {
      arms: [blockTone(body, Math.floor(joints.shoulders[0][0] + .5), row), blockTone(body, Math.floor(joints.shoulders[1][0] - .5), row)],
      legs: joints.feet.map(([x]) => blockTone(body, Math.floor(x), body.y1 - 1))
    }
  }
  const line = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / (n - 1), a[1] + (b[1] - a[1]) * i / (n - 1)])
  const curve = (a, c, b, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]] })
  // a tapered limb along pts (root first): width w0 at the root growing to w1 (mostly in the last part), round at both ends
  function drawLimb(pts, w0, w1, limbTone) {
    const n = pts.length, left = [], right = []
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1
      const t = i / (n - 1), w = (w0 + (w1 - w0) * t ** 1.6) / 2
      left.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); right.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w])
    }
    const end = pts[n - 1], prev = pts[n - 2], tip = Math.atan2(end[1] - prev[1], end[0] - prev[0])
    const root = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0])
    ctx.save()
    ctx.beginPath(); ctx.moveTo(...left[0])
    for (const q of left.slice(1)) ctx.lineTo(...q)
    ctx.arc(end[0], end[1], w1 / 2, tip + Math.PI / 2, tip - Math.PI / 2, true)
    for (const q of right.slice(0, -1).reverse()) ctx.lineTo(...q)
    ctx.arc(pts[0][0], pts[0][1], w0 / 2, root - Math.PI / 2, root - Math.PI * 1.5, true)
    ctx.closePath()
    ctx.fillStyle = limbTone.fill; ctx.fill()
    ctx.strokeStyle = limbTone.edge; ctx.lineWidth = Math.max(1, w0 * .25); ctx.lineJoin = 'round'; ctx.stroke()
    ctx.restore()
  }
  function limbsView() {   // test seam: per living character, its limbs in canvas px
    const r = q => q.map(v => Math.round(v * 10) / 10)
    return living.map(body => (limbView.get(body.faces[0]) || []).map(l => ({ ...l, from: r(l.from), to: r(l.to), w0: Math.round(l.w0 * 10) / 10, w1: Math.round(l.w1 * 10) / 10 })))
  }
  // a living character: breathes, hops when it grows, waves two arms, stands on two feet
  // v66.26 (owner video 2026-12-20 "susah positioningnya karena gerak2"): while the child works on a character's face or
  // accessory (selected, or being dragged) that character stands still: no breath, sway, hop or bob
  function holdStill(body) {
    if (tool === 'face' && selectedFace && body.stamps.includes(selectedFace)) return true
    if (tool === 'accessory' && selectedAcc && body.stamps.includes(selectedAcc)) return true
    if (gesture?.drag?.set && body.stamps.some(stamp => gesture.drag.set.has(stamp))) return true
    return !!(gesture?.accDrag && body.stamps.includes(gesture.accDrag.stamp))
  }
  // v66.26 (owner screenshot 2026-12-20 "di random kondisi karakter tidak mau pegang"): limbs grow with the character.
  // 1 up to a 4-cell side, then with the longest side (5 x 10 -> 2.5), at most 3
  const limbScale = body => clamp(Math.max(body.x1 - body.x0, body.y1 - body.y0) / 4, 1, 3)
  function drawBody(body, now, skip) {
    const still = holdStill(body), k = limbScale(body), gentle = reduced(), lk = liveK(body, still, now), fid = still ? null : fidgetOf(body, now)
    // PRD-104: gentle = 40 % and 1.5 x slower, never frozen; lk eases the motion back in after a selection
    const z = camera.zoom, calmly = still, amp = lk * (gentle ? .4 : 1), beat = calmly ? 0 : Math.sin(now / (gentle ? 780 : 520) + body.x0) * amp, hop = now - (hops.get(body.faces[0]) ?? -1e9)
    const lift = still ? 0 : beat * z * .03 - (fid?.kind === 'shrug' ? fid.k * z * .06 : 0) - (hop < 420 ? Math.abs(Math.sin(hop / 420 * Math.PI * 2)) * z * .28 * (1 - hop / 420) : 0)
    const cx = camera.x + (body.x0 + body.x1) / 2 * z, foot = camera.y + body.y1 * z
    const face = body.faces[0], joints = limbs(body), armY = camera.y + joints.armAt * z
    const swing = calmly ? .2 : .2 * (1 - lk) + lk * (Math.sin(now / (gentle ? 570 : 380) + body.x0) * (gentle ? .12 : .35) - (fid?.kind === 'shrug' ? fid.k * .5 : 0))
    const roots = [0, 1].map(i => [camera.x + joints.shoulders[i][0] * z + (i ? -1 : 1) * z * .05, armY])
    const bob = still ? (perform(body, roots, z, now), 0) : perform(body, roots, z, now)
    ctx.save()
    ctx.translate(0, lift + bob * z)
    const sway = still ? 0 : (swayOf(body, now) + (fid?.kind === 'lean' ? fid.k * .03 * (mix32(body.x0, 3) & 1 ? 1 : -1) : 0)) * lk   // PRD-104: every character sways a little, about its feet
    ctx.translate(cx, foot); ctx.transform(1, 0, sway, 1, 0, 0); ctx.translate(-cx, -foot)
    ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, z * .09)
    // PRD-97 phase 3: a hand that holds an accessory reaches its grip with a two-part arm. Order: blocks, then the
    // holding arm (in front of the chest, else a guitar held across the body shows floating hands), then the held
    // accessory, then the hand (the grip covers the handle). Free arms stay behind the body.
    const holds = holdsOf(body, roots, z), late = [], seen = []
    const tone = limbTones(body, joints), limbSeen = [], kw = Math.min(2, k)
    for (const side of [-1, 1]) {   // legs first, so the body covers their tops
      const lx = camera.x + joints.feet[side < 0 ? 0 : 1][0] * z, legTone = tone.legs[side < 0 ? 0 : 1]
      const tap = fid?.kind === 'tap' && side > 0 ? fid.k * z * .12 : 0   // PRD-104 fidget: the right foot taps
      const leg = line([lx, foot - z * .12], [lx + side * z * .06 * kw, foot + z * .3 * kw - lift - tap], 8)
      drawLimb(leg, LEG_W[0] * z * kw, LEG_W[1] * z * kw, legTone)
      limbSeen.push({ kind: 'leg', side: side < 0 ? 'left' : 'right', from: leg[0], to: leg.at(-1), w0: LEG_W[0] * z * kw, w1: LEG_W[1] * z * kw, fill: legTone.fill })
      const sx = camera.x + joints.shoulders[side < 0 ? 0 : 1][0] * z, hx = sx + side * z * .38 * kw, hy = armY - z * (.12 + (side < 0 ? swing : -swing) * .5) * kw
      const i = side < 0 ? 0 : 1, hold = holds[i], grab = grabOf(face, i, hold, now)
      if (grab) {
        // easing in and out of a grip: the target slides between the swinging hand and the grip (220 ms)
        const t = [hx + (grab.at[0] - hx) * grab.k, hy + (grab.at[1] - hy) * grab.k], dd = Math.hypot(t[0] - roots[i][0], t[1] - roots[i][1]), arm = solveArm(roots[i], t, dd > 2 * ARM * z * k * STRETCH ? dd * .55 : ARM * z * k, side)   // beyond the old reach the parts grow to a bit over half the way, so the elbow still bends
        late.push([roots[i], arm.elbow, arm.hand, tone.arms[i], kw])
        limbSeen.push({ kind: 'arm', side: i ? 'right' : 'left', from: roots[i], to: arm.hand, w0: ARM_W[0] * z * kw, w1: ARM_W[1] * z * kw, fill: tone.arms[i].fill, held: true })
        seen.push({ side: i ? 'right' : 'left', shoulder: roots[i], elbow: arm.elbow, hand: arm.hand, target: hold ? hold.at : null, acc: hold ? hold.stamp.acc : null, grip: hold ? hold.grip : null, stretch: arm.stretch, k: grab.k })
        continue
      }
      const arm = curve([sx - side * z * .05, armY], [sx + side * z * .2, armY + z * .1], [hx, hy], 12)
      drawLimb(arm, ARM_W[0] * z * kw, ARM_W[1] * z * kw, tone.arms[i])
      limbSeen.push({ kind: 'arm', side: i ? 'right' : 'left', from: arm[0], to: arm.at(-1), w0: ARM_W[0] * z * kw, w1: ARM_W[1] * z * kw, fill: tone.arms[i].fill })
      seen.push({ side: i ? 'right' : 'left', shoulder: roots[i], elbow: null, hand: [hx, hy], target: null, acc: null, grip: null, stretch: 1, k: 0 })
    }
    handView.set(face, seen)
    limbView.set(face, limbSeen)
    ctx.translate(cx, foot); ctx.scale(1 + beat * .012, 1 - beat * .012); ctx.translate(-cx, -foot)
    if (gaze) {   // the eyes turn to the finger
      const fx = camera.x + (facePos(face)[0] + .5) * z, fy = camera.y + (facePos(face)[1] + .4) * z, d = Math.hypot(gaze.x - fx, gaze.y - fy) || 1
      drawFace.look = [(gaze.x - fx) / d * Math.min(1, d / (z * 2)) * .8, (gaze.y - fy) / d * Math.min(1, d / (z * 2)) * .8]
    }
    const carried = new Set(holds.filter(Boolean).map(hold => hold.stamp))
    drawStamps(ctx, body.stamps.filter(stamp => !skip.has(stamp) && !carried.has(stamp)), camera)
    drawFace.look = null
    ctx.lineJoin = 'round'
    for (const [root, elbow, hand, limbTone, kl] of late) drawLimb([...line(root, elbow, 6), ...line(elbow, hand, 7).slice(1)], ARM_W[0] * z * kl, ARM_W[1] * z * kl, limbTone)
    drawStamps(ctx, body.stamps.filter(stamp => carried.has(stamp) && !skip.has(stamp)), camera)
    const sticks = sticksOf(holds, z)
    ctx.save(); ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = Math.max(2, z * .07)
    for (const [[hx, hy], [tx, ty]] of sticks) { ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.fillStyle = '#c98b4b'; ctx.beginPath(); ctx.arc(tx, ty, z * .055, 0, Math.PI * 2); ctx.fill() }
    ctx.restore()
    performView.set(face, [...new Set(holds.filter(Boolean).map(hold => hold.stamp))].filter(stamp => performs.has(stamp)).map(stamp => performInfo(stamp, face, z, sticks)))
    for (const [, , [hx, hy], limbTone, kl] of late) { ctx.fillStyle = limbTone.fill; ctx.strokeStyle = limbTone.edge; ctx.lineWidth = Math.max(1, z * .025); ctx.beginPath(); ctx.arc(hx, hy, ARM_W[1] * z * kl / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }   // the hand over the accessory
    ctx.restore()
  }
  // characters and shimmer blocks need frames all the time (about 30 a second), but only while they exist and are seen
  let symLiveFor = null, symLiveCount = 0   // PRD-101: a shape with a face keeps frames coming, also under reduced motion (12 a second then)
  const symLive = () => { if (symLiveFor !== state.stamps) { symLiveFor = state.stamps; symLiveCount = state.stamps.filter(stamp => stamp.vector === 'acc' && stamp.face).length } return symLiveCount > 0 }
  const liveNeed = () => !document.hidden && ((guiding || living.length > 0 || (!reduced() && state.stamps.some(stamp => stamp.pattern === 4))) || performs.size > 0 || symLive())
  function live() {
    const need = liveNeed()
    // PRD-104 gentle idle (reduced motion, nothing performing or guided): a frame every 200 ms from a timer, not a 60 Hz
    // animation-frame spin. The slow sway moves about a pixel a step and the gentle blink (320 ms) is always caught; the
    // spin plus a render every 80 ms cost 253 ms of main-thread work a second on an idle 40-block scene (N20 wants <= 120)
    const slow = () => reduced() && !performs.size && !guiding
    if (need && liveRaf < 0 && !slow()) { clearTimeout(-liveRaf); liveRaf = 0 }   // a finger or a performance: back to animation frames now
    if (need && !liveRaf) { let last = 0; const tick = time => { liveRaf = 0; if (!liveNeed()) return; if (time - last > (slow() ? 190 : reduced() ? 80 : 30)) { last = time; if (!raf) render() } liveRaf = slow() ? -setTimeout(() => tick(performance.now()), 200) : requestAnimationFrame(tick) }; liveRaf = requestAnimationFrame(tick) }
    if (!need && liveRaf) { if (liveRaf < 0) clearTimeout(-liveRaf); else cancelAnimationFrame(liveRaf); liveRaf = 0 }
  }
  document.addEventListener('visibilitychange', () => live())
  calm.addEventListener('change', () => { live(); render() })
  function drawSquash(stamp, sx, sy) {
    const z = camera.zoom, w = Math.max(...stamp.cells.map(cell => cell[0])) + 1, h = Math.max(...stamp.cells.map(cell => cell[1])) + 1
    const fx0 = camera.x + (stamp.x + w / 2) * z, fy0 = camera.y + (stamp.y + h) * z
    ctx.save()
    ctx.translate(fx0, fy0); ctx.scale(sx, sy); ctx.translate(-fx0, -fy0)
    drawStamps(ctx, [stamp], camera)
    ctx.restore()
  }
  function drawScaled(stamp, scale, alpha) {
    const z = camera.zoom, w = Math.max(...stamp.cells.map(cell => cell[0])) + 1, h = Math.max(...stamp.cells.map(cell => cell[1])) + 1
    const cx = camera.x + (stamp.x + w / 2) * z, cy = camera.y + (stamp.y + h / 2) * z
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.translate(-cx, -cy)
    drawStamps(ctx, [stamp], camera)
    ctx.restore()
  }

  // PRD-88 8.4: a new child on an empty work sees a stamp shadow at (0, 2) and a finger tapping it every 1.6 s, and the
  // notice stays; the first block placed anywhere ends it for good (kept per child)
  const GUIDE_KEY = 'bengkel-balok-guided'
  let guiding = false
  function startGuide() {
    guiding = !state.stamps.length && !avatarScopedGet(GUIDE_KEY, '')
    if (guiding) notice(GUIDE_TEXT, true)
    live(); render()
  }
  function endGuide() {
    if (!guiding) return
    guiding = false
    avatarScopedSet(GUIDE_KEY, '1')
    live()
  }
  function drawGuide(now) {
    const entry = chosen()
    if (!guiding || !entry) return
    const sh = shape(entry), h = Math.max(...sh.cells.map(cell => cell[1])) + 1, w = Math.max(...sh.cells.map(cell => cell[0])) + 1
    const x = 0, y = core.GROUND_Y - h, z = camera.zoom
    const phase = reduced() ? 0 : (now % 1600) / 1600, down = phase > .35 && phase < .55
    ctx.globalAlpha = down ? .8 : .45
    drawStamps(ctx, [{ ...sh, x, y, hue, brightness, ...(pattern ? { pattern } : {}) }], camera)
    ctx.globalAlpha = 1
    ctx.strokeStyle = 'rgba(242, 193, 78, .6)'; ctx.lineWidth = 2
    ctx.strokeRect(camera.x + x * z - 3, camera.y + y * z - 3, w * z + 6, h * z + 6)
    // a plain finger: a round tip and a body, ink lines with a cream fill
    const fx = camera.x + (x + .5) * z, fy = camera.y + (core.GROUND_Y - .5) * z + (down ? 0 : -6) + z * .1
    ctx.save()
    ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.roundRect(fx - z * .16, fy, z * .32, z * .9, z * .16); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(fx, fy + z * .14, z * .1, 0, TAU); ctx.stroke()
    ctx.restore()
  }

  // keep drawing frames until the last running motion (pop, fade, camera glide) has ended
  function kick(ms) {
    animUntil = Math.max(animUntil, performance.now() + ms + 34)
    if (!raf) raf = requestAnimationFrame(frame)
  }
  function frame() {
    raf = 0
    render()
    if (performance.now() < animUntil) raf = requestAnimationFrame(frame)
  }

  // PRD-104 (owner 2026-12-21 "kok static dan tidak bergoyang2 kecil"): every character sways a little about its feet.
  // Shear s = tan(angle): up to 4 degrees on a short one (a 1x1 at 1.6 moved 3 px: not seen), less on a tall one so the
  // top moves at most .22 cell; a second harmonic keeps it
  // from looking mechanical. Gentle (reduced motion): 40 % and 1.5 x slower. Measured before: 0 px sideways below 6 tall.
  const IDLE_AMP = 1
  function idleSway(phase, height, now) {
    const g = reduced(), ang = Math.min(4 * Math.PI / 180, Math.atan(.22 / Math.max(1, height))) * IDLE_AMP * (g ? .4 : 1)
    const t = now / (2900 * (g ? 1.5 : 1) / TAU) + phase
    return Math.tan(ang) * (Math.sin(t) + .25 * Math.sin(2.3 * t + phase)) / 1.25
  }
  const swayOf = (body, now) => idleSway(body.x0 * .37 + body.y1 * .61, body.y1 - body.y0, now)
  // a fidget every 9 s per character, staggered by its place in the line-up (so two never fidget together): a shrug,
  // a foot tap or a lean, 900 ms. Not in gentle. Returns { kind, k } with k 0..1..0, or null
  const FIDGET_EVERY = 9000, FIDGET_MS = 900
  function fidgetOf(body, now) {
    if (reduced()) return null
    const i = Math.max(0, living.indexOf(body)), seed = mix32(body.x0, body.y1)
    const t = (now + 9000 - (i * 2300 + seed % 900) % FIDGET_EVERY) % FIDGET_EVERY
    if (t >= FIDGET_MS) return null
    const slot = Math.floor((now - i * 2300) / FIDGET_EVERY)
    return { kind: ['shrug', 'tap', 'lean'][mix32(seed, slot) % 3], k: Math.sin(Math.PI * t / FIDGET_MS) }
  }
  // selection holds a character still (v66.26); when it is let go the motion eases back in over 400 ms (no jump)
  const freed = new WeakMap()
  function liveK(body, still, now) {
    const f = body.faces[0]
    if (still) { freed.set(f, -1); return 0 }
    let t = freed.get(f)
    if (t === -1) { t = now; freed.set(f, t) }
    if (t === undefined) return 1
    const k = Math.min(1, (now - t) / 400)
    if (k >= 1) freed.delete(f)
    return 1 - (1 - k) * (1 - k)
  }

  // what a finger carries (or what is settling into its square): { set, x, y } in pixels
  function liftedNow(now) {
    if (gesture?.drag) return { set: gesture.drag.set, x: gesture.drag.ox, y: gesture.drag.oy }
    if (!settle) return null
    const k = Math.min(1, (now - settle.t) / SETTLE_MS)
    if (k >= 1) { settle = null; return null }
    return { set: settle.set, x: settle.ox * (1 - ease(k)), y: settle.oy * (1 - ease(k)) }
  }

  function drawLifted(lift, lifted) {
    const z = camera.zoom, dragging = !!gesture?.drag
    if (dragging) {   // where it will land
      const sx = Math.round(lift.x / z), sy = Math.round(lift.y / z)
      ctx.fillStyle = 'rgba(245, 158, 11, .30)'
      for (const stamp of lifted) {
        if (stamp.vector === 'block') for (const [dx, dy] of stamp.cells) ctx.fillRect(camera.x + (stamp.x + dx + sx) * z + 1, camera.y + (stamp.y + dy + sy) * z + 1, z - 2, z - 2)
      }
      if (gesture.drag.face) {   // v66.20: exactly where the face will land, gold while it can stay there
        const f = lifted[0], to = faceDrop(f, lift.x, lift.y), size = (f.scale || 1) * z
        ctx.strokeStyle = to ? GOLD : '#9a7b62'; ctx.lineWidth = 3
        const at = to ? [to.x + to.fx, to.y + to.fy] : [facePos(f)[0] + lift.x / z, facePos(f)[1] + lift.y / z]
        ctx.strokeRect(camera.x + (at[0] + .5) * z - size / 2 + 1.5, camera.y + (at[1] + .5) * z - size / 2 + 1.5, size - 3, size - 3)
      }
      ctx.fillStyle = 'rgba(43, 29, 20, .22)'   // a soft shadow says "lifted"
      for (const stamp of lifted) {
        if (stamp.vector === 'block') for (const [dx, dy] of stamp.cells) ctx.fillRect(camera.x + (stamp.x + dx) * z + lift.x + 3, camera.y + (stamp.y + dy) * z + lift.y + 5, z, z)
      }
    }
    ctx.save()
    ctx.translate(lift.x, lift.y)
    drawStamps(ctx, lifted, camera)
    ctx.restore()
  }

  // landing effects: a ring that grows and fades (the ring is gold, never white), a few sparks, a burst every ten blocks
  function addFx(kind, x, y, w = 1, h = 1) {
    fx.push({ kind, x, y, w, h, t: performance.now() })
    kick(kind === 'sparkle' ? 700 : kind === 'burst' ? FX_MS * 1.6 : FX_MS)
  }
  function drawFx(now) {
    const z = camera.zoom, calmly = reduced()
    const life = e => e.kind === 'sparkle' ? (calmly ? 400 : 700) : calmly ? 120 : e.kind === 'burst' ? FX_MS * 1.6 : FX_MS
    fx = fx.filter(e => now - e.t < life(e))
    for (const e of fx) {
      const k = (now - e.t) / life(e), f = ease(k)
      const cx = camera.x + (e.x + e.w / 2) * z, cy = camera.y + (e.y + e.h / 2) * z
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - k)
      if (e.kind === 'ring') {
        const grow = calmly ? 1.04 : 1 + .4 * f
        ctx.translate(cx, cy); ctx.scale(grow, grow)
        ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(2.5, z * .09) / grow
        ctx.beginPath(); ctx.roundRect(-e.w * z / 2, -e.h * z / 2, e.w * z, e.h * z, z * .16); ctx.stroke()
      } else if (e.kind === 'sparkle') {   // F2: 10 sparks, from the four corners of the shape (at most 12)
        const corners = [[0, 0], [e.w, 0], [0, e.h], [e.w, e.h]]
        for (let i = 0; i < 10; i++) {
          const [ox, oy] = corners[i % 4], angle = Math.atan2(oy - e.h / 2, ox - e.w / 2) + (i - 4.5) * .22, reach = (calmly ? 0 : .7 * f) * z
          const size = Math.max(2.5, z * .09) * (1 - k * .5)
          ctx.save()
          ctx.translate(camera.x + (e.x + ox) * z + Math.cos(angle) * reach, camera.y + (e.y + oy) * z + Math.sin(angle) * reach)
          ctx.rotate(Math.PI / 4); ctx.fillStyle = [GOLD, GREEN, SKY, ROSE][i % 4]; ctx.fillRect(-size, -size, size * 2, size * 2)
          ctx.restore()
        }
      } else if (e.kind === 'dust') {   // PRD-88 8.7: 4 small wood-coloured squares puff out from both feet
        if (calmly) { ctx.restore(); continue }
        ctx.globalAlpha = .6 * (1 - k); ctx.fillStyle = PAINT.dust
        const foot = camera.y + (e.y + e.h) * z, size = Math.max(2, z * .07)
        for (let i = 0; i < 4; i++) {
          const side = i < 2 ? -1 : 1, px = camera.x + (e.x + (side < 0 ? 0 : e.w)) * z + side * (4 + (i % 2 ? 10 : 4) * f) * z / 40
          ctx.fillRect(px - size / 2, foot - size - (i % 2 ? 6 : 3) * f * z / 40, size, size)
        }
      } else if (!calmly) {
        const n = e.kind === 'burst' ? 14 : 7
        for (let i = 0; i < n; i++) {
          const angle = i * TAU / n + e.x * .7, reach = (Math.max(e.w, e.h) * .5 + (e.kind === 'burst' ? .5 + .35 * (i % 3) : .25 + .2 * (i % 3))) * z * f
          const size = Math.max(2.5, z * .085) * (1 - k * .5)
          ctx.save()
          ctx.translate(cx + Math.cos(angle) * (e.w * z * .5 + reach), cy + Math.sin(angle) * (e.h * z * .5 + reach) - (e.kind === 'burst' ? z * .6 * f : 0))
          ctx.rotate(angle + Math.PI / 4)
          ctx.fillStyle = [GOLD, ROSE, GREEN, SKY][i % 4]
          ctx.fillRect(-size, -size, size * 2, size * 2)
          ctx.restore()
        }
      }
      ctx.restore()
    }
  }
  // the stack counter: how many blocks the tower holds now, rising a little and fading
  function drawChip(now) {
    if (!towerChip) return
    const life = reduced() ? 700 : CHIP_MS, k = (now - towerChip.t) / life
    if (k >= 1) { towerChip = null; return }
    const z = camera.zoom, label = String(towerChip.n), size = Math.max(14, Math.min(22, z * .55))
    ctx.save()
    ctx.globalAlpha = k < .7 ? 1 : 1 - (k - .7) / .3
    ctx.font = '800 ' + size + 'px Nunito, system-ui, sans-serif'
    const w = ctx.measureText(label).width + size * 1.1, h = size * 1.5
    const x = camera.x + towerChip.x * z - w / 2, y = camera.y + towerChip.y * z - h - z * .45 - (reduced() ? 0 : z * .35 * ease(Math.min(1, k * 4)))
    ctx.fillStyle = INK
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill()
    ctx.fillStyle = '#fbf1dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(label, x + w / 2, y + h / 2 + 1)
    ctx.restore()
  }

  // ---- PRD-88 phase 88-2: count a character (F1), magic shapes (F2) ---------------------------------------------
  // F1: a tap on a character with the Cap tool lights its cells one by one, bottom-left first, with a number in each
  // and a note a step higher each time; the reading line then says "13 kotak: 1 puluhan 3 satuan". No block is placed.
  let counting = null
  const SCALE = [0, 2, 4, 5, 7, 9, 11]
  function placeValue(n) { const t = Math.floor(n / 10), o = n % 10; return t ? t + ' puluhan ' + o + ' satuan' : o + ' satuan' }
  function startCount(body) {
    const cells = body.cells.slice().sort((a, b) => b.y - a.y || a.x - b.x), step = cells.length > 20 ? 90 : 160, t = performance.now()
    counting = { cells, step, t, n: cells.length, faces: body.faces, said: false }
    for (const face of body.faces) talk.set(face, t + cells.length * step + 300)
    cells.forEach((cell, k) => setTimeout(() => { if (counting && counting.t === t) tone(262 * Math.pow(2, (Math.floor(k / 7) * 12 + SCALE[k % 7]) / 12 % 3)) }, k * step))
    kick(cells.length * step + 1600)
  }
  function drawCount(now) {
    if (!counting) return
    const z = camera.zoom, k = Math.floor((now - counting.t) / counting.step) + 1, shown = Math.min(counting.n, k)
    if (shown >= counting.n && !counting.said) {
      counting.said = true
      const line = counting.n + ' kotak: ' + placeValue(counting.n)
      notice(line); say(line)
    }
    if (now - counting.t > counting.n * counting.step + 1400) { counting = null; return }
    ctx.save()
    ctx.font = '800 ' + Math.max(11, Math.round(z * .42)) + 'px Nunito, system-ui, sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (let i = 0; i < shown; i++) {
      const c = counting.cells[i], x = camera.x + c.x * z, y = camera.y + c.y * z, fresh = i === shown - 1 && shown < counting.n
      ctx.fillStyle = fresh ? 'rgba(245, 158, 11, .55)' : 'rgba(251, 241, 220, .62)'
      ctx.beginPath(); ctx.roundRect(x + z * .12, y + z * .12, z * .76, z * .76, z * .18); ctx.fill()
      ctx.fillStyle = INK
      ctx.fillText(String(i + 1), x + z / 2, y + z / 2 + 1)
    }
    ctx.restore()
  }

  // F2: after every change each block group is checked for a square n x n (n >= 2), a rectangle a x b, or a stair
  // 1..k (k >= 3) standing on its lowest row. A new shape gets a label for 1.6 s and 10 sparkles from its corners; the
  // same shape is not celebrated twice in a row; each kind gives its badge the first time.
  let shapeChip = null, lastShape = '', shapesBefore = new Set(), tantangan = null   // tantangan: the PRD-103 card (set below)
  function shapeOf(cells) {
    const xs = cells.map(c => c.x), ys = cells.map(c => c.y), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1
    const w = x1 - x0, h = y1 - y0, n = cells.length
    if (n === w * h && w >= 2 && h >= 2) {
      const a = Math.min(w, h), b = Math.max(w, h)
      return w === h ? { kind: 'persegi', text: 'Persegi ' + w + ' x ' + w + ' = ' + n, x0, y0, w, h }
        : { kind: 'persegi_panjang', text: 'Persegi panjang ' + a + ' x ' + b + ' = ' + n, x0, y0, w, h }
    }
    if (w >= 3 && n === w * (w + 1) / 2 && h === w) {
      const keys = new Set(cells.map(c => c.x + ',' + c.y))
      const col = x => { let k = 0; while (keys.has(x + ',' + (y1 - 1 - k))) k++; return k }
      const up = Array.from({ length: w }, (_, i) => col(x0 + i))
      const rising = up.every((v, i) => v === i + 1), falling = up.every((v, i) => v === w - i)
      if (rising || falling) return { kind: 'tangga', text: 'Tangga ' + Array.from({ length: w }, (_, i) => i + 1).join(' + ') + ' = ' + n, x0, y0, w, h }
    }
    return null
  }
  function checkShapes() {
    const now = new Set(), found = []
    for (const cells of groups) {
      const sh = shapeOf(cells)
      if (!sh) continue
      const sig = sh.text + '@' + sh.x0 + ',' + sh.y0
      now.add(sig)
      if (!shapesBefore.has(sig)) found.push(sh)
    }
    shapesBefore = now
    const sh = found[0]
    if (!sh || sh.text === lastShape) return
    lastShape = sh.text
    shapeChip = { text: sh.text, x: sh.x0 + sh.w / 2, y: sh.y0, t: performance.now() }
    addFx('sparkle', sh.x0, sh.y0, sh.w, sh.h)
    notice(sh.text); say(sh.text)
    setTimeout(() => tone(784), 60); setTimeout(() => tone(988), 150)
    award('bentuk_' + sh.kind)
    kick(1600)
  }
  function drawShapeChip(now) {
    if (!shapeChip) return
    const k = (now - shapeChip.t) / 1600
    if (k >= 1) { shapeChip = null; return }
    const z = camera.zoom, size = Math.max(14, Math.min(20, z * .5))
    ctx.save()
    ctx.globalAlpha = k < .75 ? 1 : 1 - (k - .75) / .25
    ctx.font = '800 ' + size + 'px Nunito, system-ui, sans-serif'
    const w = ctx.measureText(shapeChip.text).width + size * 1.2, h = size * 1.6
    const x = Math.max(4, Math.min(width - w - 4, camera.x + shapeChip.x * z - w / 2)), y = Math.max(4, camera.y + shapeChip.y * z - h - z * .5)
    ctx.fillStyle = '#1e7a3c'
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill()
    ctx.fillStyle = '#fbf1dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(shapeChip.text, x + w / 2, y + h / 2 + 1)
    ctx.restore()
  }

  // ---- PRD-88 phase 88-5 ------------------------------------------------------------------------------------
  // F8 (button VFX, 2026-11-17 sakuga style) is the shared press feedback of games/data/dunia-sakuga.js (PRD-46), which
  // already decorates every Bengkel button from one overlay canvas: a second burst here would draw two effects per press.
  // step 8: a faint vignette at the paper's edges (opacity .06) and, at night, the warm pool of a desk lamp
  function drawFinish() {
    const g = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * .35, width / 2, height / 2, Math.hypot(width, height) * .6)
    g.addColorStop(0, 'rgba(43, 29, 20, 0)'); g.addColorStop(1, 'rgba(43, 29, 20, .06)')
    ctx.fillStyle = g; ctx.fillRect(0, 0, width, height)
    if (night) {
      const l = ctx.createRadialGradient(width * .15, 0, 0, width * .15, 0, Math.max(width, height) * .8)
      l.addColorStop(0, 'rgba(255, 201, 60, .10)'); l.addColorStop(1, 'rgba(255, 201, 60, 0)')
      ctx.fillStyle = l; ctx.fillRect(0, 0, width, height)
    }
  }

  const shown = {}
  function setText(id, text) { if (shown[id] !== text) { shown[id] = text; $(id).textContent = text } }
  function render() {
    const now = performance.now()
    renderNo++; symView = []
    if (glide) {
      const k = Math.min(1, (now - glide.t) / GLIDE_MS), e = ease(k)
      for (const key of ['x', 'y', 'zoom']) camera[key] = glide.from[key] + (glide.to[key] - glide.from[key]) * e
      if (k >= 1) glide = null
      $('zoom').value = $('zoom-value').value = Math.round(camera.zoom)
    }
    const point = cursor()
    ctx.fillStyle = PAINT.paper
    ctx.fillRect(0, 0, width, height)
    if (grid) drawGrid()
    drawGround()
    drawShadows(state.stamps)
    const present = new Set(state.stamps), lift = liftedNow(now), lifted = lift ? [...lift.set].filter(stamp => present.has(stamp)) : []
    const popping = state.stamps.filter(stamp => now - (born.get(stamp) ?? -1e9) < POP_MS)
    if (fall && now - fall.t >= fall.end) fall = null
    const dropping = fall ? state.stamps.filter(stamp => fall.dur.has(stamp) && now - fall.t < fall.dur.get(stamp)) : []
    const squashing = fall ? state.stamps.filter(stamp => fall.dur.has(stamp) && now - fall.t >= fall.dur.get(stamp) && now - fall.t < fall.dur.get(stamp) + SQUASH_MS) : []
    const skip = new Set(popping.concat(lifted, dropping, squashing))
    drawStamps(ctx, skip.size || alive.size ? state.stamps.filter(stamp => !skip.has(stamp) && !alive.has(stamp)) : state.stamps, camera)
    for (const body of living) drawBody(body, now, skip)
    if (dropping.length) {   // PRD-86: the fall is a translate only, accelerating like a dropped block
      // PRD-88 8.7: each stamp falls for 220 ms x sqrt(rows), at most 600 ms, still accelerating
      for (const stamp of dropping) { const k = Math.min(1, (now - fall.t) / fall.dur.get(stamp)), left = 1 - k * k; ctx.save(); ctx.translate(0, -fall.dy.get(stamp) * camera.zoom * left); drawStamps(ctx, [stamp], camera); ctx.restore() }
    }
    for (const stamp of squashing) {   // landed: squashes 120 ms from its foot, then eases back to its own shape
      const back = 1 - ease((now - fall.t - fall.dur.get(stamp)) / SQUASH_MS)
      drawSquash(stamp, 1 + .06 * back, 1 - .1 * back)
    }
    for (const stamp of popping) drawScaled(stamp, .6 + .4 * ease((now - born.get(stamp)) / POP_MS), 1)
    if (lifted.length) drawLifted(lift, lifted)
    gone = gone.filter(item => now - item.t < FADE_MS)
    for (const item of gone) { const k = (now - item.t) / FADE_MS; drawScaled(item.stamp, 1 - .35 * k, 1 - k) }
    drawFinish()
    drawFx(now)
    drawCount(now)
    drawPairs(now)
    drawChip(now)
    drawShapeChip(now)
    drawNums(now)
    tantangan?.draw(ctx, camera)
    drawMedal(now)
    drawGuide(now)
    const ghost = preview()
    if (ghost) {
      ctx.globalAlpha = .54
      drawStamps(ctx, [ghost], camera)
      ctx.globalAlpha = 1
    }
    if (tool === 'face' && pendingFace && hovering && !gesture && core.hitBlock(state, point.x, point.y) >= 0 && !faceAt(pointer)) {   // the block the face would stick to
      ctx.fillStyle = 'rgba(245, 158, 11, .25)'
      ctx.fillRect(camera.x + point.x * camera.zoom, camera.y + point.y * camera.zoom, camera.zoom, camera.zoom)
      ctx.globalAlpha = .62
      drawStamps(ctx, [{ key: 'face-custom', vector: 'face-custom', x: point.x, y: point.y, hue, brightness, cells: [[0, 0]], parts: pendingFace.parts, still: true }], camera)
      ctx.globalAlpha = 1
    }
    if (tool === 'face' && selectedFace && present.has(selectedFace) && !lifted.includes(selectedFace)) {   // which face the + and - belong to
      const z = camera.zoom, scale = tween && tween.stamp === selectedFace ? tween.from + (tween.to - tween.from) * ease(Math.min(1, (now - tween.t) / TWEEN_MS)) : selectedFace.scale || 1
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.setLineDash([7, 5])
      ctx.strokeRect(camera.x + (facePos(selectedFace)[0] + .5 - scale / 2) * z - 3, camera.y + (facePos(selectedFace)[1] + .5 - scale / 2) * z - 3, scale * z + 6, scale * z + 6)
      ctx.setLineDash([])
    }
    // PRD-88 8.11: the read-out is written only when its text changes (each write cost a style recalc per frame)
    setText('coords', point.x + ', ' + point.y)
    const group = groups.find(cells => cells.some(cell => cell.x === point.x && cell.y === point.y))
    setText('count', group ? group.length + ' kotak' : '')
    setText('stamp-name', tool === 'face' ? 'Wajah' + (pendingFace ? ': ' + pendingFace.name : '') : toolNames[tool] || chosen()?.name || 'Memuat katalog')
    drawAccOverlay()
    updateHandle()
    updateNumHandle()
    updateAccHandle()
  }

  // legacy faces blink and every face changes mood: redraw only when one of those changes
  setInterval(() => {
    if (document.hidden || !state.stamps.some(isFace)) return   // PRD-88 8.11: no face, no work
    const now = performance.now()
    const key = state.stamps.filter(stamp => isFace(stamp)).map(stamp => stamp.vector === 'face-custom' ? faceState(stamp, now).mood : !reduced() && shutNow(stamp) ? 'shut' : '').join(' ')
    if (key !== blinkKey) { blinkKey = key; render() }
  }, 60)

  function resize() {
    const rect = canvas.getBoundingClientRect()
    camera.x += (rect.width - width) / 2
    camera.y += (rect.height - height) / 2
    width = rect.width
    height = rect.height
    if (!fitted && width > 0 && height > 0) {   // first layout: a grid square a finger can hit, on any screen
      fitted = true
      camera.zoom = clamp(Math.round(Math.min(width, height) / 9), 40, 52)   // PRD-88 8.10: 40 px at least, a child's finger
      $('zoom').value = $('zoom-value').value = camera.zoom
    }
    const ratio = Math.min(2, devicePixelRatio || 1)   // PRD-88 8.11: a DPR 3 phone drew 3x3 pixels per CSS pixel each frame
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    render()
  }

  function zoomTo(zoom, anchor, target = anchor, before = { ...camera }) {
    glide = null
    camera.zoom = clamp(zoom, ZOOM_MIN, ZOOM_MAX)   // fractions while pinching: no jumps
    camera.x = target.x - (anchor.x - before.x) * camera.zoom / before.zoom
    camera.y = target.y - (anchor.y - before.y) * camera.zoom / before.zoom
    $('zoom').value = $('zoom-value').value = Math.round(camera.zoom)
    render()
  }

  // buttons move the camera over GLIDE_MS instead of jumping
  function glideTo(to) {
    const from = glide ? glide.to : { ...camera }
    const next = { x: to.x ?? from.x, y: to.y ?? from.y, zoom: to.zoom ?? from.zoom }
    if (reduced()) { glide = null; Object.assign(camera, next); $('zoom').value = $('zoom-value').value = Math.round(camera.zoom); return render() }
    glide = { from: { ...camera }, to: next, t: performance.now() }
    kick(GLIDE_MS)
  }
  function zoomStep(factor) {
    const from = glide ? glide.to : camera, zoom = clamp(Math.round(from.zoom * factor), ZOOM_MIN, ZOOM_MAX), c = { x: width / 2, y: height / 2 }
    glideTo({ zoom, x: c.x - (c.x - from.x) * zoom / from.zoom, y: c.y - (c.y - from.y) * zoom / from.zoom })
  }

  function setTool(next) {
    tool = next
    for (const [name, id] of Object.entries(TOOL_BUTTON)) $(id).setAttribute('aria-pressed', name === tool)
    canvas.toggleAttribute('data-pan', tool === 'pan')
    canvas.dataset.tool = tool
    document.querySelector('.readout').dataset.tool = tool   // PRD-88 7.4: the read-out's rim names the tool
    $('rotate').disabled = tool !== 'stamp'
    if (tool !== 'face') selectedFace = null
    if (tool !== 'number') selectedNum = null
    if (tool !== 'accessory') { selectedAcc = null; pendingAcc = null }
    render()
  }

  function ink(nextHue, nextBrightness) {
    hue = nextHue
    brightness = nextBrightness
    $('hue').value = hueSlider(Math.min(hue, 100)); $('hue-value').value = hue === NEUTRAL ? 'netral' : $('hue').value
    $('brightness').value = $('brightness-value').value = brightness
    pots()
    shelf()
    render()
  }

  function select(index) {
    if (!entries.length) return
    active = (index + entries.length) % entries.length
    rotation = 0
    shelf()
    setTool('stamp')
  }

  function notice(message, stay) {
    clearTimeout(noticeTimer)
    const bar = $('notice')
    bar.textContent = message
    place_notice(bar)
    bar.classList.remove('in'); void bar.offsetWidth; bar.classList.add('in')   // restarts the 160 ms rise (opacity + transform)
    if (!stay) noticeTimer = setTimeout(() => { bar.textContent = guiding ? GUIDE_TEXT : '' }, 2700)   // the guide's sentence comes back while it runs
  }

  // PRD-88 7.5: the notice sits at the foot of the paper unless the building's screen box reaches there; then it
  // goes to the top, under the read-out (data-at tells the gate which)
  function place_notice(bar) {
    const z = camera.zoom, cells = [...core.occupied(state).values()]
    bar.dataset.at = 'bottom'; bar.style.removeProperty('top'); bar.style.removeProperty('bottom')
    if (!cells.length) return
    const top = Math.min(...cells.map(c => camera.y + c.y * z)), bottom = Math.max(...cells.map(c => camera.y + (c.y + 1) * z))
    const left = Math.min(...cells.map(c => camera.x + c.x * z)), right = Math.max(...cells.map(c => camera.x + (c.x + 1) * z))
    const r = bar.getBoundingClientRect(), w = canvas.getBoundingClientRect(), nb = { top: r.top - w.top, bottom: r.bottom - w.top, left: r.left - w.left, right: r.right - w.left }
    const meets = b => b.top < bottom && b.bottom > top && b.left < right && b.right > left
    if (!meets(nb)) return
    const ro = document.querySelector('.readout').getBoundingClientRect(), y = Math.round(ro.bottom - w.top + 6), h = r.height
    if (meets({ top: y, bottom: y + h, left: nb.left, right: nb.right })) return   // both meet: stay at the foot
    bar.dataset.at = 'top'; bar.style.top = y + 'px'; bar.style.bottom = 'auto'
  }
  // PRD-84: a polite live region for screen readers, apart from the visible notice (what a face just did)
  function say(message) { $('announce').textContent = message }
  const partWords = parts => parts.pic ? 'gambar versi ' + parts.pic[0] + ' nomor ' + picLabel(parts.pic) : 'mata ' + PART_NAMES.eye[parts.eye].toLowerCase() + ', mulut ' + PART_NAMES.mouth[parts.mouth].toLowerCase() +
    (parts.brow && parts.brow !== 'none' ? ', alis ' + PART_NAMES.brow[parts.brow].toLowerCase() : '') +
    (parts.topper && parts.topper !== 'none' ? ', ' + PART_NAMES.topper[parts.topper].toLowerCase() : '') +
    (parts.cheek && parts.cheek !== 'blush' && parts.cheek !== 'none' ? ', ' + PART_NAMES.cheek[parts.cheek].toLowerCase() : '')

  function readSlots() {
    try {
      const saved = JSON.parse(avatarScopedGet(SAVE_KEY, 'null'))
      if (Number.isInteger(saved?.slot) && saved.slot >= 0 && saved.slot < OLD_COUNT &&
          Array.isArray(saved.slots) && saved.slots.length === OLD_COUNT) {
        slot = saved.slot
        slots = [...saved.slots.map(value => typeof value === 'string' ? value : null), ...slots.slice(OLD_COUNT)]
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
    try {
      const extra = JSON.parse(avatarScopedGet(EXTRA_KEY, 'null'))
      if (Array.isArray(extra?.slots) && extra.slots.length === SLOT_COUNT - OLD_COUNT) {
        slots = [...slots.slice(0, OLD_COUNT), ...extra.slots.map(value => typeof value === 'string' ? value : null)]
        if (Number.isInteger(extra.cur) && extra.cur >= OLD_COUNT && extra.cur < SLOT_COUNT) slot = extra.cur
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
    state = core.restore(slots[slot])
    groups = core.groups(state)
    census()
    shapesBefore = new Set(groups.map(shapeOf).filter(Boolean).map(sh => sh.text + '@' + sh.x0 + ',' + sh.y0))   // shapes already built are not celebrated again
  }

  function save() {
    slots = slots.map((value, index) => index === slot ? core.serialise(state) : value)
    const old = avatarScopedSet(SAVE_KEY, JSON.stringify({ slot: slot < OLD_COUNT ? slot : 0, slots: slots.slice(0, OLD_COUNT) }))
    const extra = avatarScopedSet(EXTRA_KEY, JSON.stringify({ cur: slot >= OLD_COUNT ? slot : null, slots: slots.slice(OLD_COUNT) }))
    return old && extra
  }

  // a character = a connected block group with at least one face on it; its stamps move together
  function census() {
    const faces = state.stamps.filter(stamp => isFace(stamp))
    living = []; alive = new Set()
    if (!faces.length) return
    for (const cells of groups) {
      const keys = new Set(cells.map(cell => cell.x + ',' + cell.y))
      const on = stamp => stamp.cells.some(([dx, dy]) => keys.has((stamp.x + dx) + ',' + (stamp.y + dy)))
      const mine = faces.filter(on)
      if (!mine.length) continue
      const stamps = state.stamps.filter(stamp => stamp.vector === 'block' ? keys.has((stamp.x + stamp.cells[0][0]) + ',' + (stamp.y + stamp.cells[0][1])) : on(stamp))
      const xs = cells.map(cell => cell.x), ys = cells.map(cell => cell.y)
      const body = { stamps, faces: mine, cells, keys, x0: Math.min(...xs), x1: Math.max(...xs) + 1, y0: Math.min(...ys), y1: Math.max(...ys) + 1, hue: (cells.find(cell => cell.stamp.vector === 'block') || cells[0]).stamp.hue, brightness: (cells.find(cell => cell.stamp.vector === 'block') || cells[0]).stamp.brightness }
      living.push(body)
      for (const stamp of stamps) alive.add(stamp)
    }
  }

  // the shared reward book (PRD-22): one badge per milestone, the first time this child reaches it
  const BADGE_KEY = 'bengkel-balok-badges'
  const BADGES = {
    balok_pertama: 'Balok pertama terpasang', petak_20: 'Bangunan 20 petak', petak_100: 'Bangunan 100 petak',
    corak_pertama: 'Balok bercorak pertama', tokoh_pertama: 'Tokoh balok pertama', tokoh_tiga: 'Tiga tokoh balok',
    tokoh_tumbuh: 'Tokoh balok bertambah besar', wajah_pertama: 'Wajah pertama menempel', karya_disimpan: 'Karya pertama disimpan', karya_diunduh: 'Karya diunduh sebagai gambar',
    bentuk_persegi: 'Persegi pertama', bentuk_persegi_panjang: 'Persegi panjang pertama', bentuk_tangga: 'Tangga pertama', tantangan_pertama: 'Tantangan balok pertama',
    // PRD-103: one badge the first time a family is finished, one for each level reached
    tantang_hitung: 'Tantangan Hitung pertama', tantang_hitung_2: 'Hitung tingkat 2', tantang_hitung_3: 'Hitung tingkat 3',
    tantang_susun: 'Tantangan Susun pertama', tantang_susun_2: 'Susun tingkat 2', tantang_susun_3: 'Susun tingkat 3',
    tantang_gabung: 'Tantangan Gabung pertama', tantang_gabung_2: 'Gabung tingkat 2', tantang_gabung_3: 'Gabung tingkat 3'
  }
  function earned() {
    try { const list = JSON.parse(avatarScopedGet(BADGE_KEY, '[]')); return Array.isArray(list) ? list : [] } catch (error) { return [] }
  }
  function award(milestone) {
    const list = earned()
    if (!BADGES[milestone] || list.includes(milestone)) return
    avatarScopedSet(BADGE_KEY, JSON.stringify(list.concat(milestone)))
    try { if (globalThis.DuniaEmit) DuniaEmit('reward', { id: 'bengkel_' + milestone, kind: 'badge', src: 'bengkel', title: BADGES[milestone] }) } catch (error) { /* the book is optional: the build stays */ }
    notice('Lencana baru di buku koleksi: ' + BADGES[milestone])
    say('Lencana baru: ' + BADGES[milestone])
    celebrate(milestone)
  }
  function milestones(grew) {
    const cells = groups.reduce((n, group) => n + group.length, 0)
    if (state.stamps.length) award('balok_pertama')
    if (cells >= 20) award('petak_20')
    if (cells >= 100) award('petak_100')
    if (state.stamps.some(stamp => stamp.pattern)) award('corak_pertama')
    if (living.length) award('tokoh_pertama')
    if (living.length >= 3) award('tokoh_tiga')
    if (state.stamps.some(stamp => stamp.vector === 'face-custom')) award('wajah_pertama')
    if (grew) award('tokoh_tumbuh')
  }

  function change(next) {
    if (state === next) return
    const before = living
    state = next
    groups = core.groups(state)
    census()
    // a character that just grew hops for joy
    let grew = false
    for (const body of living) { const old = before.find(b => b.faces.some(face => body.faces.includes(face))); if (old && body.cells.length > old.cells.length) { grew = true; cheer(body.faces); if (!reduced()) hops.set(body.faces[0], performance.now()) } }
    if (state.stamps.length) endGuide()
    live()
    if (!save()) notice('Penyimpanan perangkat tidak tersedia')
    milestones(grew)
    checkShapes()
    tantangan?.changed()
    render()
  }

  // PRD-88 8.6 / 8.5: the box around every stamp cell (null when the paper is empty)
  function bounds(stamps) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const stamp of stamps) for (const [dx, dy] of stamp.cells || [[0, 0]]) {
      x0 = Math.min(x0, stamp.x + dx); y0 = Math.min(y0, stamp.y + dy); x1 = Math.max(x1, stamp.x + dx); y1 = Math.max(y1, stamp.y + dy)
    }
    return x0 === Infinity ? null : { x0, y0, x1, y1 }
  }
  // the whole work on its paper, fitted to a box of w x h at a cell size of at most `most` (the floor line if it shows)
  function drawWork(g, stamps, w, h, most, edge = 1) {
    const b = bounds(stamps)
    g.fillStyle = PAINT.paper; g.fillRect(0, 0, w, h)
    if (!b) return null
    const cols = b.x1 - b.x0 + 1 + edge * 2, rows = b.y1 - b.y0 + 1 + edge * 2
    const zoom = Math.min(most, w / cols, h / rows), x = (w - cols * zoom) / 2 - (b.x0 - edge) * zoom, y = (h - rows * zoom) / 2 - (b.y0 - edge) * zoom
    if (core.GROUND_Y >= b.y0 - edge && core.GROUND_Y <= b.y1 + edge + 1) {
      g.fillStyle = PAINT.groundLine; g.fillRect(0, Math.round(y + core.GROUND_Y * zoom) - 1, w, 2)
    }
    drawStamps(g, stamps, { zoom, x, y })
    return zoom
  }
  function exportPNG() {
    const b = bounds(state.stamps)
    if (!b) return notice('Belum ada balok')
    const cols = b.x1 - b.x0 + 3, rows = b.y1 - b.y0 + 3
    const cell = Math.max(1, Math.min(clamp(Math.round(camera.zoom), 24, 48), Math.floor(2048 / Math.max(cols, rows))))
    const surface = document.createElement('canvas')
    surface.width = cols * cell
    surface.height = rows * cell
    drawWork(surface.getContext('2d'), state.stamps, surface.width, surface.height, cell)
    surface.toBlob(blob => {
      if (!blob) return notice('Gambar belum dapat dibuat')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'bengkel-balok.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      award('karya_diunduh')
    })
  }

  // PRD-88 8.5: the Karya sheet. Three cards with a picture of each work; the open one glows gold
  function slotStamps(n) {
    if (n === slot) return state.stamps
    try { return slots[n] ? core.restore(slots[n]).stamps : [] } catch (error) { return [] }
  }
  function slotThumb(n) {
    const thumb = document.createElement('canvas'), stamps = slotStamps(n)
    thumb.width = 160; thumb.height = 110; thumb.setAttribute('aria-hidden', 'true')
    const g = thumb.getContext('2d')
    if (!drawWork(g, stamps, 160, 110, 22)) {   // an empty place: paper, a floor line and a plus to start anew
      g.fillStyle = PAINT.groundLine; g.fillRect(0, 84, 160, 2)
      g.strokeStyle = PAINT.line === undefined ? '#2B1D14' : getComputedStyle(document.documentElement).getPropertyValue('--bb-ink').trim() || '#2B1D14'
      g.lineWidth = 4; g.lineCap = 'round'
      g.beginPath(); g.moveTo(80, 28); g.lineTo(80, 64); g.moveTo(62, 46); g.lineTo(98, 46); g.stroke()
    }
    return thumb
  }
  function openSlot(n) {
    save()
    slot = n
    state = core.restore(slots[slot])
    groups = core.groups(state)
    census(); live()
    if (!save()) notice('Penyimpanan perangkat tidak tersedia')
    render()
  }
  let replacing = false, replacePick = -1
  function newPaper() {
    save()
    const free = [...Array(SLOT_COUNT).keys()].find(n => !slotStamps(n).length)
    if (free !== undefined) {
      if (free !== slot) openSlot(free)
      saveDialog.close()
      notice('Kertas baru di tempat ' + (free + 1))
      tock()
      return
    }
    replacing = true; replacePick = -1
    karyaSheet()
    saveDialog.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' })   // the sheet was scrolled down to this button; the hint is at its top
    notice('Tempat penuh. Pilih karya yang mau ditimpa')
    tone(440)
  }
  function replaceSlot(n) {
    if (replacePick !== n) {   // the first tap only marks it: a work is never lost to one stray tap
      replacePick = n
      karyaSheet()
      notice('Ketuk sekali lagi untuk menimpa karya ' + (n + 1))
      tone(494)
      return
    }
    slots = slots.map((value, index) => index === n ? null : value)
    if (n === slot) { state = core.restore(null); groups = core.groups(state); census(); live(); save() } else openSlot(n)
    replacing = false; replacePick = -1
    saveDialog.close()
    render()
    notice('Karya ' + (n + 1) + ' ditimpa, kertas baru siap')
    tone(392)
  }
  function karyaSheet() {
    $('karya-sheet-hint').hidden = !replacing
    $('karya-cards').classList.toggle('replacing', replacing)
    $('karya-cards').replaceChildren(...[...Array(SLOT_COUNT).keys()].map(n => {
      const button = document.createElement('button'), stamps = slotStamps(n), cells = core.count({ stamps })
      button.type = 'button'
      button.className = 'karya-card'
      button.dataset.slot = n
      button.setAttribute('aria-pressed', n === slot)
      const name = document.createElement('span'), note = document.createElement('small')
      name.className = 'karya-name'; name.textContent = stamps.length ? 'Karya ' + (n + 1) : 'Karya baru'
      note.className = 'karya-note'
      if (n === slot) note.textContent = 'Sedang dibuka'
      if (replacing && replacePick === n) { note.textContent = 'Ketuk lagi untuk menimpa'; button.classList.add('pick') }
      button.append(slotThumb(n), name, note)
      if (stamps.length) { const badge = document.createElement('b'); badge.className = 'count-badge'; badge.textContent = cells; button.append(badge) }
      button.setAttribute('aria-label', (stamps.length ? 'Karya ' + (n + 1) + ', ' + cells + ' kotak' : 'Karya baru di tempat ' + (n + 1)) + (n === slot ? ', sedang dibuka' : ''))
      button.onclick = () => {
        if (replacing) return replaceSlot(n)
        if (n !== slot) { openSlot(n); notice('Karya ' + (n + 1) + ' dibuka'); tock() }
        saveDialog.close()
      }
      return button
    }))
    const list = earned(), ids = Object.keys(BADGES)
    $('badge-count').textContent = list.filter(id => BADGES[id]).length + ' dari ' + ids.length
    $('badge-medals').replaceChildren(...ids.map(id => {
      const button = document.createElement('button'), medal = document.createElement('span'), got = list.includes(id)
      button.type = 'button'; button.className = 'medal-tap' + (got ? ' got' : '')
      button.setAttribute('aria-label', BADGES[id] + (got ? '' : ', belum didapat'))
      medal.className = 'medal'; icon(medal, 'star')
      button.append(medal)
      button.onclick = () => { notice(BADGES[id] + (got ? '' : ' (belum)')); tone(659) }
      return button
    }))
    const empty = !state.stamps.length
    $('export').disabled = empty
    $('export').textContent = empty ? 'Belum ada balok' : 'Unduh gambar'
  }

  function muted() {
    return !DuniaSpeak.soundOn()   // the one shared read of the sound setting (audit A-13)
  }

  // v66.14 PRD-96: background music. The owner's two theme recordings take turns (A B A B ...) at 25 % volume through
  // the shared DuniaMusic player (first tap starts it, a hidden tab pauses it). It follows the page's sound switch and
  // its own Musik latar switch in the menu (kept on the device), and dips while the Pesta musik tune plays.
  const BGM_KEY = 'bengkel-musik-latar'
  const bgm = globalThis.DuniaMusic ? DuniaMusic.track(['../assets/audio/bengkel-tema-1.mp3', '../assets/audio/bengkel-tema-2.mp3'], { vol: .25 }) : null
  let bgmOn = true
  try { bgmOn = localStorage.getItem(BGM_KEY) !== 'off' } catch (error) {}
  function music(off = muted()) {
    bgm?.want(bgmOn && !off)
    $('musik-latar').setAttribute('aria-pressed', bgmOn)
  }
  function toggleMusic() {
    bgmOn = !bgmOn
    try { localStorage.setItem(BGM_KEY, bgmOn ? 'on' : 'off') } catch (error) {}
    music()
    notice(bgmOn ? (muted() ? 'Musik latar menyala saat suara dinyalakan' : 'Musik latar menyala') : 'Musik latar mati')
  }

  function refreshSound(off) {
    music(off)
    $('sound').setAttribute('aria-pressed', !off)
    $('sound').setAttribute('aria-label', off ? 'Nyalakan suara' : 'Matikan suara')
    icon($('sound'), off ? 'silent' : 'sound')
    if (audio) {
      const transition = off ? audio.suspend() : audio.resume()
      transition.catch(() => notice('Suara perangkat tidak tersedia'))
    }
  }

  function tone(frequency) {
    if (muted() || !globalThis.AudioContext) return
    audio ||= new AudioContext()
    const note = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime
    note.type = 'triangle'
    note.frequency.value = frequency
    gain.gain.setValueAtTime(.075, t)
    gain.gain.exponentialRampToValueAtTime(.001, t + .11)
    note.connect(gain).connect(audio.destination)
    note.start(t)
    note.stop(t + .12)
  }

  // PRD-84: a soft wooden "tock" under every landing: 50 ms of low-passed noise (a buffer source, not an oscillator, so the notes stay a clean scale)
  let knock = null
  function tock(strength = 1, cut = 480) {
    if (muted() || !globalThis.AudioContext) return
    audio ||= new AudioContext()
    if (!knock) {
      const length = Math.floor(audio.sampleRate * .05)
      knock = audio.createBuffer(1, length, audio.sampleRate)
      const data = knock.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length)
    }
    const t = audio.currentTime, source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain()
    filter.type = 'lowpass'
    filter.frequency.value = cut
    gain.gain.setValueAtTime(Math.min(.2, .2 * strength), t)
    gain.gain.exponentialRampToValueAtTime(.001, t + .05)
    source.buffer = knock
    source.connect(filter).connect(gain).connect(audio.destination)
    source.start(t)
  }

  // PRD-88 8.2: a rail tool, a toggle or a dialog opening: a short light "click" (the wooden tock, brighter)
  const click = () => tock(.35, 900)
  // a pot dips: one note sliding 330 -> 494 Hz in 90 ms
  function dip() {
    if (muted() || !globalThis.AudioContext) return
    audio ||= new AudioContext()
    const note = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime
    note.type = 'triangle'
    note.frequency.setValueAtTime(330, t)
    note.frequency.linearRampToValueAtTime(494, t + .09)
    gain.gain.setValueAtTime(.075, t)
    gain.gain.exponentialRampToValueAtTime(.001, t + .12)
    note.connect(gain).connect(audio.destination)
    note.start(t)
    note.stop(t + .13)
  }

  // PRD-88 8.3: the first time a child picks a tool, one short sentence says what it does (kept per child)
  const HINT_KEY = 'bengkel-balok-hints', GUIDE_TEXT = 'Ketuk kertas untuk menaruh balok'
  const HINTS = { stamp: GUIDE_TEXT, face: 'Pilih wajah, lalu ketuk balok', move: 'Seret satu balok ke tempat baru', tower: 'Seret menara, semua balok ikut',
    erase: 'Ketuk balok untuk menghapusnya', dropper: 'Ketuk balok untuk mengambil warna dan bentuknya', pan: 'Seret kertas untuk melihat ke samping' }
  function hint(name) {
    let seen = []
    try { seen = JSON.parse(avatarScopedGet(HINT_KEY, '[]')); if (!Array.isArray(seen)) seen = [] } catch (error) { seen = [] }
    if (!HINTS[name] || seen.includes(name)) return false
    avatarScopedSet(HINT_KEY, JSON.stringify(seen.concat(name)))
    notice(HINTS[name]); say(HINTS[name])
    return true
  }

  // PRD-84: a badge is a small party: a gold medal drops in, sparks fly from the middle of the paper, four rising notes
  let medal = null, celebrated = 0
  function celebrate(milestone) {
    celebrated++
    medal = { t: performance.now() }
    kick(reduced() ? 900 : 1900)
    const z = camera.zoom, cx = (width - 44 - camera.x) / z - .5, cy = (44 - camera.y) / z - .5
    addFx('burst', cx, cy)
    if (milestone === 'balok_pertama') return   // the first block already sings its own note
    ;[523, 659, 784, 1047].forEach((frequency, i) => setTimeout(() => tone(frequency), i * 95))
  }
  function drawMedal(now) {
    if (!medal) return
    const life = reduced() ? 900 : 1900, k = (now - medal.t) / life
    if (k >= 1) { medal = null; return }
    const fall = reduced() ? 1 : ease(Math.min(1, k * 6)), r = Math.max(22, Math.min(32, camera.zoom * .9))
    const x = width - r - 72, y = 10 + r + (reduced() ? 0 : (fall - 1) * (r * 2 + 20))   // left of the Main button
    ctx.save()
    ctx.globalAlpha = k < .8 ? Math.min(1, k * 10) : 1 - (k - .8) / .2
    ctx.fillStyle = GOLD; ctx.strokeStyle = PAINT.medalRim; ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(x, y, r * .78, 0, TAU); ctx.stroke()
    ctx.fillStyle = INK
    ctx.beginPath()
    for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .22 : r * .5; ctx.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d + r * .03) }
    ctx.closePath(); ctx.fill()
    ctx.restore()
  }

  // PRD-84: undo is felt: what goes fades out, what comes back pops in, two soft falling notes
  function undoStep() {
    const before = state, next = core.undo(state)
    if (next === before) return
    const now = performance.now(), had = new Set(before.stamps), has = new Set(next.stamps)
    if (!reduced()) {
      for (const stamp of before.stamps) if (!has.has(stamp)) gone.push({ stamp, t: now })
      for (const stamp of next.stamps) if (!had.has(stamp)) born.set(stamp, now)
      kick(Math.max(FADE_MS, POP_MS))
    }
    if (selectedFace && !has.has(selectedFace)) selectedFace = null
    change(next)
    tone(440)
    setTimeout(() => tone(330), 70)
    say('Dibatalkan. ' + (next.stamps.length ? next.stamps.length + ' stempel di meja.' : 'Meja kosong.'))
  }

  // PRD-86: one tap = one settle pass = one undo step. Floating blocks (and their faces) drop to rest; nothing floating, nothing changes.
  function dropAll() {
    const before = state, next = core.settle(state)
    if (next === before) { notice('Semua balok sudah berdiri'); say('Semua balok sudah berdiri.'); return }
    const dy = new Map()
    next.stamps.forEach((stamp, i) => { if (stamp.y !== before.stamps[i].y) dy.set(stamp, stamp.y - before.stamps[i].y) })
    const rowsMost = Math.max(0, ...dy.values()), strength = rows => Math.min(1, .5 + .1 * rows)
    if (!reduced() && dy.size) {
      // PRD-88 8.7: the time to fall grows with the distance; landings within 30 ms share one tock
      const dur = new Map([...dy].map(([stamp, rows]) => [stamp, Math.min(600, 220 * Math.sqrt(rows))]))
      const longest = Math.max(...dur.values())
      fall = lastFall = { t: performance.now(), dy, dur, end: longest + SQUASH_MS }
      const order = [...dur].sort((a, b) => a[1] - b[1]), groups = []
      for (const [stamp, ms] of order) {
        const g = groups.at(-1)
        if (g && ms - g.ms <= 30) { g.stamps.push(stamp) } else groups.push({ ms, stamps: [stamp] })
      }
      for (const g of groups) setTimeout(() => {
        tock(strength(Math.max(...g.stamps.map(stamp => dy.get(stamp)))))
        for (const stamp of g.stamps) {
          const w = Math.max(...stamp.cells.map(cell => cell[0])) + 1, h = Math.max(...stamp.cells.map(cell => cell[1])) + 1
          addFx('dust', stamp.x, stamp.y, w, h)
        }
      }, g.ms)
      kick(fall.end)
    } else if (dy.size) {   // reduced motion: straight to rest, one tock
      lastFall = { t: performance.now() - 1e6, dy, dur: new Map([...dy].map(([stamp]) => [stamp, 0])), end: 0 }
      tock(strength(rowsMost))
    }
    change(next)
    tone(262)
    say('Balok jatuh dan berdiri. ' + next.stamps.filter((stamp, i) => stamp.y !== before.stamps[i].y && stamp.vector === 'block').length + ' balok turun.')
  }

  function pickUp() {
    const { x, y } = cursor()
    const stamp = state.stamps[core.hit(state, x, y)]
    if (!stamp) return
    const index = entries.findIndex(entry => entry.key === stamp.key)
    if (index >= 0) select(index)
    const source = chosen()
    if (source?.key === stamp.key) {
      for (let turn = 0; turn < 4; turn++) {
        rotation = turn
        if (JSON.stringify(shape(source).cells) === JSON.stringify(stamp.cells)) break
      }
    }
    ink(stamp.hue, stamp.brightness)
    if (tool !== 'stamp') setTool('stamp')   // PRD-88 8.1: after one pick the next tap places again
  }

  // one step of a finger stroke at a canvas point: place the stamp (Cap) or remove what is there (Hapus)
  function strokeAt(point) {
    if (gesture.countBody && !gesture.moved) return
    const { x, y } = cellAt(point), key = x + ',' + y
    if (gesture.cell === key) return
    gesture.cell = key
    if (tool === 'stamp' && chosen()) {
      const piece = shape(chosen()), cells = piece.cells.map(([dx, dy]) => (x + dx) + ',' + (y + dy))
      if (cells.some(cell => gesture.cells.has(cell))) return   // never stack a stroke on itself
      for (const cell of cells) gesture.cells.add(cell)
      change(core.place(state, piece, x, y, hue, brightness, piece.vector === 'block' ? pattern : 0))
      if (!reduced()) { born.set(state.stamps.at(-1), performance.now()); kick(POP_MS) }
      gesture.count = (gesture.count || 0) + 1
      tock(.8)
      tone(392 + Math.min(gesture.count - 1, 7) * 49)   // each block of one stroke sings a step higher
      landed(state.stamps.at(-1), true)
    } else if (tool === 'erase') {
      const index = core.hit(state, x, y)
      if (index < 0) return
      if (!reduced()) { gone.push({ stamp: state.stamps[index], t: performance.now() }); kick(FADE_MS) }
      change(core.erase(state, x, y))
      tone(196)
    }
  }
  function strokeTo(point) {
    const from = gesture.last, steps = Math.max(1, Math.ceil(Math.hypot(point.x - from.x, point.y - from.y) / (camera.zoom / 2)))
    for (let i = 1; i <= steps; i++) strokeAt({ x: from.x + (point.x - from.x) * i / steps, y: from.y + (point.y - from.y) * i / steps })
  }
  const stroking = () => gesture?.base && (tool === 'stamp' || tool === 'erase')
  function endStroke(cancel) {
    if (!gesture?.base) return
    const base = gesture.base
    gesture.base = null
    if (cancel) { gone = []; change(base) } else if (state.stamps !== base.stamps) change(core.merge(base, state))
  }

  function position(event) {
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function pinch() {
    const [a, b] = pointers.values()
    return { anchor: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, size: Math.hypot(a.x - b.x, a.y - b.y) }
  }

  // v66.19 (owner 2026-12-20 "CRITICAL BUG ... stuck"): a touch the system takes away (a three-finger screenshot, the
  // notification shade, a floating bubble, an app switch) never sends pointerup or pointercancel. Left in `pointers`, it
  // made every later tap a "second finger": a pinch, which places nothing, until a reload. A primary pointer starts a
  // fresh contact (no other finger is down), and every finger we track holds our capture; anything else is stale.
  function dropStalePointers(event) {
    for (const id of [...pointers.keys()]) if (event?.isPrimary || !canvas.hasPointerCapture(id)) pointers.delete(id)
    if (!pointers.size && gesture) { endDrag(true); endStroke(false); gesture = null }
  }
  function forgetPointers() { pointers.clear(); if (gesture) { endDrag(true); endStroke(false); gesture = null } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) forgetPointers() })
  window.addEventListener('blur', forgetPointers)
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    dropStalePointers(event)
    try { canvas.setPointerCapture(event.pointerId) } catch (error) {
      if (error?.name !== 'NotFoundError' && error?.name !== 'InvalidStateError') throw error
      return   // the pointer is already gone (the browser says so): tracking it would leave a stale finger
    }
    pointer = position(event)
    gaze = pointer
    hovering = true
    pointers.set(event.pointerId, pointer)
    if (pointers.size === 1) {
      gesture = { start: pointer, last: pointer, moved: false, t: performance.now(), base: state, cells: new Set(), cell: '' }
      const at = cellAt(pointer), body = tool === 'stamp' ? living.find(b => b.keys.has(at.x + ',' + at.y)) : null
      if (body) gesture.countBody = body   // F1: a tap on a character counts it; only a drag off it stamps
      else if (stroking()) strokeAt(pointer)
      else if (tool === 'move' || tool === 'tower') beginDrag(pointer, undefined, tool === 'tower')
      else if (tool === 'face') beginFaceTouch(pointer)
      else if (tool === 'number') { const tag = numAt(pointer); if (tag) gesture.numDrag = { stamp: tag, ox: 0, oy: 0 } }
      else if (tool === 'accessory' && !pendingAcc) { const acc = accAt(pointer); if (acc) gesture.accDrag = { stamp: acc, ox: 0, oy: 0 } }
    }
    if (pointers.size === 2) {   // a second finger soon after the first: that was a pinch, not a placement
      const onFace = tool === 'face' && selectedFace && state.stamps.includes(selectedFace) && nearFace(selectedFace, pinch().anchor)
      endStroke(performance.now() - (gesture?.t ?? 0) < 250)
      glide = null
      gesture = onFace
        ? { faceResize: { index: state.stamps.indexOf(selectedFace), base: state, scale0: selectedFace.scale || 1, size0: pinch().size || 1 }, moved: true }
        : { pinch: pinch(), camera: { ...camera }, moved: true }
    }
    render()
  })

  canvas.addEventListener('pointermove', event => {
    pointer = position(event)
    gaze = pointer
    hovering = true
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, pointer)
    if (pointers.size >= 2 && gesture?.faceResize) {   // a pinch on the selected face: its size follows the fingers 1:1
      const resize = gesture.faceResize, scale = core.clampScale(resize.scale0 * pinch().size / resize.size0)
      state = core.patchLive(resize.base, resize.index, { scale })
      selectedFace = state.stamps[resize.index]
      census()
    } else if (pointers.size >= 2 && gesture?.pinch?.size) {
      const next = pinch()
      zoomTo(gesture.camera.zoom * next.size / gesture.pinch.size, gesture.pinch.anchor, next.anchor, gesture.camera)
    } else if (gesture?.start) {
      if (Math.hypot(pointer.x - gesture.start.x, pointer.y - gesture.start.y) > 12) gesture.moved = true
      if (stroking()) strokeTo(pointer)
      if (tool === 'pan') {
        camera.x += pointer.x - gesture.last.x
        camera.y += pointer.y - gesture.last.y
      }
      if (gesture.drag) { gesture.drag.ox = pointer.x - gesture.start.x; gesture.drag.oy = pointer.y - gesture.start.y }   // 1:1, no easing
      if (gesture.numDrag) { gesture.numDrag.ox = pointer.x - gesture.start.x; gesture.numDrag.oy = pointer.y - gesture.start.y }
      if (gesture.accDrag) { gesture.accDrag.ox = pointer.x - gesture.start.x; gesture.accDrag.oy = pointer.y - gesture.start.y }   // free, 1:1
      gesture.last = pointer
    }
    render()
  })

  function release(event) {
    if (!pointers.delete(event.pointerId)) return
    pointer = position(event)
    if (!pointers.size) {
      const tap = event.type === 'pointerup' && !gesture?.moved
      if (tap && tool === 'dropper') pickUp()
      if (tap && gesture?.countBody) tapBody(gesture.countBody)
      if (tap && tool === 'split') splitAt(pointer)
      if (tool === 'accessory' && event.type === 'pointerup') { const d = gesture?.accDrag; if (d) { if (tap) selectAcc(d.stamp); else dropAcc(d.stamp, d.ox, d.oy) } else if (tap && pendingAcc) placeAcc(pointer); else if (tap && selectedAcc) { selectedAcc = null; render() } }
      if (tool === 'number' && event.type === 'pointerup') { if (gesture?.numDrag) { if (tap) selectNum(gesture.numDrag.stamp); else dropNum(gesture.numDrag.stamp, pointer) } else if (tap) placeNum(pointer) }
      if (tap && tool === 'face' && gesture && !gesture.onFace) placeFace(pointer)
      endDrag(event.type !== 'pointerup')
      if (gesture?.faceResize) commitResize()
      endStroke(false)
      gesture = null
    }
    if (event.pointerType !== 'mouse') hovering = false
    render()
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('pointerleave', event => {
    if (!gesture && !event.relatedTarget?.closest('.sliders')) {
      hovering = false
      render()
    }
  })

  // ---- PRD-82: moving blocks, sticking faces, resizing them ----------------------------------------------------
  const stampBox = stamp => {
    const xs = stamp.cells.map(cell => cell[0]), ys = stamp.cells.map(cell => cell[1])
    return { x: stamp.x + Math.min(...xs), y: stamp.y + Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 }
  }

  // a stamp has landed on its squares: ring; when it joined a tower: sparks, the tower's count and, every ten blocks, a cheer
  function landed(stamp, inStroke) {
    const box = stampBox(stamp)
    addFx('ring', box.x, box.y, box.w, box.h)
    if (stamp.vector !== 'block') return
    const first = stamp.cells[0], group = groups.find(cells => cells.some(cell => cell.x === stamp.x + first[0] && cell.y === stamp.y + first[1]))
    if (!group || group.length <= stamp.cells.length) return   // it stands alone: it joined no tower
    const n = group.length, xs = group.map(cell => cell.x)
    addFx('sparks', box.x, box.y, box.w, box.h)
    towerChip = { n, x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, y: Math.min(...group.map(cell => cell.y)), t: performance.now() }
    kick(CHIP_MS)
    if (!inStroke) tone(587)   // inside a stroke the rising notes already say "another one"
    if (Math.floor(n / 10) > Math.floor((n - stamp.cells.length) / 10)) {
      addFx('burst', box.x, box.y, box.w, box.h)
      cheer(state.stamps.filter(face => isFace(face) && group.some(cell => cell.x === face.x && cell.y === face.y)))
      notice('Hore, ' + n + ' kotak!')
      setTimeout(() => tone(659), 90)
      setTimeout(() => tone(784), 180)
    }
  }

  function faceAt(p) {
    if (!p) return null
    const z = camera.zoom, fx0 = (p.x - camera.x) / z, fy0 = (p.y - camera.y) / z
    for (let i = state.stamps.length - 1; i >= 0; i--) {
      const stamp = state.stamps[i]
      if (stamp.vector !== 'face-custom') continue
      const half = (stamp.scale || 1) / 2 + .1, [px, py] = facePos(stamp)
      if (Math.abs(fx0 - (px + .5)) <= half && Math.abs(fy0 - (py + .5)) <= half) return stamp
    }
    return null
  }
  const nearFace = (stamp, p) => Math.hypot((p.x - camera.x) / camera.zoom - (facePos(stamp)[0] + .5), (p.y - camera.y) / camera.zoom - (facePos(stamp)[1] + .5)) <= (stamp.scale || 1) / 2 + 1.5
  // v66.20 (owner 2026-12-20 "wajahnya harus di positioning bebas"): a face sits on an ANCHOR block cell (x, y), so it
  // belongs to and rides with that character, plus a free offset (fx, fy) in cells, never snapped. Old pages ignore
  // the two keys (their check does not reject unknown keys), so a save is never wiped by a stale cached page.
  const FACE_REACH = 1.5   // cells a face may hang past its anchor block
  const facePos = f => [f.x + (f.fx || 0), f.y + (f.fy || 0)]
  const cent = n => Math.round(n * 100) / 100
  // where a face lands when dragged by (dxPx, dyPx): the block under its new centre becomes the anchor; off the
  // blocks it keeps its anchor and hangs up to FACE_REACH past it; null = too far, it stays
  function faceDrop(face, dxPx, dyPx) {
    const z = camera.zoom, [x0, y0] = facePos(face), cx = x0 + .5 + dxPx / z, cy = y0 + .5 + dyPx / z
    let x = Math.floor(cx), y = Math.floor(cy)
    if (core.hitBlock(state, x, y) < 0) { x = face.x; y = face.y }
    const fx = cent(cx - .5 - x), fy = cent(cy - .5 - y)
    return Math.abs(fx) <= FACE_REACH && Math.abs(fy) <= FACE_REACH ? { x, y, fx, fy } : null
  }

  function beginDrag(p, faceIndex, tower) {
    const c = cellAt(p)
    let indices
    if (faceIndex !== undefined) indices = [faceIndex]
    else {
      const block = core.hitBlock(state, c.x, c.y)
      if (block < 0) return
      if (!tower) indices = core.attached(state, block)   // the block and every face / sign on it
      else {
      // PRD-85: the whole tower. Every block connected to the touched one moves together, with every face and sign
      // stuck on any of them. One core.move call, so one undo step restores all.
      const occupied = core.occupied(state)
      const seen = new Set()
      const queue = [c.x + ',' + c.y]
      while (queue.length) {
        const key = queue.pop()
        if (seen.has(key)) continue
        seen.add(key)
        const [sx, sy] = key.split(',').map(Number)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nk = (sx + dx) + ',' + (sy + dy)
          if (occupied.has(nk) && !seen.has(nk)) queue.push(nk)
        }
      }
      const blockKeys = seen
      indices = []
      state.stamps.forEach((stamp, i) => {
        if (stamp.vector === 'block') {
          if (stamp.cells.some(([dx, dy]) => blockKeys.has((stamp.x + dx) + ',' + (stamp.y + dy)))) indices.push(i)
        } else {
          // a decoration belongs to the block under its first cell
          const cell = stamp.cells[0]
          if (blockKeys.has((stamp.x + cell[0]) + ',' + (stamp.y + cell[1]))) indices.push(i)
        }
      })
      }
    }
    gesture.drag = { idx: indices, set: new Set(indices.map(index => state.stamps[index])), ox: 0, oy: 0, face: faceIndex !== undefined }
    tone(330)
  }

  // ---- PRD-88 phase 88-4: even or odd (F4), party (F5), small challenges (F6) -----------------------------------
  // one tap counts (F1); a second tap within 320 ms shows the pairs instead (F4): the view, never the data, regroups
  // the cells two per row for 2 s, a lone cell wobbles, the label says "Genap" or "Ganjil, sisa 1"
  let tapWait = null, pairing = null
  function tapBody(body) {
    const key = body.faces[0]
    if (tapWait && tapWait.key === key) { clearTimeout(tapWait.timer); tapWait = null; return showPairs(body) }
    if (tapWait) clearTimeout(tapWait.timer)
    tapWait = { key, timer: setTimeout(() => { tapWait = null; startCount(body) }, 320) }
  }
  function showPairs(body) {
    counting = null
    const n = body.cells.length, odd = n % 2 === 1, text = odd ? 'Ganjil, sisa 1' : 'Genap'
    pairing = { n, x: (body.x0 + body.x1) / 2, y: body.y0, t: performance.now(), keys: body.keys }
    notice(n + ' kotak: ' + text); say(n + ' kotak: ' + text)
    tone(odd ? 440 : 523)
    kick(2100)
  }
  function drawPairs(now) {
    if (!pairing) return
    const k = (now - pairing.t) / 2000
    if (k >= 1) { pairing = null; return }
    const z = camera.zoom, s = Math.max(10, Math.min(z * .7, 40)), rows = Math.ceil(pairing.n / 2), w = s * 2 + s * .3, h = rows * (s * 1.15)
    const x0 = Math.max(4, Math.min(width - w - 8, camera.x + pairing.x * z - w / 2)), y0 = Math.max(4, camera.y + pairing.y * z - h - z * .3)
    ctx.save()
    ctx.globalAlpha = k > .85 ? (1 - k) / .15 : 1
    ctx.fillStyle = 'rgba(251, 241, 220, .92)'; ctx.strokeStyle = INK; ctx.lineWidth = 2
    ctx.beginPath(); ctx.roundRect(x0 - 8, y0 - 8, w + 16, h + 16, 12); ctx.fill(); ctx.stroke()
    for (let i = 0; i < pairing.n; i++) {
      const lone = pairing.n % 2 === 1 && i === pairing.n - 1, wob = lone && !reduced() ? Math.sin(now / 70) * s * .08 : 0
      ctx.fillStyle = lone ? ROSE : GREEN
      ctx.beginPath(); ctx.roundRect(x0 + (i % 2) * (s * 1.3) + wob, y0 + Math.floor(i / 2) * s * 1.15, s, s, s * .2); ctx.fill(); ctx.stroke()
    }
    ctx.restore()
  }

  // F5 Pesta: an 8-beat tune (WebAudio through tone(), no file); the characters hop in turn on the beat. Pressing
  // Musik again stops it. Reduced motion: the tune only.
  const TUNE = [523, 659, 784, 659, 587, 698, 784, 1047]
  let party = null
  function toggleParty() {
    bgm?.duck(party ? 1 : .3)   // the party tune on top of the theme: the theme steps back while it plays
    if (party) { clearInterval(party.timer); party = null; $('musik').setAttribute('aria-pressed', 'false'); $('main-menu').setAttribute('aria-pressed', 'false'); notice('Musik berhenti'); return }
    let beat = 0
    party = { beats: 0, hopped: new Set(), timer: setInterval(() => {
      tone(TUNE[beat % 8])
      if (!reduced() && living.length) { const body = living[beat % living.length]; hops.set(body.faces[0], performance.now()); party.hopped.add(body.faces[0]); kick(450) }
      beat++; party.beats = beat
      if (beat >= 32) toggleParty()   // four rounds of the tune, then quiet again
    }, 300) }
    $('musik').setAttribute('aria-pressed', 'true'); $('main-menu').setAttribute('aria-pressed', 'true')
    notice('Pesta balok!'); say('Musik menyala')
  }

  // F6 / PRD-103: Tantangan. The card bar (games/data/bengkel-tantangan-ui.js) shows a target, the rules and the level
  // live in games/data/bengkel-tantangan.js; here only the wiring. No timer, no fail: a miss says how far off.
  const TK_KEY = 'bengkel-tantangan-v1'
  tantangan = BengkelTantanganUI.create({
    T: BengkelTantangan, state: () => state, notice, say, tone, reduced, kick, award, fx: addFx,
    emit: (type, payload) => { try { globalThis.DuniaEmit?.(type, payload) } catch (error) { /* the learning log is optional */ } },
    today: () => Math.floor((Date.now() + (globalThis.__reviewOffsetDays || 0) * 864e5 - new Date().getTimezoneOffset() * 6e4) / 864e5),
    load: () => avatarScopedGet(TK_KEY, ''), save: text => avatarScopedSet(TK_KEY, text),
    toolLit: (id, on) => { if (on) $(id).dataset.hint = '1'; else delete $(id).dataset.hint },
    chip: (text, cells) => { if (cells.length) shapeChip = { text, x: (Math.min(...cells.map(c => c[0])) + Math.max(...cells.map(c => c[0])) + 1) / 2, y: Math.min(...cells.map(c => c[1])), t: performance.now() } }
  })

  // ---- v66.14 Angka: number tags (owner 2026-12-19 "button utk trigger ada angka bisa ditaruh di atas baloknya. Bisa
  // ditaruh dimana aja"). A tag is a stamp { vector: 'num', n } on one cell. On a block it belongs to that block's
  // group: it floats above the group, shows the group's size live (a split, a join or more blocks change it) and moves
  // with it. On an empty cell it is free and shows its own n (0-100), set with the - and + of its handle. One tag per
  // group is drawn; a dragged tag lands wherever the finger lets go.
  let selectedNum = null, lastNum = 1, numRects = []
  const groupAt = (x, y) => groups.find(cells => cells.some(cell => cell.x === x && cell.y === y))
  function numInfo(stamp) {
    const group = groupAt(stamp.x, stamp.y)
    if (!group) return { live: false, n: stamp.n ?? 0, x: stamp.x + .5, y: stamp.y + .5, group: null }
    const xs = group.map(c => c.x), ys = group.map(c => c.y)
    return { live: true, n: group.length, x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, y: Math.min(...ys) - .55, group }
  }
  function drawNums(now) {
    numRects = []
    const z = camera.zoom, shown = new Set(), drag = gesture?.numDrag
    for (const stamp of state.stamps) {
      if (stamp.vector !== 'num') continue
      const info = numInfo(stamp)
      if (info.group) { if (shown.has(info.group)) continue; shown.add(info.group) }
      const size = Math.max(18, Math.min(64, z * .62)), text = String(info.n)
      ctx.save()
      ctx.font = '900 ' + size + 'px Nunito, system-ui, sans-serif'
      const h = size * 1.3, w = Math.max(h, ctx.measureText(text).width + size * .8)
      let cx = camera.x + info.x * z, cy = camera.y + info.y * z
      if (drag?.stamp === stamp) { cx += drag.ox; cy += drag.oy }
      const pop = born.has(stamp) ? Math.min(1, (now - born.get(stamp)) / POP_MS) : 1
      const k = reduced() ? 1 : .6 + .4 * ease(pop)
      ctx.globalAlpha = reduced() ? Math.max(.2, pop) : 1
      ctx.translate(cx, cy); ctx.scale(k, k)
      ctx.fillStyle = 'rgba(0, 0, 0, .18)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + 3, w, h, h / 2); ctx.fill()
      ctx.fillStyle = info.live ? '#1e7a3c' : '#c2410c'   // green: follows a character; orange: free
      ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill()
      ctx.fillStyle = '#fbf1dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(text, 0, size * .06)
      if (selectedNum === stamp) { ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.roundRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10, h / 2 + 5); ctx.stroke() }
      ctx.restore()
      numRects.push({ stamp, n: info.n, live: info.live, x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 })
    }
  }
  function numAt(p) {   // the tag under the finger, 8 px of slack so a small tag is easy to grab
    for (let i = numRects.length - 1; i >= 0; i--) {
      const r = numRects[i]
      if (p.x >= r.x0 - 8 && p.x <= r.x1 + 8 && p.y >= r.y0 - 8 && p.y <= r.y1 + 8) return r.stamp
    }
    return null
  }
  function tagOf(group, except) {
    return group && state.stamps.find(stamp => stamp.vector === 'num' && stamp !== except && group.some(c => c.x === stamp.x && c.y === stamp.y))
  }
  function selectNum(stamp) {
    selectedNum = stamp
    const info = numInfo(stamp)
    say('Angka ' + info.n)
    render()
  }
  function placeNum(p) {
    const c = cellAt(p), group = groupAt(c.x, c.y)
    const own = tagOf(group)
    if (own) return selectNum(own)
    let x = c.x, y = c.y, n = lastNum
    if (group) {   // the tag sits on the group's top cell, middle of that row: it rides with the top block
      const top = Math.min(...group.map(k => k.y)), row = group.filter(k => k.y === top).sort((a, b) => a.x - b.x)
      x = row[row.length >> 1].x; y = top; n = group.length
    }
    const placed = core.place(state, { key: 'num', vector: 'num', cells: [[0, 0]] }, x, y, 0, 0)
    if (placed === state) { notice('Kertas sudah penuh'); return }
    const tag = { ...placed.stamps.at(-1), n }
    selectedNum = tag   // chosen before change(): change() draws, and the handle finds its tag in that drawing
    born.set(tag, performance.now())   // drawNums: a pop with motion, a fade without
    change({ stamps: placed.stamps.slice(0, -1).concat(tag), history: placed.history })   // one undo step
    kick(POP_MS)
    notice(group ? 'Angka ' + n + ' ikut tokohnya' : 'Angka ' + n + '. Ubah dengan tombol - dan +'); say('Angka ' + n)
    tone(587)
  }
  function dropNum(stamp, p) {
    const index = state.stamps.indexOf(stamp)
    if (index < 0) return
    const c = cellAt(p), group = groupAt(c.x, c.y), from = numInfo(stamp)
    if (tagOf(group, stamp)) { notice('Tokoh ini sudah punya angka'); render(); return }
    const tag = { ...stamp, x: c.x, y: c.y, n: group ? stamp.n : Math.min(100, from.n) }   // pulled off a character it keeps the number it showed
    selectedNum = tag
    change({ stamps: state.stamps.map((s, i) => i === index ? tag : s), history: state.history.concat([state.stamps]).slice(-100) })
    const now = numInfo(tag)
    notice(now.live ? 'Angka ' + now.n + ' ikut tokohnya' : 'Angka ' + now.n); tock(.8)
  }
  function numStep(delta) {
    const index = state.stamps.indexOf(selectedNum)
    if (index < 0 || numInfo(selectedNum).live) return
    const n = Math.max(0, Math.min(100, (selectedNum.n ?? 0) + delta))
    if (n === selectedNum.n) return
    const next = core.patch(state, index, { n })
    selectedNum = next.stamps[index]; lastNum = n
    change(next)
    say(String(n)); tone(delta > 0 ? 494 : 440)
  }
  function removeNum() {
    const index = state.stamps.indexOf(selectedNum)
    if (index < 0) return
    selectedNum = null
    change(core.removeAt(state, index))
    tone(196); say('Angka dihapus.')
  }
  // the handle floats by the selected tag (above, else below, right, left: never over another tag); - and + only for a free tag
  function updateNumHandle() {
    const handle = $('num-handle'), r = tool === 'number' && selectedNum && numRects.find(q => q.stamp === selectedNum)
    if (!r || gesture?.numDrag) { if (!handle.hidden) handle.hidden = true; return }
    if (handle.hidden) handle.hidden = false
    const w = handle.offsetWidth || 220, h = handle.offsetHeight || 62
    // above, below, right, left of the tag: the first slot on screen that covers no other tag wins (v66.15)
    const cx = (r.x0 + r.x1) / 2 - w / 2, cy = (r.y0 + r.y1) / 2 - h / 2
    const fit = ([x, y]) => [Math.max(4, Math.min(width - w - 4, x)), Math.max(4, Math.min(height - h - 4, y))]
    const slots = [[cx, r.y0 - h - 10], [cx, r.y1 + 10], [r.x1 + 10, cy], [r.x0 - w - 10, cy]].map(fit)
    const clear = ([x, y]) => !(x < r.x1 && x + w > r.x0 && y < r.y1 && y + h > r.y0) && numRects.every(q => q === r || q.x1 < x - 12 || q.x0 > x + w + 12 || q.y1 < y - 12 || q.y0 > y + h + 12)
    const [tx, ty] = slots.find(clear) || slots[r.y0 - h - 10 < 4 ? 1 : 0]
    handle.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)'
    $('num-value').textContent = r.live ? r.n + ' (ikut tokoh)' : String(r.n)
    $('num-less').disabled = r.live || r.n <= 0
    $('num-more').disabled = r.live || r.n >= 100
  }

  // ---- v66.17 PRD-97 Accessories Library (owner 2026-12-20). An accessory is a stamp { vector: 'acc', acc, ox, oy, w,
  // h, rot, flip, z, color } on one ANCHOR cell (x, y). Its centre is that cell's centre + (ox, oy) cells: free and
  // unbounded, never snapped to the grid. Anchored on a block cell it rides with that block (core: a decoration rides
  // with the block under its first cell), so it moves, falls and splits with its character. It never occupies a cell,
  // is drawn after faces in layer order (z), is never clipped to the blocks, and keeps its own colour. The items come
  // from the registry in games/data/bengkel-accessories.js; a later category needs no change here.
  let selectedAcc = null, pendingAcc = null, accCat = 'shapes', accSheetDrag = null
  const ACC_NEAR = 1.5   // within this many cells of a block, an accessory belongs to that character
  const accImages = new Map()
  const accLib = () => globalThis.BengkelAccessories
  // size in cells: the item's own size times the scale s (1 % to 1000 %), so the shape is never stretched
  function accSize(stamp) { const item = accLib()?.get(stamp.acc); return { w: (item?.w || 1) * stamp.s, h: (item?.h || 1) * stamp.s } }
  function accOrder(stamps) {   // drawing order: layer, then stamp order
    return stamps.map((stamp, i) => [stamp, i]).filter(([stamp]) => stamp.vector === 'acc').sort((a, b) => a[0].z - b[0].z || a[1] - b[1]).map(([stamp]) => stamp)
  }
  function accCentre(stamp, view = camera) {
    return { x: view.x + (stamp.x + .5 + stamp.ox) * view.zoom, y: view.y + (stamp.y + .5 + stamp.oy) * view.zoom }
  }
  function darker(hex, k = .38) {
    const n = parseInt(hex.slice(1), 16)
    return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * (1 - k))).join(',') + ')'
  }
  function paintAcc(g, item, w, h, color, z) {   // centred on 0,0
    g.lineJoin = 'round'; g.lineWidth = Math.max(1.5, z * .05)
    if (item?.path) { item.path(g, w, h); g.fillStyle = color; g.fill(); g.strokeStyle = darker(color); g.stroke() }
    else if (item?.draw) item.draw(g, w, h, color)
    else if (item?.src) {
      let img = accImages.get(item.src)
      if (!img) { img = new Image(); img.onload = () => render(); img.src = item.src; accImages.set(item.src, img) }
      if (img.complete && img.naturalWidth) g.drawImage(img, -w / 2, -h / 2, w, h)
    } else { g.setLineDash([6, 4]); g.strokeStyle = darker(color); g.strokeRect(-w / 2, -h / 2, w, h); g.setLineDash([]) }   // an item this page does not know yet: kept and shown as a box
  }
  function drawAcc(g, stamp, x, y, z) {   // x, y: the anchor cell's top-left corner in canvas px
    const v = posed.get(stamp) || stamp   // PRD-97 phase 4: an accessory at play is drawn where its behaviour holds it
    let cx = x + (.5 + v.ox) * z, cy = y + (.5 + v.oy) * z
    const drag = gesture?.accDrag
    if (drag?.stamp === stamp) { cx += drag.ox; cy += drag.oy }
    g.save()
    g.translate(cx, cy); g.rotate(v.rot * Math.PI / 180); if (v.flip) g.scale(-1, 1)
    const size = accSize(stamp), item = accLib()?.get(stamp.acc), h = size.h * z
    const faced = stamp.face && item?.face   // PRD-101: a number or sign with a custom face is a character
    const now = clockPin ?? performance.now(), live = !!faced && g === ctx, a = live ? symAnim(stamp, now, h) : SYM_STILL
    if (faced) { g.translate(0, h / 2 - a.lift); g.transform(1, 0, a.sway, 1, 0, 0); g.scale(a.sx, a.sy); g.translate(0, -h / 2) }   // breathe on its foot
    paintAcc(g, item, size.w * z, h, stamp.color, z)
    if (faced) drawSymFace(g, stamp, item, h, live, now, cx, cy, v)
    g.restore()
  }
  // ---- PRD-101: Angka & Simbol with a face. The face is kept inside the shape's own stamp, so it moves, turns, flips,
  // scales, copies, layers and undoes with the shape. A shape with a face breathes (a lift and a squeeze on its foot, a
  // sway), blinks, glances, talks and looks at the finger, from the same clock and schedule as a block character.
  // Reduced motion (owner rule: gentler, not absent): the shape and its face never move; the face only swaps state, a slow
  // half-blink every 5 s, a happy face for a laugh, the mouth open while it talks, the eyes on the finger.
  const SYM_STILL = { lift: 0, sx: 1, sy: 1, sway: 0 }
  const symPhase = stamp => mix32(stamp.x + stamp.z * 31, stamp.y)
  function symAnim(stamp, now, h) {
    const ph = symPhase(stamp) / 4294967296 * TAU, g = reduced() ? .4 : 1, b = Math.sin(now / (g < 1 ? 780 : 520) + ph) * g
    return { lift: (b + g) / 2 * .03 * h, sx: 1 - b * .012, sy: 1 + b * .012, sway: idleSway(ph, 1.4, now) }   // PRD-104: one sway for blocks and symbols
  }
  function symFaceState(stamp, now) {
    const laughing = (laughs.get(stamp) ?? 0) > now, joyful = (joy.get(stamp) ?? 0) > now, talking = (talk.get(stamp) ?? 0) > now
    const mood = laughing || joyful ? 'happy' : 'calm', brow = mood === 'happy' ? .5 : 0
    if (reduced()) return { ...CALM, blink: (now + symPhase(stamp) % 5000) % 5000 < 320 ? .35 : 1, brow, mood, ...(talking ? { open: .3 } : {}) }
    const b = beat({ x: stamp.x + stamp.z * 31, y: stamp.y }, now)
    if (laughing) return { blink: .25, pupil: 0, brow, open: .3 + .65 * Math.abs(Math.sin(now / 75)), mood, spin: now / 140 }
    return { blink: b.blink, pupil: b.pupil, brow, open: talking ? .15 + .35 * Math.abs(Math.sin(now / 95)) : joyful ? 0 : b.open, mood: talking ? 'talk' : mood, spin: now / 140 }
  }
  let renderNo = 0, symView = [], symSeen = []   // test seams: the faces drawn this frame, and when frames drew them
  function drawSymFace(g, stamp, item, h, live, now, cx, cy, v) {
    const f = item.face, k = h / item.h, side = f.s * k, st = live ? symFaceState(stamp, now) : CALM
    const turn = v.rot * Math.PI / 180, ox = f.x * k * (v.flip ? -1 : 1), oy = f.y * k
    const fx = cx + ox * Math.cos(turn) - oy * Math.sin(turn), fy = cy + ox * Math.sin(turn) + oy * Math.cos(turn)
    const d = Math.hypot((gaze?.x ?? fx) - fx, (gaze?.y ?? fy) - fy) || 1
    const look = live && gaze ? [(gaze.x - fx) / d * Math.min(1, d / (camera.zoom * 2)) * .8, (gaze.y - fy) / d * Math.min(1, d / (camera.zoom * 2)) * .8] : null
    const before = drawFace.look
    drawFace.look = look
    g.save()
    g.translate(f.x * k, f.y * k)
    if (v.flip) g.scale(-1, 1)   // the shape's flip mirrors where the face sits, never the face itself
    g.translate(-side / 2, -side / 2); g.scale(side, side)
    drawFaceParts(g, stamp.face.parts, st)
    g.restore()
    drawFace.look = before
    if (live) {
      symView.push({ acc: stamp.acc, cx: fx, cy: fy, size: side, blink: st.blink, pupil: st.pupil, open: st.open, look: look || [0, 0], mood: st.mood })
      if (symSeen.at(-1)?.no !== renderNo) { symSeen.push({ no: renderNo, t: performance.now() }); if (symSeen.length > 200) symSeen.splice(0, 100) }
    }
  }
  const isSym = stamp => /^sym-/.test(stamp.acc)
  function accAt(p, ok, slack = 8) {   // the topmost accessory under the finger (8 px of slack), its own rotation undone
    const list = accOrder(state.stamps), z = camera.zoom
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i], c = accCentre(s), a = -s.rot * Math.PI / 180, dx = p.x - c.x, dy = p.y - c.y, size = accSize(s)
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a)
      if ((!ok || ok(s)) && Math.abs(lx) <= size.w * z / 2 + slack && Math.abs(ly) <= size.h * z / 2 + slack) return s
    }
    return null
  }
  // the anchor of a free point (fx, fy in cells): the nearest block cell within ACC_NEAR, else the cell under it
  function accAnchor(fx, fy) {
    let best = null, score = Infinity
    for (const { x, y } of core.occupied(state).values()) {
      const gap = Math.hypot(Math.max(x - fx, 0, fx - x - 1), Math.max(y - fy, 0, fy - y - 1))
      const s = gap + Math.hypot(fx - x - .5, fy - y - .5) / 1000
      if (gap <= ACC_NEAR && s < score) { best = { x, y }; score = s }
    }
    return best || { x: Math.floor(fx), y: Math.floor(fy) }
  }
  const r3 = n => Math.round(n * 1000) / 1000
  function accAt3(stamp, fx, fy) {   // the same accessory re-anchored with its centre at (fx, fy)
    const a = accAnchor(fx, fy)
    return { ...stamp, x: a.x, y: a.y, ox: clamp(r3(fx - a.x - .5), -200, 200), oy: clamp(r3(fy - a.y - .5), -200, 200) }
  }
  const accTop = () => accOrder(state.stamps).reduce((top, s) => Math.max(top, s.z + 1), 0)
  const step = stamps => ({ stamps, history: state.history.concat([state.stamps]).slice(-100) })   // one undo step
  function placeAcc(p, id = pendingAcc) {
    const item = accLib()?.get(id)
    if (!item) return
    const placed = core.place(state, { key: 'acc', vector: 'acc', cells: [[0, 0]] }, 0, 0, 0, 0)
    if (placed === state) { notice('Kertas sudah penuh'); return }
    const acc = accAt3({ ...placed.stamps.at(-1), acc: item.id, ox: 0, oy: 0, s: 1, rot: 0, flip: false, z: accTop(), color: item.color },
      (p.x - camera.x) / camera.zoom, (p.y - camera.y) / camera.zoom)
    selectedAcc = acc   // chosen before change(): change() draws, and the handle finds its accessory in that drawing
    pendingAcc = null   // one shape per pick (PRD-97 2.1): the next tap selects or moves, it does not stamp again
    born.set(acc, performance.now())
    change({ stamps: placed.stamps.slice(0, -1).concat(acc), history: placed.history })
    kick(POP_MS)
    notice(item.name + '. Seret untuk memindah, atur dengan tombolnya'); say(item.name); tone(587)
  }
  function selectAcc(stamp) {
    selectedAcc = stamp
    if (stamp.face) talk.set(stamp, performance.now() + 900)   // PRD-101: a shape with a face says its name
    say(accLib()?.get(stamp.acc)?.name || 'Aksesori')
    render()
  }
  function dropAcc(stamp, dx, dy) {
    const index = state.stamps.indexOf(stamp)
    if (index < 0) return
    const next = accAt3(stamp, stamp.x + .5 + stamp.ox + dx / camera.zoom, stamp.y + .5 + stamp.oy + dy / camera.zoom)
    selectedAcc = next
    change(step(state.stamps.map((s, i) => i === index ? next : s)))
    notice(core.hitBlock(state, next.x, next.y) >= 0 ? 'Aksesori ikut tokohnya' : 'Aksesori bebas'); tock(.8)
  }
  const ACC_MIN = .01, ACC_MAX = 10   // owner 2026-12-20: "skala 1% hingga maksimum 1000%"
  const accScale = v => Math.round(clamp(v, ACC_MIN, ACC_MAX) * 10000) / 10000
  const ACC_EDITS = {
    bigger: s => ({ s: accScale(s.s * 1.25) }),
    smaller: s => ({ s: accScale(s.s * .8) }),
    rotl: s => ({ rot: (s.rot + 345) % 360 }),
    rotr: s => ({ rot: (s.rot + 15) % 360 }),
    flip: s => ({ flip: !s.flip })
  }
  function accEdit(kind) {
    const index = state.stamps.indexOf(selectedAcc)
    if (index < 0) return
    const fields = ACC_EDITS[kind](selectedAcc)
    if (Object.keys(fields).every(key => fields[key] === selectedAcc[key])) { notice(kind === 'bigger' ? 'Sudah paling besar' : 'Sudah paling kecil'); return }
    const next = core.patch(state, index, fields)
    selectedAcc = next.stamps[index]
    change(next)
    tone(kind === 'bigger' ? 494 : kind === 'smaller' ? 440 : 523)
  }
  function accDuplicate() {
    if (!state.stamps.includes(selectedAcc)) return
    if (state.stamps.length >= core.STAMP_LIMIT) { notice('Kertas sudah penuh'); return }
    const copy = { ...selectedAcc, ox: clamp(r3(selectedAcc.ox + .5), -200, 200), oy: clamp(r3(selectedAcc.oy + .5), -200, 200), z: accTop() }
    selectedAcc = copy
    born.set(copy, performance.now())
    change(step(state.stamps.concat(copy)))
    kick(POP_MS); notice('Aksesori digandakan'); tone(587)
  }
  function accRemove() {
    const index = state.stamps.indexOf(selectedAcc)
    if (index < 0) return
    selectedAcc = null
    change(core.removeAt(state, index))
    tone(196); say('Aksesori dihapus.')
  }
  function unfaceButton() {   // made the first time a shape with a face is selected, so the page's own button list is unchanged
    let button = $('acc-unface')
    if (!button) {
      button = document.createElement('button')
      button.id = 'acc-unface'; button.type = 'button'; button.textContent = 'Lepas wajah'; button.title = 'Lepas wajah'; button.setAttribute('aria-label', 'Lepas wajah')
      button.onclick = accUnface
      $('acc-handle').insertBefore(button, $('acc-remove'))
    }
    return button
  }
  function accUnface() {   // PRD-101: take the face off a number or sign; one undo step
    const index = state.stamps.indexOf(selectedAcc)
    if (index < 0 || !selectedAcc.face) return
    const { face, ...bare } = selectedAcc
    selectedAcc = bare
    change(step(state.stamps.map((s, i) => i === index ? bare : s)))
    notice('Wajah dilepas'); tock(.8)
  }
  // layers, as in a drawing app: front / back jump to the end, forward / backward pass one neighbour
  function accLayer(kind) {
    const list = accOrder(state.stamps), at = list.indexOf(selectedAcc)
    if (at < 0) return
    const order = list.filter(s => s !== selectedAcc)
    const to = kind === 'front' ? order.length : kind === 'back' ? 0 : kind === 'forward' ? Math.min(order.length, at + 1) : Math.max(0, at - 1)
    if (to === at) { notice(kind === 'front' || kind === 'forward' ? 'Sudah paling depan' : 'Sudah paling belakang'); return }
    order.splice(to, 0, selectedAcc)
    const rank = new Map(order.map((s, i) => [s, i]))
    let picked = selectedAcc
    const stamps = state.stamps.map(s => {
      if (!rank.has(s) || rank.get(s) === s.z) return s
      const n = { ...s, z: rank.get(s) }
      if (s === selectedAcc) picked = n
      return n
    })
    selectedAcc = picked
    change(step(stamps))
    notice({ front: 'Paling depan', back: 'Paling belakang', forward: 'Maju selapis', backward: 'Mundur selapis' }[kind]); tock(.8)
  }
  function accView() {   // test seam: centre, size in canvas px, in drawing order
    return accOrder(state.stamps).map(s => {
      const c = accCentre(s), size = accSize(s), z = camera.zoom
      return { acc: s.acc, x: Math.round(c.x * 10) / 10, y: Math.round(c.y * 10) / 10, w: Math.round(size.w * z * 10) / 10, h: Math.round(size.h * z * 10) / 10, s: s.s, rot: s.rot, flip: !!s.flip, z: s.z, color: s.color, sel: s === selectedAcc, anchor: [s.x, s.y], ox: s.ox, oy: s.oy }
    })
  }
  // ---- PRD-97 phase 3: hands hold accessories ----------------------------------------------------------------------
  // An item with `hold` (games/data/bengkel-accessories-sheet1.js) names one or two grip points in its own box. A grip
  // follows the accessory's move, size, turn and flip (and a drag in progress) exactly, so the hand is on the handle
  // in the same frame. Each arm is two equal parts solved by the law of cosines; it stretches evenly up to STRETCH
  // times when the grip is farther, and beyond that the accessory is not held. Only accessories on a living character.
  const ARM = .42, STRETCH = 2.2, GRAB_MS = 220
  const handView = new Map()   // face stamp -> the hands drawn last frame (test seam)
  const grabs = new WeakMap()  // face stamp -> [left, right] { on, t, at }: a hand eases between swing and grip
  function gripCells(v, g) {   // a point of the item box (-.5..5) in cells: flip, size, turn, then the centre
    const size = accSize(v), a = v.rot * Math.PI / 180, lx = g[0] * size.w * (v.flip ? -1 : 1), ly = g[1] * size.h
    return [v.x + .5 + v.ox + lx * Math.cos(a) - ly * Math.sin(a), v.y + .5 + v.oy + lx * Math.sin(a) + ly * Math.cos(a)]
  }
  function gripPoint(stamp, g, z) {   // the same in canvas px, on the posed copy, with a drag in progress
    const c = gripCells(posed.get(stamp) || stamp, g), drag = gesture?.accDrag
    return [camera.x + c[0] * z + (drag?.stamp === stamp ? drag.ox : 0), camera.y + c[1] * z + (drag?.stamp === stamp ? drag.oy : 0)]
  }
  // which accessory each hand holds: the front one first; a two-grip item needs both hands, grips matched to the
  // shoulders by the shorter total reach; a one-grip item takes the nearer free hand
  function holdsOf(body, roots, z) {
    const reach0 = 2 * ARM * z * limbScale(body) * STRETCH, free = [true, true], out = [null, null]
    const far = (i, p) => Math.hypot(p[0] - roots[i][0], p[1] - roots[i][1])
    // v66.26: a grip on the body or within .6 cell of it is always in reach (it was a fixed 1.85 cells from the shoulder,
    // so on a tall character a guitar held at the belly was "too far" and both arms hung free)
    const box = [camera.x + (body.x0 - .6) * z, camera.y + (body.y0 - .6) * z, camera.x + (body.x1 + .6) * z, camera.y + (body.y1 + .6) * z]
    const near = p => p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3]
    const out_of = (i, p) => far(i, p) > reach0 && !near(p)
    for (const stamp of accOrder(body.stamps).reverse()) {
      const hold = accLib()?.get(stamp.acc)?.hold
      if (!hold?.grips?.length) continue
      const pts = hold.grips.map((g, i) => gripPoint(stamp, playGrip(stamp, g, i), z))
      if (pts.length > 1) {
        if (!free[0] || !free[1]) continue
        const swap = far(0, pts[1]) + far(1, pts[0]) < far(0, pts[0]) + far(1, pts[1]), order = swap ? [1, 0] : [0, 1]
        if (out_of(0, pts[order[0]]) || out_of(1, pts[order[1]])) continue
        for (const i of [0, 1]) { out[i] = { stamp, grip: order[i], at: pts[order[i]], act: hold.act }; free[i] = false }
      } else {
        const i = [0, 1].filter(k => free[k]).sort((a, b) => far(a, pts[0]) - far(b, pts[0]))[0]
        if (i === undefined || out_of(i, pts[0])) continue
        out[i] = { stamp, grip: 0, at: pts[0], act: hold.act }; free[i] = false
      }
    }
    return out
  }
  // a two-part arm from s to t (canvas px), each part len long: the elbow by the law of cosines, bent outward and
  // down (side -1 left, 1 right); stretched evenly when t is farther than both parts
  function solveArm(s, t, len, side) {
    const dx = t[0] - s[0], dy = t[1] - s[1], d = Math.hypot(dx, dy) || 1e-6, ux = dx / d, uy = dy / d
    const stretch = Math.min(STRETCH, Math.max(1, d / (2 * len))), l = len * stretch, reach = Math.min(d, 2 * l)
    const a = reach / 2, h = Math.sqrt(Math.max(0, l * l - a * a)), px = -uy, py = ux, bend = px * side * .5 + py >= 0 ? 1 : -1
    return { elbow: [s[0] + ux * a + px * h * bend, s[1] + uy * a + py * h * bend], hand: [s[0] + ux * reach, s[1] + uy * reach], stretch }
  }
  // the grip state of one hand: k 0..1 eases in over GRAB_MS when it takes hold, and out from the last grip when it lets
  // go; null = a free swinging hand
  function grabOf(face, i, hold, now) {
    const list = grabs.get(face) || [null, null], g = list[i], on = !!hold
    grabs.set(face, list)
    if (!g || g.on !== on) list[i] = { on, t: g ? now : now - GRAB_MS, at: hold ? hold.at : g?.at }
    const cur = list[i], k = reduced() ? 1 : Math.min(1, (now - cur.t) / GRAB_MS)
    if (on) { cur.at = hold.at; return { at: hold.at, k: ease(k) } }
    return k < 1 && cur.at ? { at: cur.at, k: 1 - ease(k) } : null
  }
  // ---- PRD-97 phase 4: behaviours ---------------------------------------------------------------------------------
  // One clock per character (t, seconds; offset by its place so two characters do not move in lockstep). Order each
  // frame: behaviour -> posed copy of the accessory (rigid: turn, move; never stretched) -> grips -> arms -> drawing.
  // While the Aksesori tool is in hand nothing plays: the child edits where things really are.
  const STICK = .3, LIFT = .22   // drum: stick length and lift in the drum's own box
  function perform(body, roots, z, now) {
    for (const stamp of body.stamps) { posed.delete(stamp); performs.delete(stamp) }
    const B = globalThis.BengkelAccBehaviours, face = body.faces[0]
    if (!B || tool === 'accessory') return 0
    const t = (clockPin ?? now) / 1000 + body.x0 * .37, o = reduced() ? { amp: .3, tempo: .6 } : { amp: 1, tempo: 1 }
    let bob = 0
    for (const hold of holdsOf(body, roots, z)) {
      if (!hold || performs.has(hold.stamp)) continue
      const item = accLib().get(hold.stamp.acc), out = B.get(hold.act)(t, o) || {}
      performs.set(hold.stamp, out)
      posed.set(hold.stamp, poseOf(hold.stamp, item, out, face))
      bob = Math.min(bob, out.body?.bob || 0)
      if (out.talk) talk.set(face, (clockPin ?? now) + 200)
      if (clockPin === null) beatSfx(hold, t, o.tempo, now)
    }
    // after this frame, not inside it: render() runs inside live()'s tick while liveRaf is 0, and a live() call here
    // started a second animation chain each frame (they doubled until the page hung)
    if (performs.size && !liveRaf) queueMicrotask(live)
    return bob
  }
  // Owner 2026-12-20: soft guitar plucks, drum taps etc. while a character plays, "not annoying, not non-stop". One
  // event per stroke of the animation (the same clock, so the sound lands on the stroke); data/bengkel-acc-sfx.js
  // decides what is actually heard (quiet, gaps per instrument, 4 s of play then 12 s of rest, at most 2 a second)
  const BEATS = { strum: 1 / .3, drum: 4.8, keys: 3, strike: 1, sing: .8, blow: .8 }, beats = new WeakMap()
  function beatSfx(hold, t, tempo, now) {
    const sfx = globalThis.BengkelAccSfx, rate = BEATS[hold.act]
    if (!sfx || !rate) return
    const beat = Math.floor(t * rate * tempo), last = beats.get(hold.stamp)
    beats.set(hold.stamp, beat)
    if (last === undefined || beat === last) return   // the first frame only sets the count: no sound on a reload
    sfx.setEnabled(!muted())
    if (muted() || !globalThis.AudioContext) return
    audio ||= new AudioContext()
    sfx.setContext(audio)
    sfx.hit(hold.act, { side: beat % 2, strength: .7, now })
  }
  const mouthOf = face => [facePos(face)[0] + .5 * (face.scale || 1), facePos(face)[1] + .72 * (face.scale || 1)]   // cells
  function poseOf(stamp, item, out, face) {
    let ox = stamp.ox, oy = stamp.oy, rot = stamp.rot
    if (out.aim && item.hold.aim) {   // the aim point to the mouth, gap cells away, along the line from the mouth to where the child put it
      const size = accSize(stamp), m = mouthOf(face), cx = stamp.x + .5 + ox - m[0], cy = stamp.y + .5 + oy - m[1], d = Math.hypot(cx, cy) || 1, u = [cx / d, cy / d]
      const al = [item.hold.aim[0] * size.w * (stamp.flip ? -1 : 1), item.hold.aim[1] * size.h], r = Math.hypot(al[0], al[1])
      const c = [m[0] + u[0] * (out.aim.gap + r), m[1] + u[1] * (out.aim.gap + r)]
      rot = (Math.atan2(-u[1], -u[0]) - Math.atan2(al[1], al[0])) * 180 / Math.PI
      ox = c[0] - stamp.x - .5; oy = c[1] - stamp.y - .5
    }
    if (out.pose) {
      const d = out.pose.rot || 0, g = item.hold.grips[out.pose.about]
      if (d && g) {   // turned about a hand: the hand stays, the rest swings round it
        const at = gripCells({ ...stamp, ox, oy, rot }, g), a = d * Math.PI / 180, cx = stamp.x + .5 + ox - at[0], cy = stamp.y + .5 + oy - at[1]
        ox = at[0] + cx * Math.cos(a) - cy * Math.sin(a) - stamp.x - .5
        oy = at[1] + cx * Math.sin(a) + cy * Math.cos(a) - stamp.y - .5
      }
      rot += d; oy += out.pose.dy || 0
    }
    return { ...stamp, ox, oy, rot: ((rot % 360) + 360) % 360 }
  }
  function playGrip(stamp, g, i) {   // a grip moved by the behaviour, in the item box
    const out = performs.get(stamp)
    if (!out) return g
    if (out.strike) { const side = g[0] < 0 ? -1 : 1; return [g[0] + side * .08, g[1] - STICK - (out.strike[i] || 0) * LIFT] }   // the hand at the top of its stick
    const d = out.grip?.[i]
    return d ? [g[0] + d[0], g[1] + d[1]] : g
  }
  function sticksOf(holds, z) {   // drum sticks: from the hand to the tip; the tip is on the head when the stick is down
    const list = []
    for (const hold of holds) {
      const out = hold && performs.get(hold.stamp)
      if (!out?.strike) continue
      const g = accLib().get(hold.stamp.acc).hold.grips[hold.grip]
      list.push([hold.at, gripPoint(hold.stamp, [g[0], g[1] - (out.strike[hold.grip] || 0) * LIFT], z)])
    }
    return list
  }
  function performInfo(stamp, face, z, sticks) {   // test seam: what is played, where (canvas px)
    const v = posed.get(stamp), item = accLib().get(stamp.acc), m = mouthOf(face), round = q => q.map(n => Math.round(n * 10) / 10)
    return { acc: stamp.acc, act: item.hold.act, rot: Math.round(v.rot * 100) / 100, centre: round(gripCells(v, [0, 0]).map((n, k) => (k ? camera.y : camera.x) + n * z)),
      aim: item.hold.aim ? round(gripCells(v, item.hold.aim).map((n, k) => (k ? camera.y : camera.x) + n * z)) : null,
      mouth: round([camera.x + m[0] * z, camera.y + m[1] * z]), w: Math.round(accSize(v).w * z * 100) / 100, h: Math.round(accSize(v).h * z * 100) / 100,
      sticks: sticks.map(([a, b]) => [round(a), round(b)]),
      strikes: (item.hold.act === 'drum' ? item.hold.grips : []).map(g => round(gripCells(v, g).map((n, k) => (k ? camera.y : camera.x) + n * z))) }
  }
  function performsView() { return living.map(body => performView.get(body.faces[0]) || []) }
  function clock(ms) { clockPin = ms === null || ms === undefined ? null : Number(ms); render(); return clockPin }
  function handsView() {   // test seam: per living character, its two hands in canvas px
    return living.map(body => (handView.get(body.faces[0]) || []).map(h => ({ ...h, shoulder: h.shoulder.map(v => Math.round(v * 10) / 10), elbow: h.elbow && h.elbow.map(v => Math.round(v * 10) / 10), hand: h.hand.map(v => Math.round(v * 10) / 10), target: h.target && h.target.map(v => Math.round(v * 10) / 10) })))
  }
  function accPatch(index, patch) {   // test seam: set rot / s / ox / oy / flip of accessory `index` (drawing order) through the core check
    const stamp = accOrder(state.stamps)[index]
    if (!stamp) return false
    const next = { ...stamp, ...patch }
    if (!core.validStamp(next)) return false   // the same check a saved work passes
    const i = state.stamps.indexOf(stamp)
    change(step(state.stamps.map((s, k) => k === i ? next : s)))
    return true
  }
  function accColor(index, color) {   // PRD-97: each accessory keeps its own colour (no picker yet; a test seam for now)
    const stamp = accOrder(state.stamps)[index], at = state.stamps.indexOf(stamp)
    if (at < 0 || !/^#[0-9a-f]{6}$/i.test(color)) return false
    const next = core.patch(state, at, { color })
    if (selectedAcc === stamp) selectedAcc = next.stamps[at]
    change(next)
    return true
  }
  // the armed accessory under the finger, and a dashed ring round the selected one
  function drawAccOverlay() {
    const z = camera.zoom
    if (tool === 'accessory' && pendingAcc && hovering && !gesture && pointer) {
      const item = accLib()?.get(pendingAcc)
      if (item) { ctx.save(); ctx.globalAlpha = .54; ctx.translate(pointer.x, pointer.y); paintAcc(ctx, item, item.w * z, item.h * z, item.color, z); ctx.restore() }
    }
    if (tool !== 'accessory' || !selectedAcc || !state.stamps.includes(selectedAcc)) return
    const c = accCentre(selectedAcc), drag = gesture?.accDrag, size = accSize(selectedAcc)
    ctx.save()
    ctx.translate(c.x + (drag?.stamp === selectedAcc ? drag.ox : 0), c.y + (drag?.stamp === selectedAcc ? drag.oy : 0))
    ctx.rotate(selectedAcc.rot * Math.PI / 180)
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.setLineDash([7, 5])
    ctx.strokeRect(-size.w * z / 2 - 6, -size.h * z / 2 - 6, size.w * z + 12, size.h * z + 12)
    ctx.restore()
  }
  // the handle floats beside the selected accessory (above, else below, right, left), always on the paper
  // the paper's star button (main menu) in paper px, padded 4 px; nothing floating may sit on it
  function menuBox() {
    const m = $('main-menu')?.getBoundingClientRect(), p = canvas.getBoundingClientRect()
    return m && m.width ? [m.left - p.left - 4, m.top - p.top - 4, m.right - p.left + 4, m.bottom - p.top + 4] : [0, 0, 0, 0]
  }
  function updateAccHandle() {
    const handle = $('acc-handle'), s = tool === 'accessory' && selectedAcc && state.stamps.includes(selectedAcc) ? selectedAcc : null
    if (!s || gesture?.accDrag) { if (!handle.hidden) handle.hidden = true; return }
    if (handle.hidden) handle.hidden = false
    if (s.face) unfaceButton().hidden = false
    else if ($('acc-unface')) $('acc-unface').hidden = true
    const w = handle.offsetWidth || 300, h = handle.offsetHeight || 112, c = accCentre(s), size = accSize(s), R = Math.hypot(size.w, size.h) * camera.zoom / 2 + 8
    const r = { x0: c.x - R, y0: c.y - R, x1: c.x + R, y1: c.y + R }
    const fit = ([x, y]) => [Math.max(4, Math.min(width - w - 4, x)), Math.max(4, Math.min(height - h - 4, y))]
    const slots = [[c.x - w / 2, r.y0 - h - 6], [c.x - w / 2, r.y1 + 6], [r.x1 + 6, c.y - h / 2], [r.x0 - w - 6, c.y - h / 2]].map(fit)
    // the slot that covers least: its own accessory counts most, then the other accessories and the blocks
    const z = camera.zoom, list = accOrder(state.stamps), at = list.indexOf(s)
    const boxes = list.filter(o => o !== s).map(o => { const oc = accCentre(o), os = accSize(o), half = Math.hypot(os.w, os.h) * z / 2; return [oc.x - half, oc.y - half, oc.x + half, oc.y + half] })
      .concat([...core.occupied(state).values()].map(({ x, y }) => [camera.x + x * z, camera.y + y * z, camera.x + (x + 1) * z, camera.y + (y + 1) * z]))
    const cover = (x, y, [a, b, c, d]) => Math.max(0, Math.min(x + w, c) - Math.max(x, a)) * Math.max(0, Math.min(y + h, d) - Math.max(y, b))
    const star = menuBox()   // v66.26: the taller handle (arrow row) reached the paper's star button; never cover it
    const cost = ([x, y]) => cover(x, y, star) * 10000 + cover(x, y, [r.x0, r.y0, r.x1, r.y1]) * 100 + boxes.reduce((sum, box) => sum + cover(x, y, box), 0)
    const [tx, ty] = slots.reduce((best, slot) => cost(slot) < cost(best) ? slot : best)
    handle.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)'
    $('acc-bigger').disabled = s.s >= ACC_MAX
    $('acc-smaller').disabled = s.s <= ACC_MIN
    $('acc-size').textContent = Math.round(s.s * 100) + '%'
    $('acc-front').disabled = $('acc-forward').disabled = at === list.length - 1
    $('acc-back').disabled = $('acc-backward').disabled = at === 0
  }
  // the library sheet: tabs and items come from the registry each time it opens
  function accThumb(item) {
    if (item.src) {   // a picture: the browser loads and paints it (a canvas thumb would stay blank until the file arrived)
      const img = document.createElement('img')
      img.src = item.src; img.alt = ''; img.width = 72; img.height = 56; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false
      return img
    }
    const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1)
    c.width = 72 * dpr; c.height = 56 * dpr
    const g = c.getContext('2d'), k = Math.min(56 / item.w, 44 / item.h) * .82
    g.scale(dpr, dpr); g.translate(36, 28)
    paintAcc(g, item, item.w * k, item.h * k, item.color, 34)
    return c
  }
  function openAccDialog() {
    const lib = accLib(), dialog = $('acc-dialog')
    if (!lib) { notice('Aksesori belum termuat'); return }
    const cats = lib.categories()
    if (!cats.some(c => c.id === accCat)) accCat = cats[0]?.id
    dialog.querySelector('.acc-tabs').replaceChildren(...cats.map(c => {
      const b = document.createElement('button')
      b.type = 'button'; b.dataset.cat = c.id; b.textContent = c.name
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', c.id === accCat)
      b.onclick = () => { accCat = c.id; openAccDialog() }
      return b
    }))
    $('acc-grid').replaceChildren(...lib.items(accCat).map(item => {
      const b = document.createElement('button'), name = document.createElement('span')
      b.type = 'button'; b.dataset.acc = item.id; b.title = item.name; b.setAttribute('aria-label', item.name)
      name.textContent = item.name
      b.append(accThumb(item), name)
      b.onclick = () => { if (performance.now() - dragEnded < 400) return; armAcc(item) }   // a drop is not also a tap
      b.addEventListener('pointerdown', event => beginAccDrag(event, item, b))
      return b
    }))
    if (!dialog.open) dialog.showModal()
    dialog.querySelector('.acc-tabs [aria-selected="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })   // PRD-101: seven tabs no longer fit on a phone; the open one is kept in view
  }
  function armAcc(item) {
    $('acc-dialog').close()
    setTool('accessory')
    selectedAcc = null   // the old selection's handle would float over the paper and swallow the placing tap
    pendingAcc = item.id
    notice('Ketuk kertas untuk menaruh ' + item.name.toLowerCase()); say(item.name)
    render()
  }
  // drag an item from the sheet straight onto the paper (the face sheet's drag: a hold on touch, a move with a mouse)
  function beginAccDrag(event, item, button) {
    if (event.button !== 0 || accSheetDrag) return
    accSheetDrag = { id: event.pointerId, item, button, x: event.clientX, y: event.clientY, x0: event.clientX, y0: event.clientY, on: false, touch: event.pointerType !== 'mouse', ghost: null }
    if (accSheetDrag.touch) accSheetDrag.timer = setTimeout(liftAcc, HOLD_MS)
    button.setPointerCapture(event.pointerId)
    button.addEventListener('pointermove', moveAccDrag)
    button.addEventListener('pointerup', endAccDrag)
    button.addEventListener('pointercancel', endAccDrag)
  }
  function liftAcc() {
    const drag = accSheetDrag
    if (!drag || drag.on) return
    drag.on = true
    drag.ghost = document.createElement('div')
    drag.ghost.className = 'face-ghost acc-ghost'
    drag.ghost.setAttribute('aria-hidden', 'true')
    drag.ghost.append(accThumb(drag.item))
    document.body.append(drag.ghost)
    $('acc-dialog').classList.add('lifting')
    tone(330); say('Menyeret ' + drag.item.name.toLowerCase() + '. Lepas di kertas.')
    followAccDrag()
  }
  function followAccDrag() {
    const drag = accSheetDrag
    drag.ghost.style.transform = 'translate(' + Math.round(drag.x - 36) + 'px,' + Math.round(drag.y - (drag.touch ? GHOST_LIFT : 0) - 28) + 'px)'
  }
  function moveAccDrag(event) {
    const drag = accSheetDrag
    if (!drag || event.pointerId !== drag.id) return
    drag.x = event.clientX; drag.y = event.clientY
    if (!drag.on && !drag.touch && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > DRAG_PX) liftAcc()
    if (drag.on) followAccDrag()
  }
  function endAccDrag(event) {
    const drag = accSheetDrag
    if (!drag || event.pointerId !== drag.id) return
    clearTimeout(drag.timer)
    accSheetDrag = null
    for (const [type, fn] of [['pointermove', moveAccDrag], ['pointerup', endAccDrag], ['pointercancel', endAccDrag]]) drag.button.removeEventListener(type, fn)
    if (!drag.on) return
    dragEnded = performance.now()
    drag.ghost.remove()
    $('acc-dialog').classList.remove('lifting')
    const rect = canvas.getBoundingClientRect(), y = event.clientY - (drag.touch ? GHOST_LIFT : 0)
    const inside = event.type === 'pointerup' && event.clientX >= rect.left && event.clientX <= rect.right && y >= rect.top && y <= rect.bottom
    if (!inside) { notice('Lepas bentuk di atas kertas'); return }
    $('acc-dialog').close()
    setTool('accessory')
    placeAcc({ x: event.clientX - rect.left, y: y - rect.top }, drag.item.id)
  }
  document.addEventListener('touchmove', event => { if (accSheetDrag?.on) event.preventDefault() }, { passive: false })

  // ---- PRD-88 phase 88-3: join and split (F3) ----------------------------------------------------------------
  // the characters of a state: per connected group with a face, its size and the indices of its faces
  function bodiesOf(st) {
    const faces = st.stamps.map((stamp, i) => [stamp, i]).filter(([stamp]) => isFace(stamp))
    return core.groups(st).map(cells => {
      const keys = new Set(cells.map(c => c.x + ',' + c.y))
      return { n: cells.length, cells, faces: faces.filter(([f]) => f.cells.some(([fx, fy]) => keys.has((f.x + fx) + ',' + (f.y + fy)))).map(([, i]) => i) }
    }).filter(b => b.faces.length)
  }
  // a character dropped (Menara) against another: one character, the highest face stays, "5 + 3 = 8"
  function joinBodies(before, after, dragged) {
    const old = bodiesOf(before)
    for (const body of bodiesOf(after)) {
      const from = old.filter(o => o.faces.some(i => body.faces.includes(i)))
      if (from.length < 2) continue
      const mine = from.find(o => o.faces.some(i => dragged.includes(i))) || from[0], rest = from.filter(o => o !== mine)
      const keep = body.faces.slice().sort((a, b) => after.stamps[a].y - after.stamps[b].y)[0]
      const drop = new Set(body.faces.filter(i => i !== keep))
      return { state: { stamps: after.stamps.filter((_, i) => !drop.has(i)), history: after.history }, keep: after.stamps[keep],
        text: [mine, ...rest].map(o => o.n).join(' + ') + ' = ' + body.n, parts: [mine, ...rest].map(o => o.n), cells: body.cells }
    }
    return null
  }
  function joinedFx(j) {
    const xs = j.cells.map(c => c.x), ys = j.cells.map(c => c.y)
    shapeChip = { text: j.text, x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, y: Math.min(...ys), t: performance.now() }
    joy.set(j.keep, performance.now() + 1400)
    addFx('sparkle', Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1)
    notice('Gabung: ' + j.text); say('Gabung: ' + j.text)
    tantangan?.joined(j)
    setTimeout(() => tone(523), 60); setTimeout(() => tone(659), 140); setTimeout(() => tone(784), 220)
    kick(1600)
  }
  // Belah: a tap on a character cuts it in the middle of its longer side; the two halves stand one cell apart, a half
  // without a face gets a ready face, and the reading line says "8 = 4 + 4". Blocks that cross the cut become unit blocks.
  // v66.13: any connected group of blocks can be cut, with or without a face. Before, only a group that already had a
  // face counted, so a tower built from blocks answered every tap with the same "Ketuk tokoh" line and nothing happened.
  function splitAt(p) {
    const c = cellAt(p), cells = core.groups(state).find(g => g.some(cell => cell.x === c.x && cell.y === c.y))
    const body = cells && { n: cells.length, cells }
    if (!body) { notice('Di sini kosong. Ketuk balok yang mau dibelah'); return }
    if (body.n < 2) { notice('Satu kotak tidak bisa dibelah'); return }
    const xs = body.cells.map(k => k.x), ys = body.cells.map(k => k.y), w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1
    const across = w >= h, lo = across ? Math.min(...xs) : Math.min(...ys), size = across ? w : h
    const cut = lo + Math.floor(size / 2)
    if (size < 2) { notice('Tokoh ini terlalu kecil untuk dibelah'); return }
    const keys = new Set(body.cells.map(k => k.x + ',' + k.y)), side = (x, y) => (across ? x : y) < cut ? 0 : 1
    const stamps = [], fixed = []
    state.stamps.forEach(stamp => {
      const cells = stamp.cells.map(([dx, dy]) => [stamp.x + dx, stamp.y + dy]), mineCells = cells.filter(([x, y]) => keys.has(x + ',' + y))
      if (!mineCells.length || isFace(stamp) && !keys.has((stamp.x + stamp.cells[0][0]) + ',' + (stamp.y + stamp.cells[0][1]))) { stamps.push(stamp); return }
      if (stamp.vector !== 'block' || new Set(cells.map(([x, y]) => side(x, y))).size === 1) { stamps.push(stamp); return }
      for (const [x, y] of cells) stamps.push({ key: 'unit', vector: 'block', x, y, hue: stamp.hue, brightness: stamp.brightness, ...(stamp.pattern ? { pattern: stamp.pattern } : {}), cells: [[0, 0]] })
      fixed.push(stamp)
    })
    const halves = [[], []]
    for (const stamp of stamps) {
      const [x, y] = [stamp.x + stamp.cells[0][0], stamp.y + stamp.cells[0][1]]
      if (keys.has(x + ',' + y)) halves[side(x, y)].push(stamp)
    }
    // v66.13: the half that moves must land on free cells with no other block beside it. Before, the first half always
    // went one cell back, so a square split next to a tower became part of that tower ("4 = 2 + 2" left a 5 behind).
    // Try the first half one cell back, the second one cell on, then two cells; no room means no cut.
    const others = new Set([...core.occupied(state).keys()].filter(k => !keys.has(k)))
    const clear = (h, d) => body.cells.filter(k => side(k.x, k.y) === h).every(k => {
      const x = k.x + (across ? d : 0), y = k.y + (across ? 0 : d)
      return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([ox, oy]) => !others.has((x + ox) + ',' + (y + oy)))
    })
    const move = (across ? [[0, -1], [1, 1], [0, -2], [1, 2]] : [[0, -1], [0, -2]]).find(([h, d]) => clear(h, d))   // a cut tower: only the top half rises, never into the ground
    if (!move) { notice('Tidak ada tempat untuk membelah. Geser dulu tokohnya'); return }
    const [mover, d] = move
    const shifted = halves[mover].map(stamp => ({ ...stamp, x: stamp.x + (across ? d : 0), y: stamp.y + (across ? 0 : d) }))
    let next = stamps.map(stamp => { const k = halves[mover].indexOf(stamp); return k >= 0 ? shifted[k] : stamp })
    const counts = [0, 1].map(h => body.cells.filter(k => side(k.x, k.y) === h).length)
    for (const h of [0, 1]) {
      const list = h === mover ? shifted : halves[h]
      if (list.some(stamp => isFace(stamp))) continue
      const blocks = list.filter(stamp => stamp.vector === 'block')
      if (!blocks.length) continue
      const top = blocks.map(b => b.cells.map(([dx, dy]) => [b.x + dx, b.y + dy])).flat().sort((a, b) => a[1] - b[1] || a[0] - b[0])[0]
      const preset = FACE_PRESETS[Math.floor(Math.random() * FACE_PRESETS.length)]
      next.push({ key: 'face-custom', vector: 'face-custom', x: top[0], y: top[1], hue: blocks[0].hue, brightness: blocks[0].brightness, cells: [[0, 0]], parts: { ...preset.parts } })
    }
    const before = state
    change({ stamps: next, history: before.history.concat([before.stamps]).slice(-100) })   // one undo step, like core.edit
    for (const stamp of state.stamps) if (isFace(stamp) && !before.stamps.includes(stamp)) shock.set(stamp, performance.now() + 900)
    for (const stamp of before.stamps) if (isFace(stamp) && state.stamps.includes(stamp) && keys.has(stamp.x + ',' + stamp.y)) shock.set(stamp, performance.now() + 900)
    const text = body.n + ' = ' + counts[0] + ' + ' + counts[1]
    shapeChip = { text, x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, y: Math.min(...ys), t: performance.now() }
    notice('Belah: ' + text); say('Belah: ' + text)
    tone(659); setTimeout(() => tone(523), 90)
    kick(1600)
  }

  function endDrag(cancel) {
    const drag = gesture?.drag
    if (!drag) return
    gesture.drag = null
    const z = camera.zoom, now = performance.now()
    const back = () => { settle = { set: drag.set, ox: drag.ox, oy: drag.oy, t: now }; kick(SETTLE_MS) }
    if (cancel || Math.hypot(drag.ox, drag.oy) < 5) return
    if (drag.face) {   // v66.20: free, to the hundredth of a cell
      const to = faceDrop(state.stamps[drag.idx[0]], drag.ox, drag.oy)
      if (!to) { notice('Wajah menempel di balok ya'); return back() }
      change(core.patch(state, drag.idx[0], to))
      selectedFace = state.stamps[drag.idx[0]]
      say('Wajah pindah ke balok ' + to.x + ', ' + to.y + '.')
      tock()
      tone(262)
      return
    }
    const dx = Math.round(drag.ox / z), dy = Math.round(drag.oy / z)
    if (!dx && !dy) return back()
    if (drag.face) {
      const face = state.stamps[drag.idx[0]]
      if (core.hitBlock(state, face.x + dx, face.y + dy) < 0) { notice('Wajah menempel di balok ya'); return back() }
    }
    let next = core.move(state, drag.idx, dx, dy)
    const shifted = drag.idx.map(index => next.stamps[index])
    const joined = tool === 'tower' && !drag.face ? joinBodies(state, next, drag.idx) : null
    if (joined) next = joined.state   // the same history step as the move: one undo restores both
    const moved = shifted.filter(stamp => next.stamps.includes(stamp))
    settle = { set: new Set(moved), ox: drag.ox - dx * z, oy: drag.oy - dy * z, t: now }   // the last bit to the square glides in
    change(next)
    if (joined) joinedFx(joined)
    if (drag.face) { selectedFace = moved[0]; say('Wajah pindah ke balok ' + moved[0].x + ', ' + moved[0].y + '.') }
    cheer(moved)
    landed(moved.find(stamp => stamp.vector === 'block') || moved[0])
    tock()
    tone(262)
    kick(SETTLE_MS)
  }

  function beginFaceTouch(p) {
    const face = faceAt(p)
    gesture.onFace = !!face
    if (!face) return
    selectedFace = face
    say('Wajah dipilih: ' + partWords(face.parts) + '. Ukuran ' + Math.round((face.scale || 1) * 100) + ' persen.')
    beginDrag(p, state.stamps.indexOf(face))
  }

  // PRD-101: the Wajah tool on a number or sign gives that shape the face (drawn above blocks, so it wins a shared point)
  function faceSym(sym) {
    const index = state.stamps.indexOf(sym), item = accLib()?.get(sym.acc), now = performance.now()
    if (index < 0 || !item?.face) return
    change(core.patch(state, index, { face: { parts: { ...pendingFace.parts } } }))
    const next = state.stamps[index]
    selectedFace = null
    if (!reduced()) { born.set(next, now); kick(POP_MS) }
    joy.set(next, now + 700); laughs.set(next, now + LAUGH_MS)
    if (!reduced()) kick(LAUGH_MS)
    rememberFace(pendingFace.key)
    if (!reduced()) { addFx('ring', next.x, next.y); addFx('sparks', next.x, next.y) }
    tock(); tone(523)
    say('Wajah ' + pendingFace.name.toLowerCase() + ' menempel di ' + item.name.toLowerCase() + '.')
  }
  function placeFace(p) {
    const sym = accAt(p, isSym, 0)
    if (sym) return pendingFace ? faceSym(sym) : openFaces()
    const c = cellAt(p)
    if (core.hitBlock(state, c.x, c.y) < 0) {
      selectedFace = null
      notice('Ketuk balok untuk menempelkan wajah')
      return
    }
    if (!pendingFace) return openFaces()
    const placed = core.place(state, { key: 'face-custom', vector: 'face-custom', cells: [[0, 0]] }, c.x, c.y, hue, brightness, 0, pendingFace.parts)
    const z = camera.zoom, fx = cent((p.x - camera.x) / z - c.x - .5), fy = cent((p.y - camera.y) / z - c.y - .5)
    change(fx || fy ? core.patchLive(placed, placed.stamps.length - 1, { fx, fy }) : placed)   // v66.20: on the finger, one undo step
    const face = state.stamps.at(-1)
    if (!reduced()) { born.set(face, performance.now()); kick(POP_MS) }
    selectedFace = face
    cheer([face])
    laughs.set(face, performance.now() + LAUGH_MS)
    kick(LAUGH_MS)
    rememberFace(pendingFace.key)
    addFx('ring', c.x, c.y)
    addFx('sparks', c.x, c.y)
    tock()
    tone(523)
    say('Wajah ' + pendingFace.name.toLowerCase() + ' menempel di balok ' + c.x + ', ' + c.y + '. ' + partWords(pendingFace.parts) + '.')
  }

  function commitResize() {
    const resize = gesture.faceResize, live = state
    change(core.merge(resize.base, live))   // the whole pinch is one undo step
    selectedFace = state.stamps[resize.index] || null
  }

  // v66.26 (owner 2026-12-20 "ditambahkan buton up-down-left-right utk geser object adjust posisinya")
  const NUDGE = .1
  function nudgePad(handleId, move) {   // its own row at the foot of the handle
    const row = document.createElement('div')
    row.className = 'nudge-row'
    for (const [dir, dx, dy, word] of [['left', -1, 0, 'kiri'], ['up', 0, -1, 'atas'], ['down', 0, 1, 'bawah'], ['right', 1, 0, 'kanan']]) {
      const button = document.createElement('button')
      button.type = 'button'; button.dataset.nudge = dir
      button.setAttribute('aria-label', 'Geser ' + word + ' sedikit'); button.title = 'Geser ' + word
      icon(button, dir)
      button.onclick = () => move(dx * NUDGE, dy * NUDGE)
      row.append(button)
    }
    $(handleId).append(row)
  }
  function nudgeFace(dx, dy) {
    const index = state.stamps.indexOf(selectedFace)
    if (index < 0) return
    const to = faceDrop(selectedFace, dx * camera.zoom, dy * camera.zoom)
    if (!to) { notice('Wajah menempel di balok ya'); tone(220); return }
    change(core.patch(state, index, to))
    selectedFace = state.stamps[index]
    tock(.4)
  }
  function nudgeAcc(dx, dy) {
    const index = state.stamps.indexOf(selectedAcc)
    if (index < 0) return
    const s = selectedAcc, next = accAt3(s, s.x + .5 + s.ox + dx, s.y + .5 + s.oy + dy)
    selectedAcc = next
    change(step(state.stamps.map((stamp, i) => i === index ? next : stamp)))
    tock(.4)
  }
  function resizeBy(delta) {
    const index = state.stamps.indexOf(selectedFace)
    if (index < 0) return
    // 20 % steps up to 200 %, then 100 % steps to the 1000 % top, so the biggest face is 13 taps away and not 45
    const from = selectedFace.scale || 1, big = delta > 0 ? from >= 2 - .001 : from > 2 + .001
    const scale = core.clampScale(big ? from + Math.sign(delta) : from + delta)
    if (scale === from) return
    change(core.patch(state, index, { scale }))
    selectedFace = state.stamps[index]
    if (!reduced()) { tween = { stamp: selectedFace, from, to: scale, t: performance.now() }; kick(TWEEN_MS) }
    tone(delta > 0 ? 494 : 440)
  }

  function flipFace() {
    const index = state.stamps.indexOf(selectedFace)
    if (index < 0) return
    change(core.patch(state, index, { flip: !selectedFace.flip }))
    selectedFace = state.stamps[index]
    tone(392)
    say(selectedFace.flip ? 'Wajah dibalik.' : 'Wajah dikembalikan.')
  }

  function removeFace() {
    const index = state.stamps.indexOf(selectedFace)
    if (index < 0) return
    if (!reduced()) { gone.push({ stamp: selectedFace, t: performance.now() }); kick(FADE_MS) }
    selectedFace = null
    change(core.removeAt(state, index))
    tone(196)
    say('Wajah dihapus.')
  }

  // the size handle floats above the selected face (below it when there is no room); it moves by transform only
  function updateHandle() {
    const handle = $('face-handle'), face = tool === 'face' && selectedFace && state.stamps.includes(selectedFace) ? selectedFace : null
    if (!face) {
      selectedFace = tool === 'face' && selectedFace && state.stamps.includes(selectedFace) ? selectedFace : null
      if (!handle.hidden) handle.hidden = true
      return
    }
    // v66.21: shown and labelled BEFORE it is measured. A hidden handle measures 0, the 230 x 62 guess was smaller than
    // the real one, and the cached key kept that first wrong place (CI K13-1280x800: "sticks out of the paper")
    const scale = face.scale || 1, z = camera.zoom
    if (handle.hidden) handle.hidden = false
    setText('face-size', Math.round(scale * 100) + '%')
    const w = handle.offsetWidth || 230, h = handle.offsetHeight || 62
    const reach = scale * z / 2, cx = camera.x + (facePos(face)[0] + .5) * z, cy = camera.y + (facePos(face)[1] + .5) * z
    const roof = face.parts.topper !== 'none' ? .3 * scale * z : 0
    // v66.26: the taller handle (arrow row) must not cover the star button (main menu), nor the blocks a child taps next
    // (Tantangan "gabung": a face for the second character). Above, below, right, left: the one that covers least wins,
    // above on a tie (where it always sat)
    const star = menuBox(), fr = [cx - reach, cy - reach - roof, cx + reach, cy + reach]
    const fit = ([x, y]) => [Math.max(4, Math.min(width - w - 4, x)), Math.max(4, Math.min(height - h - 4, y))]
    const slots = [[cx - w / 2, fr[1] - h - 8], [cx - w / 2, fr[3] + 8], [fr[2] + 8, cy - h / 2], [fr[0] - w - 8, cy - h / 2]].map(fit)
    const cells = [...core.occupied(state).values()].map(({ x, y }) => [camera.x + x * z, camera.y + y * z, camera.x + (x + 1) * z, camera.y + (y + 1) * z])
    const cover = (x, y, [a, b, c, d]) => Math.max(0, Math.min(x + w, c) - Math.max(x, a)) * Math.max(0, Math.min(y + h, d) - Math.max(y, b))
    const cost = ([x, y]) => cover(x, y, star) * 10000 + cover(x, y, fr) * 100 + cells.reduce((sum, box) => sum + cover(x, y, box), 0)
    const [tx, ty] = slots.reduce((best, slot) => cost(slot) < cost(best) ? slot : best)
    const key = Math.round(tx) + ',' + Math.round(ty) + ',' + scale + ',' + w + ',' + h
    if (key === handleKey) return
    handleKey = key
    handle.style.transform = 'translate(' + Math.round(tx) + 'px,' + Math.round(ty) + 'px)'
    $('face-smaller').disabled = scale <= core.SCALE_MIN + .001
    $('face-bigger').disabled = scale >= core.SCALE_MAX - .001
  }

  // the sheet of faces: 24 ready-made ones and a mixer of parts
  function faceThumb(parts, w, h) {
    const thumb = document.createElement('canvas')
    thumb.width = w
    thumb.height = h
    thumb.setAttribute('aria-hidden', 'true')
    paintFace(thumb, parts)
    return thumb
  }
  function paintFace(thumb, parts) {
    const g = thumb.getContext('2d'), zoom = Math.min(thumb.width, thumb.height) * .72
    g.clearRect(0, 0, thumb.width, thumb.height)
    drawStamps(g, [
      { key: 'unit', vector: 'block', x: 0, y: 0, hue, brightness, cells: [[0, 0]] },
      { key: 'face-custom', vector: 'face-custom', x: 0, y: 0, hue, brightness, cells: [[0, 0]], parts, still: true }
    ], { zoom, x: (thumb.width - zoom) / 2, y: (thumb.height - zoom) / 2 + zoom * .14 })
  }

  function pickFace(face) {
    pendingFace = { parts: { ...face.parts }, name: face.name, key: face.key }
    faceDialog.close()
    setTool('face')
    selectedFace = null   // v66.26: as armAcc: the old face's handle (taller now) would float over the paper and swallow the placing tap
    render()
    if (!hint('face')) notice('Ketuk balok untuk menempelkan wajah')
  }

  // the sheet of ready faces: version A (the 72 drawn faces), B and C (the owner's picture sheets), shown 25 numbers at a
  // time; the number in each card is the face's number on its sheet
  const FACE_RANGES = [[1, 25], [26, 50], [51, 75], [76, 100]]
  let faceVersion = 'A', faceRange = 0
  const picFaces = version => PIC.faces.filter(row => row[0][0] === version).map(row => ({
    n: row[1], label: picLabel(row[0]), name: version + ' ' + picLabel(row[0]),
    parts: { eye: 'round', mouth: 'smile', brow: 'none', topper: 'none', cheek: 'none', pic: row[0] }
  }))
  const versionFaces = version => (version === 'A' ? FACE_PRESETS.map((face, i) => ({ ...face, n: i + 1, label: String(i + 1) })) : picFaces(version))
    .map(face => ({ ...face, key: version + face.label }))
  // the faces a child stuck on last (newest first, per child), and a pick at random from the version and numbers shown
  const RECENT_KEY = 'bengkel-face-recent', RECENT_MAX = 8
  const faceByKey = key => key && versionFaces(key[0]).find(face => face.key === key)
  function recentFaces() {
    let keys = []
    try { keys = JSON.parse(avatarScopedGet(RECENT_KEY, '[]')) } catch (error) { keys = [] }
    return (Array.isArray(keys) ? keys : []).map(faceByKey).filter(Boolean)
  }
  function rememberFace(key) {
    if (!faceByKey(key)) return   // a mixed face has no number to come back to
    const keys = [key].concat(recentFaces().map(face => face.key).filter(k => k !== key)).slice(0, RECENT_MAX)
    avatarScopedSet(RECENT_KEY, JSON.stringify(keys))
  }
  function randomFace() {
    const [lo, hi] = FACE_RANGES[faceRange], shown = versionFaces(faceVersion).filter(face => face.n >= lo && face.n <= hi)
    click()
    pickFace(shown[Math.floor(Math.random() * shown.length)])
  }
  function faceButton(face, withVersion) {
    const button = document.createElement('button'), name = document.createElement('span'), no = document.createElement('b'), version = face.key[0]
    button.type = 'button'
    button.dataset.face = face.key
    button.setAttribute('aria-label', version === 'A' ? 'Wajah ' + face.name.toLowerCase() : 'Wajah versi ' + version + ' nomor ' + face.label)
    no.className = 'face-no'
    no.textContent = withVersion ? face.key : face.label   // the recent row mixes versions, so it names the version too
    name.textContent = version === 'A' ? face.name : ''
    button.append(no, faceThumb(face.parts, 120, 92))
    if (version === 'A') button.append(name)
    button.onclick = () => { if (performance.now() - dragEnded < 400) return; pickFace(face) }   // a drop is not also a tap
    button.addEventListener('pointerdown', event => beginSheetDrag(event, face, button))
    return button
  }
  function faceFilters() {
    for (const button of document.querySelectorAll('#face-version button')) button.setAttribute('aria-pressed', button.dataset.v === faceVersion)
    const all = versionFaces(faceVersion)
    document.querySelectorAll('#face-range button').forEach((button, i) => {
      const [lo, hi] = FACE_RANGES[i]
      button.setAttribute('aria-pressed', i === faceRange)
      button.disabled = !all.some(face => face.n >= lo && face.n <= hi)
    })
  }
  function setFaceFilter(version, range) {
    faceVersion = version
    const all = versionFaces(version), [lo, hi] = FACE_RANGES[range]
    faceRange = all.some(face => face.n >= lo && face.n <= hi) ? range : 0
    click()
    facePresets()
    $('face-presets').scrollTop = 0
  }
  function facePresets() {
    faceFilters()
    const [lo, hi] = FACE_RANGES[faceRange]
    $('face-presets').replaceChildren(...versionFaces(faceVersion).filter(face => face.n >= lo && face.n <= hi).map(face => faceButton(face, false)))
    const recent = recentFaces()
    $('face-recent').hidden = !recent.length || $('face-presets').hidden
    $('face-recent-row').replaceChildren(...recent.map(face => faceButton(face, true)))
  }

  // PRD-84: a face can be dragged from the sheet straight onto a block. Mouse: just drag. Touch: hold a moment (so the
  // sheet still scrolls), then drag; the face floats above the finger and the block it would stick to lights up.
  const HOLD_MS = 180, DRAG_PX = 8, GHOST_LIFT = 56
  let sheetDrag = null, dragEnded = -1e9
  function beginSheetDrag(event, face, button) {
    if (event.button !== 0 || sheetDrag) return
    sheetDrag = { id: event.pointerId, face, button, x: event.clientX, y: event.clientY, x0: event.clientX, y0: event.clientY, on: false, touch: event.pointerType !== 'mouse', ghost: null, before: { tool, pending: pendingFace } }
    if (sheetDrag.touch) sheetDrag.timer = setTimeout(liftSheetFace, HOLD_MS)
    button.setPointerCapture(event.pointerId)
    button.addEventListener('pointermove', moveSheetDrag)
    button.addEventListener('pointerup', endSheetDrag)
    button.addEventListener('pointercancel', endSheetDrag)
  }
  function liftSheetFace() {
    const drag = sheetDrag
    if (!drag || drag.on) return
    drag.on = true
    drag.ghost = document.createElement('div')
    drag.ghost.className = 'face-ghost'
    drag.ghost.setAttribute('aria-hidden', 'true')
    drag.ghost.append(faceThumb(drag.face.parts, 120, 92))
    document.body.append(drag.ghost)
    pendingFace = { parts: { ...drag.face.parts }, name: drag.face.name, key: drag.face.key }
    setTool('face')
    faceDialog.classList.add('lifting')
    tone(330)
    say('Menyeret wajah ' + drag.face.name.toLowerCase() + '. Lepas di atas balok.')
    followSheetDrag()
  }
  function dropPoint(drag) {   // the floating face, not the finger, is what aims
    const rect = canvas.getBoundingClientRect(), y = drag.y - (drag.touch ? GHOST_LIFT : 0)
    return { x: drag.x - rect.left, y: y - rect.top, inside: drag.x >= rect.left && drag.x <= rect.right && y >= rect.top && y <= rect.bottom }
  }
  function followSheetDrag() {
    const drag = sheetDrag, p = dropPoint(drag)
    drag.ghost.style.transform = 'translate(' + Math.round(drag.x - 60) + 'px,' + Math.round(drag.y - (drag.touch ? GHOST_LIFT : 0) - 46) + 'px)'
    pointer = { x: p.x, y: p.y }; gaze = pointer; hovering = p.inside
    render()
  }
  function moveSheetDrag(event) {
    const drag = sheetDrag
    if (!drag || event.pointerId !== drag.id) return
    drag.x = event.clientX; drag.y = event.clientY
    if (!drag.on && !drag.touch && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > DRAG_PX) liftSheetFace()
    if (drag.on) followSheetDrag()
  }
  function endSheetDrag(event) {
    const drag = sheetDrag
    if (!drag || event.pointerId !== drag.id) return
    clearTimeout(drag.timer)
    sheetDrag = null
    for (const [type, fn] of [['pointermove', moveSheetDrag], ['pointerup', endSheetDrag], ['pointercancel', endSheetDrag]]) drag.button.removeEventListener(type, fn)
    drag.x = event.clientX; drag.y = event.clientY
    if (!drag.on) return
    dragEnded = performance.now()
    drag.ghost.remove()
    faceDialog.classList.remove('lifting')
    hovering = false
    const p = event.type === 'pointerup' ? dropPoint(drag) : null
    if (p && p.inside && (core.hitBlock(state, cellAt(p).x, cellAt(p).y) >= 0 || accAt(p, isSym, 0))) {
      faceDialog.close()
      pointer = { x: p.x, y: p.y }
      placeFace(pointer)
    } else {   // dropped on nothing: the sheet stays, nothing changes
      pendingFace = drag.before.pending
      setTool(drag.before.tool)
      if (p) notice('Lepas wajah di atas balok')
      render()
    }
  }
  document.addEventListener('touchmove', event => { if (sheetDrag?.on) event.preventDefault() }, { passive: false })

  function faceMix() {
    for (const [id, kind] of [['mix-eyes', 'eye'], ['mix-mouths', 'mouth'], ['mix-brows', 'brow'], ['mix-toppers', 'topper'], ['mix-cheeks', 'cheek']]) {
      $(id).replaceChildren(...core.FACE_PARTS[kind].map(value => {
        const button = document.createElement('button')
        button.type = 'button'
        button.title = PART_NAMES[kind][value]
        button.setAttribute('aria-label', PART_NAMES[kind][value])
        button.setAttribute('aria-pressed', mixParts[kind] === value)
        button.append(faceThumb({ ...mixParts, [kind]: value }, 76, 76))
        button.onclick = () => { mixParts = { ...mixParts, [kind]: value }; faceMix() }
        return button
      }))
    }
    paintFace($('mix-preview'), mixParts)
  }

  const FACE_TAB_ORDER = ['presets', 'mix']
  function faceTab(name) {
    for (const [id, panel] of [['face-tab-presets', 'face-presets'], ['face-tab-mix', 'face-mix']]) {
      const on = id === 'face-tab-' + name
      $(id).setAttribute('aria-selected', on)
      $(id).setAttribute('tabindex', on ? '0' : '-1')
      $(panel).hidden = !on
    }
    $('face-filter').hidden = name !== 'presets'
    $('face-recent').hidden = true   // facePresets() shows it again when there is a face to come back to
    if (name === 'mix') faceMix()
    else facePresets()
  }
  function faceTabKey(event) {
    const tabs = FACE_TAB_ORDER.map(n => $('face-tab-' + n))
    const current = tabs.indexOf(event.currentTarget)
    let next = -1
    if (event.key === 'ArrowRight') next = (current + 1) % tabs.length
    else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    if (next < 0) return
    event.preventDefault()
    tabs[next].focus()
    faceTab(FACE_TAB_ORDER[next])
  }

  function openFaces() {
    faceTab('presets')
    faceDialog.showModal()
    faceDialog.scrollTop = 0
    DuniaPageMute.tick()
  }

  function thumbnail(entry) {
    const thumb = document.createElement('canvas')
    thumb.width = 120
    thumb.height = 92
    thumb.setAttribute('aria-hidden', 'true')
    const face = entry.vector.startsWith('face-'), zoom = Math.min((face ? 78 : 62) / entry.width, (face ? 78 : 62) / entry.height)
    // a face is shown on a block of the current colour, as it will look once placed
    drawStamps(thumb.getContext('2d'), [...(face ? [{ ...entry, key: 'unit', vector: 'block', x: 0, y: 0, hue, brightness }] : []), { ...entry, x: 0, y: 0, hue, brightness, ...(pattern && entry.vector === 'block' ? { pattern } : {}) }],
      { zoom, x: (120 - entry.width * zoom) / 2, y: (86 - entry.height * zoom) / 2 })
    return thumb
  }

  // PRD-88 17.3 (owner 2026-12-14): every choice in one pop-up, instead of stepping left and right through the shelf
  function pickStamps() {
    $('pick-items').replaceChildren(...entries.map((entry, index) => {
      const button = document.createElement('button'), name = document.createElement('span')
      button.type = 'button'
      button.dataset.key = entry.key
      button.setAttribute('aria-pressed', index === active)
      name.textContent = entry.name
      button.append(thumbnail(entry), name)
      button.onclick = () => { select(index); $('pick-dialog').close() }
      return button
    }))
    $('pick-dialog').showModal()
    $('pick-items').querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'center' })
    DuniaPageMute.tick()
  }
  // a 2 x 2 block in the current colour, wearing one pattern
  function patternThumb(p) {
    const thumb = document.createElement('canvas')
    thumb.width = 120; thumb.height = 92; thumb.setAttribute('aria-hidden', 'true')
    drawStamps(thumb.getContext('2d'), [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => ({ key: 'unit', vector: 'block', cells: [[0, 0]], width: 1, height: 1, x, y, hue, brightness, ...(p ? { pattern: p } : {}) })),
      { zoom: 36, x: 24, y: 10 })
    return thumb
  }
  function setPattern(p) {
    pattern = p
    $('corak').textContent = 'Corak: ' + PATTERNS[pattern]
    shelf(); render()
  }
  function pickPattern() {
    $('corak-items').replaceChildren(...PATTERNS.map((word, p) => {
      const button = document.createElement('button'), name = document.createElement('span')
      button.type = 'button'
      button.dataset.pattern = word
      button.setAttribute('aria-pressed', p === pattern)
      name.textContent = word[0].toUpperCase() + word.slice(1)
      button.append(patternThumb(p), name)
      button.onclick = () => { setPattern(p); tone(659); $('corak-dialog').close() }
      return button
    }))
    $('corak-dialog').showModal()
    click()
    DuniaPageMute.tick()
  }

  // the shelf: the active stamp with its two neighbours on each side, drawn in the current colour
  // PRD-88 7.2a: the right rail's spare room shows the stamp that the next tap places; a tap opens the catalogue
  function activeWell() {
    const well = $('active-well'), entry = chosen()
    if (!well || !entry) return
    well.disabled = false
    well.setAttribute('aria-label', 'Stempel sekarang: ' + entry.name + ', buka katalog')
    well.replaceChildren(thumbnail(entry))
  }
  // PRD-88 7.6: the Corak button shows the pattern on a block of the current colour, left of its text
  function corakSwatch() {
    const swatch = patternThumb(pattern)
    swatch.className = 'swatch'
    $('corak').replaceChildren(swatch, 'Corak: ' + PATTERNS[pattern])
  }
  function shelf() {
    if (!entries.length) return
    activeWell()
    corakSwatch()
    $('shelf-items').replaceChildren(...[-2, -1, 0, 1, 2].map(d => {
      const index = (active + d + entries.length * 2) % entries.length, entry = entries[index]
      const button = document.createElement('button'), name = document.createElement('span')
      button.type = 'button'
      button.title = entry.name
      button.setAttribute('aria-pressed', d === 0)
      name.textContent = entry.name
      button.append(thumbnail(entry), name)
      button.onclick = () => { tone(587); select(index) }   // PRD-88 8.2
      return button
    }))
  }

  // paint pots: seven fixed colours; the fine sliders can still mix any other
  // PRD-88 8.9 / K1: Ungu became Cokelat (owner: no violet); a pot with its own brightness keeps it
  const POTS = [[0, 'Merah'], [8, 'Jingga'], [14, 'Kuning'], [30, 'Hijau'], [50, 'Toska'], [60, 'Biru'], [6, 'Cokelat', -26], [90, 'Merah muda']]
  // PRD-88 17.6 (owner 2026-12-14): more pots behind a + button, shown in a pop-up like the other pickers (Cokelat
  // moved to the base pots in 88a, six remain)
  const MORE_POTS = [[NEUTRAL, 47, 'Putih'], [NEUTRAL, -44, 'Hitam'], [NEUTRAL, 0, 'Abu-abu'], [78, 22, 'Ungu terang'], [56, 26, 'Biru muda'], [33, -26, 'Hijau tua']]
  function morePots() {
    $('paint-items').replaceChildren(...MORE_POTS.map(([h, b, name]) => {
      const button = document.createElement('button'), label = document.createElement('span'), dot = document.createElement('i')
      button.type = 'button'
      button.setAttribute('aria-label', 'Warna ' + name.toLowerCase())
      button.setAttribute('aria-pressed', h === hue && b === brightness)
      dot.style.setProperty('--pot', color(h, b)); dot.style.setProperty('--pot-2', color(h, b - 26))
      label.textContent = name
      button.append(dot, label)
      button.onclick = () => { ink(h, b); $('paint-dialog').close() }
      return button
    }))
    $('paint-dialog').showModal()
    DuniaPageMute.tick()
  }
  function pots() {
    const more = document.createElement('button')
    more.type = 'button'; more.id = 'pot-more'; more.dataset.icon = 'plus'
    more.title = 'Warna lain'; more.setAttribute('aria-label', 'Warna lain'); more.setAttribute('aria-haspopup', 'dialog')
    icon(more, 'plus')
    more.setAttribute('aria-pressed', MORE_POTS.some(([h, b]) => h === hue && b === brightness))
    if (MORE_POTS.some(([h, b]) => h === hue && b === brightness)) { more.style.setProperty('--pot', color(hue, brightness)); more.classList.add('worn') }
    more.onclick = morePots
    $('pots').replaceChildren(...POTS.map(([h, name, pb]) => {
      const button = document.createElement('button'), own = pb !== undefined
      button.type = 'button'
      button.title = name
      button.setAttribute('aria-label', 'Warna ' + name.toLowerCase())
      button.setAttribute('aria-pressed', h === hue && (!own || pb === brightness))
      button.style.setProperty('--pot', color(h, own ? pb : 0))
      button.style.setProperty('--pot-2', color(h, (own ? pb : 0) - 26))
      button.onclick = () => dip() || ink(h, own ? pb : MORE_POTS.some(([mh, mb]) => mh === hue && mb === brightness) || POTS.some(p => p[2] !== undefined && p[0] === hue && p[2] === brightness) ? 0 : brightness)   // leaving white, black or brown starts the colour at its middle tone
      return button
    }), more)
  }

  function itemButton(text, click) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = text
    button.onclick = click
    return button
  }

  function openFolder(folder) {
    $('catalog-title').textContent = folder === null ? 'Katalog stempel' : 'Map ' + folder
    $('folders').disabled = folder === null
    const items = $('catalog-items')
    const folders = ['Wajah', '0', ...Array.from({ length: 19 }, (_, i) => String(i + 1)),
      'Puluhan', 'Tanda hitung', 'Lain-lain', 'Kustom']
    const buttons = folder === null ? folders.map(name => {
      const button = itemButton(name, () => openFolder(name)), first = entries.find(entry => entry.folder === name)
      button.prepend(first ? thumbnail(first) : slotThumb(-1))   // PRD-88 7.10: every folder card has a picture (an empty one: paper and a plus)
      return button
    }) :
      entries.filter(entry => entry.folder === folder).map(entry => {
        const button = itemButton(entry.name, () => { select(entries.indexOf(entry)); catalogue.close() })
        button.prepend(thumbnail(entry))
        return button
      })
    items.replaceChildren(...buttons)
    catalogue.scrollTop = 0
  }

  function manifestEntry(entry) {
    if (!entry || !/^[a-z0-9-]{1,64}$/.test(entry.key) ||
        typeof entry.name !== 'string' || !entry.name.trim() || typeof entry.folder !== 'string' ||
        ![entry.width, entry.height].every(n => Number.isInteger(n) && n >= 1 && n <= 10)) {
      throw new Error('Isian katalog tidak sah')
    }
    const { width: w, height: h, mask } = entry
    if (mask !== undefined && (!Array.isArray(mask) || mask.length !== h ||
        !mask.every(row => typeof row === 'string' && row.length === w && /^[01]+$/.test(row)))) {
      throw new Error('Pola stempel tidak sah')
    }
    const cells = Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)])
      .filter(([x, y]) => !mask || mask[y][x] === '1')
    if (!cells.length) throw new Error('Stempel kosong')
    if (entry.file && typeof entry.file === 'string' && /^[a-z0-9_-]+\.(svg|png|webp)$/i.test(entry.file)) {
      const image = new Image()
      image.onload = () => { shelf(); render() }   // the shelf thumbnail was drawn before the picture arrived
      image.onerror = () => notice('Gambar stempel tidak dapat dimuat')
      image.src = 'assets/bengkel-balok/' + entry.file
      drawAssets.set(entry.key, image)
      return { ...entry, vector: 'asset', cells }
    }
    if (typeof entry.vector !== 'string' || !/^(block|plus|minus|times|divide|equals|face-\d+|face-custom|trim-\d+)$/.test(entry.vector)) {
      throw new Error('Gambar vektor tidak dikenal')
    }
    return { ...entry, cells }
  }

  async function loadCatalogue() {
    try {
      const response = await fetch('assets/bengkel-balok/manifest.json')
      if (!response.ok) throw new Error('Katalog ' + response.status)
      const manifest = await response.json()
      if (!Array.isArray(manifest) || !manifest.length) throw new Error('Katalog kosong')
      const next = manifest.map(manifestEntry)
      if (new Set(next.map(entry => entry.key)).size !== next.length) throw new Error('Kunci stempel berulang')
      entries = next
      select(0)
      startGuide()
    } catch (error) {
      $('catalogue').disabled = true
      $('stamp-name').textContent = 'Katalog tidak tersedia'
      notice('Muat ulang halaman untuk membuka katalog')
      console.error(error)
    }
  }

  function pan(dx, dy) {
    const from = glide ? glide.to : camera
    glideTo({ x: from.x - dx * from.zoom, y: from.y - dy * from.zoom })
  }

  function confirmClear() {
    if (!$('clear').hasAttribute('data-confirm')) {
      $('clear').setAttribute('data-confirm', '')
      $('clear').textContent = 'Ketuk lagi'
      clearTimer = setTimeout(resetClear, 2400)
      tone(294)
      return
    }
    clearTimeout(clearTimer)
    resetClear()
    if (!reduced()) { const now = performance.now(); for (const stamp of state.stamps) gone.push({ stamp, t: now }); kick(FADE_MS) }   // everything fades out
    change(core.clear(state))
    tone(392); setTimeout(() => tone(294), 70)
  }

  function resetClear() {
    $('clear').removeAttribute('data-confirm')
    $('clear').textContent = 'Hapus semua'
  }

  function bindControls() {
    for (const el of document.querySelectorAll('[data-icon]')) icon(el, el.dataset.icon)
    // PRD-88 8.2: every tool and toggle clicks; 8.3: the first choice of a tool says what it does
    for (const id of ['stamp', 'erase', 'dropper', 'pan']) $(id).onclick = () => { click(); setTool(id); hint(id) }
    $('pindah').onclick = () => { click(); setTool('move'); hint('move') }
    $('menara').onclick = () => { click(); setTool('tower'); hint('tower') }
    $('belah').onclick = () => { $('main-dialog').close(); setTool('split'); notice('Ketuk tokoh yang mau dibelah') }
    $('musik-latar').onclick = () => { $('main-dialog').close(); toggleMusic() }
    $('angka').onclick = () => { $('main-dialog').close(); setTool('number'); notice('Ketuk tokoh untuk angkanya, atau tempat kosong') }
    // v66.17 PRD-97 Accessories Library and the selected accessory's handle
    $('aksesori').onclick = () => { $('main-dialog').close(); setTool('accessory'); openAccDialog() }
    $('acc-close').onclick = () => $('acc-dialog').close()
    $('acc-smaller').onclick = () => accEdit('smaller')
    $('acc-bigger').onclick = () => accEdit('bigger')
    $('acc-rotl').onclick = () => accEdit('rotl')
    $('acc-rotr').onclick = () => accEdit('rotr')
    $('acc-flip').onclick = () => accEdit('flip')
    $('acc-dup').onclick = accDuplicate
    $('acc-remove').onclick = accRemove
    for (const kind of ['front', 'forward', 'backward', 'back']) $('acc-' + kind).onclick = () => accLayer(kind)
    $('num-less').onclick = () => numStep(-1)
    $('num-more').onclick = () => numStep(1)
    $('num-remove').onclick = () => removeNum()
    $('jatuh').onclick = dropAll
    $('main-menu').onclick = () => $('main-dialog').showModal()
    $('main-close').onclick = () => $('main-dialog').close()
    $('musik').onclick = () => { $('main-dialog').close(); toggleParty() }
    $('tantang').onclick = () => { $('main-dialog').close(); tantangan.press() }
    $('wajah').onclick = () => { click(); if (tool === 'face' || !pendingFace) openFaces(); else setTool('face') }
    $('face-close').onclick = () => faceDialog.close()
    $('face-tab-presets').onclick = () => faceTab('presets')
    for (const button of document.querySelectorAll('#face-version button')) button.onclick = () => setFaceFilter(button.dataset.v, faceRange)
    document.querySelectorAll('#face-range button').forEach((button, i) => { button.onclick = () => setFaceFilter(faceVersion, i) })
    $('face-random').onclick = randomFace
    $('face-tab-mix').onclick = () => faceTab('mix')
    $('face-tab-presets').addEventListener('keydown', faceTabKey)
    $('face-tab-mix').addEventListener('keydown', faceTabKey)
    $('mix-place').onclick = () => pickFace({ parts: mixParts, name: 'Racikan' })
    $('face-bigger').onclick = () => resizeBy(.2)
    $('face-smaller').onclick = () => resizeBy(-.2)
    nudgePad('face-handle', nudgeFace)
    nudgePad('acc-handle', nudgeAcc)
    $('face-flip').onclick = flipFace
    $('face-remove').onclick = removeFace
    $('face-handle').addEventListener('pointerdown', event => event.stopPropagation())
    canvas.parentNode.appendChild($('face-handle'))
    $('num-handle').addEventListener('pointerdown', event => event.stopPropagation())
    canvas.parentNode.appendChild($('num-handle'))
    $('acc-handle').addEventListener('pointerdown', event => event.stopPropagation())
    canvas.parentNode.appendChild($('acc-handle'))   // placed in paper px, like the face and number handles   // v66.15: placed in paper px like the face handle; left in <body> it sat 66, 68 px up-left of its tag
    $('rotate').onclick = () => { rotation = (rotation + 1) % 4; render() }
    $('undo').onclick = undoStep
    $('shelf-all').onclick = pickStamps
    $('pick-close').onclick = () => $('pick-dialog').close()
    $('corak-close').onclick = () => $('corak-dialog').close()
    $('paint-close').onclick = () => $('paint-dialog').close()
    for (const [id, x, y] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) {
      $(id).onclick = () => { tock(.3); pan(x, y) }
    }
    for (const [id, factor, note] of [['zoom-in', 1.25, 523], ['zoom-out', .8, 392]]) $(id).onclick = () => { tone(note); zoomStep(factor) }
    pots()
    $('centre').onclick = () => { tone(440); glideTo({ x: width / 2, y: height / 2 }) }
    $('grid').onclick = () => { click(); grid = !grid; $('grid').setAttribute('aria-pressed', grid); render() }
    $('night').onclick = () => {
      click()
      night = !night
      document.documentElement.toggleAttribute('data-night', night)
      paint()
      $('night').setAttribute('aria-pressed', night)
      render()
    }
    $('clear').onclick = confirmClear
    $('corak').onclick = pickPattern
    $('zoom').oninput = () => zoomTo(Number($('zoom').value), { x: width / 2, y: height / 2 })
    $('hue').oninput = $('brightness').oninput = () => ink(sliderHue(Number($('hue').value)), Number($('brightness').value))
    $('catalogue').onclick = () => { click(); openFolder(null); catalogue.showModal(); DuniaPageMute.tick() }
    $('active-well').onclick = () => $('catalogue').onclick()
    $('folders').onclick = () => openFolder(null)
    $('catalog-close').onclick = () => catalogue.close()
    $('save').onclick = () => { click(); replacing = false; replacePick = -1; karyaSheet(); saveDialog.showModal(); DuniaPageMute.tick() }
    $('karya-new').onclick = () => { click(); newPaper() }
    saveDialog.addEventListener('close', () => { replacing = false; replacePick = -1 })
    $('save-close').onclick = () => saveDialog.close()
    $('save-now').onclick = () => {
      const saved = save(), card = document.querySelector('.karya-card[aria-pressed="true"]')
      if (card) { card.classList.remove('shine'); void card.offsetWidth; card.classList.add('shine') }   // the open work glints 400 ms
      setTimeout(() => {
        saveDialog.close()
        notice(saved ? 'Karya tersimpan' : 'Karya tidak dapat disimpan')
        if (saved && state.stamps.length) award('karya_disimpan')
      }, reduced() ? 0 : 400)
    }
    $('export').onclick = exportPNG
    $('sound').onclick = () => {
      const off = !muted()
      try { localStorage.setItem('dunia-emosi-sound', off ? 'off' : 'on') }
      catch (error) { notice('Setelan suara berlaku sementara') }
      refreshSound(off)
    }
    refreshSound(muted())
    addEventListener('storage', event => { if (event.key === 'dunia-emosi-sound') refreshSound(muted()) })
    for (const dialog of [catalogue, saveDialog, faceDialog, $('pick-dialog'), $('corak-dialog'), $('paint-dialog'), $('main-dialog')]) dialog.addEventListener('close', () => DuniaPageMute.tick())
    document.addEventListener('pointerdown', () => { lastTouch = performance.now() }, true)
    document.addEventListener('keydown', () => { lastTouch = performance.now() }, true)
  }

  document.addEventListener('keydown', event => {
    if (catalogue.open || saveDialog.open || faceDialog.open || /^(INPUT|SELECT|BUTTON|A)$/.test(event.target.tagName)) return
    const direction = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[event.key]
    const shortcut = { z: 'undo', e: 'erase', g: 'grid' }[event.key.toLowerCase()]
    if (direction) {
      event.preventDefault()
      if (event.shiftKey && ['left', 'right'].includes(direction)) select(active + (direction === 'left' ? -1 : 1))
      else $(direction).click()
    } else if (shortcut && !event.ctrlKey && !event.metaKey) $(shortcut).click()
  })

  globalThis.BengkelView = {   // PRD-88 test seams (N27 limbs, N33 counting, N34 shapes; 88a: color, paint for N1-N3)
    bgm: () => bgm ? { ...bgm.state(), on: bgmOn } : null,   // v66.14 PRD-96
    symFace: () => symView.map(v => ({ ...v })), symFrames: () => symSeen.filter(f => performance.now() - f.t < 1000).length,   // PRD-101
    fidget: (i, ms) => { const b = living[i]; return b ? fidgetOf(b, ms) : null },   // PRD-104 test seam: the fidget schedule
    accs: accView, accColor, hands: handsView, limbShapes: limbsView, accPatch, performs: performsView, clock,   // v66.17 PRD-97
    color, paint, sliderHue, notice,
    limbs: () => living.map(body => ({ ...limbs(body), cells: body.cells.map(cell => [cell.x, cell.y]) })),
    counting: () => counting && { n: counting.n, shown: Math.min(counting.n, Math.floor((performance.now() - counting.t) / counting.step) + 1), said: counting.said },
    shape: () => ({ label: shapeChip ? shapeChip.text : '', last: lastShape, sparks: fx.filter(e => e.kind === 'sparkle').length * 10 }),
    pairs: () => pairing && { n: pairing.n },
    party: () => party && { beats: party.beats, hopped: party.hopped.size },
    challenge: () => tantangan ? tantangan.text() : '',
    get tantangan() { return tantangan }   // PRD-103 seam: start(key), state(), progress(), idle(ms)
  }
  globalThis.render_game_to_text = () => JSON.stringify({
    camera, cursor: cursor(), ghost: preview(), stamps: state.stamps, active: chosen()?.key,
    nums: numRects.map(r => ({ n: r.n, live: r.live, x: Math.round((r.x0 + r.x1) / 2), y: Math.round((r.y0 + r.y1) / 2) })),   // v66.14 drawn tags, canvas px
    accs: accView(),   // v66.17 PRD-97 accessories in drawing order, canvas px
    ...(() => {   // PRD-88 8.7: falling while any stamp is still in the air; landings so far on the last tap; stamps squashing now
      const at = performance.now() - (lastFall ? lastFall.t : 0), d = lastFall ? [...lastFall.dur.values()] : []
      return { falling: fall && d.some(ms => at < ms) ? 1 : 0, landings: d.filter(ms => at >= ms).length, squash: fall ? d.filter(ms => at >= ms && at < ms + SQUASH_MS).length : 0 }
    })(), ground: core.GROUND_Y, medal: medal ? 1 : 0, celebrated, fading: gone.length, lifting: !!sheetDrag?.on,
    faces: state.stamps.filter(stamp => stamp.vector === 'face-custom').map(stamp => {
      const a = faceState(stamp, performance.now())
      return { x: stamp.x, y: stamp.y, fx: stamp.fx || 0, fy: stamp.fy || 0, scale: stamp.scale || 1, flip: !!stamp.flip, parts: stamp.parts, blink: Math.round(a.blink * 1000) / 1000, pupil: Math.round(a.pupil * 1000) / 1000, open: Math.round(a.open * 1000) / 1000, brow: a.brow, mood: a.mood,
        mouth: a.mood === 'surprised' ? 'o' : a.mood === 'happy' ? 'grin' : a.mood === 'sleepy' ? 'flat' : a.open > .04 ? 'open' : stamp.parts.mouth }
    }),
    towers: living.map(body => ({ rows: body.y1 - body.y0, sway: Math.round(swayOf(body, performance.now()) * 10000) / 10000 })),
    pointers: pointers.size,
    selected: selectedFace ? state.stamps.indexOf(selectedFace) : -1, pending: pendingFace?.name || null, dragging: !!gesture?.drag, effects: fx.length, chip: towerChip?.n || 0, idle: Math.round(performance.now() - lastTouch),
    name: chosen()?.name, tool, grid, night, slot, guide: guiding ? 1 : 0, gliding: !!glide, shut: state.stamps.filter(stamp => faceNo(stamp) >= 0 && shutNow(stamp)).length,
    undo: state.history.length, alive: living.length, pattern: PATTERNS[pattern], popping: state.stamps.filter(stamp => performance.now() - (born.get(stamp) ?? -1e9) < POP_MS).length, count: groups.reduce((n, group) => n + group.length, 0)
  })

  paint()
  lockGameAvatarSession()
  readSlots()
  bindControls()
  setTool('stamp')
  new ResizeObserver(resize).observe(canvas)
  live()
  loadCatalogue()
})()
