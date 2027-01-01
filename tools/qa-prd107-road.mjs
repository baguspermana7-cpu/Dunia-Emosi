#!/usr/bin/env node
// qa-prd107-road — PRD-107 (docs/prd/PRD-107-latihan-tes-jalan.md): "Latihan tes jalan" on jalan-sim-abudhabi.html.
// L1 data (node): every scenario has steps that start at 0, rise strictly, end before its duration, use only valid
//    values (look, signal, gear, brake, parking brake, speed); the first step sets every key; keyframes rise in time,
//    never go backwards in distance, and -1 (path end) appears only last; every source id exists with an https URL;
//    the mixed route names existing scenarios; quiz distractors are unique.
// L2 the rules hold on the real animation geometry (browser, sampled every 0.01 s), per scenario:
//    - every lane change the car actually makes (leaves an axis heading and returns to the same heading within
//      90 px with >= 3 px sideways) is preceded, since the previous one, by the interior mirror, that side's mirror,
//      that side's shoulder check, and that side's signal is on when it starts (pulling in to the kerb in
//      'berhenti'/'parkir': interior mirror, side mirror, signal);
//    - entering a roundabout: right signal to turn right, left signal for straight, left and U-turn; leaving: right
//      signal; the filter never enters the ring;
//    - while waiting at a roundabout or the filter, the nose stays behind the give-way line;
//    - the car never overlaps another vehicle or the pedestrian (rotated rectangles) while that one is on screen;
//    - the car ends on the end of its path.
//    Each rule is proven able to fail: five mutations of the data file (a shoulder check removed, a signal removed, the
//    stop moved onto the kerb, the roundabout stop moved past the give-way line, the overtaken car slowed into the lane change) must each be caught.
// L3 'berhenti' and 'parkir' stop without touching the kerb or bay edge and at most 60 cm from it (1 px = 0.13 m).
// L4 UI at 390x844, 800x1280, 1280x800 and 844x390: 0 page errors, no sideways page scroll, every button in the
//    section >= 48 px tall; tapping a scenario chip presses it and loads its title; tapping a step moves the car to that
//    step's time and the dashboard shows that step's signal, eyes and gear; Putar moves the car, Jeda stops it; the
//    follow camera toggles the view box.
// L5 quiz: with Mode tebak on, the animation stops before the next step with three choices (one correct); a wrong
//    pick is marked and names the right answer, Lanjut resumes, a right pick says "Benar". Rute campuran plays its
//    parts in order and stops after the last.
// L6 reduced motion: choosing a scenario does not start it and the camera shows the whole scene; Putar still moves the
//    car, at 0.7x.
// Usage: QA_BASE=http://127.0.0.1:8616 [QA_SHOTS=dir] node tools/qa-prd107-road.mjs
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SH = process.env.QA_SHOTS || ''
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const PAGE = BASE + '/games/jalan-sim-abudhabi.html'
const DATA_FILE = 'games/uae/reloc-road-data.js'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))

// ---------- L1 ----------
console.log('L1 data')
const src = fs.readFileSync(path.join(ROOT, DATA_FILE), 'utf8')
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(src, ctx)
const D = ctx.window.UAERoad
ok(!!D && Array.isArray(D.scenarios) && D.scenarios.length >= 12, 'UAERoad has ' + (D ? D.scenarios.length : 0) + ' scenarios (>= 12)')
{
  const bad = [], ids = new Set()
  const E = { l: ['front', 'center', 'mirL', 'mirR', 'shL', 'shR', 'left', 'right'], s: ['0', 'L', 'R', 'H'], g: ['P', 'R', 'N', 'D'], b: [0, 1], hb: [0, 1] }
  const kfOk = (kf, tag) => {
    if (!Array.isArray(kf) || !kf.length) { bad.push(tag + ' no kf'); return }
    kf.forEach((k, i) => {
      if (i && !(k[0] > kf[i - 1][0])) bad.push(tag + ' kf time not rising at ' + i)
      if (k[1] === -1 && i !== kf.length - 1) bad.push(tag + ' -1 not last')
      if (i && k[1] !== -1 && kf[i - 1][1] !== -1 && k[1] < kf[i - 1][1]) bad.push(tag + ' kf goes backwards at ' + i)
    })
  }
  D.scenarios.forEach(s => {
    if (ids.has(s.id)) bad.push('duplicate ' + s.id); ids.add(s.id)
    if (!['rb', 'rbf', 'road'].includes(s.scene)) bad.push(s.id + ' scene')
    const st = s.steps
    if (!st.length || st[0].t !== 0) bad.push(s.id + ' first step not at 0')
    ;['l', 's', 'g', 'b', 'hb', 'v'].forEach(k => { if (st[0][k] == null) bad.push(s.id + ' first step lacks ' + k) })
    st.forEach((x, i) => {
      if (i && !(x.t > st[i - 1].t)) bad.push(s.id + ' step ' + i + ' time not rising')
      if (!(x.t < s.dur)) bad.push(s.id + ' step ' + i + ' after the end')
      if (!x.a || !x.d) bad.push(s.id + ' step ' + i + ' text')
      for (const k in E) if (x[k] != null && !E[k].includes(x[k])) bad.push(s.id + ' step ' + i + ' ' + k + '=' + x[k])
      if (x.v != null && !(x.v >= 0 && x.v <= 120)) bad.push(s.id + ' step ' + i + ' speed')
    })
    kfOk(s.kf, s.id); (s.others || []).forEach((o, j) => kfOk(o.kf, s.id + ' other ' + j))
    if (!s.src || !s.src.length) bad.push(s.id + ' no source')
    ;(s.src || []).forEach(k => { if (!D.src[k] || !/^https:\/\//.test(D.src[k].u)) bad.push(s.id + ' source ' + k) })
  })
  D.mix.parts.forEach(p => { if (!ids.has(p)) bad.push('mix part ' + p) })
  if (new Set(D.wrong).size !== D.wrong.length || D.wrong.length < 4) bad.push('quiz distractors')
  ;[D.rules.src, ...D.mistakes.src, ...D.facts.flatMap(f => f.src)].forEach(k => { if (!D.src[k]) bad.push('card source ' + k) })
  ok(!bad.length, 'every scenario, step, keyframe and source is valid' + (bad.length ? ': ' + bad.slice(0, 6).join(' | ') : ''))
  ok(D.rules.criteria.length === 15 && D.rules.danger.length === 5, 'Pasal 66 lists 15 criteria and Pasal 68 five car dangers (' + D.rules.criteria.length + ', ' + D.rules.danger.length + ')')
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
      if (r.url().includes('reloc-road-data.js')) {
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

// the rule checker runs inside the page on the real SVG paths
async function audit(p, id) {
  return p.evaluate((id) => {
    const info = UAERoadUI.open(id), sc = UAERoad.scenarios.find(s => s.id === id), out = []
    const curb = !!sc.curb, rb = info.scene !== 'road'
    const norm = a => { a = ((a % 360) + 540) % 360 - 180; return a }
    const obb = (o, m) => {
      const r = o.ang * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), w = o.w / 2 + m, h = o.h / 2 + m
      return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [o.x + x * c - y * s, o.y + x * s + y * c])
    }
    const hit = (A, B) => {
      for (const P of [A, B]) for (let i = 0; i < 4; i++) {
        const a = P[i], b = P[(i + 1) % 4], nx = b[1] - a[1], ny = a[0] - b[0]
        const pa = A.map(q => q[0] * nx + q[1] * ny), pb = B.map(q => q[0] * nx + q[1] * ny)
        if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false
      }
      return true
    }
    const samples = []
    let dist = 0, prev = null
    for (let t = 0; t <= info.dur + 1e-9; t += 0.01) {
      const a = UAERoadUI.at(t)
      if (prev) dist += Math.hypot(a.x - prev.x, a.y - prev.y)
      samples.push({ t, a, dist }); prev = a
    }
    // lane changes from geometry
    let lastAligned = null, prevEnd = 0, moves = 0, inside = false, entries = 0
    const axisOf = ang => { const ax = Math.round(norm(ang) / 90) * 90; return { ax: norm(ax), dev: norm(ang - ax) } }
    const looksBetween = (t0, t1) => { const set = new Set(); samples.forEach(s => { if (s.t >= t0 - 1e-9 && s.t <= t1 + 1e-9) set.add(s.a.st.l) }); return set }
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i], a = s.a, r = Math.hypot(a.x - 200, a.y - 200)
      const { ax, dev } = axisOf(a.ang), moving = i && s.dist - samples[i - 1].dist > 1e-6
      if (Math.abs(dev) <= 2) {
        const lat = Math.abs(ax) === 180 || ax === 0 ? a.x : a.y
        if (lastAligned && lastAligned.end && lastAligned.ax === ax && s.dist - lastAligned.dist <= 90 && Math.abs(lat - lastAligned.lat) >= 3 && (!rb || r > 95)) {
          const delta = lat - lastAligned.lat, rs = ax === 0 ? 1 : ax === 180 || ax === -180 ? -1 : ax === 90 ? 1 : -1
          const side = delta * rs > 0 ? 'R' : 'L', tStart = lastAligned.t, st = UAERoadUI.at(tStart).st
          const seen = looksBetween(prevEnd, tStart), need = curb && side === 'R' ? ['center', 'mir' + side] : ['center', 'mir' + side, 'sh' + side]
          const miss = need.filter(k => !seen.has(k))
          if (miss.length || st.s !== side) out.push('lane change ' + side + ' at t=' + tStart.toFixed(2) + ': missing ' + miss.join(',') + (st.s !== side ? ' signal=' + st.s : ''))
          moves++; prevEnd = s.t
        }
        lastAligned = { ax, lat, t: s.t, dist: s.dist, end: false }
      } else if (lastAligned && !lastAligned.end && moving) lastAligned.end = true
      // roundabout
      if (rb) {
        if (!inside && r < 88) {
          inside = true; entries++
          const want = id === 'rb-kanan' ? 'R' : 'L'
          if (id === 'filter') out.push('filter entered the ring')
          else if (a.st.s !== want) out.push('entered the ring with signal ' + a.st.s + ' (want ' + want + ') at t=' + s.t.toFixed(2))
        } else if (inside && r > 88) { inside = false; if (a.st.s !== 'R') out.push('left the ring with signal ' + a.st.s + ' at t=' + s.t.toFixed(2)) }
      }
      // waiting to enter: the nose stays behind the give-way line (north approach y 290, filter x 334)
      if (rb && a.st.v === 0 && a.st.b) {
        const nx = a.x + Math.sin(a.ang * Math.PI / 180) * a.h / 2, ny = a.y - Math.cos(a.ang * Math.PI / 180) * a.h / 2
        if (a.x > 204 && a.x < 246 && a.y > 250 && ny < 289.5) out.push('nose past the give-way line (y ' + ny.toFixed(1) + ') at t=' + s.t.toFixed(2))
        if (info.scene === 'rbf' && a.y > 240 && a.y < 262 && nx > 334.5) out.push('nose past the filter give-way line (x ' + nx.toFixed(1) + ') at t=' + s.t.toFixed(2))
      }
      // collisions
      a.others.forEach((o, j) => { if (o.on && hit(obb(a, 0.5), obb(o, 0.5))) out.push('overlaps ' + o.k + ' ' + j + ' at t=' + s.t.toFixed(2)) })
    }
    const end = UAERoadUI.at(info.dur)
    const kfEnd = sc.kf[sc.kf.length - 1][1]
    if (kfEnd === -1 && Math.hypot(end.x - info.end.x, end.y - info.end.y) > 0.5) out.push('does not end on its path end')
    return { out: [...new Set(out)].slice(0, 5), moves, entries, end: { x: end.x, y: end.y, w: end.w, ang: end.ang } }
  }, id)
}

// ---------- L2 + L3 ----------
console.log('L2 rules on the animation geometry')
{
  const { p, errs } = await open({ width: 1280, height: 800 })
  const ids = await p.evaluate(() => UAERoadUI.ids())
  const res = {}
  for (const id of ids) {
    const r = await audit(p, id); res[id] = r
    ok(!r.out.length, id + ': ' + r.moves + ' lane change(s), ' + r.entries + ' ring entr' + (r.entries === 1 ? 'y' : 'ies') + (r.out.length ? ' -> ' + r.out.join(' | ') : ', all rules hold'))
  }
  const expect = { lajur: 1, salip: 2, keluar: 1, 'rb-kiri': 4, 'rb-uturn': 4, filter: 2, berhenti: 1, parkir: 1 }
  const wrongCount = Object.keys(expect).filter(k => res[k].moves !== expect[k])
  ok(!wrongCount.length, 'the checker sees every lane change the data draws (' + Object.keys(expect).map(k => k + ' ' + res[k].moves).join(', ') + ')')
  ok(['rb-kanan', 'rb-lurus', 'rb-kiri', 'rb-uturn'].every(k => res[k].entries === 1) && res.filter.entries === 0, 'each roundabout scenario enters the ring once; the filter never does')
  console.log('L3 stopping distance to the kerb')
  const gap = (r, edge) => (edge - (r.end.x + r.end.w / 2)) * 0.13
  const g1 = gap(res.berhenti, 230), g2 = gap(res.parkir, 258)
  ok(g1 > 0 && g1 <= 0.6, 'berhenti stops ' + g1.toFixed(2) + ' m from the kerb (0 < gap <= 0.60 m)')
  ok(g2 > 0 && g2 <= 0.6, 'parkir stops ' + g2.toFixed(2) + ' m from the bay edge (0 < gap <= 0.60 m)')
  ok(Math.abs(res.berhenti.end.ang) < 3 && Math.abs(res.parkir.end.ang) < 3, 'both end straight (heading ' + res.berhenti.end.ang.toFixed(1) + ', ' + res.parkir.end.ang.toFixed(1) + ' deg)')
  ok(!errs.length, '0 page errors while auditing' + (errs.length ? ': ' + errs[0] : ''))
  await p.close()
}
console.log('L2 mutations must be caught')
{
  const M = [
    ['shoulder check removed (salip, return)', 'salip', [["{ t: 9.6, a: 'Menoleh bahu kanan', d: 'Titik buta kanan kosong.', l: 'shR' },", '']], /missing shR/],
    ['signal removed (rb-kanan)', 'rb-kanan', [["d: 'Nyalakan sein kanan di papan biru 100 m.', s: 'R' }", "d: 'Nyalakan sein kanan di papan biru 100 m.', s: '0' }"]], /entered the ring with signal 0/],
    ['stop moved onto the kerb (berhenti)', 'berhenti', [['C216 226 220 218 220 194 L220 170', 'C216 226 225 218 225 194 L225 170']], null],
    ['stop moved past the give-way line (rb-kanan)', 'rb-kanan', [['[6.2, 100], [9.4, 100]', '[6.2, 113], [9.4, 113]']], /nose past the give-way line/],
    ['other car slowed into the lane change (lajur)', 'lajur', [["p: 'M188 470 L188 -60', kf: [[0, 0], [10, 530]]", "p: 'M188 420 L188 -60', kf: [[0, 0], [13.9, 330]]"]], /overlaps car/]
  ]
  for (const [name, id, mut, re] of M) {
    const { p } = await open({ width: 1280, height: 800 }, { mutate: mut })
    const r = await audit(p, id)
    if (re) ok(r.out.some(x => re.test(x)), 'caught: ' + name + ' -> ' + (r.out[0] || 'NOT CAUGHT'))
    else { const g = (230 - (r.end.x + r.end.w / 2)) * 0.13; ok(!(g > 0 && g <= 0.6), 'caught: ' + name + ' -> gap ' + g.toFixed(2) + ' m fails L3') }
    await p.close()
  }
}

// ---------- L4 ----------
console.log('L4 UI at four sizes')
for (const vp of [{ width: 390, height: 844 }, { width: 800, height: 1280 }, { width: 1280, height: 800 }, { width: 844, height: 390 }]) {
  const { p, errs } = await open(vp)
  await p.evaluate(() => document.getElementById('tes-jalan').scrollIntoView())
  await p.click('[data-rdscn="rb-uturn"]'); await sleep(300)
  const r = await p.evaluate(() => {
    const small = [...document.querySelectorAll('#road button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 48).map(b => b.textContent.trim().slice(0, 30))
    return { small, over: document.documentElement.scrollWidth - innerWidth, title: document.getElementById('rd-title').textContent, pressed: document.querySelector('[data-rdscn="rb-uturn"]').getAttribute('aria-pressed') }
  })
  const tag = vp.width + 'x' + vp.height
  ok(!r.small.length, tag + ': every button in the section >= 48 px' + (r.small.length ? ' (' + r.small.slice(0, 3).join(' | ') + ')' : ''))
  ok(r.over <= 1, tag + ': no sideways page scroll (' + r.over + ' px)')
  ok(r.title === 'Roundabout: U-turn' && r.pressed === 'true', tag + ': the chip is pressed and the title loaded')
  if (SH) { const el = await p.$('.rd-panel'); await el.screenshot({ path: path.join(SH, 'prd107-' + tag + '.png') }) }
  if (vp.width === 390) {
    // tap a step: the car jumps to it and the dashboard shows that step
    await p.click('#rd-play').catch(() => {}); await sleep(100)
    const st = await p.evaluate(() => {
      const s = UAERoad.scenarios.find(x => x.id === 'rb-uturn'), i = s.steps.findIndex(x => x.a.startsWith('Lewat pintu keluar barat'))
      document.querySelector('[data-rdstep="' + i + '"]').click()
      const a = UAERoadUI.at(s.steps[i].t), dash = [...document.querySelectorAll('#rd-dash > div')].map(d => d.textContent)
      return { t: UAERoadUI.state().t, want: s.steps[i].t, playing: UAERoadUI.state().playing, dash, tr: document.querySelector('.rd-mine').getAttribute('transform'), x: a.x, y: a.y, now: document.getElementById('rd-now').textContent, i }
    })
    ok(Math.abs(st.t - st.want) < 1e-9 && !st.playing, 'tapping step ' + (st.i + 1) + ' moves to t=' + st.want + ' and pauses')
    ok(st.dash.some(d => /Sein\s*Kanan/.test(d)) && st.dash.some(d => /Gigi/.test(d) && /D/.test(d)) && st.dash.some(d => /Mata\s*Depan/.test(d)), 'the dashboard shows that step: ' + st.dash.join(' / '))
    ok(st.tr.startsWith('translate(' + st.x.toFixed(2) + ' ' + st.y.toFixed(2)), 'the car is drawn at that moment (' + st.tr.slice(0, 32) + ')')
    ok(/Langkah \d+ dari \d+/.test(st.now), 'the caption names the step: ' + st.now.slice(0, 50))
    const tr0 = await p.$eval('.rd-mine', n => n.getAttribute('transform'))
    await p.click('#rd-play'); await sleep(1200)
    const s1 = await p.evaluate(() => UAERoadUI.state()), tr1 = await p.$eval('.rd-mine', n => n.getAttribute('transform'))
    ok(s1.playing && tr1 !== tr0, 'Putar moves the car (' + tr0.slice(10, 30) + ' -> ' + tr1.slice(10, 30) + ')')
    await p.click('#rd-play'); const tA = (await p.evaluate(() => UAERoadUI.state())).t; await sleep(500); const tB = (await p.evaluate(() => UAERoadUI.state())).t
    ok(tA === tB, 'Jeda stops the clock (' + tA.toFixed(2) + ' = ' + tB.toFixed(2) + ')')
    const vb0 = await p.$eval('#rd-svg', n => n.getAttribute('viewBox')); await p.click('#rd-zoom'); const vb1 = await p.$eval('#rd-svg', n => n.getAttribute('viewBox'))
    ok(vb0 !== '0 0 400 400' && vb1 === '0 0 400 400', 'follow camera on (' + vb0 + '), off shows the whole scene')
  }
  ok(!errs.length, tag + ': 0 page errors' + (errs.length ? ': ' + errs[0] : ''))
  await p.close()
}

// ---------- L5 ----------
console.log('L5 quiz and mixed route')
{
  const { p, errs } = await open({ width: 390, height: 844 })
  await p.evaluate(() => document.getElementById('tes-jalan').scrollIntoView())
  await p.click('#rd-quiz')
  await p.click('[data-rdscn="lajur"]')
  await p.waitForSelector('#rd-q:not([hidden]) [data-rdans]', { timeout: 8000 })
  const q1 = await p.evaluate(() => { const s = UAERoadUI.state(), sc = UAERoad.scenarios.find(x => x.id === 'lajur'); return { opts: [...document.querySelectorAll('[data-rdans]')].map(b => b.dataset.rdans), good: sc.steps[s.pending].a, playing: s.playing, pending: s.pending } })
  ok(q1.opts.length === 3 && q1.opts.filter(o => o === q1.good).length === 1 && new Set(q1.opts).size === 3 && !q1.playing, 'stops before step ' + (q1.pending + 1) + ' with 3 distinct choices, one correct (' + q1.opts.join(' / ') + ')')
  const wrong = q1.opts.find(o => o !== q1.good)
  await p.evaluate(w => document.querySelector('[data-rdans="' + CSS.escape(w) + '"]').click(), wrong)
  await sleep(500) // buttons fade their colour in
  const f1 = await p.evaluate(() => {
    const bg = sel => { const e = document.querySelector(sel); return e ? getComputedStyle(e).backgroundColor : '' }
    return { fb: document.getElementById('rd-qf').textContent, bad: bg('[data-rdans].is-bad'), good: bg('[data-rdans].is-good'), plain: bg('[data-rdans]:not(.is-good):not(.is-bad)') }
  })
  // the colour the child sees, not the class: a page rule once painted all three white
  ok(f1.bad && f1.good && f1.bad !== f1.good && f1.bad !== f1.plain && f1.good !== f1.plain && /Yang benar/.test(f1.fb) && f1.fb.includes(q1.good), 'a wrong pick is marked in its own colour and names the right answer (wrong ' + f1.bad + ', right ' + f1.good + ', other ' + f1.plain + ')')
  await p.click('#rd-go'); await sleep(150)
  ok((await p.evaluate(() => UAERoadUI.state().playing)), 'Lanjut resumes the animation')
  await p.waitForSelector('#rd-q:not([hidden]) [data-rdans]', { timeout: 8000 })
  const good2 = await p.evaluate(() => UAERoad.scenarios.find(x => x.id === 'lajur').steps[UAERoadUI.state().pending].a)
  await p.evaluate(g => document.querySelector('[data-rdans="' + CSS.escape(g) + '"]').click(), good2)
  const f2 = await p.evaluate(() => ({ fb: document.getElementById('rd-qf').textContent, s: UAERoadUI.state() }))
  ok(/^Benar\./.test(f2.fb) && f2.s.right === 1 && f2.s.total === 2, 'a right pick says Benar and the score is 1 of 2 (' + f2.fb.slice(0, 60) + ')')
  await p.click('#rd-quiz')
  // mixed route: run each part to its end
  await p.click('[data-rdscn="campuran"]'); await sleep(200)
  const parts = await p.evaluate(() => UAERoad.mix.parts), seen = []
  for (let i = 0; i < parts.length; i++) {
    const s = await p.evaluate(() => { const st = UAERoadUI.state(); return { id: st.id, part: st.part, title: document.getElementById('rd-part').textContent } })
    seen.push(s.id)
    await p.evaluate(() => { const d = UAERoad.scenarios.find(x => x.id === UAERoadUI.state().id).dur; UAERoadUI.seek(d - 0.05) })
    await p.click('#rd-play'); await sleep(700)
  }
  const last = await p.evaluate(() => UAERoadUI.state())
  ok(seen.join(',') === parts.join(','), 'the mixed route plays its ' + parts.length + ' parts in order: ' + seen.join(' > '))
  ok(!last.playing && last.part === parts.length - 1, 'and stops after the last part')
  ok(!errs.length, '0 page errors' + (errs.length ? ': ' + errs[0] : ''))
  await p.close()
}

// ---------- L6 ----------
console.log('L6 reduced motion')
{
  const { p, errs } = await open({ width: 390, height: 844 }, { reduce: true })
  await p.click('[data-rdscn="keluar"]'); await sleep(400)
  const s0 = await p.evaluate(() => ({ st: UAERoadUI.state(), vb: document.getElementById('rd-svg').getAttribute('viewBox') }))
  ok(!s0.st.playing && s0.st.t === 0, 'choosing a scenario does not start it')
  ok(s0.vb === '0 0 400 400' && !s0.st.zoom, 'the camera shows the whole scene')
  await p.click('#rd-play'); const w0 = Date.now(); await sleep(1500)
  const t1 = await p.evaluate(() => UAERoadUI.state().t), el = (Date.now() - w0) / 1000
  ok(t1 > 0.45 * el && t1 < 0.85 * el, 'Putar still plays, at about 0.7x (' + t1.toFixed(2) + ' s of animation in ' + el.toFixed(2) + ' s)')
  ok(!errs.length, '0 page errors' + (errs.length ? ': ' + errs[0] : ''))
  await p.close()
}

await browser.close()
console.log(`\n${pass} pass, ${fail} fail`)
process.exit(fail ? 1 : 0)
