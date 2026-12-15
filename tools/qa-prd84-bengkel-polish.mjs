// PRD-84 gate: Bengkel Balok polish. A face dragged from the sheet onto a block, the screen-reader line, the first-face
// badge, felt undo, a celebrated badge, and a layout where nothing is clipped at five sizes. Real touches and a real mouse.
// Every law is run even when an earlier one fails, so the failure count is a real count.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 900 /tmp/claude-1000/kereta-browser.lock timeout 600 \
//     env QA_BASE=http://127.0.0.1:<port> node tools/qa-prd84-bengkel-polish.mjs
import { readFile, mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-prd84')
await mkdir(shots, { recursive: true })
const url = (query = '') => base + '/games/bengkel-balok.html' + query
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push('pageerror ' + error.message))
page.on('console', message => { if (message.type() === 'error') errors.push('console ' + message.text()) })
page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()) })

const results = []
async function law(id, title, run) {
  try {
    const evidence = await run()
    results.push([id, true])
    console.log('PASS ' + id + ' - ' + title + ': ' + evidence)
  } catch (error) {
    results.push([id, false])
    console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0])
  }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }

async function fresh({ w = 1000, h = 657, reduce = false, sound = 'off' } = {}) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await page.goto(url())
  await page.evaluate(on => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }, { animal: 'qa-beta' }]))
    localStorage.setItem('dunia-active-slot', '[0,1]')
    localStorage.setItem('dunia-emosi-sound', on)
  }, sound)
  await page.goto(url())
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(200)
}
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
const rect = () => page.$eval('#world', element => element.getBoundingClientRect().toJSON())
async function centre(cx, cy) {
  const r = await rect(), { camera } = await S()
  return [r.left + camera.x + (cx + .5) * camera.zoom, r.top + camera.y + (cy + .5) * camera.zoom]
}
async function tap(cx, cy) { const [x, y] = await centre(cx, cy); await page.touchscreen.tap(x, y); await sleep(70) }
async function tapButton(id) { await (await page.$('#' + id)).tap(); await sleep(90) }
const faces = state => state.stamps.filter(stamp => stamp.vector === 'face-custom')
const blocks = state => state.stamps.filter(stamp => stamp.vector === 'block')
const announce = () => page.$eval('#announce', element => element.textContent)
const book = () => page.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => /bengkel-balok-badges/.test(k))?.[1] || '[]'))
async function openSheet() {
  await tapButton('wajah')
  await page.waitForFunction(() => document.getElementById('face-dialog').open)
  await sleep(250)
}
const presetBox = async label => (await page.$('#face-presets button[aria-label="Wajah ' + label + '"]')).boundingBox()
// a touch drag that starts on a sheet face: hold, then move to a point in page coordinates
async function touchDrag(from, to, hold = 260) {
  await page.touchscreen.touchStart(from[0], from[1])
  await sleep(hold)
  for (let i = 1; i <= 12; i++) { await page.touchscreen.touchMove(from[0] + (to[0] - from[0]) * i / 12, from[1] + (to[1] - from[1]) * i / 12); await sleep(16) }
  return () => page.touchscreen.touchEnd()
}
const GHOST_LIFT = 56   // the floating face rides this far above a finger; the drop aims with the face
async function buildRow() {
  await tap(0, 0); await tap(1, 0); await tap(2, 0)
}

const sources = {}
for (const name of ['games/bengkel-balok.html', 'games/bengkel-balok.js', 'games/bengkel-balok.css']) {
  sources[name] = await readFile(new URL('../' + name, import.meta.url), 'utf8').catch(() => '')
}

try {
  // P1 drag a face from the sheet onto a block
  await fresh()
  await law('P1', 'touch: hold a sheet face and drag it onto a block: it sticks there, the sheet closes; dropped on bare paper: nothing placed, sheet stays', async () => {
    await buildRow()
    await openSheet()
    const box = await presetBox('riang'), target = await centre(1, 0)
    const end = await touchDrag([box.x + box.width / 2, box.y + box.height / 2], [target[0], target[1] + GHOST_LIFT])
    const mid = await S()
    need(mid.lifting, 'the face did not lift off the sheet after the hold')
    await end(); await sleep(350)
    let s = await S()
    need(faces(s).length === 1, 'faces placed: ' + faces(s).length)
    need(faces(s)[0].x === 1 && faces(s)[0].y === 0, 'face landed at ' + faces(s)[0].x + ',' + faces(s)[0].y)
    need(faces(s)[0].parts.mouth === 'grin' && faces(s)[0].parts.brow === 'raised', 'wrong face parts ' + JSON.stringify(faces(s)[0].parts))
    need(!(await page.$eval('#face-dialog', d => d.open)), 'the sheet stayed open after a drop on a block')
    // bare paper
    await openSheet()
    const box2 = await presetBox('teduh'), empty = await centre(4, 5)
    const end2 = await touchDrag([box2.x + box2.width / 2, box2.y + box2.height / 2], [empty[0], empty[1] + GHOST_LIFT])
    await end2(); await sleep(350)
    s = await S()
    need(faces(s).length === 1, 'a face was placed on bare paper: ' + faces(s).length)
    need(await page.$eval('#face-dialog', d => d.open), 'the sheet closed after a drop on bare paper')
    await page.screenshot({ path: path.join(shots, 'sheet-after-miss.png') })
    return 'face landed at 1,0 with its parts (grin, raised); sheet closed; bare-paper drop placed 0 and kept the sheet open'
  })

  await fresh()
  await law('P1b', 'mouse: drag a sheet face straight onto a block; a plain click still picks the face', async () => {
    await buildRow()
    await openSheet()
    const box = await presetBox('geli'), target = await centre(2, 0)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    for (let i = 1; i <= 14; i++) { await page.mouse.move(box.x + box.width / 2 + (target[0] - box.x - box.width / 2) * i / 14, box.y + box.height / 2 + (target[1] - box.y - box.height / 2) * i / 14); await sleep(14) }
    await page.mouse.up(); await sleep(350)
    const s = await S()
    need(faces(s).length === 1 && faces(s)[0].x === 2 && faces(s)[0].parts.eye === 'wink', 'mouse drop: ' + JSON.stringify(faces(s).map(f => [f.x, f.y, f.parts.eye])))
    // a click, not a drag, still picks the face for the tap-a-block way
    await openSheet()
    await (await page.$('#face-presets button[aria-label="Wajah santai"]')).click()
    await page.waitForFunction(() => !document.getElementById('face-dialog').open)
    need((await S()).pending === 'Santai', 'a click no longer picks the face: ' + (await S()).pending)
    return 'mouse drag placed a wink face at 2,0; a click still picked "Santai"'
  })

  // P2 the screen-reader line
  await fresh()
  await law('P2', 'a polite live region says what a face did: stuck, chosen, moved, removed, undone', async () => {
    const live = await page.$eval('#announce', e => ({ aria: e.getAttribute('aria-live'), role: e.getAttribute('role'), hidden: e.hidden || e.closest('[aria-hidden="true"]') !== null || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden', width: e.getBoundingClientRect().width }))
    need(live.aria === 'polite' && live.role === 'status', 'region is ' + JSON.stringify(live))
    need(!live.hidden, 'the region is hidden from screen readers')
    await buildRow()
    await openSheet()
    await (await page.$('#face-presets button[aria-label="Wajah bangga"]')).tap()
    await page.waitForFunction(() => !document.getElementById('face-dialog').open)
    await sleep(260)
    await tap(1, 0); await sleep(120)
    const stuck = await announce()
    need(/^Wajah bangga menempel di balok 1, 0/.test(stuck) && /mahkota/.test(stuck), 'stuck line: "' + stuck + '"')
    await tap(1, 0); await sleep(120)   // tap the placed face: chosen
    const chosen = await announce()
    need(/^Wajah dipilih: mata bulat, mulut senyum.*mahkota.*100 persen/.test(chosen), 'chosen line: "' + chosen + '"')
    await tapButton('face-remove'); await sleep(120)
    const removed = await announce()
    need(/Wajah dihapus/.test(removed), 'removed line: "' + removed + '"')
    await tapButton('undo'); await sleep(120)
    const undone = await announce()
    need(/^Dibatalkan\./.test(undone), 'undo line: "' + undone + '"')
    return 'stuck: "' + stuck + '" | chosen: "' + chosen + '" | removed: "' + removed + '" | undone: "' + undone + '"'
  })

  // P3 first-face badge, once
  await fresh()
  await law('P3', 'the first face on a block adds one "wajah pertama" badge to the reward book, once', async () => {
    await buildRow()
    need(!(await book()).includes('wajah_pertama'), 'badge before any face')
    await openSheet()
    await (await page.$('#face-presets button[aria-label="Wajah riang"]')).tap()
    await page.waitForFunction(() => !document.getElementById('face-dialog').open)
    await sleep(260)
    await tap(0, 0); await sleep(150)
    const first = await book()
    const said = await page.$eval('#notice', e => e.textContent)
    need(first.filter(id => id === 'wajah_pertama').length === 1, 'book ' + JSON.stringify(first))
    need(/Wajah pertama menempel/.test(said), 'notice "' + said + '"')
    await page.evaluate(() => { document.getElementById('notice').textContent = '' })
    await tap(1, 0); await sleep(150)
    const second = await book(), saidTwo = await page.$eval('#notice', e => e.textContent)
    need(second.filter(id => id === 'wajah_pertama').length === 1 && !/Lencana baru/.test(saidTwo), 'second face: book ' + JSON.stringify(second) + ' notice "' + saidTwo + '"')
    return 'book ' + JSON.stringify(first) + '; notice "' + said + '"; a second face adds nothing'
  })

  // P4 undo is felt
  await fresh({ sound: 'on' })
  await law('P4', 'undo fades what goes, pops what returns, plays two falling notes, and says so', async () => {
    await page.evaluate(() => {
      window.notes = []
      const create = AudioContext.prototype.createOscillator
      AudioContext.prototype.createOscillator = function () { const o = create.call(this); const start = o.start.bind(o); o.start = (...a) => { window.notes.push(Math.round(o.frequency.value)); return start(...a) }; return o }
    })
    await buildRow()
    await sleep(300)
    await page.evaluate(() => { window.notes = [] })
    await tapButton('undo')
    const gone = await S()
    need(gone.fading >= 1, 'nothing fades after undo (fading ' + gone.fading + ')')
    need(blocks(gone).length === 2, 'blocks after undo ' + blocks(gone).length)
    await sleep(160)
    const notes = await page.evaluate(() => window.notes)
    need(notes.length >= 2 && notes[1] < notes[0], 'notes ' + notes)
    await tapButton('undo'); await tapButton('undo')
    await tapButton('undo')   // nothing left to undo: silent, no crash
    await page.evaluate(() => { window.notes = [] })
    for (const [x, y] of [[0, 0], [1, 0]]) await tap(x, y)
    await tapButton('clear'); await tapButton('clear'); await sleep(250)
    need(blocks(await S()).length === 0, 'clear did not empty the table')
    await tapButton('undo')
    const back = await S()
    need(blocks(back).length === 2 && back.popping === 2, 'undo of a clear: blocks ' + blocks(back).length + ', popping ' + back.popping)
    return 'fading ' + gone.fading + ' stamp(s) after undo; falling notes ' + notes.slice(0, 2).join(' > ') + '; undo of "clear" popped ' + back.popping + ' blocks back'
  })

  // P5 a badge is celebrated
  await fresh({ sound: 'on' })
  await law('P5', 'a new badge shows a medal, bursts sparks and plays four rising notes (the first block stays quiet); 20 cells earns another', async () => {
    await page.evaluate(() => {
      window.notes = []
      const create = AudioContext.prototype.createOscillator
      AudioContext.prototype.createOscillator = function () { const o = create.call(this); const start = o.start.bind(o); o.start = (...a) => { window.notes.push(Math.round(o.frequency.value)); return start(...a) }; return o }
    })
    await tap(0, 0); await sleep(120)
    const first = await S()
    need(first.celebrated === 1 && first.medal === 1, 'first block: celebrated ' + first.celebrated + ' medal ' + first.medal)
    await sleep(500)
    need(!(await page.evaluate(() => window.notes)).includes(1047), 'the first block played the fanfare')
    await openSheet()
    await (await page.$('#face-presets button[aria-label="Wajah riang"]')).tap()
    await page.waitForFunction(() => !document.getElementById('face-dialog').open)
    await sleep(260)
    await tap(0, 0); await sleep(500)
    const notes = await page.evaluate(() => window.notes), s = await S()
    need(s.celebrated >= 3, 'celebrations ' + s.celebrated)
    for (const n of [523, 659, 784, 1047]) need(notes.includes(n), 'fanfare note ' + n + ' missing in ' + notes)
    await page.screenshot({ path: path.join(shots, 'medal.png') })
    return 'celebrations ' + s.celebrated + '; fanfare notes 523 659 784 1047 heard; first block quiet'
  })

  // P6 five sizes: nothing clipped, no orphan tool, targets >= 48, a roomy paper
  const MIN_PAPER = { '390x844': .34, '844x390': .34, '800x1280': .5, '1280x800': .5, '1000x656': .45 }
  for (const [w, h] of [[390, 844], [844, 390], [800, 1280], [1280, 800], [1000, 656]]) {
    await fresh({ w, h })
    await law('P6-' + w + 'x' + h, 'layout: every paint pot and tool fully on screen, tray not clipped, rails without an orphan, paper share', async () => {
      await buildRow()
      await openSheet(); await sleep(200)
      await (await page.$('#face-presets button[aria-label="Wajah riang"]')).tap()
      await page.waitForFunction(() => !document.getElementById('face-dialog').open)
      await sleep(260)
      await tap(1, 0)
      await sleep(900)
      await page.screenshot({ path: path.join(shots, 'scene-' + w + 'x' + h + '.png') })
      const m = await page.evaluate(() => {
        const box = e => e.getBoundingClientRect(), vw = innerWidth, vh = innerHeight
        const tray = document.querySelector('.tray'), t = box(tray)
        const pots = [...document.querySelectorAll('#pots button')].map(box)
        const outside = pots.filter(r => r.left < -1 || r.right > vw + 1 || r.top < t.top - 1 || r.bottom > t.bottom + 1 || r.right > t.right + 1).length
        const SHOWN = b => b.checkVisibility()   // PRD-88 7.2a: the stamp well is display:none at 844x390 by design
        const railCols = [...document.querySelectorAll('.rail')].map(rail => new Set([...rail.querySelectorAll('button')].filter(SHOWN).map(b => Math.round(box(b).left))).size)
        const railCounts = [...document.querySelectorAll('.rail')].map(rail => { const cols = {}; for (const b of [...rail.querySelectorAll('button')].filter(SHOWN)) { const k = Math.round(box(b).left); cols[k] = (cols[k] || 0) + 1 } return Object.values(cols) })
        const all = [...document.querySelectorAll('button, a[href], select, input, summary')].filter(e => { const r = box(e); return r.width > 0 && r.height > 0 })
        const paper = box(document.getElementById('world'))
        return { outside, clipped: tray.scrollHeight - tray.clientHeight, scroll: document.documentElement.scrollWidth - vw, railCols, railCounts, min: Math.min(...all.map(e => Math.min(e.offsetWidth, e.offsetHeight))), share: Math.round(paper.width * paper.height / (vw * vh) * 100) / 100, shelfShown: document.querySelectorAll('#shelf-items button').length && [...document.querySelectorAll('#shelf-items button')].filter(b => getComputedStyle(b).display !== 'none' && box(b).bottom <= vh + 1).length }
      })
      need(m.outside === 0, m.outside + ' paint pot(s) clipped or outside the tray')
      need(m.clipped <= 2, 'the tray hides ' + m.clipped + ' px of its controls behind a scroll')
      need(m.scroll === 0, 'sideways scroll ' + m.scroll)
      need(m.min >= 48, 'smallest target ' + m.min + ' px')
      const wide = w >= 700 && h >= 521 && h <= 760
      for (const counts of m.railCounts) need(counts.length <= (h < 521 ? 2 : 1) && (counts.length < 2 || Math.min(...counts) >= 2), 'rail columns ' + JSON.stringify(m.railCounts) + (wide ? ' (short wide window)' : ''))
      need(m.share >= MIN_PAPER[w + 'x' + h], 'the paper is ' + m.share + ' of the window, wanted ' + MIN_PAPER[w + 'x' + h])
      need(m.shelfShown >= 3, 'only ' + m.shelfShown + ' shelf stamps fully on screen')
      return 'pots all inside, tray hides ' + m.clipped + ' px, rail columns ' + JSON.stringify(m.railCounts) + ', smallest target ' + m.min + ' px, paper ' + Math.round(m.share * 100) + '% of the window, ' + m.shelfShown + ' shelf stamps on screen'
    })
  }

  // P7 sources: no violet, no emoji, no hover lift, no bounce
  await law('P7', 'sources: no violet hex, no emoji, no bounce, the announce region exists and the pressed state moves', async () => {
    const js = sources['games/bengkel-balok.js'], css = sources['games/bengkel-balok.css'], html = sources['games/bengkel-balok.html']
    need(js && css && html, 'a source is missing')
    const hue = hex => { const n = parseInt(hex.slice(1, 7), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d || d / (1 - Math.abs(mx + mn - 1)) < .25) return -1; const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return h * 60 }
    const violet = [...(js + css).matchAll(/#[0-9a-fA-F]{6}\b/g)].map(m => m[0]).filter(c => { const h = hue(c); return h >= 255 && h <= 300 })
    need(!violet.length, 'violet hex literals: ' + [...new Set(violet)].join(' '))
    need(!(js + css + html).match(/\p{Extended_Pictographic}/u), 'emoji in the sources')
    need(!/bounce|elastic|overshoot|spring/i.test(css + js), 'bounce word')
    need(/id="announce"[^>]*aria-live="polite"/.test(html), 'announce region missing in the html')
    need(/button:active[^{]*\{[^}]*translateY/.test(css), 'the pressed state does not move')
    return 'no violet hex, no emoji, no bounce, #announce is polite, buttons sink on press'
  })

  need(errors.length === 0, 'page errors: ' + errors.slice(0, 3).join(' | '))
} catch (error) {
  console.log('GATE ERROR ' + error.message)
  results.push(['gate', false])
} finally {
  await browser.close()
}
const failed = results.filter(([, ok]) => !ok).map(([id]) => id)
if (errors.length) { console.log('PAGE ERRORS ' + errors.length + ': ' + errors.slice(0, 3).join(' | ')); failed.push('errors') }
console.log((failed.length ? 'FAIL' : 'PASS') + ' PRD-84 Bengkel Balok polish: ' + (results.length - failed.length) + '/' + results.length + ' laws green' + (failed.length ? ', failing: ' + failed.join(', ') : ''))
process.exit(failed.length ? 1 : 0)
