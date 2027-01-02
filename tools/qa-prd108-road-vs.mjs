#!/usr/bin/env node
// qa-prd108-road-vs — PRD-108 (docs/prd/PRD-108-salah-vs-benar.md): "Situasi membingungkan: salah vs benar" on
// jalan-sim-abudhabi.html, two animations side by side (left wrong, right correct) per situation.
// L1 data (node): >= 8 situations; each side has steps that start at 0 with every key, rise strictly, end before the
//    duration and use only valid values; keyframes rise in time and never go backwards; only the wrong side has a
//    hit time, inside the duration; cost level is gagal or nilai; every source id exists with an https URL.
// L2 the rule each situation teaches, measured on the real animation geometry (browser, every 0.02 s), both sides:
//    the right side obeys it and the wrong side breaks it, at its hit time. The right side never overlaps another
//    road user; neither does the wrong one (a near miss, not a crash); the right side's lane changes follow the
//    app's order (interior mirror, that side's mirror and shoulder, signal on when it starts).
//      solid     no sideways move inside the solid-line zone (y 292-350)
//      stop      the stop is clear of the building entrance and the parked cars, 0-60 cm from the bay edge
//      ring      no crossing of the lane line inside the roundabout while a car is in the outer lane nearby
//      yield     when entering the ring, no car on the ring is approaching within 100 degrees
//      amb       the ambulance gets past and is never close behind the car in its lane; on the wrong side it is held up
//      bus       while the stop arm is out: never past the bus, stopped at least 5 m behind it
//      stopline  a standstill of >= 3 s with the nose behind the STOP line before crossing it
//      zebra     the car is never on the zebra while the pedestrian is on the road or at its edge
//    Each rule is proven able to fail: eight mutations of the data file (right side given the wrong behaviour) must
//    each be caught by that situation's own rule, not only by the overlap check.
// L3 UI at 390x844, 800x1280, 1280x800 and 844x390: 0 page errors, no sideways page scroll, every button >= 48 px,
//    the two views sit side by side (Salah left, Benar right); a chip loads its title, cost and sources; tapping a
//    step moves both sides to that time; Putar moves both cars, Jeda stops; the red ring shows only on the wrong side
//    around its hit time.
// L4 reduced motion: choosing a situation does not start it, the camera shows the whole scene, Putar plays at 0.7x.
// Usage: QA_BASE=http://127.0.0.1:8616 [QA_SHOTS=dir] node tools/qa-prd108-road-vs.mjs
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SH = process.env.QA_SHOTS || ''
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const PAGE = BASE + '/games/jalan-sim-abudhabi.html'
const DATA_FILE = 'games/uae/reloc-road-vs-data.js'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))

// ---------- L1 ----------
console.log('L1 data')
const src = fs.readFileSync(path.join(ROOT, DATA_FILE), 'utf8')
const ctx = { window: {} }; vm.createContext(ctx)
vm.runInContext(fs.readFileSync(path.join(ROOT, 'games/uae/reloc-road-data.js'), 'utf8'), ctx)
vm.runInContext(src, ctx)
const D = ctx.window.UAERoadVS, R = ctx.window.UAERoad
const RULES = ['solid', 'stop', 'ring', 'yield', 'amb', 'bus', 'stopline', 'zebra']
ok(!!D && Array.isArray(D.list) && D.list.length >= 8, 'UAERoadVS has ' + (D ? D.list.length : 0) + ' situations (>= 8)')
{
  const bad = [], ids = new Set(), SRC = Object.assign({}, R.src, D.src)
  const E = { l: ['front', 'center', 'mirL', 'mirR', 'shL', 'shR', 'left', 'right'], s: ['0', 'L', 'R', 'H'], g: ['P', 'R', 'N', 'D'], b: [0, 1], hb: [0, 1] }
  const kfOk = (kf, tag) => {
    if (!Array.isArray(kf) || !kf.length) { bad.push(tag + ' no kf'); return }
    kf.forEach((k, i) => {
      if (i && !(k[0] > kf[i - 1][0])) bad.push(tag + ' kf time not rising at ' + i)
      if (k[1] === -1 && i !== kf.length - 1) bad.push(tag + ' -1 not last')
      if (i && k[1] !== -1 && kf[i - 1][1] !== -1 && k[1] < kf[i - 1][1]) bad.push(tag + ' kf goes backwards at ' + i)
    })
  }
  ;(D.list || []).forEach(s => {
    if (ids.has(s.id)) bad.push('duplicate ' + s.id); ids.add(s.id)
    if (!['rb', 'road'].includes(s.scene)) bad.push(s.id + ' scene')
    if (!RULES.includes(s.rule)) bad.push(s.id + ' rule ' + s.rule)
    if (!s.q || !s.key || !s.cost || !s.cost.t || !D.lv[s.cost.lv]) bad.push(s.id + ' text or cost level')
    ;['bad', 'good'].forEach(k => {
      const x = s[k], st = x.steps, tag = s.id + ' ' + k
      if (!st.length || st[0].t !== 0) bad.push(tag + ' first step not at 0')
      ;['l', 's', 'g', 'b', 'hb', 'v'].forEach(q => { if (st[0][q] == null) bad.push(tag + ' first step lacks ' + q) })
      st.forEach((y, i) => {
        if (i && !(y.t > st[i - 1].t)) bad.push(tag + ' step ' + i + ' time not rising')
        if (!(y.t < s.dur)) bad.push(tag + ' step ' + i + ' after the end')
        if (!y.a || !y.d) bad.push(tag + ' step ' + i + ' text')
        for (const q in E) if (y[q] != null && !E[q].includes(y[q])) bad.push(tag + ' step ' + i + ' ' + q + '=' + y[q])
      })
      kfOk(x.kf, tag); (x.others || []).forEach((o, j) => kfOk(o.kf, tag + ' other ' + j))
      if (k === 'good' && x.hit != null) bad.push(tag + ' has a hit')
      if (k === 'bad' && !(x.hit > 0 && x.hit < s.dur)) bad.push(tag + ' hit time')
    })
    if (s.bus) kfOk(s.bus.kf, s.id + ' bus')
    if (!s.src || s.src.length < 2) bad.push(s.id + ' fewer than 2 sources')
    ;(s.src || []).forEach(k => { if (!SRC[k] || !/^https:\/\//.test(SRC[k].u)) bad.push(s.id + ' source ' + k) })
  })
  ok(!bad.length, 'every situation, side, step, keyframe and source is valid' + (bad.length ? ': ' + bad.slice(0, 6).join(' | ') : ''))
  ok(RULES.every(r => D.list.some(s => s.rule === r)), 'all eight rules are taught (' + D.list.map(s => s.rule).join(', ') + ')')
}

// ---------- browser helpers ----------
const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
async function open(vp, opts = {}) {
  const p = await browser.newPage(), errs = []
  p.on('pageerror', e => errs.push(e.message))
  p.on('console', m => { if (m.type() === 'error' && !/favicon|net::ERR/.test(m.text())) errs.push(m.text()) })
  if (opts.mutate) {
    // the service worker would answer from its cache and the mutated file would never load
    await p.setBypassServiceWorker(true)
    await p.setRequestInterception(true)
    p.on('request', r => {
      if (r.url().includes('reloc-road-vs-data.js')) {
        let body = src
        for (const [a, b] of opts.mutate) { if (!body.includes(a)) throw new Error('mutation anchor missing: ' + a); body = body.replace(a, b) }
        r.respond({ status: 200, contentType: 'application/javascript', body })
      } else r.continue()
    })
  }
  if (opts.reduce) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.setViewport(vp)
  await p.goto(PAGE, { waitUntil: 'networkidle0', timeout: 60000 })
  return { p, errs }
}

// the rule checker runs inside the page on the real SVG paths; returns problems per side
async function audit(p, id) {
  return p.evaluate((id) => {
    const info = UAERoadVSUI.open(id), sc = UAERoadVS.list.find(s => s.id === id), res = {}
    const norm = a => ((a % 360) + 540) % 360 - 180
    const obb = (o, m) => {
      const r = o.ang * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), w = o.w / 2 + m, h = o.h / 2 + m
      return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [o.x + x * c - y * s, o.y + x * s + y * c])
    }
    const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    const hit = (A, B) => {
      for (const P of [A, B]) for (let i = 0; i < 4; i++) {
        const a = P[i], b = P[(i + 1) % 4], nx = b[1] - a[1], ny = a[0] - b[0]
        const pa = A.map(q => q[0] * nx + q[1] * ny), pb = B.map(q => q[0] * nx + q[1] * ny)
        if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false
      }
      return true
    }
    const nose = a => ({ x: a.x + Math.sin(a.ang * Math.PI / 180) * a.h / 2, y: a.y - Math.cos(a.ang * Math.PI / 180) * a.h / 2 })
    const th = (x, y) => Math.atan2(y - 200, x - 200) * 180 / Math.PI
    for (const k of ['bad', 'good']) {
      const out = [], S = []
      for (let t = 0; t <= info.dur + 1e-9; t += 0.02) S.push({ t, a: UAERoadVSUI.at(k, t) })
      // overlaps with other road users (both sides: a near miss is drawn, never a crash)
      S.forEach(s => s.a.others.forEach((o, j) => { if (o.on && hit(obb(s.a, 0.5), obb(o, o.k === 'ped' ? 0 : 0.5))) out.push('overlaps ' + o.k + ' ' + j + ' at t=' + s.t.toFixed(2)) }))
      // lane changes on the right side: same order as the trainer
      if (k === 'good') {
        let last = null, prevEnd = 0
        const looks = (t0, t1) => new Set(S.filter(s => s.t >= t0 - 1e-9 && s.t <= t1 + 1e-9).map(s => s.a.st.l))
        for (let i = 1; i < S.length; i++) {
          const a = S[i].a, r = Math.hypot(a.x - 200, a.y - 200), ax = norm(Math.round(norm(a.ang) / 90) * 90), dev = norm(a.ang - ax)
          if (info.scene === 'rb' && r < 95) { last = null; continue }
          if (Math.abs(dev) <= 2) {
            const lat = Math.abs(ax) === 180 || ax === 0 ? a.x : a.y
            if (last && last.end && last.ax === ax && Math.abs(lat - last.lat) >= 3) {
              const rs = ax === 0 ? 1 : Math.abs(ax) === 180 ? -1 : ax === 90 ? 1 : -1, side = (lat - last.lat) * rs > 0 ? 'R' : 'L'
              const seen = looks(prevEnd, last.t), kerb = id === 'vs-penuh' && side === 'R'
              const need = kerb ? ['center', 'mir' + side] : ['center', 'mir' + side, 'sh' + side]
              const miss = need.filter(q => !seen.has(q)), sig = UAERoadVSUI.at(k, last.t).st.s
              if (miss.length || sig !== side) out.push('lane change ' + side + ' at t=' + last.t.toFixed(2) + ': missing ' + miss.join(',') + (sig !== side ? ' signal=' + sig : ''))
              prevEnd = S[i].t
            }
            last = { ax, lat, t: S[i].t, end: false }
          } else if (last && !last.end) last.end = true
        }
      }
      const hitT = sc.bad.hit, nearHit = s => Math.abs(s.t - hitT) <= 1.0
      const broke = []   // moments the rule is broken
      if (sc.rule === 'solid') S.forEach((s, i) => { if (i && s.a.y >= 292 && s.a.y <= 350 && Math.abs(s.a.x - S[i - 1].a.x) > 0.05) broke.push(s.t) })
      if (sc.rule === 'stop') {
        const e = S[S.length - 1].a, gap = (258 - (e.x + e.w / 2)) * 0.13
        const onDrive = hit(obb(e, 0), box(230, sc.feat.drive[0], 400, sc.feat.drive[1]))
        if (onDrive || !(gap > 0 && gap <= 0.6) || Math.abs(e.ang) > 3) broke.push(info.dur)
        res[k + 'Gap'] = gap
      }
      if (sc.rule === 'ring') S.forEach((s, i) => {
        if (!i) return
        const r0 = Math.hypot(S[i - 1].a.x - 200, S[i - 1].a.y - 200), r1 = Math.hypot(s.a.x - 200, s.a.y - 200)
        if (r0 < 74 && r1 >= 74) s.a.others.forEach(o => { if (o.on && Math.hypot(o.x - 200, o.y - 200) < 88 && Math.hypot(o.x - s.a.x, o.y - s.a.y) < 45) broke.push(s.t) })
      })
      if (sc.rule === 'ring') { let turn = 0, inRing = false; S.forEach((s, i) => { const r = Math.hypot(s.a.x - 200, s.a.y - 200); if (i && r < 60 && inRing) turn += norm(th(S[i - 1].a.x, S[i - 1].a.y) - th(s.a.x, s.a.y)); inRing = r < 60 }); res[k + 'Turn'] = Math.round(turn) }
      if (sc.rule === 'yield') S.forEach((s, i) => {
        if (!i) return
        const r0 = Math.hypot(S[i - 1].a.x - 200, S[i - 1].a.y - 200), r1 = Math.hypot(s.a.x - 200, s.a.y - 200)
        if (r0 >= 88 && r1 < 88) {
          const me = th(s.a.x, s.a.y)
          s.a.others.forEach(o => { if (!o.on || Math.hypot(o.x - 200, o.y - 200) > 92) return; const up = norm(th(o.x, o.y) - me); if (up > 0 && up <= 100) broke.push(s.t) })
        }
      })
      if (sc.rule === 'amb') {
        const amb = j => S.map(s => s.a.others[j]), j = S[0].a.others.findIndex(o => o.k === 'amb'), A = amb(j)
        const passed = S.some((s, i) => A[i].on && A[i].y < s.a.y - 10)
        let held = 0; S.forEach((s, i) => { if (i && A[i].on && A[i].y > s.a.y && Math.abs(A[i].x - s.a.x) < 8 && Math.hypot(A[i].x - A[i - 1].x, A[i].y - A[i - 1].y) < 0.01) held += 0.02 })
        if (!passed || held > 1) broke.push(hitT)
        // never in the ambulance's lane with it close behind (< 20 px, 2.6 m, bumper to bumper)
        S.forEach((s, i) => { const q = A[i]; if (q.on && Math.abs(q.x - s.a.x) < 8 && q.y > s.a.y && q.y - s.a.y - (q.h + s.a.h) / 2 < 20) broke.push(s.t) })
        res[k + 'Held'] = +held.toFixed(1)
      }
      if (sc.rule === 'bus') S.forEach(s => {
        const b = s.a.others.find(o => o.k === 'bus'); if (!b || !b.arm) return
        const front = b.y - b.h / 2, rear = b.y + b.h / 2, n = nose(s.a)
        if (n.y < front) broke.push(s.t)
        else if (Math.abs(s.a.x - b.x) < 8 && n.y - rear < 38.5 && n.y > rear - 1) broke.push(s.t)
      })
      if (sc.rule === 'stopline') {
        const line = sc.feat.cross + 44, cross = S.find(s => nose(s.a).y < line)
        let best = 0, run = 0
        S.forEach((s, i) => { if (cross && s.t > cross.t) return; const still = i && Math.hypot(s.a.x - S[i - 1].a.x, s.a.y - S[i - 1].a.y) < 0.01; run = still && nose(s.a).y >= line + 3.5 ? run + 0.02 : 0; best = Math.max(best, run) })
        if (best < 2.98) broke.push(cross ? cross.t : 0)
        res[k + 'Still'] = +best.toFixed(2)
      }
      if (sc.rule === 'zebra') S.forEach(s => {
        const z = sc.feat.zebra, top = s.a.y - s.a.h / 2, bot = s.a.y + s.a.h / 2
        if (bot < z - 10 || top > z + 10) return
        s.a.others.forEach(o => { if (o.on && o.k === 'ped' && o.x > 141 && o.x < 236 && Math.abs(o.y - z) < 12) broke.push(s.t) })
      })
      if (k === 'good' && broke.length) out.unshift('rule ' + sc.rule + ' broken at t=' + broke[0].toFixed(2))
      if (k === 'bad' && !broke.some(t => sc.rule === 'stop' || sc.rule === 'stopline' || sc.rule === 'amb' || Math.abs(t - hitT) <= 1.0)) out.push('rule ' + sc.rule + ' not broken near the hit at t=' + hitT + (broke.length ? ' (first at ' + broke[0].toFixed(2) + ')' : ''))
      res[k] = [...new Set(out)].slice(0, 4)
    }
    return res
  }, id)
}

// ---------- L2 ----------
console.log('L2 each rule on the animation geometry: right side keeps it, wrong side breaks it')
{
  const { p, errs } = await open({ width: 1280, height: 800 })
  const ids = await p.evaluate(() => UAERoadVSUI.ids())
  for (const id of ids) {
    const r = await audit(p, id), rule = D.list.find(s => s.id === id).rule
    const extra = Object.keys(r).filter(k => !['bad', 'good'].includes(k)).map(k => k + ' ' + r[k]).join(', ')
    ok(!r.good.length, id + ' (' + rule + ') right side keeps the rule, no overlap, lane changes in order' + (extra ? ' [' + extra + ']' : '') + (r.good.length ? ' -> ' + r.good.join(' | ') : ''))
    ok(!r.bad.length, id + ' (' + rule + ') wrong side breaks the rule at its hit, near miss without overlap' + (r.bad.length ? ' -> ' + r.bad.join(' | ') : ''))
  }
  ok(!errs.length, '0 page errors while auditing' + (errs.length ? ': ' + errs[0] : ''))
  await p.close()
}
console.log('L2 mutations of the right side must be caught')
{
  const M = [
    ['vs-lajur: cuts across the solid lines', 'vs-lajur', [["p: 'M211 420 L211 251.85 A53 53 0 1 0 148.15 189 L-20 189',\n        kf: [[0, 0], [3.4, 110]", "p: 'M211 420 L211 352 C211 328 239 326 239 302 L239 271 A81 81 0 0 0 271 239 L420 239',\n        kf: [[0, 0], [3.4, 110]"]]],
    ['vs-penuh: stops in front of the building entrance', 'vs-penuh', [['M216 420 L216 150 C216 124 247 126 247 100 L247 96', 'M216 420 L216 290 C216 266 247 270 247 247']]],
    ['vs-terlewat: leaves across the outer lane', 'vs-terlewat', [[' A53 53 0 0 0 251.85 211 A53 53 0 0 0 148.15 189 L-20 189', ' L-20 189'], ['[10.4, 396], [16.4, 729], [18.4, -1]', '[10.4, 396], [11.6, 440], [13.4, -1]']]],
    ['vs-sein: enters in front of the signalling car', 'vs-sein', [['[4.2, 101], [7.8, 101], [9.4, 175]', '[4.2, 101], [4.8, 101], [6.4, 175]']]],
    ['vs-ambulans: stays in the ambulance lane', 'vs-ambulans', [['M188 420 L188 300 C188 272 216 272 216 244 L216 -20', 'M188 420 L188 -20'], ['[4.6, 178], [7.0, 236], [9.5, 330], [12, -1]', '[4.6, 160], [7.0, 160], [9.5, 160], [12, 160]']]],
    ['vs-bus: stops closer than 5 m', 'vs-bus', [['[4.4, 180], [11.6, 180]', '[4.4, 196], [11.6, 196]']]],
    ['vs-stop: rolls through the STOP line', 'vs-stop', [['[3.6, 194], [7.6, 194], [10, 440]', '[3.6, 194], [4.4, 198], [10, 440]']]],
    ['vs-zebra: drives onto the zebra', 'vs-zebra', [['[4.2, 220], [9.4, 220], [12, 440]', '[4.2, 244], [9.4, 250], [12, 440]']]]
  ]
  for (const [name, id, mut] of M) {
    const { p } = await open({ width: 1280, height: 800 }, { mutate: mut })
    const r = await audit(p, id)
    const rule = D.list.find(s => s.id === id).rule, own = r.good.find(x => x.startsWith('rule ' + rule))
    ok(!!own, 'caught by its own rule: ' + name + ' -> ' + (own || 'NOT CAUGHT (' + (r.good[0] || 'nothing') + ')'))
    await p.close()
  }
}

// ---------- L3 ----------
console.log('L3 UI at four sizes')
for (const vp of [{ width: 390, height: 844 }, { width: 800, height: 1280 }, { width: 1280, height: 800 }, { width: 844, height: 390 }]) {
  const { p, errs } = await open(vp)
  await p.evaluate(() => document.getElementById('road-vs').scrollIntoView())
  await p.click('[data-vsscn="vs-bus"]'); await sleep(300)
  const r = await p.evaluate(() => {
    const small = [...document.querySelectorAll('#road-vs button, #road-vs a')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 48).map(b => b.textContent.trim().slice(0, 30))
    const L = document.querySelector('.rd-vs-bad'), G = document.querySelector('.rd-vs-good'), l = L.getBoundingClientRect(), g = G.getBoundingClientRect()
    const sl = L.querySelector('svg').getBoundingClientRect(), sg = G.querySelector('svg').getBoundingClientRect()
    const s = UAERoadVS.list.find(x => x.id === 'vs-bus')
    return { small, over: document.documentElement.scrollWidth - innerWidth, title: document.getElementById('vs-title').textContent, pressed: document.querySelector('[data-vsscn="vs-bus"]').getAttribute('aria-pressed'),
      tags: [L.querySelector('.rd-vs-tag').textContent, G.querySelector('.rd-vs-tag').textContent], side: l.right <= g.left + 1 && Math.abs(l.top - g.top) < 2, w: [Math.round(sl.width), Math.round(sg.width)],
      cost: document.getElementById('vs-cost').textContent, lv: D_lv(s), links: document.querySelectorAll('#vs-src a[href^="https://"]').length, nsrc: s.src.length }
    function D_lv(s) { return UAERoadVS.lv[s.cost.lv] }
  })
  const tag = vp.width + 'x' + vp.height
  ok(!r.small.length, tag + ': every button and link >= 48 px' + (r.small.length ? ' (' + r.small.slice(0, 3).join(' | ') + ')' : ''))
  ok(r.over <= 1, tag + ': no sideways page scroll (' + r.over + ' px)')
  ok(r.side && r.tags[0] === 'Salah' && r.tags[1] === 'Benar' && r.w[0] >= 140 && r.w[0] === r.w[1], tag + ': Salah left, Benar right, side by side, ' + r.w.join(' and ') + ' px wide')
  ok(r.title === 'Bus sekolah berhenti' && r.pressed === 'true' && r.cost.startsWith(r.lv) && r.links === r.nsrc, tag + ': chip loads title, cost (' + r.lv + ') and ' + r.links + ' source links')
  if (SH) { const el = await p.$('.rd-vs'); await el.screenshot({ path: path.join(SH, 'prd108-' + tag + '.png') }) }
  if (vp.width === 390) {
    const st = await p.evaluate(() => {
      const s = UAERoadVS.list.find(x => x.id === 'vs-bus'), i = s.bad.steps.findIndex(x => x.a.startsWith('Bahaya'))
      document.querySelector('[data-vsstep="bad:' + i + '"]').click()
      const t = UAERoadVSUI.state().t, gi = s.good.steps.reduce((m, x, n) => x.t <= t + 1e-6 ? n : m, 0)
      const ring = [...document.querySelectorAll('.rd-vs-hit')].map(n => ({ side: n.closest('[data-vsside]').dataset.vsside, vis: n.style.visibility !== 'hidden' }))
      return { t, want: s.bad.steps[i].t, playing: UAERoadVSUI.state().playing, nowBad: document.getElementById('vs-now-bad').textContent, nowGood: document.getElementById('vs-now-good').textContent, wantBad: s.bad.steps[i].a, wantGood: s.good.steps[gi].a, ring }
    })
    ok(Math.abs(st.t - st.want) < 1e-9 && !st.playing && st.nowBad === st.wantBad && st.nowGood === st.wantGood, 'tapping a wrong-side step moves both sides to t=' + st.want + ': "' + st.nowBad + '" | "' + st.nowGood + '"')
    ok(st.ring.length === 1 && st.ring[0].side === 'bad' && st.ring[0].vis, 'the red ring shows on the wrong side only, at its hit time')
    await p.evaluate(() => UAERoadVSUI.seek(0.5))
    const ring0 = await p.$eval('.rd-vs-hit', n => n.style.visibility)
    ok(ring0 === 'hidden', 'and is hidden away from it')
    const tr0 = await p.evaluate(() => [...document.querySelectorAll('.rd-vs .rd-mine')].map(n => n.getAttribute('transform')))
    await p.click('#vs-play'); await sleep(1200)
    const s1 = await p.evaluate(() => UAERoadVSUI.state()), tr1 = await p.evaluate(() => [...document.querySelectorAll('.rd-vs .rd-mine')].map(n => n.getAttribute('transform')))
    ok(s1.playing && tr1[0] !== tr0[0] && tr1[1] !== tr0[1], 'Putar moves both cars')
    await p.click('#vs-play'); const tA = (await p.evaluate(() => UAERoadVSUI.state())).t; await sleep(500); const tB = (await p.evaluate(() => UAERoadVSUI.state())).t
    ok(tA === tB, 'Jeda stops the clock (' + tA.toFixed(2) + ' = ' + tB.toFixed(2) + ')')
  }
  ok(!errs.length, tag + ': 0 page errors' + (errs.length ? ': ' + errs[0] : ''))
  await p.close()
}

// ---------- L4 ----------
console.log('L4 reduced motion')
{
  const { p, errs } = await open({ width: 390, height: 844 }, { reduce: true })
  await p.click('[data-vsscn="vs-stop"]'); await sleep(400)
  const s0 = await p.evaluate(() => ({ st: UAERoadVSUI.state(), vb: document.getElementById('vs-svg-bad').getAttribute('viewBox') }))
  ok(!s0.st.playing && s0.st.t === 0, 'choosing a situation does not start it')
  ok(s0.vb === '0 0 400 400' && !s0.st.zoom, 'the camera shows the whole scene')
  await p.click('#vs-play'); const w0 = Date.now(); await sleep(1500)
  const t1 = await p.evaluate(() => UAERoadVSUI.state().t), el = (Date.now() - w0) / 1000
  ok(t1 > 0.45 * el && t1 < 0.85 * el, 'Putar still plays, at about 0.7x (' + t1.toFixed(2) + ' s of animation in ' + el.toFixed(2) + ' s)')
  ok(!errs.length, '0 page errors' + (errs.length ? ': ' + errs[0] : ''))
  await p.close()
}

await browser.close()
console.log(`\n${pass} pass, ${fail} fail`)
process.exit(fail ? 1 : 0)
