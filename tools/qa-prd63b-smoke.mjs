#!/usr/bin/env node
// PRD-63 wave 63B browser laws. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd63b-smoke.mjs
//   B3 Monster Candy (g22) and Selamatkan Kereta (g16): after the first tap the shared question engine is loaded and
//      hands the page a question whose answer is one of its own choices (same type), 20 times in a row
//   B5 Mario: level 11 loads a map that differs from level 1, the hero loses no life standing 2.2 s at the start, 0 page errors;
//      level 20 loads as well
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
async function open (path) {
  const p = await b.newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e.message).slice(0, 140)))
  await p.setViewport({ width: 1000, height: 657, hasTouch: true })
  await p.goto(BASE + path, { waitUntil: 'load', timeout: 60000 })
  await sleep(1200)
  return { p, errs }
}
try {
  for (const [path, game] of [['/games/monster-candy.html', 'g22'], ['/games/selamatkan-kereta.html', 'g16']]) {
    const { p, errs } = await open(path)
    await p.mouse.click(500, 330); await sleep(400); await p.mouse.click(500, 330)
    const loaded = await p.waitForFunction(() => window.SoalArcade && typeof SoalArcade.next === 'function', { timeout: 15000 }).then(() => true).catch(() => false)
    await sleep(1500)
    const r = await p.evaluate(game => {
      if (!window.SoalArcade) return null
      let served = 0, sound = 0; const seen = new Set(), bad = []
      for (let i = 0; i < 20; i++) {
        const q = SoalArcade.next(game); if (!q) continue
        served++; seen.add(q.prompt)
        if (q.prompt && Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.some(c => c === q.answer)) sound++; else bad.push(JSON.stringify({ p: q.prompt, c: q.choices, a: q.answer }).slice(0, 120))
      }
      return { served, sound, distinct: seen.size, bad: bad[0] || '' }
    }, game)
    ok(loaded && r && r.served === 20 && r.sound === 20 && r.distinct >= 8 && errs.length === 0, `B3 ${game}: engine loaded after the first tap ${loaded}; 20 asks served ${r && r.served}, answer among its own choices ${r && r.sound}, ${r && r.distinct} different prompts ${r && r.bad}; page errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  {
    const { p, errs } = await open('/games/mario-pokemon.html')
    await p.waitForFunction(() => { try { return !!world && typeof loadLevel === 'function' } catch (e) { return false } }, { timeout: 20000 }).catch(() => {})
    const has = await p.evaluate(() => (() => { try { return !!world } catch (e) { return false } })() && typeof levelFor === 'function')
    let r = null
    if (has) {
      r = await p.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms))
        const out = {}
        for (const n of [11, 20]) {
          const lives0 = S.lives
          loadLevel(n); S.running = true; await wait(2200)
          const hero = { y: S.lives - lives0 }
          out[n] = { differs: JSON.stringify(levelFor(n).platforms) !== JSON.stringify(levelFor(n - 10).platforms) || JSON.stringify(levelFor(n).coins) !== JSON.stringify(levelFor(n - 10).coins), y: hero ? Math.round(hero.y) : null, floor: hero && typeof H !== 'undefined' ? H : null, enemies: levelFor(n).goombas.length + levelFor(n).mushrooms.length, was: levelFor(n - 10).goombas.length + levelFor(n - 10).mushrooms.length }
        }
        return out
      })
    }
    ok(has && r && r[11].differs && r[20].differs && r[11].enemies > r[11].was && r[11].y === 0 && r[20].y === 0 && errs.length === 0, `B5 Mario: level 11 differs from level 1 ${r && r[11].differs} (enemies ${r && r[11].was} to ${r && r[11].enemies}), level 20 differs from 10 ${r && r[20].differs}; lives lost standing 2.2 s at the start of 11: ${r && -r[11].y}, of 20: ${r && -r[20].y}; page errors ${errs.length} ${errs[0] || ''}`)
    await p.screenshot({ path: (process.env.TMPDIR || '/tmp') + '/mario-l20.png' })
    await p.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e).slice(0, 300)) }
await b.close()
console.log(`qa-prd63b-smoke: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
