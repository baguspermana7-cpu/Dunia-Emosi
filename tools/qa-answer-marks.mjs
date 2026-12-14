// Owner 2026-12-14: "Kamu itu sangat tidak konsisten" — every answer, in every game, must be marked green when right and
// red when picked wrong, and the mark must beat the option's own paint (option 2 of most choice sets is red, option 3
// green; a colour question paints the option its colour).
//
// Law M1: for every answer-button class below, an option in the 2nd slot carrying the right / wrong mark is filled with
// a SOLID (alpha >= .9) saturated colour in the green / red hue band (a gradient passes when one stop does). This is
// the computed cascade of the page that owns the class, so a later rule, an !important or a higher-specificity option
// rule that wins over the mark fails here.
// Law M2: the same on a colour-word option (paintColourChoice, .qc-col) of the four arcade pages that paint them.
// Law M3: the gym quiz (#gc-root .gc-choice, also over a type chip's inline colour) and the mojo chase quiz (.mcq-btn)
// mark a wrong pick red, not grey or shaking only.
//
// Red on v65.99-20261214i: 16 classes pale or weak (30 % tints, amber for wrong, qc-col hiding the mark).
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-answer-marks.mjs
import puppeteer from 'puppeteer'

const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const SETS = {
  'index.html': [['g3-choice-btn', 'correct', 'wrong'], ['g4-choice-btn', 'correct', 'wrong'], ['g7-choice-btn', 'correct', 'wrong', null, 'screen-game7'],
    ['g13-choice-btn', 'correct', 'wrong'], ['g13b-choice-btn', 'correct', 'wrong'], ['g13c-move-btn', 'correct', 'wrong'],
    ['sci-choice', 'correct', 'wrong'], ['mq-choice', 'correct', 'wrong'], ['g15-slot', 'correct', 'wrong'], ['g18-quiz-option', 'correct', 'wrong']],
  'games/selamatkan-kereta.html': [['choice-btn', 'correct', 'wrong']],
  'games/mario-pokemon.html': [['mq-btn', 'correct', 'wrong']],
  'games/museum-kereta.html': [['g18-quiz-option', 'correct', 'wrong']],
  'games/pokemon-birds.html': [['choice-btn', 'correct', 'wrong', 'MERAH']],
  'games/pokemon-run.html': [['choice-btn', 'correct', 'wrong', 'MERAH']],
  'games/pokemon-bawah-laut.html': [['choice-btn', 'correct', 'wrong', 'MERAH']],
  'games/ducky-volley.html': [['qbtn', 'correct', 'wrong', 'MERAH']],
  'games/kuis-matematika.html': [['choice', 'right', 'wrongc']],
  'games/gym-pokemon.html': [['gc-choice', 'right', 'wrong', null, 'gc-root']],
  'games/mojo-chase-embed.html': [['mcq-btn', 'right', 'bad']],
}

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
const page = await browser.newPage()
await page.setViewport({ width: 800, height: 600 })
const errors = []
page.on('pageerror', e => errors.push(e.message))
const bad = [], seen = []
for (const [path, list] of Object.entries(SETS)) {
  await page.goto(BASE + '/' + path, { waitUntil: 'domcontentloaded' })
  await new Promise(r => setTimeout(r, 700))
  const out = await page.evaluate(list => {
    const rgb = c => (c.match(/[\d.]+/g) || []).map(Number)
    const band = ([r, g, b]) => {
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
      if (mx - mn < 50) return 'none'
      let h = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn)
      h = (h * 60 + 360) % 360
      return h < 22 || h > 335 ? 'red' : h > 85 && h < 175 ? 'green' : 'other'
    }
    const res = []
    for (const [cls, ok, no, word, host] of list) {
      for (const [mark, want] of [[ok, 'green'], [no, 'red']]) {
        for (const colour of word ? [false, true] : [false]) {
          const box = document.createElement('div'); if (host) box.id = host
          box.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;display:flex'
          document.body.appendChild(box)
          const filler = document.createElement('button'); filler.className = cls; box.appendChild(filler)
          const x = document.createElement('button'); x.className = cls; x.textContent = colour ? word : '7'
          if (colour) paintColourChoice(x, word)
          if (host) x.style.background = mark === ok ? '#e23b2e' : '#2dbf7e'   // a type chip paints itself inline: red fire / green grass
          x.classList.add(mark); box.appendChild(x)
          const s = getComputedStyle(x), img = s.backgroundImage
          const stops = img !== 'none' ? (img.match(/rgba?\([^)]+\)/g) || []).map(rgb) : []
          const solid = c => (c[3] === undefined ? 1 : c[3]) >= 0.9 && band(c) === want && Math.max(...c.slice(0, 3)) < 245
          const good = stops.length ? stops.some(solid) : solid(rgb(s.backgroundColor))
          res.push({ name: '.' + cls + '.' + mark + (colour ? ' (colour ' + word + ')' : ''), good, paint: stops.length ? img.slice(0, 60) : s.backgroundColor })
          box.remove()
        }
      }
    }
    return res
  }, list)
  for (const o of out) { seen.push(o); if (!o.good) bad.push(path.replace('games/', '') + ' ' + o.name + ' paint ' + o.paint) }
}
await browser.close()
const line = (ok, law, text) => console.log((ok ? '  ok ' : '  ✗ ') + law + ' ' + text)
const colourRows = seen.filter(o => /colour/.test(o.name)).length
line(!bad.length, 'M1-M3', seen.length + ' marks checked (' + colourRows + ' on colour-word options); not solid green/red: ' + (bad.length ? bad.join('; ') : 'none'))
if (errors.length) line(false, 'page errors', errors.slice(0, 3).join(' ; '))
const failed = bad.length || errors.length
console.log('qa-answer-marks: ' + (failed ? 'FAIL' : 'PASS') + ' (' + (seen.length - bad.length) + '/' + seen.length + ')')
process.exit(failed ? 1 : 0)
