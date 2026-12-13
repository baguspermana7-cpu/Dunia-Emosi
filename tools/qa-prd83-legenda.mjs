// qa-prd83-legenda: PRD-83 "Legenda Mengamuk", the bonus round after every Duel Kartu (games/gym-legend.js)
//   L2 legend 2.6-3.4x the players' Pokemon; P1 in the bottom-left quadrant, P2 in the top-right
//   L3 a right answer fires a projectile and lowers the legend's HP; a wrong one does not
//   L4 debris and the legend's own effect appear within 6 s without any answer
//   L5 the legend is picked by type from the table; Zapdos throws lightning; all 25 sheets are registered and decode
//   L6 the round ends by itself within 20 s + the opening, then the promise resolves (crystal: qa-prd81 real play)
//   L7 0 errors, 0 emoji, answer targets >= 48 px, no horizontal scroll, <= 60 effect nodes, at 390x844 and 844x390
//   L8 reduced motion: no debris and no signature effects
//   L9 one question on both panels at once; the first right tap takes it; a wrong tap locks only that player out of it
// L1 (round comes after the duel, before the result) and the crystal of L6 are proven in real play by qa-prd81-gym-card.
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SHOTS = process.env.QA_SHOTS || ''
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })

async function open (w, h, reduced) {
  const page = await browser.newPage(), errors = []
  await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()) })
  await page.goto(BASE + '/games/gym-pokemon.html', { waitUntil: 'networkidle2', timeout: 60000 })
  await page.waitForFunction(() => window.GymLegend && window.GTMonsterSheets, { timeout: 15000 })
  await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); if (o) o.style.display = 'none' })
  return { page, errors }
}
// start a round on a full-screen host; resolves into window.__glRes
const start = (page, o) => page.evaluate(o => {
  let host = document.getElementById('gl-host')
  if (!host) { host = document.createElement('div'); host.id = 'gl-host'; host.style.cssText = 'position:fixed;inset:0;z-index:9999'; document.body.appendChild(host) }
  window.__glRes = null; window.__glT0 = performance.now()
  const img = typeof pokeSpriteAlt2 === 'function' ? pokeSpriteAlt2('pikachu') : ''
  const players = [{ name: 'Kamu', img, type: 'electric' }, { name: o.pvp ? 'Pemain 2' : 'Misty', img: typeof pokeSpriteAlt2 === 'function' ? pokeSpriteAlt2('staryu') : '', type: 'water', cpu: o.pvp ? null : { acc: 0.7, ms: [4000, 9000] } }]
  const mathQ = () => { const a = 1 + Math.floor(Math.random() * 5), b = 1 + Math.floor(Math.random() * 5); return { q: a + ' + ' + b + ' = ?', ans: a + b, choices: [a + b, a + b + 1, a + b - 1] } }
  GymLegend.run({ host, players, slug: o.slug, type: o.type, n: 0, pvp: o.pvp, mathQ }).then(r => { window.__glRes = r; window.__glT1 = performance.now() })
}, o)
const live = page => page.waitForFunction(() => GymLegend.state() && GymLegend.state().live, { timeout: 8000 }).then(() => true, () => false)

// L5 static: the pick table and the sheets
{
  const { page, errors } = await open(1000, 656)
  const t = await page.evaluate(async () => {
    const miss = GymLegend.LIST.filter(s => !GymLegend.KIND[s] || !GTMonsterSheets['legend/' + s])
    const bad = []
    for (const s of GymLegend.LIST) {
      const m = GTMonsterSheets['legend/' + s], im = new Image(); im.src = '../' + m.states.idle.src
      try { await im.decode(); if (im.naturalWidth !== m.cell[0] * 6 || im.naturalHeight !== m.cell[1] * 4) bad.push(s + ' size ' + im.naturalWidth + 'x' + im.naturalHeight) } catch (e) { bad.push(s + ' no decode') }
    }
    return { n: GymLegend.LIST.length, miss, bad, z: GymLegend.pick('electric', 0), f1: GymLegend.pick('fire', 1), odd: GymLegend.pick('bogus', 3) }
  })
  ok(t.n === 25 && !t.miss.length && !t.bad.length, `L5 25 legends, each with a kind and a 6x4 sheet that decodes (missing ${t.miss.join(',') || 'none'}; bad ${t.bad.join(',') || 'none'})`)
  ok(t.z === 'zapdos' && t.f1 === 'entei' && GymLegendOk(t.odd), `L5 picked by type and duel count: electric#0 ${t.z}, fire#1 ${t.f1}, unknown type -> ${t.odd}`)
  ok(!errors.length, `L5 0 page errors (${errors.slice(0, 2)})`)
  await page.close()
}
function GymLegendOk (s) { return typeof s === 'string' && s.length > 2 }

for (const [w, h] of [[390, 844], [844, 390], [1000, 656]]) {
  const tag = `${w}x${h}`
  const { page, errors } = await open(w, h, false)
  await start(page, { slug: 'zapdos', pvp: false })
  ok(await live(page), `${tag} round goes live after the opening`)
  // L2 geometry
  const g = await page.evaluate(() => {
    const R = s => document.querySelector(s).getBoundingClientRect(), st = R('#gl-host .gl-stage'), lg = R('#gl-host .gl-legend > :not([style*="display: none"])'), p1 = R('#gl-host .gl-p.p1'), p2 = R('#gl-host .gl-p.p2')
    const c = r => [(r.left + r.right) / 2, (r.top + r.bottom) / 2], [x1, y1] = c(p1), [x2, y2] = c(p2), mx = (st.left + st.right) / 2, my = (st.top + st.bottom) / 2
    return { k: +(lg.width / p1.width).toFixed(2), p1: x1 < mx && y1 > my, p2: x2 > mx && y2 < my, lgW: Math.round(lg.width), vw: innerWidth }
  })
  ok(g.k >= 2.6 && g.k <= 3.4 && g.p1 && g.p2, `${tag} L2 legend ${g.k}x the player's Pokemon (${g.lgW} px), P1 bottom-left ${g.p1}, P2 top-right ${g.p2}`)
  // L4 + L5: debris and lightning within 6 s, no answers; L7 effect cap sampled
  let rock = false, bolt = false, maxFx = 0
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(() => ({ rock: !!document.querySelector('#gl-host .gl-rock'), bolt: !!document.querySelector('#gl-host .gl-bolt'), fx: GymLegend.state() ? GymLegend.state().fx : 0 }))
    rock = rock || s.rock; bolt = bolt || s.bolt; maxFx = Math.max(maxFx, s.fx)
    if (rock && bolt && i > 30) break
    await sleep(100)
  }
  ok(rock && bolt, `${tag} L4/L5 within 6 s without answers: debris ${rock}, Zapdos lightning ${bolt}`)
  const cq = await page.evaluate(() => ({ top: document.querySelector('#gl-host .gl-panel.top .gl-qt').textContent, bot: document.querySelector('#gl-host .gl-panel.bot .gl-qt').textContent, bar: !!document.querySelector('#gl-host .gl-panel.top .gl-cpu-bar'), btn: document.querySelectorAll('#gl-host .gl-panel.top .gl-choice').length }))
  ok(cq.top === cq.bot && cq.bar && cq.btn === 0, `${tag} L9 the computer races on the same question (${cq.top} | ${cq.bot}), thinking bar ${cq.bar}, no buttons for it`)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${tag}-legend.png` })
  // L7 checks on the live round
  const ui = await page.evaluate(() => {
    const small = [...document.querySelectorAll('#gl-host .gl-choice')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 47.5 || r.width < 47.5 }).length
    return { small, sw: document.documentElement.scrollWidth - innerWidth, emoji: /\p{Extended_Pictographic}/u.test(document.getElementById('gl-host').innerText) }
  })
  ok(!ui.small && ui.sw <= 0 && !ui.emoji && maxFx <= 60, `${tag} L7 targets >= 48 px (${ui.small} small), no side scroll (${ui.sw}), no emoji, effect nodes max ${maxFx} <= 60`)
  // L6: ends by itself
  await page.waitForFunction(() => window.__glRes, { timeout: 30000 }).catch(() => {})
  const r = await page.evaluate(() => ({ res: window.__glRes, ms: window.__glT1 - window.__glT0, left: !!document.querySelector('#gl-host .gl-root') }))
  ok(!!r.res && r.ms < 20000 + 3200 + 2500 && !r.left, `${tag} L6 ends by itself in ${Math.round(r.ms)} ms (<= 20 s + opening + end card), round removed ${!r.left}, result ${JSON.stringify(r.res)}`)
  // L3 + L9 on a two-player round (no CPU): ONE question on both panels at once; a wrong tap keeps HP and locks only that
  // player out of this question; the first right tap takes it, fires and lowers HP; the next question reaches both
  await start(page, { slug: 'zapdos', pvp: true })
  await live(page)
  const Q = () => page.evaluate(() => ({ q: GymLegend.question(), top: document.querySelector('#gl-host .gl-panel.top .gl-qt').textContent, bot: document.querySelector('#gl-host .gl-panel.bot .gl-qt').textContent,
    ct: [...document.querySelectorAll('#gl-host .gl-panel.top .gl-choice')].map(b => b.dataset.v).sort().join(','), cb: [...document.querySelectorAll('#gl-host .gl-panel.bot .gl-choice')].map(b => b.dataset.v).sort().join(','),
    hp: GymLegend.state().hp, sc: GymLegend.state().scores }))
  const q0 = await Q()
  ok(q0.top === q0.bot && q0.top === q0.q.text && q0.ct === q0.cb && q0.ct.split(',').length === 3, `${tag} L9 one question on both panels at once (${q0.top} | ${q0.bot}; choices ${q0.ct} / ${q0.cb})`)
  const a0 = await page.evaluate(() => GymLegend.answer())
  const wrongV = await page.evaluate(a => [...document.querySelectorAll('#gl-host .gl-panel.bot .gl-choice')].find(x => x.dataset.v !== a).dataset.v, a0)
  await page.click(`#gl-host .gl-panel.bot .gl-choice[data-v="${wrongV}"]`); await sleep(300)
  await page.click(`#gl-host .gl-panel.bot .gl-choice[data-v="${a0}"]`).catch(() => {}); await sleep(300)   // locked out: must not count
  const q1 = await Q()
  await page.evaluate(() => { window.__added = 0; window.__mo = new MutationObserver(l => l.forEach(m => { window.__added += m.addedNodes.length })); window.__mo.observe(document.body, { childList: true, subtree: true }) })
  await page.click(`#gl-host .gl-panel.top .gl-choice[data-v="${a0}"]`); await sleep(650)
  const added = await page.evaluate(() => { window.__mo.disconnect(); return window.__added })
  const q2 = await Q()
  ok(q1.hp === q0.hp && q1.sc[0] === 0 && q1.q.n === q0.q.n && q1.q.out[0] && !q1.q.out[1], `${tag} L3 a wrong tap keeps HP ${q0.hp}->${q1.hp} and locks only that player out (a right tap after it scored ${q1.sc[0]}; out ${JSON.stringify(q1.q.out)})`)
  ok(q2.hp === q0.hp - 1 && q2.sc[1] === 1 && q2.sc[0] === 0 && added > 2, `${tag} L3 the other player's first right tap takes it: HP ${q1.hp}->${q2.hp}, scores ${q2.sc}, projectile/impact nodes ${added}`)
  ok(q2.q.n === q0.q.n + 1 && q2.top === q2.bot && !q2.q.out[0], `${tag} L9 the next question reaches both panels (#${q2.q.n}: ${q2.top}) and unlocks the player who missed`)
  const a2 = await page.evaluate(() => GymLegend.answer())
  await page.click(`#gl-host .gl-panel.bot .gl-choice[data-v="${a2}"]`); await sleep(120)
  await page.click(`#gl-host .gl-panel.top .gl-choice[data-v="${a2}"]`).catch(() => {}); await sleep(650)   // too late: already taken
  const q3 = await Q()
  ok(q3.sc[0] === 1 && q3.sc[1] === 1 && q3.hp === q0.hp - 2, `${tag} L9 fastest right tap wins the point, the slower right tap gets nothing (scores ${q3.sc}, HP ${q3.hp})`)
  await page.evaluate(() => GymLegend.finish()); await sleep(2200)
  ok(!errors.length, `${tag} L7 0 page errors (${errors.slice(0, 2)})`)
  await page.close()
}

// two players on one screen: the top panel is turned to face Player 2; both can answer
{
  const { page, errors } = await open(390, 844, false)
  await start(page, { slug: 'kyogre', pvp: true })
  await live(page)
  const t = await page.evaluate(() => { const m = getComputedStyle(document.querySelector('#gl-host .gl-panel.top')).transform; return m })
  const a1 = await page.evaluate(() => GymLegend.answer())
  await page.click(`#gl-host .gl-panel.top .gl-choice[data-v="${a1}"]`); await sleep(700)
  const s = await page.evaluate(() => GymLegend.state().scores)
  ok(/matrix\(-1, ?0, ?0, ?-1/.test(t) && s[1] >= 1, `PvP top panel turned 180 deg (${t}), Player 2 scores ${s[1]}`)
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/pvp-legend.png` })
  await page.evaluate(() => GymLegend.finish()); await sleep(2200)
  ok(!errors.length, `PvP 0 page errors (${errors.slice(0, 2)})`)
  await page.close()
}

// L8 reduced motion
{
  const { page, errors } = await open(390, 844, true)
  await start(page, { slug: 'zapdos', pvp: false })
  await live(page)
  let any = 0
  for (let i = 0; i < 40; i++) { any += await page.evaluate(() => document.querySelectorAll('#gl-host .gl-rock, #gl-host .gl-bolt').length); await sleep(150) }
  ok(any === 0, `L8 reduced motion: no debris and no lightning over 6 s (${any} nodes seen)`)
  await page.evaluate(() => GymLegend.finish()); await sleep(1200)
  ok(!errors.length, `L8 0 page errors (${errors.slice(0, 2)})`)
  await page.close()
}

await browser.close()
console.log(`qa-prd83-legenda: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
