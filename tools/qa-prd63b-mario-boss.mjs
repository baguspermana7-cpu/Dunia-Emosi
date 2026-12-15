// PRD-63 B5: a boss guards the flag on levels 10 and 20 of Mario Pokémon (G21).
// Laws: B5a the boss stands on 10 and 20 only (2x a goomba or more, 3 lives); B5b the flag stays shut while it lives
// (the child at the pole does not win and is told why); B5c a stomp takes one life, the boss blinks and cannot be hit
// again for a moment; the third stomp beats it, the flag opens and the pole wins; B5d a bolt takes one life too;
// B5e level 9 has no boss and its flag works as before; 0 page errors.
// Usage: QA_BASE=http://127.0.0.1:8089 node tools/qa-prd63b-mario-boss.mjs
import puppeteer from 'puppeteer'
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8089'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage(), errors = []
page.on('pageerror', e => errors.push(e.message))
await page.setViewport({ width: 1000, height: 657 })
await page.goto(BASE + '/games/mario-pokemon.html', { waitUntil: 'domcontentloaded' })
await page.waitForFunction(() => typeof loadLevel === 'function' && typeof S === 'object' && document.getElementById('loading')?.classList.contains('hide'), { timeout: 30000 })
let pass = 0, fail = 0
const law = async (id, text, fn) => { try { const r = await fn(); pass++; console.log('PASS ' + id + ' - ' + text + ': ' + r) } catch (e) { fail++; console.log('FAIL ' + id + ' - ' + text + ': ' + e.message) } }
const need = (c, m) => { if (!c) throw new Error(m) }
const load = n => page.evaluate(n => { loadLevel(n); S.lives = 9; S.paused = false }, n)
const boss = () => page.evaluate(() => S.boss ? { hp: S.boss._g21Hp, alive: S.boss._g21Alive, h: Math.round(S.boss.height), open: !S.bossAlive, x: S.boss.x } : null)
// put the child at the pole for 20 frames' worth of time
const atPole = () => page.evaluate(async () => { S.won = false; for (let i = 0; i < 6; i++) { S.x = S._goalFlag.x; S.y = S._goalFlag.y; S.vx = 0; checkGoal(); await new Promise(r => requestAnimationFrame(r)) } return { won: S.won, said: [...document.querySelectorAll('.milestone')].map(e => e.textContent).join(' | ') } })
const stomp = () => page.evaluate(() => { const b = S.boss; S.invincible = 0; S.starMode = 0; S.vy = 5; S.x = b.x; S.y = b.y - b.height * .8; onGoombaCollide(b); return { hp: b._g21Hp, hurt: b._g21Hurt || 0 } })

await law('B5a', 'a boss on levels 10 and 20 only, at least 2 goombas tall, 3 lives', async () => {
  const seen = {}
  for (const n of [1, 5, 9, 10, 11, 19, 20]) { await load(n); await sleep(80); seen[n] = await boss() }
  for (const n of [1, 5, 9, 11, 19]) need(!seen[n], 'level ' + n + ' has a boss')
  for (const n of [10, 20]) { need(seen[n], 'level ' + n + ' has no boss'); need(seen[n].hp === 3 && seen[n].h >= 128, 'level ' + n + ' boss ' + JSON.stringify(seen[n])) }
  return 'levels 10 and 20: boss ' + seen[10].h + ' px tall, 3 lives; levels 1, 5, 9, 11, 19: none'
})
await law('B5b', 'the flag stays shut while the boss lives: no win at the pole, and a sentence says why', async () => {
  await load(10); await sleep(80)
  const r = await atPole()
  need(!r.won, 'won at the pole with the boss alive')
  need(/bos/i.test(r.said), 'no sentence about the boss: "' + r.said + '"')
  return 'no win; said "' + r.said + '"'
})
await law('B5c', 'a stomp takes one life and the boss blinks (no second hit at once); the third stomp beats it and the pole wins', async () => {
  await load(10); await sleep(80)
  const a = await stomp(), again = await stomp()
  need(a.hp === 2 && a.hurt > 0, 'after one stomp ' + JSON.stringify(a))
  need(again.hp === 2, 'a second stomp in the same moment took a life: ' + JSON.stringify(again))
  await page.evaluate(() => { S.boss._g21Hurt = 0 }); const b = await stomp()
  await page.evaluate(() => { S.boss._g21Hurt = 0 }); const c = await stomp()
  need(b.hp === 1 && c.hp === 0, 'lives ' + b.hp + ', ' + c.hp)
  const st = await boss(); need(st.open && !st.alive, 'after 3 stomps ' + JSON.stringify(st))
  const r = await atPole(); need(r.won, 'the pole did not win after the boss fell')
  return 'lives 3 -> 2 (blink, a repeat stomp ignored) -> 1 -> 0, the flag opens, the pole wins'
})
await law('B5d', 'a bolt takes one life', async () => {
  await load(20); await sleep(80)
  const hp = await page.evaluate(async () => {
    const b = S.boss; spawnBolt(b.x - 20, b.y - b.height * .5, 1)
    for (let i = 0; i < 8 && b._g21Hp === 3; i++) updateBolts()   // the loop waits for the first tap (S.running); step the bolts by hand
    return b._g21Hp
  })
  need(hp === 2, 'boss lives after a bolt: ' + hp)
  return 'level 20 boss 3 -> 2 from one bolt'
})
await law('B5e', 'level 9 has no boss and its pole wins as before; 0 page errors', async () => {
  await load(9); await sleep(80)
  const r = await atPole()
  need(r.won, 'level 9 pole did not win')
  need(!errors.length, errors.length + ' page errors: ' + errors.slice(0, 2).join('; '))
  return 'level 9 wins at the pole, 0 page errors'
})
await browser.close()
console.log((fail ? 'FAIL' : 'PASS') + ' qa-prd63b-mario-boss: ' + pass + '/' + (pass + fail))
process.exit(fail ? 1 : 0)
