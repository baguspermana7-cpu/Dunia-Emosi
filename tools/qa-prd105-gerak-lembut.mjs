// qa-prd105-gerak-lembut.mjs — PRD-105: attack effects still show when the device asks for reduced motion (owner
// 2026-12-21 tablet photos: "Serangan projectile vfx dll nggak keluar", "banyak effect2 tidak keluar").
// Root cause proven before this gate: every battle module read prefers-reduced-motion as "no effects" (7 nodes instead of 56).
//   V1 Duel (gym and PvP), a right attack, reduced motion: a projectile node travels >= 40 % of the attacker-target way,
//      something lands on the target (a node within 60 px of its centre), the target card moves >= 2 px
//   V2 gentle is calm: no animation on .gc-arena / #gc-root (shake), no letterbox bars or vignette, at most 35 % of the
//      full nodes, flash peak <= .35
//   V3 Legenda, reduced: >= 3 chaos pieces (rock / bolt / ring) in 12 s, a right answer flies a projectile at the legend
//   V4 classic battle, reduced: BattleArena.attack flies a projectile from the attacker to the defender
//   V5 the parent setting (Ikuti perangkat / Penuh / Lembut): Penuh on a reduce device gives the full effect, it survives a reload
//   V7 0 page errors
//   QA_BASE=http://127.0.0.1:8616 QA_ONLY=V1,V3 node tools/qa-prd105-gerak-lembut.mjs     exit 1 on any FAIL
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }
const base = process.env.QA_BASE || 'http://127.0.0.1:8616', shots = process.env.QA_SHOTS
const ONLY = process.env.QA_ONLY ? process.env.QA_ONLY.split(',') : null, want = id => !ONLY || ONLY.includes(id)
const SIZES = (process.env.QA_SIZES || '800x1280,390x844,1280x800').split(',')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  FAIL ' + m) } }
const info = m => console.log('  .. ' + m)
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
const allErr = []

async function open (size, { reduce = true, motion = null } = {}) {
  const [w, h] = size.split('x').map(Number), ctx = await browser.createBrowserContext(), page = await ctx.newPage()
  page.errs = []
  page.on('pageerror', e => page.errs.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|net::ERR|404/i.test(m.text())) page.errs.push(m.text()) })
  await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await page.evaluateOnNewDocument(m => { try { if (!sessionStorage.getItem('q105')) { sessionStorage.setItem('q105', '1'); localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'lion', name: 'A' }, { animal: 'tiger', name: 'B' }])); localStorage.setItem('dunia-active-slot', '0'); if (m) localStorage.setItem('du-motion', m) } } catch (e) {} }, motion)
  await page.goto(base + '/games/gym-pokemon.html', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(1500)
  if (await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); return !!o && getComputedStyle(o).display !== 'none' })) { await page.click('#pkg-grid .pkg-card'); await sleep(700) }
  page.ctx = ctx
  return page
}
const tapEl = async (page, sel) => { const e = await page.waitForSelector(sel, { timeout: 15000 }); const r = await e.boundingBox(); await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2) }

// sample every node the attack adds (VFX.Poke nodes carry data-vfx; table effects are gc-flash / gc-ring / gc-spark)
const SAMPLER = `(() => {
  window.__base = new Set([...document.body.children]); window.__samp = []; window.__max = 0; window.__nid = window.__nid || 0
  window.__tick = setInterval(() => {
    const nodes = []
    for (const c of document.querySelectorAll('body > *, #gc-fx-layer > *')) {
      if (window.__base.has(c)) continue
      const cs = getComputedStyle(c); if (cs.display === 'none' || +cs.opacity < 0.05) continue
      const r = c.getBoundingClientRect(); if (!r.width && !r.height) continue
      if (!c.__qid) c.__qid = ++window.__nid
      nodes.push({ id: c.__qid, k: c.getAttribute('data-vfx') || String(c.className && c.className.baseVal !== undefined ? c.className.baseVal : c.className || c.tagName), x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, o: +cs.opacity })
    }
    const ar = document.querySelector('#gc-root .gc-arena'), rt = document.querySelector('#gc-root')
    const shake = [ar, rt].some(e => e && e.getAnimations().some(a => a.playState === 'running'))
    window.__max = Math.max(window.__max, nodes.length)
    window.__samp.push({ t: performance.now(), nodes, shake, tgt: (() => { const e = window.__tgtSel && document.querySelector(window.__tgtSel); return e ? e.getBoundingClientRect().toJSON() : null })() })   // by selector each tick: render() replaces the card, a stored element goes stale (read 0 px)
  }, 40)
})()`

async function duelAttack (page, pvp) {
  await tapEl(page, '#gm-mode [data-gm="card"]'); await sleep(500)
  await page.evaluate(p => GymCard._duel(TRAINERS[0].id, p ? 'pvp' : undefined), pvp); await sleep(3500)
  await page.waitForFunction(() => { const s = GymCard.state(); return s && s.phase === 'turn' && !GymCard.busy() && !document.querySelector('#gc-root .gc-over') && (s.active === 0 || !!document.querySelector('.gc-table.pvp')) }, { timeout: 40000 })
  await page.evaluate(() => { const st = GymCard.state(); st.players[st.active].active.star = 4; st.players[1 - st.active].guard = null; st.arena = null; GymCard._set(() => {}, false) }); await sleep(300)
  const act = await page.evaluate(() => GymCard.state().active)
  const me = act === 0 ? '#gc-root .gc-slot.me .gk' : '#gc-root .gc-slot.op .gk', op = act === 0 ? '#gc-root .gc-slot.op .gk' : '#gc-root .gc-slot.me .gk'
  const geo = await page.evaluate((a, b) => { const r = s => { const q = document.querySelector(s).getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 } }; window.__tgtSel = b; return { a: r(a), b: r(b) } }, me, op)
  await tapEl(page, me); await sleep(400)
  await tapEl(page, '.gc-over [data-act="pick"][data-i="1"]'); await page.waitForSelector('.gc-choice'); await sleep(200)
  const ans = await page.evaluate(() => GymCard.answer())
  await page.evaluate(SAMPLER)
  await tapEl(page, `.gc-choice[data-v="${ans}"]`)
  await sleep(2600)
  const s = await page.evaluate(() => { clearInterval(window.__tick); const at = (GymCard.state().log || []).filter(e => e.t === 'attack').pop(); return { samp: window.__samp, max: window.__max, correct: !!(at && at.correct) } })
  return { geo, ...s }
}
// how far along attacker -> target the furthest moving effect node got (a projectile), 0..1
function travel (samp, a, b) {
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1
  // the SAME node (id) must move along the line: progress span from its first to its last sample near the line. A node
  // that merely sits on the line (a card, a dimmer) moved 0 and does not count (the first version scored 82 % on the
  // old code from such a node)
  const lo = {}, hi = {}
  for (const f of samp) for (const n of f.nodes) {
    if (n.w > 400 || n.h > 400) continue   // full-screen layers (flash, vignette) are not projectiles
    const p = ((n.x - a.x) * (b.x - a.x) + (n.y - a.y) * (b.y - a.y)) / (L * L)
    const off = Math.abs((n.x - a.x) * (b.y - a.y) - (n.y - a.y) * (b.x - a.x)) / L
    if (off < 120 && p > -0.1 && p < 1.1) { lo[n.id] = Math.min(lo[n.id] ?? 9, p); hi[n.id] = Math.max(hi[n.id] ?? -9, p) }
  }
  let best = 0
  for (const id in lo) best = Math.max(best, hi[id] - lo[id])
  return best
}
const landed = (samp, b) => samp.some(f => f.nodes.some(n => n.w < 400 && Math.hypot(n.x - b.x, n.y - b.y) < 60))
const moved = samp => { const r = samp.map(f => f.tgt).filter(Boolean); if (r.length < 2) return 0; return Math.max(...r.map(q => Math.hypot(q.x - r[0].x, q.y - r[0].y))) }

if (want('V1') || want('V2')) {
  for (const size of SIZES) for (const pvp of [false, true]) {
    if (pvp && size !== '800x1280') continue
    const tag = `${size} ${pvp ? 'PvP' : 'gym'}`
    const p = await open(size, { reduce: true })
    try {
      const r = await duelAttack(p, pvp)
      const tr = travel(r.samp, r.geo.a, r.geo.b), hit = landed(r.samp, r.geo.b), mv = moved(r.samp)
      if (want('V1')) ok(r.correct && tr >= 0.4 && hit && mv >= 2, `V1 ${tag} reduced motion (right answer ${r.correct}): a projectile travels ${(tr * 100).toFixed(0)} % of the way (>= 40), lands on the target ${hit}, the target moves ${mv.toFixed(1)} px (>= 2); ${r.max} nodes`)
      if (shots) await p.screenshot({ path: `${shots}/v1-${size}-${pvp ? 'pvp' : 'gym'}.png` })
      if (want('V2')) {
        const shake = r.samp.some(f => f.shake), bars = r.samp.some(f => f.nodes.some(n => n.k === 'sig-bar' || n.k === 'sig-vignette'))
        const flashPeak = Math.max(0, ...r.samp.flatMap(f => f.nodes.filter(n => n.k === 'gc-flash' || n.k === 'sig-flash').map(n => n.o)))
        let fp = await open(size, { reduce: false }), full = 0
        try {
          let fr = await duelAttack(fp, pvp)
          // a wrong answer is a miss (a small whiff): it is not the full attack to compare with, so take one more duel
          if (!fr.correct) { info(`V2 ${tag} full run answered wrong (a miss), one more duel`); await fp.ctx.close(); fp = await open(size, { reduce: false }); fr = await duelAttack(fp, pvp) }
          full = fr.correct ? fr.max : 0; const top = fr.samp.reduce((m, f) => f.nodes.length > m.nodes.length ? f : m, { nodes: [] }), kinds = {}; top.nodes.forEach(n => { const k = String(n.k).split(':')[0].split(' ')[0]; kinds[k] = (kinds[k] || 0) + 1 }); info(`V2 ${tag} FULL busiest frame: ${JSON.stringify(kinds)}; motion ${JSON.stringify(await fp.evaluate(() => window.DuniaMotion ? [DuniaMotion.level(), DuniaMotion.source()] : null))}; log ${JSON.stringify(await fp.evaluate(() => (GymCard.state().log || []).slice(-3)))}`.slice(0, 600)) } catch (e) { full = 0; info('V2 full threw ' + e.message) }
        allErr.push(...fp.errs); await fp.ctx.close()
        { const top = r.samp.reduce((m, f) => f.nodes.length > m.nodes.length ? f : m, { nodes: [] }), kinds = {}; top.nodes.forEach(n => { const k = String(n.k).split(':')[0].split(' ')[0]; kinds[k] = (kinds[k] || 0) + 1 }); info(`V2 ${tag} gentle, busiest frame: ${JSON.stringify(kinds)}`) }
        ok(!shake && !bars && flashPeak <= 0.36 && r.max > 0 && r.max <= Math.max(8, full * 0.35), `V2 ${tag} gentle is calm: shake ${shake}, letterbox/vignette ${bars}, flash peak ${flashPeak.toFixed(2)} (<= .35), nodes ${r.max} of full ${full} (<= 35 %)`)
      }
    } catch (e) { ok(false, `V1 ${tag} threw ${String(e.message).split('\n')[0].slice(0, 160)}`) }
    ok(p.errs.length === 0, `V7 ${tag} 0 page errors ${p.errs.slice(0, 2)}`); allErr.push(...p.errs)
    await p.ctx.close()
  }
}

if (want('V3')) {
  for (const size of ['800x1280', '1280x800']) {
    const p = await open(size, { reduce: true })
    try {
      await p.evaluate(() => {
        let host = document.getElementById('gl-host')
        if (!host) { host = document.createElement('div'); host.id = 'gl-host'; host.style.cssText = 'position:fixed;inset:0;z-index:9999'; document.body.appendChild(host) }
        const img = typeof pokeSpriteAlt2 === 'function' ? pokeSpriteAlt2('pikachu') : ''
        const players = [{ name: 'Kamu', img, type: 'electric' }, { name: 'Misty', img: typeof pokeSpriteAlt2 === 'function' ? pokeSpriteAlt2('staryu') : '', type: 'water', cpu: { acc: 0.7, ms: [4000, 9000] } }]
        window.__glRes = null
        GymLegend.run({ host, players, slug: 'moltres', type: 'fire', n: 0, mathQ: () => ({ q: '3 + 1 = ?', ans: 4, choices: [2, 4, 7] }) }).then(r => { window.__glRes = r })
      })
      await p.waitForFunction(() => GymLegend.state() && GymLegend.state().live, { timeout: 10000 })
      // chaos pieces over 12 s
      const seen = await p.evaluate(async () => { const kinds = new Set(); let n = 0; const known = new WeakSet()
        for (let i = 0; i < 120; i++) { await new Promise(r => setTimeout(r, 100)); for (const e of document.querySelectorAll('#gl-host .gl-fx > *')) { if (known.has(e)) continue; known.add(e); if (/gl-rock|gl-bolt|gl-ring|gl-orb|gl-spark|gl-chaos/.test(e.className)) { n++; kinds.add(e.className.split(' ')[0]) } } }
        return { n, kinds: [...kinds] } })
      ok(seen.n >= 3, `V3 ${size} reduced: the legend's chaos shows ${seen.n} pieces in 12 s (>= 3): ${seen.kinds.join(',')}`)
      // a right answer flies at the legend
      const geo = await p.evaluate(() => { const r = e => { const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 } }; return { a: r(document.querySelector('#gl-host .gl-p.p1')), b: r(document.querySelector('#gl-host .gl-legend')) } })
      await p.evaluate(SAMPLER)
      const ans = await p.evaluate(() => GymLegend.answer(0))
      await p.evaluate(a => { const b = [...document.querySelectorAll('#gl-host .gl-panel.bot button')].find(x => x.textContent.trim() === String(a)); if (b) b.click() }, ans)
      await sleep(900)
      const s = await p.evaluate(() => { clearInterval(window.__tick); return window.__samp })
      const tr = travel(s, geo.a, geo.b)
      ok(tr >= 0.4, `V3 ${size} reduced: a right answer flies a projectile ${(tr * 100).toFixed(0)} % of the way to the legend (>= 40)`)
      if (shots) await p.screenshot({ path: `${shots}/v3-${size}.png` })
      await p.evaluate(() => GymLegend.finish())
    } catch (e) { ok(false, `V3 ${size} threw ${String(e.message).split('\n')[0].slice(0, 160)}`) }
    ok(p.errs.length === 0, `V7 ${size} legend 0 page errors ${p.errs.slice(0, 2)}`); allErr.push(...p.errs)
    await p.ctx.close()
  }
}

if (want('V4')) {
  const p = await open('800x1280', { reduce: true })
  try {
    await p.evaluate(() => { try { localStorage.setItem('g13c_lastPackage', 'ash-kanto-base') } catch (e) {} })
    await p.evaluate(() => { const e = document.getElementById('gm-mode'); const b = e && e.querySelector('[data-gm="poke"]'); if (b) b.click() }); await sleep(600)
    const clickC = async sel => { const el = await p.waitForSelector(sel, { visible: true, timeout: 12000 }); await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(150); const b = await el.boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await sleep(500) }
    await clickC('.trainer-card'); await clickC('#gw-fight'); await clickC('.bm-card[data-mode="adventure"]'); await clickC('.tcf-cta-primary')
    try { await clickC('#adv-vs-skip') } catch (e) {}
    await p.waitForFunction(() => document.getElementById('action-btns') && getComputedStyle(document.getElementById('action-btns')).display === 'grid', { timeout: 20000 }); await sleep(900)
    const geo = await p.evaluate(() => { const f = [...document.querySelectorAll('.ba-fighter img, .ba-fighter')]; const r = e => { const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 } }
      const pl = document.querySelector('.ba-fighter-player img, .ba-fighter-player'), en = document.querySelector('.ba-fighter-enemy img, .ba-fighter-enemy'); return { a: r(pl), b: r(en) } })
    await p.evaluate(SAMPLER)
    await p.evaluate(() => BattleArena.attack('player', { type: 'fire', duration: 360 }, () => {}))
    await sleep(1200)
    const s = await p.evaluate(() => { clearInterval(window.__tick); return window.__samp })
    const tr = travel(s, geo.a, geo.b)
    ok(tr >= 0.4, `V4 classic battle reduced: the attack flies ${(tr * 100).toFixed(0)} % of the way (>= 40)`)
    if (shots) await p.screenshot({ path: `${shots}/v4.png` })
  } catch (e) { ok(false, `V4 threw ${String(e.message).split('\n')[0].slice(0, 160)}`) }
  ok(p.errs.length === 0, `V7 classic 0 page errors ${p.errs.slice(0, 2)}`); allErr.push(...p.errs)
  await p.ctx.close()
}

if (want('V5')) {
  // the parent's choice wins over the device, and is kept
  const p = await open('800x1280', { reduce: true, motion: 'full' })
  try {
    const lvl = await p.evaluate(() => window.DuniaMotion ? [DuniaMotion.level(), DuniaMotion.source()] : null)
    ok(lvl && lvl[0] === 'full' && lvl[1] === 'app-full', `V5 a reduce device with "Penuh" chosen plays full: ${JSON.stringify(lvl)}`)
    const r = await duelAttack(p, false)
    ok(r.max >= 40, `V5 ... and the attack is the full one: ${r.max} nodes (>= 40)`)
    await p.reload({ waitUntil: 'networkidle2' }); await sleep(800)
    ok(await p.evaluate(() => window.DuniaMotion && DuniaMotion.level() === 'full'), 'V5 the choice survives a reload')
  } catch (e) { ok(false, `V5 threw ${String(e.message).split('\n')[0].slice(0, 160)}`) }
  allErr.push(...p.errs); await p.ctx.close()
  const q = await open('800x1280', { reduce: false, motion: 'gentle' })
  try { const lvl = await q.evaluate(() => window.DuniaMotion ? [DuniaMotion.level(), DuniaMotion.source()] : null); ok(lvl && lvl[0] === 'gentle' && lvl[1] === 'app-gentle', `V5 a normal device with "Lembut" chosen plays gentle: ${JSON.stringify(lvl)}`) } catch (e) { ok(false, 'V5 gentle threw ' + e.message) }
  await q.ctx.close()
}

await browser.close()
console.log(`\nqa-prd105-gerak-lembut: ${pass} passed, ${fail} failed, page errors ${allErr.length}`)
process.exit(fail ? 1 : 0)
