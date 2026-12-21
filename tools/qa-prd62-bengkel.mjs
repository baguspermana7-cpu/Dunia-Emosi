import puppeteer from 'puppeteer'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'

const base = process.env.QA_BASE || 'http://127.0.0.1:8093'
const url = base + '/games/bengkel-balok.html'
const manifest = JSON.parse(await readFile(new URL('../games/assets/bengkel-balok/manifest.json', import.meta.url)))
const shots = process.env.QA_SHOTS
if (shots) await mkdir(shots, { recursive: true })
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
page.on('requestfailed', request => errors.push(request.url()))
page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()) })
const viewport = (width, height) => page.setViewport({ width, height, hasTouch: true })
const state = () => page.evaluate(() => JSON.parse(render_game_to_text()))
const ready = () => page.waitForFunction(() => JSON.parse(render_game_to_text()).active)
const click = id => page.click('#' + id)
const range = (id, value) => page.$eval('#' + id, (input, n) => {
  input.value = n
  input.dispatchEvent(new Event('input', { bubbles: true }))
}, value)
const rect = () => page.$eval('#world', e => e.getBoundingClientRect().toJSON())
const tap = async (x, y) => {
  const r = await rect()
  await page.touchscreen.tap(r.left + x, r.top + y)
}
const move = async (x, y) => {
  const r = await rect()
  await page.mouse.move(r.left + x, r.top + y)
}
const text = id => page.$eval('#' + id, e => e.textContent)
async function pick(label) {
  const handle = await page.evaluateHandle(name =>
    [...document.querySelectorAll('#catalog-items button')].find(e => e.textContent === name), label)
  try {
    const button = handle.asElement()
    assert.ok(button, 'Catalogue button missing: ' + label)
    await button.click()
  } finally {
    await handle.dispose()
  }
}
const check = (law, actual, expected, mutated, evidence) => {
  assert.throws(() => assert.deepEqual(mutated, expected), { code: 'ERR_ASSERTION' })
  console.log('RED L' + law + ' — deliberate incorrect result rejected')
  assert.deepEqual(actual, expected)
  console.log('PASS L' + law + ' — ' + evidence)
}

try {
  await viewport(800, 800)
  // laws 1-8 read the camera right after a button: motion off makes that exact. Section 10 laws switch it on.
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument(() => {
    const start = OscillatorNode.prototype.start
    window.bengkelTones = 0
    OscillatorNode.prototype.start = function (...args) {
      window.bengkelTones++
      return start.apply(this, args)
    }
  })
  await page.goto(url)
  await ready()
  await page.evaluate(() => {
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }, { animal: 'qa-beta' }]))
    localStorage.setItem('dunia-active-slot', '[0,1]')
    localStorage.setItem('dunia-emosi-sound', 'off')
  })
  await page.reload()
  await ready()

  const placements = [], targets = []
  for (const zoom of [12, 20, 40, 20]) {
    await range('zoom', zoom)
    if (targets.length === 15) {
      await click('pan')
      await move(100, 100)
      await page.mouse.down()
      await move(143, 129)
      await page.mouse.up()
      await click('stamp')
    }
    const { camera } = await state()
    for (let i = 0; i < 5; i++) {
      const x = 91 + i * 45, y = 83 + i * 19
      targets.push([Math.floor((x - camera.x) / zoom), Math.floor((y - camera.y) / zoom)])
      await tap(x, y)
      const last = (await state()).stamps.at(-1)
      placements.push([last.x, last.y])
    }
  }
  check(1, placements, targets, placements.map(([x, y]) => [x + 1, y]), '20 touch taps at zoom 12, 20, 40 and after pointer drag')

  const previous = (await state()).stamps
  await move(120, 120)
  const ghost = (await state()).ghost
  await range('hue', 73)   // PRD-88 88a: the slider skips the violet band, so value 73 paints hue 73 + 18 = 91
  await range('brightness', -20)
  await move(120, 120)
  const changed = (await state()).ghost
  await tap(120, 120)
  const painted = (await state()).stamps
  check(2, [ghost.hue !== changed.hue, ghost.brightness !== changed.brightness, painted.slice(0, -1),
    painted.at(-1).hue, painted.at(-1).brightness], [true, true, previous, 91, -20],
  [false, true, previous, 91, -20], 'ghost changed immediately and the 20 existing stamps retained their colours')

  { const key = await page.$eval('#shelf-items button[aria-pressed="true"] + button', b => b.title); await click('shelf-all'); await new Promise(r => setTimeout(r, 120)); const i = await page.$$eval('#pick-items button', (bs, k) => bs.findIndex(b => b.textContent === k), key); await page.click('#pick-items button:nth-child(' + (i + 1) + ')'); await new Promise(r => setTimeout(r, 80)) }   // PRD-88 17.3: the next stamp, picked in the pop-up
  await tap(350, 190)
  const beforeErase = (await state()).stamps
  await click('erase')
  await tap(350, 190)
  const erased = (await state()).stamps
  await click('undo')
  const restored = (await state()).stamps
  await click('clear')
  await click('clear')
  const cleared = (await state()).stamps
  await click('undo')
  const restoredAll = (await state()).stamps
  check(3, [beforeErase.at(-1).cells.length, erased, restored, cleared, restoredAll],
    [8, beforeErase.slice(0, -1), beforeErase, [], beforeErase],
    [8, beforeErase, beforeErase, [], beforeErase], 'eight-cell stamp erased in one tap, undo restored it and the cleared board')

  const readings = [], coordinates = []
  for (const action of [() => click('right'), () => range('zoom', 40), () => click('centre')]) {
    await action()
    await move(179, 141)
    const { camera } = await state()
    readings.push(await text('coords'))
    coordinates.push(Math.floor((179 - camera.x) / camera.zoom) + ', ' + Math.floor((141 - camera.y) / camera.zoom))
  }
  check(4, readings, coordinates, ['0, 0'], 'readout after pan, zoom and recentre ' + readings.join(' / '))

  const names = []
  for (const entry of manifest) {
    await click('catalogue')
    await pick(entry.folder)
    await pick(entry.name)
    names.push([(await state()).active, await text('stamp-name')])
  }
  const expectedNames = manifest.map(entry => [entry.key, entry.name])
  check(5, names, expectedNames, names.slice(1), manifest.length + ' entries selected from catalogue and confirmed in readout')
  await page.reload()
  await ready()
  const afterReload = (await state()).stamps
  await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[1,0]'))
  await page.reload()
  await ready()
  const sibling = (await state()).stamps
  await page.evaluate(() => avatarScopedSet('bengkel-balok-v1', '{"slot":0,"slots":["{",null,null]}'))
  await page.reload()
  await ready()
  const damaged = (await state()).stamps
  check(6, [afterReload, sibling, damaged], [beforeErase, [], []], [[], sibling, damaged],
    beforeErase.length + ' stamps survive reload, second child and corrupt data open empty')

  await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[0,1]'))
  await page.reload()
  await ready()
  const sizes = [[390, 844], [844, 390], [800, 1280], [1280, 800]]
  const health = []
  for (const [w, h] of sizes) {
    await viewport(w, h)
    await page.waitForFunction(width => innerWidth === width, {}, w)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    health.push(await page.evaluate(() => {
      const controls = [...document.querySelectorAll('button, a[href], select, input')]
        .map(e => e.getBoundingClientRect()).filter(r => r.width && r.height)
      return [
        document.documentElement.scrollWidth - innerWidth,
        Math.floor(Math.min(...controls.map(r => Math.min(r.width, r.height)))),
        (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).length
      ]
    }))
    if (shots) await page.screenshot({ path: shots + '/' + w + 'x' + h + '.png' })
  }
  check(7, [health, errors], [sizes.map(() => [0, 48, 0]), []], [[[1, 47, 1]], ['error']],
    '390x844, 844x390, 800x1280, 1280x800 each have 0 horizontal scroll, 48 px minimum controls, 0 emoji, 0 errors')

  await click('catalogue')
  if (shots) await page.screenshot({ path: shots + '/katalog.png' })
  await click('catalog-close')
  const beforeSound = await page.evaluate(() => bengkelTones)
  await tap(140, 100)
  const silent = await page.evaluate(() => bengkelTones)
  await click('sound')
  await tap(180, 100)
  const audible = await page.evaluate(() => [bengkelTones, localStorage.getItem('dunia-emosi-sound'),
    document.documentElement.lang, document.title])
  check(8, [beforeSound, silent, ...audible], [0, 0, 1, 'on', 'id', 'Bengkel Balok'],
    [0, 1, 1, 'on', 'en', 'Bengkel Balok'], 'Indonesian UI and shared mute produce 0 muted tones and 1 enabled tone')

  // PRD-62 section 10 (owner 2026-12-05: smooth, pleasant to play, faces). All are measured, then judged together.
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const F = []
  const f = (id, ok, evidence) => { F.push([id, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' — ' + evidence) }
  const fresh = async (w, h, reduce) => {
    await viewport(w, h)
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
    await page.reload(); await ready(); await sleep(150)
    if ((await state()).stamps.length) { await click('clear'); await click('clear'); await sleep(2600) }
    if ((await state()).active !== 'unit') { await click('shelf-all'); await sleep(120); await page.click('#pick-items button[data-key="unit"]'); await sleep(80) }   // PRD-88 17.3: the picker replaced the arrows
  }
  const centre = async (cx, cy) => { const r = await rect(), { camera } = await state(); return [r.left + camera.x + (cx + .5) * camera.zoom, r.top + camera.y + (cy + .5) * camera.zoom] }
  const drag = async (from, to, steps = 12) => {
    await page.touchscreen.touchStart(from[0], from[1])
    for (let i = 1; i <= steps; i++) { await page.touchscreen.touchMove(from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps); await sleep(12) }
    await page.touchscreen.touchEnd()
  }
  const fits = []
  for (const [w, h] of [[390, 844], [844, 390], [1000, 657]]) {
    await fresh(w, h, true)
    const r = await rect(), small = await page.evaluate(() => [...document.querySelectorAll('button, summary, input, select')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.width < 48 || b.height < 48) }).length)
    fits.push({ w, h, zoom: (await state()).camera.zoom, paper: Math.round(r.height), small })
  }
  f('F1', fits.every(s => s.zoom >= 26), 'first grid square: ' + fits.map(s => s.w + 'x' + s.h + ' ' + s.zoom + ' px').join(', '))
  f('F7', fits[2].paper >= 420 && fits.every(s => s.small === 0), 'paper at 1000x657 is ' + fits[2].paper + ' px tall; targets under 48 px: ' + fits.map(s => s.small).join(', '))

  // still at 1000x657, motion reduced
  const a = await centre(-6, -2)
  await page.touchscreen.touchStart(a[0], a[1]); await page.touchscreen.touchMove(a[0] + 6, a[1] + 7); await page.touchscreen.touchEnd()
  const slip = (await state()).stamps.length
  f('F2', slip === 1, 'a touch that slides 9 px placed ' + slip + ' block')
  await drag(await centre(-4, 1), await centre(0, 1))
  const row = (await state()).stamps.length
  await click('undo'); const rowUndone = (await state()).stamps.length
  f('F3', row === 6 && rowUndone === 1, 'a drag over 5 squares placed ' + (row - slip) + ' blocks; one undo left ' + rowUndone + ' of ' + row)
  await drag(await centre(-4, 1), await centre(0, 1))
  await click('erase'); await drag(await centre(-4, 1), await centre(0, 1))
  const wiped = (await state()).stamps.length
  await click('undo'); const wipeUndone = (await state()).stamps.length
  f('F4', wiped === 1 && wipeUndone === 6, 'an eraser drag over 5 blocks left ' + wiped + '; one undo brought back ' + wipeUndone)
  await click('stamp')
  const still = []
  { const p = await centre(3, -2); await page.touchscreen.tap(p[0], p[1]); still.push((await state()).popping ?? 'none') }

  // motion on
  await fresh(1000, 657, false)
  // how far inside its square the block's left side is drawn, in CSS px, at mid height (0 = it fills the square)
  const edge = (cx, cy) => page.evaluate((cx, cy) => {
    const s = JSON.parse(render_game_to_text()), c = document.getElementById('world'), k = c.width / c.getBoundingClientRect().width, g = c.getContext('2d')
    const y = Math.round((s.camera.y + (cy + .5) * s.camera.zoom) * k)
    let inset = -1
    for (let o = 0; o < s.camera.zoom / 2 && inset < 0; o++) {
      const d = g.getImageData(Math.round((s.camera.x + cx * s.camera.zoom + o) * k), y, 1, 1).data
      if (Math.abs(d[0] - 251) + Math.abs(d[1] - 241) + Math.abs(d[2] - 220) > 100) inset = o   // not paper, not a grid line
    }
    return { popping: s.popping, inset }
  }, cx, cy)
  let pop = null
  // the grow lasts POP_MS (160 ms): on a slow CI runner the tap and the read took longer than that, so no block was ever
  // caught growing (2026-12-13, red on two CI runs, green locally). Slow the page clock 50x for this law only and poll.
  await page.evaluate(() => { const real = performance.now.bind(performance), t0 = real(); globalThis.__realNow = real; performance.now = () => t0 + (real() - t0) * 0.02 })
  for (let k = 0; k < 7 && !pop; k++) {   // a late first frame shows the block almost grown: try the next square
    const p = await centre(-6 + k * 2, -3)
    await page.touchscreen.tap(p[0], p[1])
    let early = await edge(-6 + k * 2, -3)
    for (let t = 0; t < 40 && !(early.popping === 1 && early.inset >= 1); t++) { await sleep(50); early = await edge(-6 + k * 2, -3) }   // 2 s real = 40 ms on the page clock
    let late = await edge(-6 + k * 2, -3)
    for (let t = 0; t < 120 && late.popping; t++) { await sleep(100); late = await edge(-6 + k * 2, -3) }   // the grow ends at 8 s real
    await sleep(300); late = await edge(-6 + k * 2, -3)
    if (early.popping === 1 && early.inset >= 1) pop = { early: early.inset, late: late.inset, done: late.popping }
  }
  await page.evaluate(() => { performance.now = globalThis.__realNow })
  f('F5', pop && pop.late === 0 && pop.done === 0 && still[0] === 0,
    pop ? 'while the block grows its left side is drawn ' + pop.early + ' px inside the square; after the grow ' + pop.late + ' px; with motion reduced a new block is growing: ' + still[0] : 'no block was caught growing; with motion reduced: ' + still[0])
  let glide = null
  for (let k = 0; k < 4 && !glide; k++) {
    const z0 = (await state()).camera.zoom
    await click(k % 2 ? 'zoom-out' : 'zoom-in')
    const mid = await state()
    await sleep(320)
    const end = await state(), lo = Math.min(z0, end.camera.zoom), hi = Math.max(z0, end.camera.zoom)
    if (mid.gliding && mid.camera.zoom > lo - .001 && mid.camera.zoom < hi) glide = { z0, mid: mid.camera.zoom, end: end.camera.zoom, rest: end.gliding }
  }
  f('F6', glide && glide.rest === false && glide.end !== glide.z0, glide ? 'zoom button: ' + glide.z0 + ' then ' + glide.mid.toFixed(1) + ' in flight, ' + glide.end + ' at rest' : 'the zoom jumped: no reading in flight')

  await click('catalogue'); await pick('Wajah'); await sleep(150)
  const faces = await page.evaluate(() => {
    const cs = [...document.querySelectorAll('#catalog-items button canvas')], data = cs.slice(0, 12).map(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data)
    let least = 1
    for (let i = 0; i < data.length; i++) for (let j = i + 1; j < data.length; j++) {
      let n = 0
      for (let k = 0; k < data[i].length; k += 4) if (Math.abs(data[i][k] - data[j][k]) + Math.abs(data[i][k + 1] - data[j][k + 1]) + Math.abs(data[i][k + 2] - data[j][k + 2]) > 60) n++
      least = Math.min(least, n / (data[i].length / 4))
    }
    return { n: document.querySelectorAll('#catalog-items button').length, least }
  }).catch(e => ({ n: 0, least: 0, e: String(e) }))
  f('F8', faces.n === 24 && faces.least > .02, 'folder "Wajah" holds ' + faces.n + ' stamps; the two most alike small faces differ in ' + (faces.least * 100).toFixed(1) + ' % of pixels')
  await pick('Raut kaget')
  { const p = await centre(4, 2); await page.touchscreen.tap(p[0], p[1]) }
  // the pixel in the middle of the left eye: the pupil while the eye is open, the block's colour while it is shut
  const eye = () => page.evaluate(() => {
    const s = JSON.parse(render_game_to_text()), c = document.getElementById('world'), k = c.width / c.getBoundingClientRect().width
    const d = c.getContext('2d').getImageData(Math.round((s.camera.x + (4 + .31) * s.camera.zoom) * k), Math.round((s.camera.y + (2 + .4) * s.camera.zoom) * k), 1, 1).data
    return d[0] + ',' + d[1] + ',' + d[2]
  })
  const watch = async ms => { const seen = new Set(), end = Date.now() + ms; while (Date.now() < end) { seen.add(await eye()); await sleep(25) } return [...seen] }
  const lively = await watch(5200)
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await sleep(300)
  const quiet = await watch(5200)
  f('F9', lively.length >= 2 && quiet.length === 1, 'the middle of a placed face\'s eye over 5.2 s: ' + lively.length + ' colours (' + lively.slice(0, 3).join(' / ') + ') = it blinks; with motion reduced ' + quiet.length + ' colour')
  await page.reload(); await ready()
  const kept = (await state()).stamps.filter(s => s.key === 'face-3' && s.vector === 'face-3').length
  f('F10', kept === 1, 'after a reload the saved work still holds ' + kept + ' stamp with the old key face-3')


  // PRD-62 section 11 (owner 2026-12-05): living characters and colour patterns
  await fresh(1000, 657, true)
  const region = (x0, y0, x1, y1) => page.evaluate((x0, y0, x1, y1) => {
    const s = JSON.parse(render_game_to_text()), c = document.getElementById('world'), k = c.width / c.getBoundingClientRect().width, z = s.camera.zoom
    const d = c.getContext('2d').getImageData(Math.round((s.camera.x + x0 * z) * k), Math.round((s.camera.y + y0 * z) * k), Math.round((x1 - x0) * z * k), Math.round((y1 - y0) * z * k)).data
    let h = 0, ink = 0
    for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] * 7 + d[i + 1] * 3 + d[i + 2]) | 0; if (Math.abs(d[i] - 251) + Math.abs(d[i + 1] - 241) + Math.abs(d[i + 2] - 220) > 100) ink++ }
    return { h, ink }
  }, x0, y0, x1, y1)
  const tapCell = async (cx, cy) => { const p = await centre(cx, cy); await page.touchscreen.tap(p[0], p[1]) }
  const face = async name => { await click('catalogue'); await pick('Wajah'); await sleep(120); await pick(name); await sleep(120) }
  for (let y = 0; y <= 2; y++) await tapCell(0, y)
  const lone = { alive: (await state()).alive, arm: (await region(-0.45, 0.6, -0.08, 1.6)).ink }
  await face('Raut riang'); await tapCell(0, 0); await sleep(150)
  const body = { alive: (await state()).alive, arm: (await region(-0.45, 0.6, -0.08, 1.6)).ink }
  f('H-a', lone.alive === 0 && body.alive === 1, 'a three-block tower is ' + lone.alive + ' character; with a face on it ' + body.alive)
  f('H-b', lone.arm === 0 && body.arm > 20, 'beside the tower, outside its squares: ' + lone.arm + ' drawn pixels before the face, ' + body.arm + ' after (an arm)')
  { // H-f (section 12): vivid body colour, hands in the body's colour
    const hsl = await page.evaluate(() => {
      const s = JSON.parse(render_game_to_text()), c = document.getElementById('world'), k = c.width / c.getBoundingClientRect().width, z = s.camera.zoom, g = c.getContext('2d')
      const toHsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const sat = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, sat, l] }
      const at = (cx, cy) => g.getImageData(Math.round((s.camera.x + cx * z) * k), Math.round((s.camera.y + cy * z) * k), 1, 1).data
      const body = toHsl(...at(.5, 1.55))
      const d = g.getImageData(Math.round((s.camera.x - .45 * z) * k), Math.round((s.camera.y + .6 * z) * k), Math.round(.37 * z * k), Math.round(z * k)).data
      let n = 0, sx = 0, sy = 0
      for (let i = 0; i < d.length; i += 4) { const [h, sat, l] = toHsl(d[i], d[i + 1], d[i + 2]); if (sat > .6 && l > .3 && l < .8) { n++; sx += Math.cos(h * Math.PI / 180); sy += Math.sin(h * Math.PI / 180) } }
      return { body, hand: n ? (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360 : null, n }
    })
    const gap = hsl.hand === null ? 999 : Math.min(Math.abs(hsl.hand - hsl.body[0]), 360 - Math.abs(hsl.hand - hsl.body[0]))
    f('H-f', hsl.body[1] >= .85 && gap < 12, 'body colour saturation ' + Math.round(hsl.body[1] * 100) + ' % (need 85); hand hue ' + (hsl.hand === null ? 'none' : Math.round(hsl.hand)) + ' vs body hue ' + Math.round(hsl.body[0]) + ' over ' + hsl.n + ' hand pixels') }
  { const r = await rect(), s = await state()
    await page.mouse.move(r.left + 10, r.top + s.camera.y + .4 * s.camera.zoom); await sleep(120)
    const lookL = (await region(0, 0, 1, 1)).h
    await page.mouse.move(r.left + r.width - 10, r.top + s.camera.y + .4 * s.camera.zoom); await sleep(120)
    const lookR = (await region(0, 0, 1, 1)).h
    f('H-d', lookL !== lookR, 'the face with the cursor far left and far right: pictures ' + (lookL !== lookR ? 'differ (the eyes follow)' : 'ARE THE SAME')) }
  const frames = async () => { const seen = new Set(); for (let k = 0; k < 8; k++) { seen.add((await region(-0.6, -0.2, 1.6, 3.5)).h); await sleep(90) } return seen.size }
  const stillFrames = await frames()
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await sleep(300)
  // CI 2026-12-07 saw 1 picture: on a slow runner the loop restarted by the media change can still be idle at 300 ms.
  // Sample again (up to 3 windows) before failing; the law itself is unchanged (>= 3 different pictures in one window).
  let liveFrames = await frames()
  // CI 2026-12-10 (v65.82) still saw 1 picture after 3 windows, and a local run gave 2 then 8: allow 6 windows, 800 ms apart.
  for (let t = 0; t < 5 && liveFrames < 3; t++) { await sleep(800); liveFrames = await frames() }
  // PRD-104/105 (v66.29): reduced motion is gentle, not frozen: the character still sways (a frame every 200 ms); before, 1 picture
  f('H-c', stillFrames >= 2 && liveFrames >= 3, 'the character over 0.7 s: ' + liveFrames + ' different pictures with motion on, ' + stillFrames + ' with motion reduced (gentle, >= 2)')
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await sleep(200)
  if ((await state()).active !== 'unit') { await click('shelf-all'); await sleep(120); await page.click('#pick-items button[data-key="unit"]'); await sleep(80) }   // PRD-88 17.3: the picker replaced the arrows
  const looks = []
  for (let i = 0; i < 5; i++) {
    await tapCell(2 + i, 2); await sleep(60)
    looks.push({ name: (await state()).pattern, stored: (await state()).stamps.at(-1).pattern, h: (await region(2 + i + .1, 2.1, 2 + i + .9, 2.9)).h })
    await click('corak'); await sleep(120); await page.click('#corak-items button:nth-child(' + ((i + 1) % 5 + 1) + ')'); await sleep(80)   // PRD-88 17.3: Corak opens a picker
  }
  await page.reload(); await ready()
  const keptPat = (await state()).stamps.filter(s => s.vector === 'block').map(s => s.pattern).slice(-5)
  f('H-e', new Set(looks.map(l => l.h)).size === 5 && JSON.stringify(looks.map(l => l.stored)) === JSON.stringify([undefined, 1, 2, 3, 4]) && JSON.stringify(keptPat) === JSON.stringify([null, 1, 2, 3, 4].map(v => v === null ? undefined : v)),
    'five blocks of one colour (' + looks.map(l => l.name).join(', ') + '): ' + new Set(looks.map(l => l.h)).size + ' different pictures; stored patterns ' + JSON.stringify(looks.map(l => l.stored ?? 0)) + ', after a reload ' + JSON.stringify(keptPat.map(v => v ?? 0)))

  assert.deepEqual(errors, [])
  assert.deepEqual(F.filter(x => !x[1]).map(x => x[0]), [])
  console.log('PASS PRD-62 Bengkel Balok — 8/8 browser laws, 10/10 play and face laws, 6/6 living laws')
} finally {
  await browser.close()
}
