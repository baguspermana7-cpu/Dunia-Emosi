// qa-bengkel-hold.mjs: PRD-97 phase 3, a character holds an accessory (grip points + two-part IK arm).
//   C1 IK: a microphone on a character, turned 0..345 in steps of 15 and sized 25 % .. 400 %: every held hand is
//      within 2 px of its grip, both arm parts are the same length (the length the solver says, stretch included),
//      and the elbow bends outward and down.
//   C2 hands: a microphone takes 1 hand, a guitar and a drum take 2, a tower without a face holds nothing.
//   C3 follows: while the microphone is dragged (finger still down) the hand is on the moved grip; after the tower
//      is moved with Menara the hand still holds it, one cell over.
//   C4 look: the hand is drawn over the accessory (skin colour on the grip pixel), screenshots saved.
// The work is seeded through the page's own save (bengkel-balok-v1, slot 0) and the page reloaded.
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-hold')
await mkdir(shots, { recursive: true })
const url = base + '/games/bengkel-balok.html'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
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
const hands = () => page.evaluate(() => globalThis.BengkelView?.hands ? BengkelView.hands() : null)
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

const block = (x, y) => ({ key: 'unit', vector: 'block', x, y, hue: 0, brightness: 0, cells: [[0, 0]] })
const face = (x, y) => ({ key: 'face-3', vector: 'face-3', x, y, hue: 0, brightness: 0, cells: [[0, 0]] })
const acc = (id, x, y, ox, oy, extra = {}) => ({ key: 'acc', vector: 'acc', acc: id, x, y, hue: 0, brightness: 0, cells: [[0, 0]], ox, oy, s: 1, rot: 0, flip: false, z: 0, color: '#c2410c', ...extra })
// a 2 x 3 character on the ground (x 0..1, y 0..2), its face at the top left; its right shoulder is at x 2
const BODY = [block(0, 0), block(1, 0), block(0, 1), block(1, 1), block(0, 2), block(1, 2)]

async function seed(stamps, { w = 1000, h = 657, faceOn = true } = {}) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.goto(url)
  await page.evaluate(work => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }]))
    localStorage.setItem('dunia-active-slot', '[0]')
    localStorage.setItem('dunia-emosi-sound', 'off')
  }, null)
  await page.goto(url)
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await page.evaluate((stamps) => {
    avatarScopedSet('bengkel-balok-v1', JSON.stringify({ slot: 0, slots: [JSON.stringify({ v: 1, stamps }), null, null] }))
  }, faceOn ? [...BODY, face(0, 0), ...stamps] : [...BODY, ...stamps])
  await page.reload()
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(400)
}

// ---- C1 IK ------------------------------------------------------------------------------------------------------
await law('C1', 'IK: microphone turned 0..345 (15) and sized 25..400 %: held hand within 2 px of its grip, equal arm parts, elbow out and down', async () => {
  await seed([acc('mic', 1, 1, .9, 0)])
  need(await page.evaluate(() => typeof BengkelView?.hands === 'function' && typeof BengkelView?.accPatch === 'function'), 'BengkelView.hands / accPatch missing')
  need((await S()).alive === 1, 'the seeded tower is not alive (alive ' + (await S()).alive + ')')
  const z = (await S()).camera.zoom
  let held = 0, worst = { tip: 0, parts: 0, bend: Infinity }, combos = 0
  for (const s of [.25, .5, 1, 2, 4]) for (let rot = 0; rot < 360; rot += 15) {
    combos++
    need(await page.evaluate((rot, s) => BengkelView.accPatch(0, { rot, s }), rot, s), 'accPatch refused rot ' + rot + ' s ' + s)
    await sleep(260)   // past the 220 ms grip ease
    const [body] = await hands()
    for (const hand of body) {
      if (!hand.target || hand.k < 1) continue
      held++
      const side = hand.side === 'left' ? -1 : 1, tip = dist(hand.hand, hand.target)
      const upper = dist(hand.shoulder, hand.elbow), lower = dist(hand.elbow, hand.hand), want = .42 * z * hand.stretch
      const mid = [(hand.shoulder[0] + hand.hand[0]) / 2, (hand.shoulder[1] + hand.hand[1]) / 2]
      const bend = (hand.elbow[0] - mid[0]) * side * .5 + (hand.elbow[1] - mid[1])
      worst = { tip: Math.max(worst.tip, tip), parts: Math.max(worst.parts, Math.abs(upper - lower), Math.abs(upper - want)), bend: Math.min(worst.bend, bend) }
      need(tip <= 2, 'rot ' + rot + ' s ' + s + ': hand ' + tip.toFixed(1) + ' px from its grip')
      need(Math.abs(upper - lower) <= 1 && Math.abs(upper - want) <= 1, 'rot ' + rot + ' s ' + s + ': parts ' + upper.toFixed(1) + ' / ' + lower.toFixed(1) + ' (want ' + want.toFixed(1) + ')')
      need(bend >= -.5, 'rot ' + rot + ' s ' + s + ': elbow bends inward/up (' + bend.toFixed(1) + ')')
    }
  }
  need(held >= combos * .6, 'held in ' + held + ' of ' + combos + ' poses (want >= 60 %)')
  return held + ' of ' + combos + ' poses held; worst tip ' + worst.tip.toFixed(2) + ' px, part mismatch ' + worst.parts.toFixed(2) + ' px, least bend ' + worst.bend.toFixed(1)
})

// ---- C2 hand counts -----------------------------------------------------------------------------------------------
await law('C2', 'hands: microphone 1, guitar 2, drum 2; a tower without a face holds nothing', async () => {
  const count = async () => (await hands())[0]?.filter(hand => hand.target).length ?? -1
  const out = []
  for (const [id, ox, oy, want] of [['mic', 1, 1, .9, 0, 1], ['guitar-star', 1, 1, .2, .1, 2], ['drum', 1, 1, -.5, .6, 2]].map(([id, x, y, ox, oy, want]) => [id, ox, oy, want])) {
    await seed([acc(id, 1, 1, ox, oy)])
    const n = await count()
    need(n === want, id + ': ' + n + ' hands (want ' + want + '); hands ' + JSON.stringify((await hands())[0]?.map(h => h.side + ':' + h.acc)))
    out.push(id + ' ' + n)
  }
  await seed([acc('mic', 1, 1, .9, 0)], { faceOn: false })
  const none = await hands()
  need(Array.isArray(none) && none.length === 0, 'faceless tower: ' + JSON.stringify(none))
  need((await page.evaluate(() => BengkelView.accs().length)) === 1, 'the microphone is gone on the faceless tower')
  return out.join(', ') + '; faceless tower 0 characters, the microphone still there'
})

// ---- C3 follows -----------------------------------------------------------------------------------------------------
await law('C3', 'follows: during a drag the hand is on the moved grip; after Menara moves the tower the hand still holds, one cell over', async () => {
  await seed([acc('mic', 1, 1, .9, 0)])
  const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON()), z = (await S()).camera.zoom
  // the accessory tool, nothing armed: menu, Accessories Library, close. The grip at rest is read in the same tool:
  // outside it the character plays (v66.20 phase 4) and the microphone is posed to the mouth
  const tap = async sel => { const b = await page.$eval(sel, e => { e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2] }); await page.touchscreen.tap(...b); await sleep(150) }
  await tap('#main-menu'); await tap('#aksesori'); await tap('#acc-close'); await sleep(300)
  const before = (await hands())[0].find(hand => hand.target)
  need(before, 'nothing held at the start')
  const [a] = await page.evaluate(() => BengkelView.accs())
  const x0 = r.left + a.x, y0 = r.top + a.y
  await page.touchscreen.touchStart(x0, y0)
  for (let i = 1; i <= 6; i++) { await page.touchscreen.touchMove(x0 + i * 2, y0 + i * 3); await sleep(30) }
  await sleep(60)
  const during = (await hands())[0].find(hand => hand.target)
  await page.touchscreen.touchEnd(); await sleep(200)
  need(during, 'nothing held during the drag')
  need(Math.abs(during.target[0] - before.target[0] - 12) <= 1.5 && Math.abs(during.target[1] - before.target[1] - 18) <= 1.5, 'grip moved by ' + (during.target[0] - before.target[0]).toFixed(1) + ', ' + (during.target[1] - before.target[1]).toFixed(1) + ' (finger 12, 18)')
  need(dist(during.hand, during.target) <= 2, 'during the drag the hand is ' + dist(during.hand, during.target).toFixed(1) + ' px from the grip')
  // Menara: the whole tower one cell right. Both reads are in Menara, where the character plays (v66.20)
  await tap('#menara'); await sleep(300)
  const dropped = (await hands())[0].find(hand => hand.target)
  const camera = (await S()).camera, cell = ([x, y]) => [r.left + camera.x + (x + .5) * z, r.top + camera.y + (y + .5) * z]
  const [ax, ay] = cell([0, 1]), [bx, by] = cell([1, 1])
  await page.touchscreen.touchStart(ax, ay)
  for (let i = 1; i <= 10; i++) { await page.touchscreen.touchMove(ax + (bx - ax) * i / 10, ay + (by - ay) * i / 10); await sleep(16) }
  await page.touchscreen.touchEnd(); await sleep(700)
  const after = (await hands())[0]?.find(hand => hand.target)
  need(after, 'after Menara nothing is held: ' + JSON.stringify(await hands()))
  need(Math.abs(after.target[0] - dropped.target[0] - z) <= 1.5 && Math.abs(after.target[1] - dropped.target[1]) <= 1.5, 'after Menara the grip moved ' + (after.target[0] - dropped.target[0]).toFixed(1) + ', ' + (after.target[1] - dropped.target[1]).toFixed(1) + ' (want ' + z + ', 0)')
  need(dist(after.hand, after.target) <= 2, 'after Menara the hand is ' + dist(after.hand, after.target).toFixed(1) + ' px from the grip')
  return 'drag: grip +' + (during.target[0] - before.target[0]).toFixed(1) + ', +' + (during.target[1] - before.target[1]).toFixed(1) + ' px, hand on it; Menara: grip +' + (after.target[0] - dropped.target[0]).toFixed(1) + ' px, hand on it'
})

// ---- C4 look --------------------------------------------------------------------------------------------------------
await law('C4', 'look: the hand is drawn over the accessory (skin on the grip pixel, not the microphone black), screenshots at 3 sizes', async () => {
  const notes = []
  for (const [w, h] of [[1000, 657], [390, 844], [844, 390]]) {
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])   // a still frame: no breath, no sway
    await seed([acc('mic', 1, 1, .9, 0), acc('guitar-star', 0, 2, -1.2, -.3)], { w, h })
    const held = (await hands())[0].filter(hand => hand.target)
    need(held.length >= 1, w + 'x' + h + ': nothing held')
    const px = await page.evaluate(([x, y]) => { const c = document.getElementById('world'), r = c.getBoundingClientRect(), k = c.width / r.width; return [...c.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3) }, held[0].hand)
    need(Math.max(...px) > 90, w + 'x' + h + ': the grip pixel is ' + px.join(',') + ' (the dark microphone, the hand is under it)')
    await page.screenshot({ path: path.join(shots, 'hold-' + w + 'x' + h + '.png') })
    notes.push(w + 'x' + h + ' ' + held.length + ' hands, grip pixel ' + px.join(','))
  }
  await page.emulateMediaFeatures([])
  return notes.join('; ')
})

// ---- C5 arms in front ---------------------------------------------------------------------------------------------
await law('C5', 'arms in front: a drum held across the body, the middle of each upper arm shows the arm fill over the body (behind the body it would be block colour)', async () => {
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await seed([acc('drum', 0, 2, .5, .1, { s: 1.2 })])
  const held = (await hands())[0].filter(hand => hand.target)
  need(held.length === 2, held.length + ' hands on the drum')
  const out = []
  for (const hand of held) {
    // the middle of the upper arm: over the body, clear of the face and the drum
    const p = [hand.shoulder[0] + (hand.elbow[0] - hand.shoulder[0]) * .5, hand.shoulder[1] + (hand.elbow[1] - hand.shoulder[1]) * .5]
    const px = await page.evaluate(([x, y]) => { const c = document.getElementById('world'), r = c.getBoundingClientRect(), k = c.width / r.width; return [...c.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3) }, p)
    // v66.23: an arm is filled in a darker shade of its block, so "in front" = the pixel is the arm's own fill, which
    // differs from the block colour it would show if hidden behind the body
    const want = await page.evaluate(side => {
      const fill = (BengkelView.limbShapes()[0] || []).find(l => l.kind === 'arm' && l.side === side && l.held)?.fill
      if (!fill) return null
      const g = document.createElement('canvas').getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, 1, 1)
      return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3)
    }, hand.side)
    need(want, hand.side + ' held arm has no limb shape')
    const off = Math.max(...px.map((v, i) => Math.abs(v - want[i])))
    need(off <= 12, hand.side + ' upper arm at ' + p.map(v => v.toFixed(0)).join(',') + ' is ' + px.join(',') + ', arm fill ' + want.join(',') + ' (the arm is hidden behind the body)')
    out.push(hand.side + ' ' + px.join(',') + ' = fill ' + want.join(','))
  }
  await page.emulateMediaFeatures([])
  return 'upper-arm pixels ' + out.join('; ')
})

await browser.close()
const failed = results.filter(([, ok]) => !ok).length
console.log((failed ? 'FAIL ' : 'PASS ') + 'qa-bengkel-hold: ' + (results.length - failed) + '/' + results.length + (errors.length ? ' | errors: ' + errors.slice(0, 3).join(' ; ') : ''))
if (errors.length) console.log('FAIL page errors: ' + errors.length)
process.exit(failed || errors.length ? 1 : 0)
