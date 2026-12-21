// PRD-82 gate: Bengkel Balok faces, alive faces, moving blocks, landing effects. Real touches and a real mouse,
// not evaluate(). Every law is run even when an earlier one fails, so the failure count is a real count.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 600 /tmp/claude-1000/kereta-browser.lock timeout 600 \
//     env QA_BASE=http://127.0.0.1:<port> node tools/qa-prd82-bengkel-wajah.mjs
import { readFile, mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-prd82')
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

async function fresh({ w = 1000, h = 657, reduce = false, query = '', sound = 'off' } = {}) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await page.goto(url(query))
  await page.evaluate(on => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }, { animal: 'qa-beta' }]))
    localStorage.setItem('dunia-active-slot', '[0,1]')
    localStorage.setItem('dunia-emosi-sound', on)
  }, sound)
  await page.goto(url(query))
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
async function pickPreset(label) {
  await tapButton('wajah')
  await page.waitForFunction(() => document.getElementById('face-dialog').open)
  await (await page.$('#face-presets button[aria-label="Wajah ' + label + '"]')).tap()
  await page.waitForFunction(() => !document.getElementById('face-dialog').open)
  await sleep(260)
}
async function mouseDrag(from, to, hold = false, steps = 14) {
  await page.mouse.move(from[0], from[1])
  await page.mouse.down()
  for (let i = 1; i <= steps; i++) { await page.mouse.move(from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps); await sleep(10) }
  if (!hold) await page.mouse.up()
}
const blocks = state => state.stamps.filter(stamp => stamp.vector === 'block')
let retries = 0
// tap a column of cells; a tap that did not place a block is repeated and counted (reported at the end)
async function build(cells) {
  for (const [x, y] of cells) {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (blocks(await S()).some(b => b.x === x && b.y === y)) break
      if (attempt) retries++
      await tap(x, y)
      await sleep(40)
    }
  }
}

const sources = {}
for (const name of ['games/bengkel-balok.html', 'games/bengkel-balok.js', 'games/bengkel-balok.css', 'games/data/bengkel-balok-core.js', 'docs/prd/PRD-82-bengkel-wajah-dan-rasa.md']) {
  sources[name] = await readFile(new URL('../' + name, import.meta.url), 'utf8').catch(() => '')
}

try {
  // K1 the button, the sheet and the parts it offers
  await fresh()
  await law('K1', 'Wajah button (>= 48 px), 72 ready faces, 18 eyes / 17 mouths / 7 brows / 29 toppers / 10 cheeks, counting none (PRD-88 17.2, 18.7, 18.8)', async () => {
    const box = await page.$eval('#wajah', element => { const r = element.getBoundingClientRect(); return [r.width, r.height, element.textContent.trim()] })
    need(box[0] >= 48 && box[1] >= 48, 'Wajah button is ' + box[0] + 'x' + box[1])
    await tapButton('wajah')
    await page.waitForFunction(() => document.getElementById('face-dialog').open)
    await sleep(250)
    await page.screenshot({ path: path.join(shots, 'sheet-presets-1000x657.png') })
    // owner 2026-12-19: the ready faces come 25 numbers at a time (1-25, 26-50, 51-75, 76-100); version A holds 72
    let presets = 0
    for (const range of await page.$$('#face-range button')) {
      if (await range.evaluate(b => b.disabled)) continue
      await range.tap(); await sleep(120)
      presets += await page.$$eval('#face-presets button', buttons => buttons.length)
    }
    await (await page.$('#face-range button')).tap(); await sleep(120)
    need(presets === 72, presets + ' ready faces, want 72')
    await (await page.$('#face-tab-mix')).tap()
    await sleep(200)
    const parts = await page.evaluate(() => Object.fromEntries(['eyes', 'mouths', 'brows', 'toppers', 'cheeks'].map(k => [k, document.querySelectorAll('#mix-' + k + ' button').length])))
    need(parts.eyes === 18 && parts.mouths === 17 && parts.brows === 7 && parts.toppers === 29 && parts.cheeks === 10, 'parts ' + JSON.stringify(parts) + ' (brows, toppers and cheeks include "none")')
    await page.screenshot({ path: path.join(shots, 'sheet-mix-1000x657.png') })
    return presets + ' ready faces; parts ' + JSON.stringify(parts)
  })

  // K2 every part looks different from its siblings
  await law('K2', 'each eye / mouth / brow / topper draws differently from the others of its kind', async () => {
    const least = await page.evaluate(() => {
      const out = {}
      for (const group of ['eyes', 'mouths', 'brows', 'toppers']) {
        const data = [...document.querySelectorAll('#mix-' + group + ' button canvas')].map(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data)
        let min = 1
        for (let i = 0; i < data.length; i++) for (let j = i + 1; j < data.length; j++) {
          let n = 0
          for (let k = 0; k < data[i].length; k += 4) if (Math.abs(data[i][k] - data[j][k]) + Math.abs(data[i][k + 1] - data[j][k + 1]) + Math.abs(data[i][k + 2] - data[j][k + 2]) > 60) n++
          min = Math.min(min, n / (data[i].length / 4))
        }
        out[group] = Math.round(min * 10000) / 100
      }
      return out
    })
    need(Object.values(least).every(v => v > .3), 'closest pair differs in ' + JSON.stringify(least) + ' % of pixels (need > 0.3)')
    return 'closest pair per group differs in ' + JSON.stringify(least) + ' % of pixels'
  })
  await page.$('#face-close').then(button => button && button.tap())

  // K3 sticking a face with real taps; only onto a block
  await fresh()
  await law('K3', 'tap a ready face, tap a block: it sticks; tapping empty paper places nothing', async () => {
    for (const [x, y] of [[0, 0], [4, 0]]) await tap(x, y)
    await pickPreset('ceria')
    await tap(7, 3)
    let s = await S()
    need(s.faces.length === 0, 'a face landed on empty paper')
    await tap(0, 0)
    s = await S()
    need(s.faces.length === 1, 'faces after tapping a block: ' + s.faces.length)
    const f = s.faces[0]
    need(f.parts.eye === 'star' && f.parts.mouth === 'grin' && f.parts.topper === 'propeller' && f.x === 0 && f.y === 0, 'wrong face ' + JSON.stringify(f))
    await tap(4, 0)
    s = await S()
    need(s.faces.length === 2 && s.faces[1].x === 4, 'second face missing')
    await page.screenshot({ path: path.join(shots, 'faces-placed-1000x657.png') })
    return 'empty paper: 0 faces; block (0,0): face ' + JSON.stringify(f.parts) + '; second block: 2 faces'
  })

  // K4 + and - buttons, limits 40 % and 200 %
  await fresh()
  await law('K4', 'size buttons (>= 48 px) step 20 % up to 200 % then 100 %, clamp at 40 % and 1000 %, the handle shows the percentage', async () => {
    await tap(0, 0)
    await pickPreset('riang')
    await tap(0, 0)
    need(!(await page.$eval('#face-handle', e => e.hidden)), 'handle hidden after placing a face')
    const sizes = await page.$$eval('#face-handle button:not([data-nudge])', buttons => buttons.map(b => { const r = b.getBoundingClientRect(); return Math.floor(Math.min(r.width, r.height)) }))
    need(sizes.length === 4 && Math.min(...sizes) >= 48, 'handle buttons ' + sizes)   // smaller, bigger, remove + flip (PRD-85)
    const arrows = await page.$$eval('#face-handle [data-nudge]', buttons => buttons.map(b => { const r = b.getBoundingClientRect(); return Math.floor(Math.min(r.width, r.height)) }))
    need(arrows.length === 4 && Math.min(...arrows) >= 48, 'arrow buttons ' + arrows)   // v66.26: left, up, down, right
    const up = [], down = []
    for (let i = 0; i < 15; i++) { await tapButton('face-bigger'); up.push((await S()).faces[0].scale) }
    need(await page.$eval('#face-bigger', e => e.disabled), 'bigger is not disabled at the limit')
    const top = await page.$eval('#face-size', e => e.textContent)
    need(top === '1000%', 'label at the top ' + top)
    for (let i = 0; i < 18; i++) { await tapButton('face-smaller'); down.push((await S()).faces[0].scale) }
    need(await page.$eval('#face-smaller', e => e.disabled), 'smaller is not disabled at the limit')
    const label = await page.$eval('#face-size', e => e.textContent)
    need(Math.max(...up) === 10 && up.indexOf(10) === 12 && up[4] === 2 && up[5] === 3 && Math.min(...down) === .4 && up[0] === 1.2 && label === '40%', 'up ' + up + ' down ' + down + ' label ' + label)
    return 'bigger: ' + up.join(', ') + ' (top ' + top + '); smaller: ' + down.join(', ') + '; label ' + label
  })

  // K5 pinch with two real touches
  await fresh()
  await law('K5', 'two-finger pinch on the selected face resizes it 1:1, and is one undo step', async () => {
    await tap(0, 0)
    await pickPreset('riang')
    await tap(0, 0)
    const [cx, cy] = await centre(0, 0)
    const cdp = await page.createCDPSession()
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
    await touch('touchStart', [[cx - 20, cy], [cx + 20, cy]])
    for (let i = 1; i <= 10; i++) { await touch('touchMove', [[cx - 20 - i, cy], [cx + 20 + i, cy]]); await sleep(16) }
    const during = (await S()).faces[0].scale
    await touch('touchEnd', [])
    await sleep(150)
    const after = (await S()).faces[0].scale
    need(Math.abs(after - 1.5) < .06, 'spread 40 to 60 px gave scale ' + after + ' (want 1.5)')
    await tapButton('undo')
    const undone = (await S()).faces[0].scale
    need(undone === 1, 'one undo left scale ' + undone)
    return 'spread 40 to 60 px: scale ' + during + ' in flight, ' + after + ' released; one undo: ' + undone
  })

  // K6 select + remove + undo
  await fresh()
  await law('K6', 'tap a placed face selects it; Hapus removes it; Urungkan brings it back', async () => {
    await tap(0, 0)
    await tap(3, 0)
    await pickPreset('manis')
    await tap(0, 0)
    await tap(3, 0)
    need((await S()).selected >= 0, 'nothing selected')
    await tap(0, 0)
    const s = await S()
    need(s.stamps[s.selected].x === 0, 'tapping the first face did not select it')
    await tapButton('face-remove')
    const gone = await S()
    need(gone.faces.length === 1 && gone.faces[0].x === 3 && gone.selected === -1, 'remove left ' + gone.faces.length)
    await tapButton('undo')
    need((await S()).faces.length === 2, 'undo did not bring the face back')
    return '2 faces; selected the first; Hapus left 1; Urungkan: 2'
  })

  // K7 + K8 a face rides its block; the drag follows the finger 1:1
  await fresh()
  await law('K7', 'Pindah drags a block with its face on it: both end 3 cells over; the face is surprised while carried', async () => {
    await tap(0, 0)
    await pickPreset('riang')
    await tap(0, 0)
    await tapButton('pindah')
    const from = await centre(0, 0), to = await centre(3, 0)
    await mouseDrag(from, to, true)
    const mid = (await S()).faces[0]
    need(mid.mood === 'surprised' && mid.mouth === 'o' && mid.brow === 1, 'carried face mood ' + mid.mood + ' mouth ' + mid.mouth)
    await page.mouse.up()
    await sleep(60)
    const s = await S()
    need(blocks(s)[0].x === 3 && s.faces[0].x === 3 && s.faces[0].y === 0, 'block x ' + blocks(s)[0].x + ' face x ' + s.faces[0].x)
    need(s.faces[0].mood === 'happy', 'after landing the face is ' + s.faces[0].mood)
    await tapButton('undo')
    const u = await S()
    need(blocks(u)[0].x === 0 && u.faces[0].x === 0, 'one undo did not bring both back')
    return 'carried: ' + mid.mood + ' / mouth ' + mid.mouth + ' / brows ' + mid.brow + '; landed block x=3 face x=3, mood happy; one undo: both at x=0'
  })
  await fresh()
  await law('K8', 'while a finger holds a block it is drawn exactly where the finger moved (10 px = 10 px)', async () => {
    await tap(2, 2)
    await tapButton('pindah')
    const edge = () => page.evaluate(() => {
      const s = JSON.parse(render_game_to_text()), c = document.getElementById('world'), k = c.width / c.getBoundingClientRect().width, g = c.getContext('2d'), z = s.camera.zoom
      const y = Math.round((s.camera.y + 2.5 * z) * k)
      for (let x = Math.round((s.camera.x + 2 * z - 14) * k); x < (s.camera.x + 3.5 * z) * k; x++) if (g.getImageData(x, y, 1, 1).data[2] < 90) return x / k
      return -1
    })
    const rest = await edge(), from = await centre(2, 2)
    await mouseDrag(from, [from[0] + 10, from[1]], true, 5)
    await sleep(60)
    const held = await edge()
    await page.mouse.up()
    need(rest > 0 && held > 0 && Math.abs(held - rest - 10) <= 2.2, 'left edge moved ' + (held - rest).toFixed(1) + ' px for a 10 px drag')
    return 'left edge ' + rest.toFixed(1) + ' to ' + held.toFixed(1) + ' px: moved ' + (held - rest).toFixed(1) + ' for a 10 px drag'
  })

  // K9 saved with the build, per child, corrupt data survives
  await fresh()
  await law('K9', 'faces (parts, size, place) survive a reload, belong to one child, bad data does not break the page', async () => {
    await tap(0, 0)
    await pickPreset('raja')
    await tap(0, 0)
    for (let i = 0; i < 2; i++) await tapButton('face-smaller')
    const before = (await S()).faces[0]
    await page.reload()
    await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
    const after = (await S()).faces[0]
    need(after && JSON.stringify(after.parts) === JSON.stringify(before.parts) && after.scale === .6 && after.x === 0, 'after reload ' + JSON.stringify(after))
    await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[1,0]'))
    await page.reload()
    await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
    need((await S()).faces.length === 0, 'the second child sees the first child\'s face')
    await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[0,1]'))
    await page.reload()
    await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
    await page.evaluate(() => {
      avatarScopedSet('bengkel-balok-v1', JSON.stringify({ slot: 0, slots: [JSON.stringify({ v: 1, stamps: [{ key: 'face-custom', vector: 'face-custom', x: 0, y: 0, hue: 1, brightness: 0, cells: [[0, 0]], parts: { eye: 'laser', mouth: 'smile' }, scale: 12 }] }), null, null] }))
    })
    const errorsBefore = errors.length
    await page.reload()
    await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
    const bad = await S()
    need(bad.stamps.length === 0 && errors.length === errorsBefore, 'bad parts: ' + bad.stamps.length + ' stamps, ' + (errors.length - errorsBefore) + ' new errors')
    return 'reload: parts equal, size 0.6, at (0,0); second child: 0 faces; unknown eye "laser" + size 12: opens empty, 0 errors'
  })

  // K10 alive: blink drawn, per-face phase, schedule, glance, talk, yawn
  await fresh()
  await law('K10', 'blink is drawn (eye pixels drop), faces never lock in step, schedule: 2-6 s blinks, glances, talk, rare yawn', async () => {
    await tap(0, 0)
    await tap(2, 0)
    await pickPreset('riang')
    await tap(0, 0)
    await tap(2, 0)
    await tapButton('stamp')
    const rows = await page.evaluate(ms => new Promise(resolve => {
      const c = document.getElementById('world'), g = c.getContext('2d'), k = c.width / c.getBoundingClientRect().width, out = [], t0 = performance.now()
      const frame = () => {
        const s = JSON.parse(render_game_to_text()), z = s.camera.zoom, f = s.faces[0]
        const d = g.getImageData(Math.round((s.camera.x + (f.x + .1) * z) * k), Math.round((s.camera.y + (f.y + .26) * z) * k), Math.round(.4 * z * k), Math.round(.3 * z * k)).data
        let dark = 0
        for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 180) dark++
        out.push({ t: performance.now() - t0, a: s.faces[0].blink, b: s.faces[1].blink, dark })
        if (out.at(-1).t < ms) requestAnimationFrame(frame); else resolve(out)
      }
      requestAnimationFrame(frame)
    }), 9000)
    const minA = Math.min(...rows.map(r => r.a)), minB = Math.min(...rows.map(r => r.b))
    need(minA < .3 && minB < .3, 'lowest blink scaleY over 9 s: A ' + minA.toFixed(2) + ', B ' + minB.toFixed(2) + ' (want < 0.3)')
    const darkest = Math.max(...rows.map(r => r.dark)), lightest = Math.min(...rows.map(r => r.dark))
    need(lightest < darkest * .62, 'eye pixels open ' + darkest + ' closed ' + lightest + ': the blink is not drawn')
    // a yawn half-shuts the eyes (scaleY >= .5) but is not a blink: the other face only has to be not mid-blink
    const alone = (x, y) => rows.some(r => x(r) < .5 && y(r) >= .5)
    need(alone(r => r.a, r => r.b) && alone(r => r.b, r => r.a), 'the two faces blinked together every time')
    const sim = await page.evaluate(() => {
      const run = (x, y) => {
        const starts = []; let open = 0, talk = 0, yawn = 0, glance = 0, shut = false
        for (let t = 0; t < 300000; t += 5) {
          const b = bengkelBeat({ x, y }, t)
          if (b.blink < .5 && !shut) { starts.push(t); shut = true } else if (b.blink >= .99) shut = false
          if (b.open > .9) yawn++
          else if (b.open > .1) talk++
          if (Math.abs(b.pupil) > .9) glance++
          open = Math.max(open, b.open)
        }
        return { starts, talk, yawn, glance }
      }
      const a = run(0, 0), b = run(2, 0), gaps = a.starts.slice(1).map((t, i) => t - a.starts[i])
      const together = a.starts.filter(t => b.starts.some(u => Math.abs(u - t) < 200)).length
      return { blinks: a.starts.length, minGap: Math.min(...gaps), maxGap: Math.max(...gaps), together: together / a.starts.length, talk: a.talk, yawn: a.yawn, glance: a.glance }
    })
    need(sim.minGap >= 1800 && sim.maxGap <= 6200, 'blink gaps ' + sim.minGap + ' to ' + sim.maxGap + ' ms (want 2000 to 6000)')
    need(sim.together < .4, sim.together + ' of the blinks coincide with the neighbour face')
    need(sim.talk > 0 && sim.yawn > 0 && sim.glance > 0, 'schedule missing: talk ' + sim.talk + ' yawn ' + sim.yawn + ' glance ' + sim.glance)
    return 'live: min scaleY A ' + minA.toFixed(2) + ' B ' + minB.toFixed(2) + ', eye pixels ' + darkest + ' to ' + lightest + '; 300 s simulated: ' + sim.blinks + ' blinks, gaps ' + sim.minGap + ' to ' + sim.maxGap + ' ms, ' + Math.round(sim.together * 100) + ' % together with the neighbour, talk/yawn/glance frames ' + sim.talk + '/' + sim.yawn + '/' + sim.glance
  })

  // K11 moods: snap = happy, sleepy after idle and woken by a tap, reduced motion = no idle loops
  await fresh({ query: '?sleep=1500' })
  await law('K11', 'happy when a block stacks on it, sleepy after idle, awake on a tap', async () => {
    await tap(0, 0)
    await pickPreset('riang')
    await tap(0, 0)
    await tapButton('stamp')
    await sleep(1000)
    await tap(0, 1)
    const happy = (await S()).faces[0]
    need(happy.mood === 'happy' && happy.mouth === 'grin', 'after a block stacked the face is ' + happy.mood)
    await sleep(1000)
    const calm = (await S()).faces[0].mood
    await sleep(1800)
    const sleepy = (await S()).faces[0]
    need(sleepy.mood === 'sleepy' && sleepy.mouth === 'flat', 'after idle the face is ' + sleepy.mood)
    await tap(5, 4)
    const awake = (await S()).faces[0].mood
    need(awake !== 'sleepy', 'a tap did not wake the face')
    return 'stacked: ' + happy.mood + ' (' + happy.mouth + '); 1 s later ' + calm + '; idle 1.8 s: ' + sleepy.mood + '; after a tap: ' + awake
  })
  await fresh({ reduce: true })
  // PRD-105/PRD-104 (owner rule: reduced motion is gentler, not absent): the face still blinks, half as often; no glance,
  // no idle mouth. Before v66.29 this law demanded no blink at all.
  await law('K11b', 'with reduced motion the face blinks (half as often) but does not glance or talk; state swaps stay', async () => {
    await tap(0, 0)
    await pickPreset('riang')
    await tap(0, 0)
    await tapButton('pindah')
    let low = 1, glance = 0, mouth = 0
    for (let i = 0; i < 100; i++) { const f = (await S()).faces[0]; low = Math.min(low, f.blink); glance = Math.max(glance, Math.abs(f.pupil)); mouth = Math.max(mouth, f.open); await sleep(100) }
    need(low < 0.6 && glance === 0 && mouth === 0, `over 10 s: lowest eye opening ${low} (a blink < .6), glance ${glance}, idle mouth ${mouth} (both 0)`)
    const from = await centre(0, 0)
    await mouseDrag(from, [from[0] + 30, from[1]], true, 4)
    const held = (await S()).faces[0]
    await page.mouse.up()
    need(held.mood === 'surprised' && held.mouth === 'o', 'no surprised swap while carried')
    return `over 10 s a blink (lowest ${low}), glance 0, mouth 0; carried: ` + held.mood
  })

  // K12 juice: rising notes, landing effects, stack counter, cheer every ten, sway of tall towers
  await fresh({ sound: 'on' })
  await law('K12', 'rising notes in one stroke, ring + sparks on landing, stack counter, cheer at 10, tall tower sways', async () => {
    await page.evaluate(() => {
      window.notes = []
      const create = AudioContext.prototype.createOscillator
      AudioContext.prototype.createOscillator = function () { const o = create.call(this); const start = o.start.bind(o); o.start = (...a) => { window.notes.push(Math.round(o.frequency.value)); return start(...a) }; return o }
    })
    const a = await centre(-5, 0), b = await centre(4, 0)
    await page.touchscreen.touchStart(a[0], a[1])
    for (let i = 1; i <= 24; i++) { await page.touchscreen.touchMove(a[0] + (b[0] - a[0]) * i / 24, a[1]); await sleep(14) }
    const mid = await S()
    await page.touchscreen.touchEnd()
    const notes = await page.evaluate(() => window.notes)
    need(notes.length >= 5 && notes[1] > notes[0] && notes[2] > notes[1] && notes[3] > notes[2], 'notes ' + notes.slice(0, 6))
    const s = await S()
    need(blocks(s).length === 10 && s.chip === 10, 'ten blocks, counter ' + s.chip)
    const notice = await page.$eval('#notice', e => e.textContent)
    need(/Hore, 10 kotak/.test(notice), 'no cheer at ten: "' + notice + '"')
    need(mid.effects > 0 || s.effects > 0, 'no landing effect')
    // a tower of 7 with a face sways; one of 5 does not
    await build(Array.from({ length: 8 }, (_, i) => [6, i - 4]))
    await pickPreset('ceria')
    await tap(6, 3)
    await tapButton('stamp')
    const sways = []
    for (let i = 0; i < 11; i++) { const t = (await S()).towers.find(x => x.rows >= 7); sways.push(t ? Math.abs(t.sway) : 0); await sleep(300) }
    const peak = Math.max(...sways)
    need(peak > .008, 'a tower of 7+ rows swayed at most ' + peak + '; towers ' + JSON.stringify((await S()).towers) + ' column 6 has ' + blocks(await S()).filter(b => b.x === 6).map(b => b.y))
    const short = (await S()).towers.filter(x => x.rows < 6).every(x => x.sway === 0)
    need(short, 'a short tower swayed')
    return 'notes ' + notes.slice(0, 5).join(' < ') + '; counter ' + s.chip + '; notice "' + notice + '"; tower of 7: sway up to ' + peak.toFixed(4) + ', short towers 0'
  })

  // K13 four screen sizes: no sideways scroll, targets >= 48 px, no emoji, contrast >= 4.5, 0 errors, screenshots
  const health = []
  for (const [w, h] of [[390, 844], [844, 390], [800, 1280], [1280, 800]]) {
    await fresh({ w, h })
    await law('K13-' + w + 'x' + h, 'layout, targets, emoji, contrast', async () => {
      await tap(0, 0)
      await tap(1, 0)
      await pickPreset('bangga')
      await tap(0, 0)
      await page.screenshot({ path: path.join(shots, 'face-selected-' + w + 'x' + h + '.png') })
      const probe = () => page.evaluate(() => {
        const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
        const all = [...document.querySelectorAll('button, a[href], select, input, summary')].filter(visible), controls = all.map(e => ({ width: e.offsetWidth, height: e.offsetHeight }))   // layout size: the press effect squashes the drawn box for a moment
        const smallest = all.reduce((a, e) => Math.min(e.offsetWidth, e.offsetHeight) < Math.min(a.offsetWidth, a.offsetHeight) ? e : a, all[0])
        const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b) }
        const parse = c => (c.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number)
        const back = e => { for (let n = e; n; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c.length < 4 || c[3] > .9) return c } return [255, 255, 255] }
        let worst = 21
        for (const e of document.querySelectorAll('#face-handle button, #face-size, .face-tabs button, .face-grid span, .mix-row > span, #mix-place, #wajah, #pindah')) {
          if (!visible(e) || !e.textContent.trim().replace(/[^\p{L}\p{N}%]/gu, '')) continue
          const a = lum(parse(getComputedStyle(e).color)), b = lum(back(e)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
          worst = Math.min(worst, ratio)
        }
        const labels = [...document.querySelectorAll('[aria-label],[title]')].map(e => (e.getAttribute('aria-label') || '') + (e.getAttribute('title') || '')).join(' ')
        const handle = document.getElementById('face-handle').getBoundingClientRect(), paper = document.getElementById('world').getBoundingClientRect()
        return { who: (smallest.id || smallest.className || smallest.tagName) + ' ' + smallest.offsetWidth + 'x' + smallest.offsetHeight, scroll: document.documentElement.scrollWidth - innerWidth, min: Math.floor(Math.min(...controls.map(r => Math.min(r.width, r.height)))), emoji: ((document.body.innerText + labels).match(/\p{Extended_Pictographic}/gu) || []).length, contrast: Math.round(worst * 100) / 100,
          inside: handle.left >= paper.left - 1 && handle.right <= paper.right + 1 && handle.top >= paper.top - 1 && handle.bottom <= paper.bottom + 1 }
      })
      const closed = await probe()
      await tapButton('wajah')
      await page.waitForFunction(() => document.getElementById('face-dialog').open)
      await sleep(250)
      await page.screenshot({ path: path.join(shots, 'sheet-' + w + 'x' + h + '.png') })
      const open = await probe()
      await (await page.$('#face-tab-mix')).tap()
      await sleep(200)
      await page.screenshot({ path: path.join(shots, 'mix-' + w + 'x' + h + '.png') })
      await (await page.$('#face-close')).tap()
      need(closed.scroll === 0 && open.scroll === 0, 'horizontal scroll ' + closed.scroll + '/' + open.scroll)
      need(closed.min >= 48 && open.min >= 48, 'smallest target ' + closed.min + '/' + open.min + ' px (' + closed.who + ' / ' + open.who + ')')
      need(closed.emoji + open.emoji === 0, 'emoji found')
      need(closed.contrast >= 4.5 && open.contrast >= 4.5, 'contrast ' + closed.contrast + '/' + open.contrast)
      need(closed.inside, 'the size handle sticks out of the paper')
      return 'scroll 0, smallest target ' + Math.min(closed.min, open.min) + ' px, emoji 0, contrast ' + Math.min(closed.contrast, open.contrast) + ':1, handle inside the paper'
    })
  }

  // K15 performance budget: one canvas, few DOM nodes, frames keep coming with a dozen living faces
  await fresh()
  await law('K15', 'budget: <= 520 DOM nodes with the sheet open, >= 15 frames a second with 12 living faces (headless, software drawing)', async () => {
    const cells = Array.from({ length: 12 }, (_, i) => [i % 6 - 3, Math.floor(i / 6) * 2 - 1])
    await build(cells)
    await pickPreset('riang')
    for (const [x, y] of cells) await tap(x, y)
    const fps = await page.evaluate(ms => new Promise(resolve => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else resolve(n / ((performance.now() - t0) / 1000)) }; requestAnimationFrame(f) }), 3000)
    const living = (await S()).faces.length
    await tapButton('wajah')
    await page.waitForFunction(() => document.getElementById('face-dialog').open)
    const nodes = await page.evaluate(() => document.querySelectorAll('*').length)
    await (await page.$('#face-close')).tap()
    need(living === 12, 'only ' + living + ' faces were placed')
    // PRD-88 18.8 added 30 presets and 30 parts, each a button + its canvas (+120 nodes, 474 measured); the sheet
    // still holds only what it shows, so the ceiling moves with it and nothing else
    need(nodes <= 520, nodes + ' DOM nodes with the sheet open')
    need(fps >= 15, fps.toFixed(1) + ' frames a second')
    return '12 living faces: ' + fps.toFixed(0) + ' frames a second (page drawing, headless); ' + nodes + ' DOM nodes with the sheet open'
  })

  // K14 static: no emoji in the sources, no bounce, no hover lift, motion limited to opacity/transform
  await law('K14', 'sources: no emoji, no bounce or elastic, no hover lift, transitions only on opacity/transform', async () => {
    const files = Object.entries(sources)
    need(files.every(([, text]) => text.length > 0), 'a source file is missing')
    const emoji = files.map(([name, text]) => [name, (text.match(/\p{Extended_Pictographic}/gu) || []).length]).filter(([, n]) => n)
    need(!emoji.length, 'emoji in ' + JSON.stringify(emoji))
    const css = sources['games/bengkel-balok.css'], js = sources['games/bengkel-balok.js']
    need(!/bounce|elastic|overshoot|spring/i.test(css + js), 'bounce/elastic word found')
    const curves = [...css.matchAll(/cubic-bezier\(([^)]+)\)/g)].map(m => m[1].split(',').map(Number))
    need(curves.length > 0 && curves.every(c => c[1] >= 0 && c[1] <= 1 && c[3] >= 0 && c[3] <= 1), 'a curve overshoots: ' + JSON.stringify(curves))
    need(!/:hover[^{]*\{[^}]*(transform|translate|scale)/.test(css), 'a hover rule lifts something')
    const transitions = [...css.matchAll(/transition:\s*([^;]+);/g)].map(m => m[1])
    need(transitions.every(t => !/\ball\b|width|height|top|left|margin|padding/.test(t.replace(/\boverlay\b|\bdisplay\b/g, ''))), 'a layout property is animated: ' + transitions.join(' | '))
    need(/prefers-reduced-motion/.test(css) && /reduced\(\)/.test(js), 'reduced-motion handling missing')
    return files.length + ' files: 0 emoji, ' + curves.length + ' curves all inside 0..1, no hover lift, ' + transitions.length + ' transitions on opacity/transform'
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
if (retries) console.log('NOTE ' + retries + ' tower tap(s) had to be repeated')
console.log((failed.length ? 'FAIL' : 'PASS') + ' PRD-82 Bengkel Balok faces: ' + (results.length - failed.length) + '/' + results.length + ' laws green' + (failed.length ? ', failing: ' + failed.join(', ') : ''))
process.exit(failed.length ? 1 : 0)
