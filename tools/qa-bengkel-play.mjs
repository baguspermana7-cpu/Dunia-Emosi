// qa-bengkel-play.mjs: PRD-97 phase 4, a character plays the accessory it holds (behaviours, synced by one clock).
// The animation clock is pinned through BengkelView.clock(ms), so every law reads exact frames.
//   D1 guitar: the neck hand stays (<= 2 px); the strumming hand travels >= .3 of the guitar's height, one stroke per
//      .3 s (+-10 %); the pose at t and t + .6 s is the same (a seamless loop).
//   D2 microphone: its head points at the mouth (<= 10 deg) and sits .35 +- .05 cell from it; the hand still holds it.
//   D3 drum: the two hands move in opposite phase (correlation < -.8); at the bottom of a stroke the stick tip is on
//      the drum head (<= 3 px).
//   D4 reduced motion: the strum is 20-40 % of the normal travel and not 0; frames still run (real clock).
//   D5 rigid: the played picture keeps its own width/height ratio (+-.5 %) in every frame; with the Aksesori tool in
//      hand nothing plays (every accessory where the child put it).
//   E1 cost: three characters with six accessories at 1000x657, a frame takes a median <= 8 ms; 0 page errors.
//   E2 look: frames of guitar, microphone and drum saved at three moments.
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-play')
await mkdir(shots, { recursive: true })
const url = base + '/games/bengkel-balok.html'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push('pageerror ' + error.message))
page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()) })
const results = []
async function law(id, title, run) {
  if (process.env.QA_ONLY && !process.env.QA_ONLY.split(',').includes(id)) return
  try { const evidence = await run(); results.push([id, true]); console.log('PASS ' + id + ' - ' + title + ': ' + evidence) } catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0]) }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const frame = ms => page.evaluate(ms => { BengkelView.clock(ms); return { hands: BengkelView.hands(), plays: BengkelView.performs() } }, ms)

const block = (x, y) => ({ key: 'unit', vector: 'block', x, y, hue: 3, brightness: 0, cells: [[0, 0]] })
const face = (x, y) => ({ key: 'face-3', vector: 'face-3', x, y, hue: 3, brightness: 0, cells: [[0, 0]] })
const acc = (id, x, y, ox, oy, extra = {}) => ({ key: 'acc', vector: 'acc', acc: id, x, y, hue: 0, brightness: 0, cells: [[0, 0]], ox, oy, s: 1, rot: 0, flip: false, z: 0, color: '#c2410c', ...extra })
const body = x0 => [block(x0, 0), block(x0 + 1, 0), block(x0, 1), block(x0 + 1, 1), block(x0, 2), block(x0 + 1, 2), face(x0, 0)]

async function seed(stamps, { w = 1000, h = 657, reduce = false, sound = 'off' } = {}) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await page.goto(url)
  await page.evaluate(sound => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }]))
    localStorage.setItem('dunia-active-slot', '[0]')
    localStorage.setItem('dunia-emosi-sound', sound)
  }, sound)
  await page.goto(url)
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await page.evaluate(stamps => avatarScopedSet('bengkel-balok-v1', JSON.stringify({ slot: 0, slots: [JSON.stringify({ v: 1, stamps }), null, null] })), stamps)
  await page.reload()
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(300)
  need(await page.evaluate(() => typeof BengkelView?.clock === 'function' && typeof BengkelView?.performs === 'function'), 'BengkelView.clock / performs missing')
}
const GUITAR = [...body(0), acc('guitar-star', 0, 1, .5, .4, { s: 1.3 })]
async function strum(reduce) {   // the two guitar hands over 1.2 s, 10 ms apart
  await seed(GUITAR, { reduce })
  const lead = [], play = [], ratios = []
  let h = 0
  for (let ms = 0; ms <= 1200; ms += 10) {
    const f = await frame(ms), hands = f.hands[0].filter(x => x.target)
    need(hands.length === 2, 'at ' + ms + ' ms ' + hands.length + ' hands on the guitar')
    lead.push(hands.find(x => x.grip === 0).hand); play.push(hands.find(x => x.grip === 1).hand)
    const p = f.plays[0][0]; h = p.h; ratios.push(p.w / p.h)
  }
  return { lead, play, h, ratios }
}
const travel = pts => { const dir = [.68, .73], pr = pts.map(p => p[0] * dir[0] + p[1] * dir[1]); return { span: Math.max(...pr) - Math.min(...pr), pr } }

// ---- D1 guitar ----------------------------------------------------------------------------------------------------
let normalSpan = 0
await law('D1', 'guitar: neck hand still (<= 2 px), strum travel >= .3 of the guitar height, one stroke per .3 s +-10 %, pose(t) = pose(t + .6 s)', async () => {
  const { lead, play, h, ratios } = await strum(false)
  const still = Math.max(...lead.map(p => dist(p, lead[0])))
  need(still <= 2, 'the neck hand moved ' + still.toFixed(2) + ' px')
  const { span, pr } = travel(play)
  normalSpan = span
  need(span >= .3 * h, 'strum travel ' + span.toFixed(1) + ' px < .3 x ' + h.toFixed(1))
  const mean = pr.reduce((a, b) => a + b, 0) / pr.length
  let cross = 0
  for (let i = 1; i < pr.length; i++) if ((pr[i - 1] - mean) * (pr[i] - mean) < 0) cross++
  const period = 2 * 1.2 / cross
  need(Math.abs(period - .3) <= .03, 'stroke period ' + period.toFixed(3) + ' s (' + cross + ' crossings in 1.2 s)')
  const loop = Math.max(...play.slice(0, 60).map((p, i) => dist(p, play[i + 60])))
  need(loop <= 1, 'pose at t and t + .6 s differs by ' + loop.toFixed(2) + ' px')
  const r0 = ratios[0], bad = ratios.filter(r => Math.abs(r / r0 - 1) > .005)
  need(!bad.length, 'the guitar ratio changed in ' + bad.length + ' frames')
  return 'neck hand ' + still.toFixed(2) + ' px; strum ' + span.toFixed(1) + ' px = ' + (span / h).toFixed(2) + ' of ' + h.toFixed(1) + ' px; period ' + period.toFixed(3) + ' s; loop error ' + loop.toFixed(2) + ' px'
})

// ---- D2 microphone --------------------------------------------------------------------------------------------------
await law('D2', 'microphone: head toward the mouth (<= 10 deg), .35 +- .05 cell from it, still held', async () => {
  await seed([...body(0), acc('mic', 1, 1, .9, .1)])
  const z = (await S()).camera.zoom, out = []
  for (const ms of [0, 170, 420]) {
    const f = await frame(ms), p = f.plays[0]?.[0]
    need(p && p.act === 'sing', 'nothing sung at ' + ms + ' ms: ' + JSON.stringify(f.plays))
    const a1 = Math.atan2(p.aim[1] - p.centre[1], p.aim[0] - p.centre[0]), a2 = Math.atan2(p.mouth[1] - p.centre[1], p.mouth[0] - p.centre[0])
    const off = Math.abs(((a1 - a2) * 180 / Math.PI + 540) % 360 - 180), gap = dist(p.aim, p.mouth) / z
    need(off <= 10, ms + ' ms: the head points ' + off.toFixed(1) + ' deg away from the mouth')
    need(Math.abs(gap - .35) <= .05, ms + ' ms: head ' + gap.toFixed(3) + ' cell from the mouth')
    const hand = f.hands[0].find(x => x.target)
    need(hand && dist(hand.hand, hand.target) <= 2, ms + ' ms: the hand is not on the microphone')
    out.push(off.toFixed(1) + ' deg / ' + gap.toFixed(3) + ' cell')
  }
  return out.join(', ') + '; hand on the handle'
})

// ---- D3 drum ----------------------------------------------------------------------------------------------------------
await law('D3', 'drum: the hands move in opposite phase (r < -.8); at the bottom of a stroke the stick tip is on the head (<= 3 px)', async () => {
  await seed([...body(0), acc('drum', 0, 2, .5, .1, { s: 1.2 })])
  const ly = [], ry = [], tips = [], ratios = []
  for (let ms = 0; ms <= 1000; ms += 8) {
    const f = await frame(ms), hands = f.hands[0].filter(x => x.target), p = f.plays[0][0]
    need(hands.length === 2 && p.sticks.length === 2, ms + ' ms: ' + hands.length + ' hands, ' + p.sticks.length + ' sticks')
    ly.push(hands.find(x => x.side === 'left').hand[1]); ry.push(hands.find(x => x.side === 'right').hand[1])
    for (const [hand, tip] of p.sticks) tips.push(Math.min(...p.strikes.map(s => dist(tip, s))))
    ratios.push(p.w / p.h)
  }
  const m = a => a.reduce((x, y) => x + y, 0) / a.length, ml = m(ly), mr = m(ry)
  const r = ly.reduce((acc, v, i) => acc + (v - ml) * (ry[i] - mr), 0) / Math.sqrt(ly.reduce((a, v) => a + (v - ml) ** 2, 0) * ry.reduce((a, v) => a + (v - mr) ** 2, 0))
  need(r < -.8, 'hand correlation ' + r.toFixed(3))
  const touch = Math.min(...tips)
  need(touch <= 3, 'closest stick tip to the head ' + touch.toFixed(2) + ' px')
  need(Math.max(...ly) - Math.min(...ly) > 5, 'the sticks hardly move (' + (Math.max(...ly) - Math.min(...ly)).toFixed(1) + ' px)')
  const bad = ratios.filter(q => Math.abs(q / ratios[0] - 1) > .005)
  need(!bad.length, 'the drum ratio changed in ' + bad.length + ' frames')
  return 'r ' + r.toFixed(3) + '; stroke ' + (Math.max(...ly) - Math.min(...ly)).toFixed(1) + ' px; tip on the head ' + touch.toFixed(2) + ' px'
})

// ---- D4 reduced motion ----------------------------------------------------------------------------------------------
await law('D4', 'reduced motion: strum 20-40 % of normal and not 0, neck hand still; frames still run on the real clock', async () => {
  need(normalSpan > 0, 'D1 did not measure the normal strum')
  const { lead, play } = await strum(true)
  const span = travel(play).span, k = span / normalSpan, still = Math.max(...lead.map(p => dist(p, lead[0])))
  need(k >= .2 && k <= .4, 'reduced strum ' + (k * 100).toFixed(0) + ' % of normal')
  need(still <= 2, 'reduced: neck hand moved ' + still.toFixed(2) + ' px')
  const a = await page.evaluate(() => { BengkelView.clock(null); return BengkelView.hands()[0].find(x => x.grip === 1).hand })
  await sleep(450)
  const b = await page.evaluate(() => BengkelView.hands()[0].find(x => x.grip === 1).hand)
  need(dist(a, b) > .2, 'reduced: on the real clock the strumming hand did not move (' + dist(a, b).toFixed(2) + ' px in 450 ms)')
  return 'reduced strum ' + (k * 100).toFixed(0) + ' % of normal; neck hand ' + still.toFixed(2) + ' px; real clock moved it ' + dist(a, b).toFixed(1) + ' px'
})

// ---- D5 the Aksesori tool stills everything ---------------------------------------------------------------------------
await law('D5', 'with the Aksesori tool in hand nothing plays: no performance, the microphone drawn where the child put it', async () => {
  await seed([...body(0), acc('mic', 1, 1, .9, .1)])
  const before = await frame(0)
  need(before.plays[0].length === 1, 'nothing played before the tool: ' + JSON.stringify(before.plays))
  const tap = async sel => { const b = await page.$eval(sel, e => { e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2] }); await page.touchscreen.tap(...b); await sleep(150) }
  await tap('#main-menu'); await tap('#aksesori'); await tap('#acc-close')
  const after = await frame(100), [a] = await page.evaluate(() => BengkelView.accs())
  need(after.plays[0].length === 0, 'still playing with the Aksesori tool: ' + JSON.stringify(after.plays))
  const z = (await S()).camera.zoom, cam = (await S()).camera, want = [cam.x + (1 + .5 + .9) * z, cam.y + (1 + .5 + .1) * z]
  need(dist([a.x, a.y], want) <= 1 && a.rot === 0, 'the microphone is at ' + a.x + ',' + a.y + ' rot ' + a.rot)
  return 'played before (' + before.plays[0][0].act + '), still with the tool; microphone at its own place'
})

// ---- E1 cost --------------------------------------------------------------------------------------------------------
await law('E1', 'cost: 3 characters, 6 accessories at 1000x657, a frame median <= 8 ms; 0 page errors', async () => {
  await seed([...body(-5), acc('guitar-star', -5, 1, .5, .4, { s: 1.3 }), acc('crown', -5, 0, .5, -.9, { z: 1 }), ...body(0), acc('drum', 0, 2, .5, .1, { s: 1.2 }), acc('star-gold', 0, 0, -.9, -.6, { z: 2 }),
    ...body(5), acc('mic', 6, 1, .9, .1), acc('balloon', 5, 1, -1.1, -1.2, { z: 3 })])
  const times = await page.evaluate(() => { const list = []; for (let i = 0; i < 80; i++) { const t0 = performance.now(); BengkelView.clock(i * 16); list.push(performance.now() - t0) } return list.sort((a, b) => a - b) })
  const median = times[40], plays = (await frame(0)).plays.map(p => p.length)
  // the guitar and the drum take both hands (the crown has no grip, the gold star finds no free hand); the microphone
  // and the balloon take one hand each
  need(plays.join() === '1,1,2', 'performances per character ' + plays.join(','))
  need(median <= 8, 'median frame ' + median.toFixed(2) + ' ms')
  need(!errors.length, 'page errors: ' + errors.slice(0, 3).join(' | '))
  return 'median ' + median.toFixed(2) + ' ms, p90 ' + times[72].toFixed(2) + ' ms over 80 frames; performances ' + plays.join(',')
})

// ---- E2 look ---------------------------------------------------------------------------------------------------------
await law('E2', 'look: frames of guitar, microphone and drum at three moments saved', async () => {
  await seed([...body(-4), acc('guitar-star', -4, 1, .5, .4, { s: 1.3 }), ...body(0), acc('drum', 0, 2, .5, .1, { s: 1.2 }), ...body(4), acc('mic', 5, 1, .9, .1)])
  const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON())
  for (const ms of [0, 110, 230]) { await frame(ms); await page.screenshot({ path: path.join(shots, 'play-' + ms + '.png'), clip: { x: r.x + 120, y: r.y + 100, width: 660, height: 330 } }) }
  return 'play-0/110/230.png in ' + shots
})

// ---- F1 sound ------------------------------------------------------------------------------------------------------
// owner 2026-12-20: soft plucks and drum taps while a character plays, "not annoying, not non-stop"
await law('F1', 'sound: a guitar and a drum make soft sounds with sound on (3-9 in 4 s: at most 2 a second); none with sound off or with the Aksesori tool', async () => {
  const band = [...body(-4), acc('guitar-star', -4, 1, .5, .4, { s: 1.3 }), ...body(1), acc('drum', 1, 2, .5, .1, { s: 1.2 })]
  const count = () => page.evaluate(() => globalThis.BengkelAccSfx ? BengkelAccSfx.stats().played : -1)
  await seed(band, { sound: 'on' })
  await page.mouse.click(5, 5); await sleep(4000)
  const on = await count()
  need(on >= 3 && on <= 9, 'sound on: ' + on + ' sounds in 4 s')
  await seed(band, { sound: 'off' }); await sleep(2500)
  const off = await count()
  need(off === 0, 'sound off: ' + off + ' sounds')
  await seed(band, { sound: 'on' })
  await page.evaluate(() => document.querySelector('[data-tool="accessory"], #aksesori')?.click()); await sleep(300)
  const before = await count(); await sleep(2500)
  const tool = await count() - before, state = JSON.parse(await page.evaluate(() => render_game_to_text()))
  need(state.tool === 'accessory', 'the Aksesori tool did not open: ' + state.tool)
  need(tool === 0, 'with the Aksesori tool: ' + tool + ' sounds')
  return 'on ' + on + ' in 4 s, off ' + off + ', Aksesori tool ' + tool
})

await browser.close()
const failed = results.filter(([, ok]) => !ok).length
console.log((failed ? 'FAIL ' : 'PASS ') + 'qa-bengkel-play: ' + (results.length - failed) + '/' + results.length + (errors.length ? ' | errors: ' + errors.slice(0, 3).join(' ; ') : ''))
if (errors.length) console.log('FAIL page errors: ' + errors.length)
process.exit(failed || errors.length ? 1 : 0)
