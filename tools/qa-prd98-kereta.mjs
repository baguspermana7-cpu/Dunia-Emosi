// PRD-98 gate: train size proportions (P1,P2) + lane-change swipe (S1-S4), real browser.
//   QA_BASE=http://127.0.0.1:8741 node tools/qa-prd98-kereta.mjs
//   QA_GAMES=balapan-kereta,balapan-kereta-side,lokomotif-pemberani (default: all)
//   QA_SHOTS=<dir> writes <game>-<WxH>.png per viewport.
// Laws (each game states which apply):
//   P1 every vehicle drawn on a lane: body height within +-5 % of the lane target (G14_UNIFORM_H),
//      unless the sprite is height/width capped (then it may only be SMALLER, and the cap must be real).
//      Body height is measured HERE from the sprite's own pixels (alpha scan), not from game data.
//   P2 body boxes of vehicles in different lanes overlap < 10 % of the lane gap, and the nearer
//      (larger y) lane is drawn later (render order walked over the live stage tree).
//   S1 vertical swipe (CDP Input.dispatchTouchEvent, 60 px, 150 ms) from canvas, from the control
//      band (not a button) and from the HUD ticket: lane changes by exactly 1 in the swipe direction.
//   S2 a tap changes nothing.  S3 up/down buttons + arrow keys still change lane by 1.  S4 0 page errors.
import puppeteer from 'puppeteer'
import fs from 'fs'

const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8741').replace(/\/$/, '')
const GAMES = (process.env.QA_GAMES || 'balapan-kereta,balapan-kereta-side,lokomotif-pemberani').split(',')
const SHOTS = process.env.QA_SHOTS || ''
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const VPS = [[1000, 657], [844, 390], [390, 844]]
// 'Ignored attempt to cancel a touchstart' is a Chrome intervention the buttons' own ontouchstart preventDefault
// raises while a CDP touch is mid-gesture; it is not a page error and exists before and after PRD-98.
const IGNORE = /Ignored attempt to cancel a touchstart|favicon|net::ERR|Failed to load resource|pokemondb|showdown|AudioContext|autoplay/i
const sleep = ms => new Promise(r => setTimeout(r, ms))
const results = []   // {game, vp, law, ok, detail}
const rec = (game, vp, law, ok, detail) => { results.push({ game, vp, law, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${game} ${vp} ${law} ${detail}`) }

// ---- in-page helpers (serialised into the page) ----------------------------------------------
const PAGE_HELPERS = () => {
  // body height of a texture from its own pixels: visible box minus the narrow top (chimney/pantograph).
  window.__qaBody = (tex) => {
    const src = tex.source.resource, fr = tex.frame, res = tex.source.resolution || 1
    const sw = Math.round(fr.width * res), sh = Math.round(fr.height * res)
    const c = document.createElement('canvas'); c.width = sw; c.height = sh
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(src, Math.round(fr.x * res), Math.round(fr.y * res), sw, sh, 0, 0, sw, sh)
    const d = g.getImageData(0, 0, sw, sh).data
    const rowW = new Array(sh).fill(0); let y0 = -1, y1 = -1, minX = sw, maxX = -1
    for (let y = 0; y < sh; y++) {
      let a = -1, b = -1
      for (let x = 0; x < sw; x++) if (d[(y * sw + x) * 4 + 3] > 24) { if (a < 0) a = x; b = x }
      if (a >= 0) { rowW[y] = b - a + 1; if (y0 < 0) y0 = y; y1 = y; if (a < minX) minX = a; if (b > maxX) maxX = b }
    }
    if (y0 < 0) return null
    const wmax = Math.max(...rowW)
    let yt = y0; while (yt < y1 && rowW[yt] < 0.5 * wmax) yt++
    return { texH: sh / res, bodyH: (y1 - yt + 1) / res, visH: (y1 - y0 + 1) / res, visW: (maxX - minX + 1) / res, y1: y1 / res }
  }
  // render order: walk both nodes to their common ancestor, compare child positions (zIndex if sortable).
  window.__qaFront = (a, b) => {   // >0 when a is drawn AFTER (in front of) b
    const chain = n => { const o = []; for (; n; n = n.parent) o.unshift(n); return o }
    const A = chain(a), B = chain(b); let i = 0
    while (i < A.length && i < B.length && A[i] === B[i]) i++
    const par = A[i - 1], ca = A[i], cb = B[i]
    if (!ca || !cb) return 0
    const kids = par.children.map((k, idx) => ({ k, idx }))
    if (par.sortableChildren) kids.sort((p, q) => ((p.k.zIndex || 0) - (q.k.zIndex || 0)) || (p.idx - q.idx))
    return kids.findIndex(o => o.k === ca) - kids.findIndex(o => o.k === cb)
  }
}

async function launchPage(browser, game, w, h, errs, setupCfg) {
  const page = await browser.newPage()
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: true, isMobile: true })
  page.on('pageerror', e => errs.push('PE:' + e.message))
  page.on('console', m => { if (m.type() === 'error' && !IGNORE.test(m.text())) errs.push('CE:' + m.text()) })
  await page.evaluateOnNewDocument((cfg) => {
    let s = 20261220 >>> 0   // seeded Math.random: same NPC draw every run
    Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    try { localStorage.setItem('g14-tutorial-seen', '1'); localStorage.setItem('g15-tutorial-seen', '1') } catch (_) {}
    try { sessionStorage.setItem(cfg.key, JSON.stringify(cfg.value)) } catch (_) {}
  }, setupCfg)
  await page.goto(`${BASE}/games/${game}.html`, { waitUntil: 'domcontentloaded', timeout: 40000 })
  // ready, not a fixed wait: under load 1.8 s was too short and startRace met an unbuilt Pixi layer
  await page.waitForFunction(() => { try { return typeof L === 'undefined' || !!L.obstacles } catch (e) { return false } }, { timeout: 40000, polling: 200 })
  await sleep(600)
  await page.evaluate(PAGE_HELPERS)
  return page
}

async function touch(cdp, type, x, y) {
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] })
}
async function swipe(cdp, x, y, dy, ms = 150, steps = 6) {
  await touch(cdp, 'touchStart', x, y)
  for (let i = 1; i <= steps; i++) { await sleep(ms / steps); await touch(cdp, 'touchMove', x, y + dy * i / steps) }
  await touch(cdp, 'touchEnd', x, y + dy)
  await sleep(120)
}
async function tap(cdp, x, y) { await touch(cdp, 'touchStart', x, y); await sleep(50); await touch(cdp, 'touchEnd', x, y); await sleep(120) }

// ---- per-game adapters -----------------------------------------------------------------------
const ADAPT = {
  'balapan-kereta': {
    cfg: { key: 'g14Config', value: { level: 2, trainKey: 'w003', train: 'w003', difficulty: 'easy' } },
    laws: ['P1', 'P2', 'S'],
    start: async (page) => {
      await page.evaluate(() => {
        const t = (typeof TRAIN_MAP !== 'undefined' && TRAIN_MAP['w003']); if (t) S.trainCfg = { ...t, variant: 1 }
        startRace()
      })
      for (let i = 0; i < 60; i++) {
        await sleep(250)
        const ok = await page.evaluate(() => !!(S.running && L.playerCharImg && L.playerCharImg.texture && L.playerCharImg.height > 4 &&
          S.aiTrains.length && S.aiTrains.every(a => a.container._charImg && a.container._charImg.height > 4)))
        if (ok) return true
      }
      return false
    },
    lane: page => page.evaluate(() => S.lane),
    // keep the race alive and un-paused so a random crash/quiz cannot make a lane law flaky
    setLane: page => page.evaluate(() => { S.invincible = 1e9; S.hp = 3; S.lane = S.targetLane = 1; return S.running }),
    // trains: [{node(sprite), lane, y(container y)}], target body, laneYs
    trains: page => page.evaluate(() => {
      const mk = (spr, cont, lane) => ({ spr, cont, lane })
      const out = [mk(L.playerCharImg, L.player, S.targetLane)]
      S.aiTrains.forEach(a => { const c = a.container; if (c._charImg) out.push(mk(c._charImg, c, a.lane)) })
      const gaps = [laneYs[1] - laneYs[0], laneYs[2] - laneYs[1]]
      return window.__qaMeasure(out, G14_UNIFORM_H, laneYs, Math.min(...gaps))
    }),
    ui: { up: '#btn-up', dn: '#btn-dn' },
    hud: '#g14-ticket',
  },
}

// balapan-kereta-side: ONE rail, jump by tap, an AI "back lane" train drawn smaller for depth.
//   applies: P1' (AI body = depth(0.65) x player body, +-5 %), P2' (AI drawn BEHIND the player).
//   n/a: swipe (no lane change in this game), vertical-overlap (AI is a perspective copy by design).
ADAPT['balapan-kereta-side'] = {
  cfg: { key: 'g14-side-train', value: 'aeg_thomas' },
  laws: ['SIDE'],
  start: async (page) => {
    await page.evaluate(() => { try { localStorage.setItem('g14s-tutorial-seen', '1') } catch (_) {} })
    // Every AI candidate in the shipped pool is sprite-less (172 of 172), so buildAITrain's sprite branch
    // never runs on its own. Force it through the game's OWN buildAITrain: sole candidate = a world sprite.
    await page.evaluate(() => {
      window.TRAIN_CATS = [{ key: 'qa', trains: [{ key: 'qa_ai', spriteUrl: '../assets/train/world/003.webp', spriteHeight: 90, faces: 'left', bodyColor: '#475569' }] }]
      try { S.aiTrain && S.aiTrain.parent && S.aiTrain.parent.removeChild(S.aiTrain) } catch (_) {}
      buildAITrain()
    })
    for (let i = 0; i < 60; i++) {
      await sleep(250)
      const ok = await page.evaluate(() => !!(S.aiTrain && trainContainer &&
        trainContainer.children.some(c => c.texture && c.height > 4) && S.aiTrain.children.some(c => c.texture && c.height > 4)))
      if (ok) return true
    }
    return false
  },
  side: page => page.evaluate(() => {
    const ps = trainContainer.children.find(c => c.texture && c.height > 4)
    const as = S.aiTrain.children.find(c => c.texture && c.height > 4)
    const pm = window.__qaBody(ps.texture), am = window.__qaBody(as.texture)
    const player = pm.bodyH * Math.abs(ps.scale.y) * trainContainer.scale.y
    const ai = am.bodyH * Math.abs(as.scale.y) * S.aiTrain.scale.y
    const ps_i = stage.children.indexOf(S.aiTrain), pc_i = stage.children.indexOf(trainContainer)
    return { player: +player.toFixed(1), ai: +ai.toFixed(1), depth: S.aiTrain.scale.y, ratio: +(ai / player).toFixed(3), aiBehind: ps_i < pc_i }
  }),
}

// lokomotif-pemberani (g15): ONE player train, 3 lanes, swipe + tap-per-lane. applies: S1, S3, S4 and S2 for
// band/HUD starts (a tap on the canvas moves lane BY DESIGN in this game). n/a: P1/P2 (single train).
ADAPT['lokomotif-pemberani'] = {
  cfg: { key: 'g15Config', value: { level: 1 } },
  laws: ['S'],
  s2: ['band', 'hud'],
  start: async (page) => {
    await page.evaluate(() => { const c = document.querySelector('.tcard'); c && c.click() })   // pick the first train card
    for (let i = 0; i < 80; i++) { await sleep(250); if (await page.evaluate(() => typeof gameRunning !== 'undefined' && gameRunning && !mathQuizActive)) return true }
    return false
  },
  lane: page => page.evaluate(() => playerLane),
  setLane: async page => { await sleep(260); await page.evaluate(() => { playerLane = 1; _g15LastLane = 1; _g15LastSwitchAt = 0 }) },
  ui: { up: '#btn-up', dn: '#btn-dn' },
  hud: '#word-display',
}

const MEASURE = () => {
  window.__qaMeasure = (list, target, laneYs, minGap) => {
    const rows = list.map(t => {
      const m = window.__qaBody(t.spr.texture)
      const sc = Math.abs(t.spr.scale.y), sx = Math.abs(t.spr.scale.x)
      const bodyDraw = m.bodyH * sc, visDraw = m.visH * sc, visWdraw = m.visW * sx
      const settled = Math.abs(t.cont.y - laneYs[t.lane]) < 1.5
      const wheelY = t.cont.y   // sprite anchor puts the wheel line at the container origin
      return { lane: t.lane, settled, bodyDraw, visDraw, visWdraw, body: [wheelY - bodyDraw, wheelY], front: t.cont }
    })
    const p1 = rows.map(r => {
      const dev = (r.bodyDraw - target) / target
      const near = (v, ref) => Math.abs(v - ref) <= 0.05 * ref
      const capped = dev < -0.05 && (near(r.visDraw, 1.30 * minGap) || near(r.visWdraw, 0.60 * innerWidth))   // only the two real caps
      return { lane: r.lane, bodyDraw: +r.bodyDraw.toFixed(1), target, dev: +dev.toFixed(3), capped, ok: Math.abs(dev) <= 0.05 || capped }
    })
    const pairs = []
    for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i], b = rows[j]
      if (a.lane === b.lane || !a.settled || !b.settled) continue
      const lo = Math.max(a.body[0], b.body[0]), hi = Math.min(a.body[1], b.body[1])
      const overlap = Math.max(0, hi - lo)
      const gap = Math.abs(laneYs[a.lane] - laneYs[b.lane])
      const nearer = a.lane > b.lane ? a : b, farther = nearer === a ? b : a
      const order = window.__qaFront(nearer.front, farther.front)
      pairs.push({ lanes: [a.lane, b.lane], overlapPct: +(100 * overlap / gap).toFixed(1), nearerLater: order > 0 })
    }
    return { p1, pairs, target, minGap, laneYs: laneYs.map(Math.round) }
  }
}

// ---- run ---------------------------------------------------------------------------------------
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] })
for (const game of GAMES) {
  const ad = ADAPT[game]
  if (!ad) { console.log(`SKIP ${game}: no adapter`); continue }
  for (const [w, h] of VPS) {
    const vp = `${w}x${h}`
    const errs = []
    const page = await launchPage(browser, game, w, h, errs, ad.cfg)
    await page.evaluate(MEASURE)
    const started = await ad.start(page)
    if (!started) { rec(game, vp, 'START', false, 'race did not start / sprites not loaded'); await page.close(); continue }
    await sleep(400)
    const cdp = await page.createCDPSession()

    if (ad.laws.includes('SIDE')) {
      const m = await ad.side(page)
      rec(game, vp, 'P1', Math.abs(m.ratio - m.depth) <= 0.05 * m.depth, `AI body ${m.ai}px vs player body ${m.player}px ratio=${m.ratio} (depth target ${m.depth} +-5 %)`)
      rec(game, vp, 'P2', m.aiBehind, `AI drawn behind the player: ${m.aiBehind}`)
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${game}-${vp}.png` })
    }
    if (ad.laws.includes('P1') || ad.laws.includes('P2')) {
      // sample a few times (NPCs change lanes); P2 needs >=1 settled cross-lane pair per sample
      const p1all = [], pairsAll = []
      let target = 0
      for (let k = 0; k < 5; k++) {
        if (k === 1) await page.evaluate(() => { S.lane = S.targetLane = 0 }) // player to far lane -> player must be BEHIND nearer NPCs
        await sleep(700)
        const m = await ad.trains(page)
        target = m.target; p1all.push(...m.p1); pairsAll.push(...m.pairs)
      }
      const bad1 = p1all.filter(r => !r.ok)
      rec(game, vp, 'P1', bad1.length === 0 && p1all.length > 0, `target=${target} trains=${p1all.length} worst=${Math.max(...p1all.map(r => Math.abs(r.dev))).toFixed(3)} capped=${p1all.filter(r => r.capped).length}` + (bad1.length ? ` bad=${JSON.stringify(bad1.slice(0, 3))}` : ''))
      const bad2 = pairsAll.filter(p => p.overlapPct > 10 || !p.nearerLater)
      rec(game, vp, 'P2', bad2.length === 0 && pairsAll.length > 0, `pairs=${pairsAll.length} maxOverlap=${Math.max(0, ...pairsAll.map(p => p.overlapPct))}% orderViolations=${pairsAll.filter(p => !p.nearerLater).length}` + (bad2.length ? ` e.g.${JSON.stringify(bad2[0])}` : ''))
    }
    if (SHOTS && !ad.laws.includes('SIDE')) { if (ad.setLane) await ad.setLane(page); await sleep(600); await page.screenshot({ path: `${SHOTS}/${game}-${vp}.png` }) }

    if (ad.laws.includes('S')) {
      const pts = await page.evaluate((ui, hudSel) => {
        const isBtn = el => !!(el && el.closest('button, a, input, select, textarea'))
        const cr = document.querySelector('#ctrl-area, #hud-bottom')?.getBoundingClientRect()
        let band = null
        if (cr) for (let y = cr.bottom - 4; y > cr.top + 2 && !band; y -= 6) for (let x = innerWidth - 8; x > 8; x -= 6) { const el = document.elementFromPoint(x, y); if (el && !isBtn(el) && el.id !== 'pixi-canvas' && el.tagName !== 'CANVAS') { band = { x, y, el: el.id || el.className } ; break } }
        if (!band && cr) for (let y = cr.bottom - 4; y > cr.top + 2 && !band; y -= 6) for (let x = innerWidth - 8; x > 8; x -= 6) { const el = document.elementFromPoint(x, y); if (el && !isBtn(el)) { band = { x, y, el: el.id || el.className || el.tagName }; break } }
        const hr = hudSel && document.querySelector(hudSel)?.getBoundingClientRect()
        const hud = hr ? { x: hr.left + hr.width / 2, y: hr.top + hr.height / 2 } : null
        const bu = document.querySelector(ui.up).getBoundingClientRect(), bd = document.querySelector(ui.dn).getBoundingClientRect()
        return { canvas: { x: innerWidth * 0.55, y: innerHeight * 0.4 }, band, hud, up: { x: bu.left + bu.width / 2, y: bu.top + bu.height / 2 }, dn: { x: bd.left + bd.width / 2, y: bd.top + bd.height / 2 } }
      }, ad.ui, ad.hud)
      const cases = [['canvas', pts.canvas], ['band', pts.band], ['hud', pts.hud]].filter(c => c[1])
      const s1 = []
      for (const [name, p] of cases) for (const dir of [-1, 1]) {
        await ad.setLane(page); await sleep(150)
        const before = await ad.lane(page)
        if (name === 'hud' && dir < 0) continue   // ticket sits at the top edge: no room to swipe up from it
        const y0 = dir < 0 ? Math.max(p.y, 62) : Math.min(p.y, h - 62)
        await swipe(cdp, p.x, y0, dir * 60)
        const after = await ad.lane(page)
        s1.push({ from: name + (p.el ? `(${p.el})` : ''), dir: dir < 0 ? 'up' : 'down', before, after, ok: after - before === dir })
      }
      rec(game, vp, 'S1', s1.every(r => r.ok), s1.map(r => `${r.from}/${r.dir}:${r.before}>${r.after}${r.ok ? '' : ' X'}`).join(' '))
      const s2 = []
      for (const [name, p] of cases) { if (ad.s2 && !ad.s2.includes(name)) continue; await ad.setLane(page); const b = await ad.lane(page); await tap(cdp, p.x, p.y); const a = await ad.lane(page); s2.push({ name, ok: a === b }) }
      rec(game, vp, 'S2', s2.every(r => r.ok), s2.map(r => `${r.name}:${r.ok ? 'same' : 'MOVED'}`).join(' '))
      // S3 buttons (real touch on the button centre) + arrow keys
      const s3 = []
      await ad.setLane(page); let b = await ad.lane(page); await tap(cdp, pts.up.x, pts.up.y); let a = await ad.lane(page); s3.push(['btnUp', b, a, a - b === -1])
      await ad.setLane(page); b = await ad.lane(page); await tap(cdp, pts.dn.x, pts.dn.y); a = await ad.lane(page); s3.push(['btnDn', b, a, a - b === 1])
      await ad.setLane(page); b = await ad.lane(page); await page.keyboard.press('ArrowUp'); await sleep(100); a = await ad.lane(page); s3.push(['keyUp', b, a, a - b === -1])
      await ad.setLane(page); b = await ad.lane(page); await page.keyboard.press('ArrowDown'); await sleep(100); a = await ad.lane(page); s3.push(['keyDn', b, a, a - b === 1])
      const dbg = s3.every(r => r[3]) ? '' : ' ' + JSON.stringify(await page.evaluate(() => ({ running: typeof S !== 'undefined' ? S.running : gameRunning, at: document.elementFromPoint(innerWidth * 0.1, innerHeight * 0.9)?.id })))
      rec(game, vp, 'S3', s3.every(r => r[3]), s3.map(r => `${r[0]}:${r[1]}>${r[2]}${r[3] ? '' : ' X'}`).join(' ') + dbg)
    }
    await sleep(500)
    rec(game, vp, 'S4', errs.length === 0, errs.length ? errs.slice(0, 3).join(' | ') : '0 page errors')
    await cdp.detach().catch(() => {})
    await page.close()
  }
}
await browser.close()
const failed = results.filter(r => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
