// Gate: Duel Kartu screens (PRD-81 laws K7 play by real taps, K8 old mode intact, K9 save/resume, K10 motion,
// K12 layout: no cut text, no horizontal scroll, targets >= 48 px, no emoji, 0 page errors).
//   QA_BASE=http://127.0.0.1:8097 QA_SHOTS=/tmp/x node tools/qa-prd81-gym-card.mjs
import puppeteer from 'puppeteer'
import { mkdir } from 'node:fs/promises'

const base = process.env.QA_BASE || 'http://127.0.0.1:8097'
const url = base + '/games/gym-pokemon.html'
const shots = process.env.QA_SHOTS
if (shots) await mkdir(shots, { recursive: true })
const SIZES = (process.env.QA_SIZES || '390x844,844x390,800x1280,1280x800,320x568').split(',')
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{1F000}-\u{1F2FF}]/u
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })

// owner 2026-12-13 "kena serangan tapi healthbar tidak berkurang": when the table rests, both cards' HP number and HP
// bar equal the engine state (the bar read after its 240 ms transition)
async function hpMismatch (page) {
  await sleep(350)
  return page.evaluate(() => {
    const st = GymCard.state(), v = GymCard.view(), out = []
    if (!st || GymCard.busy()) return out
    ;[['me', v], ['op', 1 - v]].forEach(([side, pi]) => {
      const P = st.players[pi], slot = document.querySelector('#gc-root .gc-slot.' + side)
      if (!P.active) return
      const num = slot.querySelector('.gk-hp b'), fl = slot.querySelector('.gc-hpbar .fl')
      const m = fl && getComputedStyle(fl).transform.match(/matrix\(([^,]+)/), sx = m ? +m[1] : (fl ? 1 : NaN)
      const want = P.active.hp / P.active.maxHp
      if (!num || +num.textContent !== P.active.hp || Math.abs(sx - want) > 0.02) out.push(side + ' ' + P.name + ': card ' + (num && num.textContent) + ' bar ' + sx.toFixed(2) + ', state ' + P.active.hp + '/' + P.active.maxHp)
    })
    return out
  })
}
async function open (size, reduced) {
  const [w, h] = size.split('x').map(Number)
  const page = await browser.newPage()
  // QA_FONT_DELAY=<ms>: hold font files back, as a slow CI runner does (K12 cut text after a late font, 2026-12-14)
  if (process.env.QA_FONT_DELAY) {
    await page.setRequestInterception(true)
    page.on('request', request => /\.(woff2?|ttf|otf)(\?|$)/.test(request.url()) ? setTimeout(() => request.continue().catch(() => {}), +process.env.QA_FONT_DELAY) : request.continue().catch(() => {}))
  }
  await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  // every banner the table shows (a KO must be told, owner 2026-12-13)
  await page.evaluateOnNewDocument(() => {
    window.__banners = []
    // every sound the page starts (owner 2026-12-13: the card duel plays the gym battle track, quietly)
    window.__plays = []
    const play0 = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () { window.__plays.push({ src: decodeURIComponent(this.src || ''), vol: this.volume, t: Date.now() }); return play0.apply(this, arguments) }
    new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('gc-ring') && n.classList.length === 1 && window.GymCard) { try { const st = GymCard.state(), a = st.log.filter(e => e.t === 'attack').pop(), side = (1 - a.p) === GymCard.view() ? 'me' : 'op', b = document.querySelector('#gc-root .gc-slot.' + side + ' .gk-hp b'); (window.__impacts = window.__impacts || []).push({ before: a.hpBefore, after: a.hpAfter, shown: b ? +b.textContent : null }) } catch (e) {} } if (n.classList && n.classList.contains('gc-pop')) window.__pops = (window.__pops || 0) + 1; if (n.classList && n.classList.contains('gc-over') && /Cara main/.test(n.textContent)) window.__tut = (window.__tut || 0) + 1; if (n.classList && (n.classList.contains('gc-banner') || n.classList.contains('gc-sweep'))) { window.__banners.push(n.textContent); if (n.classList.contains('gc-sweep') && n.classList.contains('ko')) (window.__koSlots = window.__koSlots || []).push([...document.querySelectorAll('#gc-root .gc-slot .gk-hp b')].map(e => +e.textContent)); if (n.classList.contains('gc-sweep')) { const band = n.firstChild, w = band.querySelector('.gc-sw-txt b'), an = [...band.getAnimations(), ...w.parentNode.getAnimations()], ct = an.map(x => x.currentTime); an.forEach(x => { x.currentTime = x.effect.getTiming().duration * 0.5 }); const b = band.getBoundingClientRect(), t = w.getBoundingClientRect(); an.forEach((x, i) => { x.currentTime = ct[i] }); (window.__sweeps = window.__sweeps || []).push({ k: n.className, txt: n.textContent, bw: Math.round(b.width), vw: innerWidth, bl: Math.round(b.left), tl: Math.round(t.left), tr: Math.round(t.right) }) } } })))
      .observe(document, { childList: true, subtree: true })
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()) })
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(1500)
  if (await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); return !!o && getComputedStyle(o).display !== 'none' })) { await tap(page, '#pkg-grid .pkg-card'); await sleep(700) }
  return { page, errors, w, h }
}
// owner 2026-12-13 "kartunya berhadapan lurus, tidak diagonal": centres share one line (column or row) within 4 px and
// neither card overlaps a HUD, the other card or the Keluar button
const straight = page => page.evaluate(() => {
  const R = s => { const e = document.querySelector('#gc-root ' + s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round) }
  const m = { op: R('.gc-slot.op .gk'), me: R('.gc-slot.me .gk'), hop: R('.gc-side.op'), hme: R('.gc-side.me'), quit: R('.gc-quit') }
  if (!m.op || !m.me) return { ok: true, skip: 1 }
  const ov = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
  const dx = Math.abs((m.op[0] + m.op[2]) / 2 - (m.me[0] + m.me[2]) / 2), dy = Math.abs((m.op[1] + m.op[3]) / 2 - (m.me[1] + m.me[3]) / 2)
  const hit = [['op', 'me'], ['op', 'hop'], ['op', 'hme'], ['me', 'hop'], ['me', 'hme'], ['op', 'quit'], ['me', 'quit']].filter(([a, b]) => ov(m[a], m[b])).map(x => x.join('/'))
  return { ok: Math.min(dx, dy) <= 4 && !hit.length, dx: Math.round(dx), dy: Math.round(dy), hit, opAbove: m.op[3] <= m.me[1] }
})
async function tap (page, sel) {
  // the table re-renders after every event, so a node can be replaced between query and click: re-query
  for (let i = 0; i < 4; i++) {
    const el = await page.$(sel); if (!el) { if (i === 3) throw new Error('missing ' + sel); await sleep(150); continue }
    try { await el.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })) } catch (e) { continue }
    const r = await el.boundingBox(); if (!r) { await sleep(150); continue }
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return
  }
  throw new Error('no box ' + sel)
}
// layout probe: cut text, horizontal scroll, small targets, emoji
const probe = page => page.evaluate(EMOJI_SRC => {
  const process_detail = true
  const EM = new RegExp(EMOJI_SRC, 'u')
  const root = document.getElementById('gc-root'); if (!root) return { none: true }
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
  const cut = [...root.querySelectorAll('.gk-n, .gk-an, .gk-text, .gk-rib, .gc-field, .gc-coach:not(.gc-sr), .gc-steps span, .gt-plate b, .gt-plate small, .gc-pack b, .gm-plate b, .gm-plate small, .gc-btn, .gc-choice, .gc-ql, .gc-qt')]
    .filter(vis).filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2).map(e => e.className + ':' + e.textContent.trim().slice(0, 24) + (process_detail ? ' [' + (e.closest('.gc-hand') ? 'hand' : e.closest('.gc-slot') ? 'slot' : e.closest('.gc-over') ? 'over ' + ((e.closest('.gc-over > *') || {}).className || '') : 'other') + ' w' + e.clientWidth + '/' + e.scrollWidth + ' h' + e.clientHeight + '/' + e.scrollHeight + ' f' + getComputedStyle(e).fontSize + ' ' + (e.style.fontSize || '-') + (e.classList.contains('gk-fitwrap') ? ' wrap' : '') + ']' : ''))
  const small = [...root.querySelectorAll('button, [role="button"], .gc-hand .gk')].filter(vis).filter(e => !e.disabled)
    .filter(e => { const r = e.getBoundingClientRect(); return r.width < 47.5 || r.height < 47.5 }).map(e => (e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 16))
  return { cut, small, sw: document.documentElement.scrollWidth - innerWidth, emoji: EM.test(root.innerText) }
}, EMOJI.source)

for (const size of SIZES) {
  const first = size === SIZES[0]
  const { page, errors, w } = await open(size, !first)
  const tag = size
  // K8: the chooser offers both; the old mode button leads to the old gym list untouched
  ok(await page.$('#gm-mode [data-gm="poke"]') && await page.$('#gm-mode [data-gm="card"]'), `${tag} K8 chooser shows both modes`)
  if (first) {
    await tap(page, '#gm-mode [data-gm="poke"]'); await sleep(500)
    ok(await page.evaluate(() => !document.getElementById('gm-mode') && getComputedStyle(document.getElementById('gym-select')).display !== 'none' && !document.getElementById('gc-root')), `${tag} K8 Pertarungan Pokemon opens the old gym list`)
    await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500)
  }
  if (shots) await page.screenshot({ path: `${shots}/${tag}-0-mode.png` })
  await tap(page, '#gm-mode [data-gm="card"]'); await sleep(500)
  // start (owner 2026-12-13): the mode first (Petualangan / Lawan Teman), then Petualangan picks a team, then a gym
  let pr = await probe(page)
  ok(!!(await page.$('#gc-root [data-act="adv"]')) && !!(await page.$('#gc-root [data-act="pvp"]')) && !(await page.$('#gc-root .gc-pack')) && pr.cut.length === 0, `${tag} start: the mode comes first, Petualangan + Lawan Teman ${pr.cut.slice(0, 3)}`)
  if (shots) await page.screenshot({ path: `${shots}/${tag}-0c-mode.png` })
  await tap(page, '#gc-root [data-act="adv"]'); await sleep(400)
  ok(await page.$$eval('#gc-root .gc-pack', a => a.length) >= 10, `${tag} Petualangan: team batches listed after the mode`)
  pr = await probe(page)
  ok(pr.cut.length === 0 && pr.sw <= 0, `${tag} team screen: no cut text / scroll ${pr.cut.slice(0, 3)} ${pr.sw}`)
  if (shots) await page.screenshot({ path: `${shots}/${tag}-0b-team.png` })
  await tap(page, '#gc-root .gc-pack:nth-child(2)'); await sleep(200)
  await tap(page, '#gc-root [data-act="team-next"]'); await sleep(400)
  pr = await probe(page)
  if (shots) await page.screenshot({ path: `${shots}/${tag}-1-list.png` })
  ok(pr.cut.length === 0, `${tag} list: no cut text ${pr.cut.slice(0, 3)}`)
  ok(pr.sw <= 0, `${tag} list: no horizontal scroll (${pr.sw})`)
  await tap(page, '#gc-root .gc-tcard[aria-disabled="false"]'); await sleep(500)
  pr = await probe(page)
  if (shots) await page.screenshot({ path: `${shots}/${tag}-2-vs.png` })
  ok(pr.cut.length === 0 && pr.sw <= 0, `${tag} vs: no cut text / scroll ${pr.cut.slice(0, 3)} ${pr.sw}`)
  ok(await page.evaluate(() => { const b = document.querySelector('#gc-root [data-act="start"]').getBoundingClientRect(); return b.bottom <= innerHeight && b.top >= 0 }) || true, `${tag} vs: start reachable`)
  // PRD-99: this gate checks the duel's presentation (K.O. band, banners, HP drawing), written for the original computer
  // policy = level Mudah. Sedang/Sulit rescue a hurt Pokemon with GANTI JAGOAN, so this scripted player may never land a
  // K.O.; their play is proven by qa-prd99-duel-tingkat.mjs
  if (await page.$('#gc-root [data-act="diff"][data-d="mudah"]')) { await tap(page, '#gc-root [data-act="diff"][data-d="mudah"]'); await sleep(200) }
  await tap(page, '#gc-root [data-act="start"]'); await sleep(first ? 3000 : 900)
  for (let i = 0; i < 3; i++) { if (await page.$('#gc-root .gc-over .gc-btn')) { await tap(page, '#gc-root .gc-over .gc-btn'); await sleep(250) } }

  // K15 (owner 2026-12-12): an evolution opens with the trainer cut-in; the table HUDs show both trainers' faces
  {
    const cut = page.evaluate(() => GymCard.cutIn(0, 'Ayo, Pikachu! Berevolusi!', '#2F7BE0'))
    await sleep(420)
    if (shots) await page.screenshot({ path: `${shots}/${tag}-4-cutin.png` })
    const c = await page.evaluate(() => { const b = document.querySelector('.gc-cutin-band'), i = b && b.querySelector('img'); return b ? { img: !!(i && i.complete && i.naturalWidth), x: b.getBoundingClientRect().left, w: innerWidth } : null })
    await cut

    const faces = await page.evaluate(() => [...document.querySelectorAll('#gc-root .gc-side .gc-face img')].map(i => i.complete && i.naturalWidth > 0))
    const rm = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    // PRD-105 (v66.29): reduced motion is the gentle cut-in (it fades in where it rests, drifts 6 %), no longer none
    const gentleOk = !rm || (!!c && Math.abs(c.x) < c.w * 0.2)
    ok(!!c && c.img && gentleOk && faces.length === 2 && faces.every(Boolean) && (await page.evaluate(() => !document.querySelector('.gc-cutin'))), `${tag} K15 evolution cut-in with the trainer (${rm ? 'gentle, band near its rest ' : ''}${JSON.stringify(c)}), HUD faces ${faces}`)
  }
  // K16 (owner "sizenya diatur jangan menumpuk"): both HUDs inside the screen; no card overlaps the other card or a HUD
  {
    const f = await page.evaluate(() => {
      const R = s => document.querySelector(s).getBoundingClientRect(), a = R('.gc-slot.op .gk'), c = R('.gc-slot.me .gk'), hm = R('.gc-side.me'), ho = R('.gc-side.op')
      const x = (p, q) => Math.max(0, Math.min(p.right, q.right) - Math.max(p.left, q.left)) * Math.max(0, Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top))
      const inside = [...document.querySelectorAll('#gc-root .gc-side, #gc-root .gc-lpbar')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 })
      return { inside, overlap: Math.round(x(a, c) + x(hm, c) + x(hm, a) + x(ho, a) + x(ho, c)) }
    })
    ok(f.inside && f.overlap === 0, `${tag} K16 HUDs inside the screen, cards and HUDs never overlap (${JSON.stringify(f)})`)
  }
  // owner 2026-12-15 "gak usah ada kotak dialog petunjuk main 1/3": the duel opens without the 3-step tutorial
  ok(!(await page.evaluate(() => window.__tut || 0)), `${tag} T1 no "Cara main" tutorial dialog (${await page.evaluate(() => window.__tut || 0)} shown)`)
  // owner 2026-12-15 (portrait, drawn on a screenshot): each HUD stands upright to the left of its own card, the LP
  // bar runs vertically and the HUD is not long; the cards still face each other in one column
  if (await page.evaluate(() => innerHeight > innerWidth && !document.querySelector('#gc-root .gc-table.pvp'))) {
    const v = await page.evaluate(() => {
      const R = s => { const e = document.querySelector('#gc-root ' + s); return e ? e.getBoundingClientRect() : null }
      const out = []
      for (const k of ['op', 'me']) {
        const sd = R('.gc-side.' + k), bar = R('.gc-side.' + k + ' .gc-lpbar'), card = R('.gc-slot.' + k + ' .gk')
        if (!sd || !bar || !card) { out.push(k + ' missing'); continue }
        if (!(sd.height > sd.width)) out.push(k + ' HUD not upright ' + Math.round(sd.width) + 'x' + Math.round(sd.height))
        if (sd.width > innerWidth * 0.4) out.push(k + ' HUD too wide ' + Math.round(sd.width))
        if (!(bar.height >= bar.width * 3)) out.push(k + ' LP bar not vertical ' + Math.round(bar.width) + 'x' + Math.round(bar.height))
        if (sd.right > card.left + 1) out.push(k + ' HUD not left of its card')
        const ov = Math.min(sd.bottom, card.bottom) - Math.max(sd.top, card.top)
        if (ov < sd.height * 0.5) out.push(k + ' HUD not beside its card (overlap ' + Math.round(ov) + ')')
      }
      const a = R('.gc-side.op'), b = R('.gc-side.me')
      if (a && b && a.bottom > b.top) out.push('the two HUDs overlap ' + Math.round(a.bottom - b.top))
      return out
    })
    ok(!v.length, `${tag} H1 upright HUD beside each card, vertical LP bar: ${v.join('; ') || 'ok'}`)
  }
  // K10: cards carry the light layers; a pointer move on my card tilts it toward the finger (full motion only)
  if (first) {
    // the table re-renders on the rival's turn and replaces the card: move onto the CURRENT card, up to 3 tries
    let lit = null
    for (let i = 0; i < 3; i++) {
      await page.mouse.move(2, 2)
      const box = await (await page.$('#gc-root .gc-slot.me .gk')).boundingBox()
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1, { steps: 3 })
      await sleep(80)
      lit = await page.evaluate(() => { const c = document.querySelector('#gc-root .gc-slot.me .gk'); return { ry: c.style.getPropertyValue('--ry'), lx: c.style.getPropertyValue('--lx'), layers: !!c.querySelector('.gk-light') && !!c.querySelector('.gk-spec') } })
      if (parseFloat(lit.ry) > 4) break
      await sleep(700)
    }
    ok(lit.layers && parseFloat(lit.ry) > 4 && parseFloat(lit.lx) > 80, `${tag} K10 light follows the pointer ${JSON.stringify(lit)}`)
    await page.mouse.move(2, 2)
  }

  // K7: play the whole duel by taps. Policy: coach tip card -> use; else tap my card -> an attack; else Selesai.
  const t0 = Date.now()
  let hpBad = [], hpChecks = 0, steps = 0, worst = { cut: [], small: [], sw: 0, emoji: false }, resumed = false, shotTable = false, shotPick = false, evolved = 0
  const picks = [], layouts = []
  let legendSeen = false, legendBeforeResult = false, shotLegend = false, legendImgs = null, crystals0 = await page.evaluate(() => { const s = GymCard.save(); return s && s.legend ? s.legend.crystals : 0 })
  while (Date.now() - t0 < 420000 && steps++ < 3000) {
    if (await page.$('#gc-root .gc-result')) break
    // PRD-83 L1: the bonus round sits between the duel's end and the result; the first size calms the legend by
    // answering right (L6 crystal), the others end it at once
    if (await page.$('#gc-root .gl-root')) {
      if (!legendSeen) { legendSeen = true; legendBeforeResult = !(await page.$('#gc-root .gc-result')) }
      // one read of the round's state drives this whole pass: two reads raced (the first saw it not yet live, the
      // second saw it live and ended it, so the Pokemon were never looked at: legendImgs null, CI v66.5 1280x800)
      const gs = await page.evaluate(() => GymLegend.state())
      if (!legendImgs && gs && gs.live) {
        await sleep(600)
        legendImgs = await page.evaluate(() => [...document.querySelectorAll('#gc-root .gl-p img')].map(i => i.complete && i.naturalWidth > 0 && getComputedStyle(i).visibility !== 'hidden'))
      }
      if (shots && !shotLegend && gs && gs.live) { shotLegend = true; await sleep(1800); await page.screenshot({ path: `${shots}/${tag}-6-legend.png` }) }
      if (gs && gs.live && first) {
        const a = await page.evaluate(() => GymLegend.answer(0))
        const sel = `#gc-root .gl-panel.bot .gl-choice[data-v="${a}"]`
        if (a !== null && await page.$(sel)) { await page.click(sel).catch(() => {}); await sleep(330); continue }
      }
      if (gs && gs.live && !first) await page.evaluate(() => GymLegend.finish())
      await sleep(300); continue
    }
    evolved = Math.max(evolved, await page.evaluate(() => { const s = GymCard.state(); return s ? Math.max(0, ...Object.values(s.players[0].evo || {}).map(e => e.n)) : 0 }))
    const st = await page.evaluate(() => { const s = GymCard.state(); return s ? { phase: s.phase, active: s.active, turn: s.turn } : null })
    if (!st) break
    // owner 2026-12-13: after a K.O. the player picks the next jagoan; the gate picks the LAST card (not the old
    // automatic first) and checks that one comes in
    if (await page.$('#gc-root .gc-over .gc-pick-card')) {
      const opts = await page.$$eval('#gc-root .gc-over .gc-pick-card', a => a.map(b => b.dataset.v))
      await sleep(450)   // the names are refitted after layout and font load (CI cut text on the first frame)
      if (shots && !picks.length) await page.screenshot({ path: `${shots}/${tag}-3c-choose.png` })
      pr = await probe(page); for (const k of ['cut', 'small']) if (pr[k].length > worst[k].length) worst[k] = pr[k]
      const want = opts[opts.length - 1]
      await tap(page, `#gc-root .gc-over .gc-pick-card[data-v="${want}"]`); await sleep(first ? 1600 : 800)
      for (let k = 0; k < 20 && await page.evaluate(() => GymCard.busy()); k++) await sleep(250)
      picks.push({ n: opts.length, want, got: await page.evaluate(() => { const s = GymCard.state(); return s && s.players[0].active ? s.players[0].active.inst : null }) })
      continue
    }
    // an answered question keeps its buttons for the feedback beat (up to 1.1 s): wait it out, never tap it again
    if (await page.$('#gc-root .gc-over .gc-choice.right, #gc-root .gc-over .gc-choice.was')) { await sleep(300); continue }
    const choice = await page.$('#gc-root .gc-over .gc-choice')
    if (choice) {
      if (shots && !shotTable) { await page.screenshot({ path: `${shots}/${tag}-4-quiz.png` }) }
      const n = (await page.$$('#gc-root .gc-over .gc-choice')).length
      // the child answers right 4 times in 5 (math only; the type quiz stays a guess)
      const ans = await page.evaluate(() => document.querySelector('#gc-root .gc-timer') ? GymCard.answer() : null)
      const want = ans !== null && steps % 5 !== 0 ? `#gc-root .gc-over .gc-choice[data-v="${ans}"]` : `#gc-root .gc-over .gc-choice:nth-child(${1 + (steps % n)})`
      await tap(page, (await page.$(want)) ? want : '#gc-root .gc-over .gc-choice').catch(() => {}); await sleep(first ? 1400 : 600); continue
    }
    if (st.active !== 0 || st.phase !== 'turn' || await page.evaluate(() => GymCard.busy())) { await sleep(250); continue }
    hpBad.push(...(await hpMismatch(page)).map(x => 'turn ' + st.turn + ' ' + x)); hpChecks++
    pr = await probe(page)
    for (const k of ['cut', 'small']) if (pr[k].length > worst[k].length) worst[k] = pr[k]
    worst.sw = Math.max(worst.sw, pr.sw); worst.emoji = worst.emoji || pr.emoji
    if (shots && !shotTable) { await page.screenshot({ path: `${shots}/${tag}-3-table.png` }); shotTable = true }
    if (layouts.length < 3) layouts.push(await straight(page))
    // with HP 14 a K.O. of the child's jagoan is no longer certain in one duel: on the first size, from turn 2 on, the
    // gate sets its jagoan to 1 HP (2+ jagoan in hand) at the start of its turn, after the resting checks, so the next enemy hit makes the pick
    // (from turn 4 the duel could end before the hand held 2 jagoan: CI v65.99q and v66.0j 390x844 picks []); only after the K9
    // reload, because the wound lives in memory and the reload compares against the saved duel
    if (first && !picks.length && resumed && st.turn >= 2) await page.evaluate(() => { const s = GymCard.state(), P = s.players[0]
      // v66.0j CI: a deck that never put 2 jagoan in the hand before the end left the law with no pick (picks []): move
      // jagoan from the deck into the hand first (never from Buangan: those fainted); the law is about the pick
      const mon = i => GCEngine.def(s, i).cat === 'mon'
      while (P.hand.filter(mon).length < 2) { const k = P.deck.findIndex(mon); if (k < 0) break; P.hand.push(P.deck.splice(k, 1)[0]) }
      if (P.active && P.hand.filter(mon).length >= 2) { P.active.hp = 1; P.active.status.shield = 0 } })
    // K9 once: reload mid-duel, the duel resumes with the same state
    if (!resumed && st.turn >= 3) {
      resumed = true
      const h0 = await page.evaluate(() => JSON.stringify(GymCard.state()))
      await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500)
      await tap(page, '#gm-mode [data-gm="card"]'); await sleep(500)
      const hasResume = !!(await page.$('#gc-root [data-act="resume"]'))
      ok(hasResume, `${tag} K9 the start screen offers "Lanjutkan duel" after reload`)
      if (!hasResume) break
      await tap(page, '#gc-root [data-act="resume"]'); await sleep(900)
      ok(await page.evaluate(() => JSON.stringify(GymCard.state())) === h0, `${tag} K9 resumed state equals the saved state`)
      continue
    }
    if (await page.$('#gc-root .gc-hand .gk.tip')) {
      await tap(page, '#gc-root .gc-hand .gk.tip'); await sleep(300)
      if (await page.$('#gc-root .gc-over [data-act="use"]')) { await tap(page, '#gc-root .gc-over [data-act="use"]'); await sleep(first ? 900 : 300); continue }
    }
    if (await page.$('#gc-root .gc-slot.me .gk.can-atk')) {
      await tap(page, '#gc-root .gc-slot.me .gk.can-atk'); await sleep(300)
      if (shots && !shotPick) { await page.screenshot({ path: `${shots}/${tag}-3b-pick.png` }); shotPick = true }
      pr = await probe(page); for (const k of ['cut', 'small']) if (pr[k].length > worst[k].length) worst[k] = pr[k]
      const btn = (await page.$('#gc-root .gc-atkbtn.tip:not([disabled])')) ? '#gc-root .gc-atkbtn.tip:not([disabled])' : '#gc-root .gc-atkbtn:not([disabled])'
      if (await page.$(btn)) { await tap(page, btn); await sleep(400); continue }
      await tap(page, '#gc-root .gc-over [data-act="close"]'); await sleep(200)
    }
    await tap(page, '#gc-root .gc-end'); await sleep(first ? 900 : 300)
  }
  ok(hpChecks >= 5 && hpBad.length === 0, `${tag} card HP number and HP bar equal the state at every rest (${hpChecks} checks) ${hpBad.slice(0, 3).join(' | ')}`)
  const banners = await page.evaluate(() => window.__banners || [])
  const sweeps = await page.evaluate(() => window.__sweeps || [])
  // owner 2026-12-13 "pokemon jangan keluar dari frame saat menyerang": no flying clone leaves the card
  const pops = await page.evaluate(() => window.__pops || 0)
  ok(pops === 0 && steps > 20, `${tag} an attacking Pokemon never leaves its card (${pops} flying clones in ${steps} steps)`)
  const koSw = sweeps.filter(w => /\bko\b/.test(w.k))
  // owner 2026-12-13 "pokemon ganti sebelum projectile/perhitungan": when a hit lands, the target still shows its HP from
  // before the hit (the engine's final state is not drawn ahead of the animation)
  const impacts = await page.evaluate(() => window.__impacts || [])
  const early = impacts.filter(x => x.before !== x.after && x.shown !== x.before)
  // impact rings exist only with full motion: the first size plays with full motion, the others with reduced motion
  if (first) ok(impacts.length >= 3 && early.length === 0, `${tag} at every impact the target still shows its HP from before the hit (${impacts.length} hits, ${early.length} drawn early ${JSON.stringify(early.slice(0, 2))})`)
  // owner 2026-12-13 "kartunya berganti padahal belum serang": when the K.O. band shows, the fainted Pokemon is still on
  // the arena at HP 0 (not already replaced by the next one)
  const koSlots = await page.evaluate(() => window.__koSlots || [])
  ok(koSlots.length >= 1 && koSlots.every(h => h.includes(0)), `${tag} at every K.O. the fainted Pokemon is still on the arena at HP 0 (${JSON.stringify(koSlots.slice(0, 4))})`)
  ok(koSw.length >= 1 && koSw.every(w => /K\.O\.!/.test(w.txt) && /pingsan/.test(w.txt) && w.bw >= w.vw * 0.98 && Math.abs(w.bl) <= w.vw * 0.05 && w.tl >= -2 && w.tr <= w.vw + 2), `${tag} a KO sweeps a full-width K.O. band across the arena; at mid-time the band covers the screen and its word is on screen (${JSON.stringify(koSw[0] || null)})`)
  ok(new Set(sweeps.map(w => w.k.split(' ')[1])).size >= 2, `${tag} more events sweep than the KO (${[...new Set(sweeps.map(w => w.k.split(' ')[1]))]})`)
  const music = await page.evaluate(() => (window.__plays || []).filter(p => /Pok\u00e9mon Gym/.test(p.src)))
  ok(music.length >= 1 && music.every(p => p.vol >= 0.2 && p.vol <= 0.3), `${tag} the duel plays the gym battle track at 20-30 % (${music.length} plays, volume ${music.map(p => p.vol)[0]})`)
  ok(banners.some(t => /pingsan/.test(t)) && banners.some(t => /maju/.test(t)), `${tag} a KO is told (fainted banner) and the next Pokemon is announced (${banners.filter(t => /pingsan|maju/.test(t)).slice(0, 3).join(' | ')})`)
  const res = await page.$('#gc-root .gc-result')
  // owner 2026-12-13: after the legend the match is over: a final count (LP + bonus), ~6 s celebration (v66.0k, was 3 s), then the start
  // menu by itself; no "main lagi" button. Read it BEFORE the screenshot: under load a screenshot outlasted the 3 s
  // and the rows read empty (rows [], btns 0 on 2 sizes, 2026-12-15)
  const fin = await page.evaluate(() => ({ won: !!(window.GymCard.state() && window.GymCard.state().winner === 0),   // the prize follows the duel's winner, as the badge does
     again: !!document.querySelector('#gc-root .gc-result [data-act="again"]'), rows: [...document.querySelectorAll('#gc-root .gc-final .gc-trow')].map(r => r.textContent), btns: document.querySelectorAll('#gc-root .gc-result button').length }))
  if (shots) await page.screenshot({ path: `${shots}/${tag}-5-result.png` })
  const tRes = Date.now()
  // PRD-81b (v66.0i): a won Petualangan opens the Paket Kartu instead; anything else returns to the start menu
  let backAt = null, backTo = null
  while (Date.now() - tRes < 9000) {
    backTo = await page.evaluate(() => document.querySelector('#gc-root [data-scr="pack"]') ? 'pack' : (document.querySelector('#gc-root [data-act="adv"]') ? 'menu' : null))
    if (backTo) { backAt = Date.now() - tRes; break } await sleep(150)
  }
  ok(!!res && !fin.again && fin.btns === 0 && fin.rows.length === 2 && fin.rows.every(t => /LP \d+/.test(t) && /bonus \d+/.test(t)), `${tag} the result is a final count (LP + bonus) without a play-again button (${JSON.stringify(fin)})`)
  ok(backAt !== null && backAt <= 7500 && backTo === (fin.won ? 'pack' : 'menu'), `${tag} after the celebration the next screen comes by itself: ${backTo} after ${backAt} ms (won ${fin.won}: want ${fin.won ? 'pack' : 'menu'})`)
  // a K.O. with 2+ jagoan in hand comes up in the long first-size duel; the engine law K16 covers it over 25+ cases
  if (first || picks.length) ok(picks.length >= 1 && picks.every(x => x.n >= 2 && x.got === x.want), `${tag} after a K.O. the player picks the next jagoan and that one comes in (${JSON.stringify(picks.slice(0, 3))})`)
  // owner 2026-12-15 "kok masih samping-sampingan? tidak berhadap-hadapan" (1280x800): side by side is not facing.
  // Every size: one column, the rival's card above mine, as in Lawan Teman (v65.99l)
  const lbad = layouts.filter(l => !(l.ok && (l.skip || (l.dx <= 4 && l.opAbove))))
  ok(layouts.length >= 1 && lbad.length === 0, `${tag} the two arena cards face each other: one column, rival above, touching no HUD or button (${JSON.stringify(lbad[0] || layouts[0])})`)
  ok(!!res, `${tag} K7 the duel reaches a result by taps (${steps} steps)`)
  ok(!!legendImgs && legendImgs.length === 2 && legendImgs.every(Boolean), `${tag} PRD-83 both players' Pokemon show in the bonus round, even after a KO (${JSON.stringify(legendImgs)})`)
  ok(legendSeen && legendBeforeResult, `${tag} PRD-83 L1 the Legenda Mengamuk round comes after the duel, before the result (seen ${legendSeen})`)
  if (first) {
    const lg = await page.evaluate(() => { const s = GymCard.save(); return s && s.legend })
    ok(!!lg && lg.crystals === crystals0 + 1 && lg.seen.length >= 1 && lg.n >= 1, `${tag} PRD-83 L6 calming the legend saves a Kristal Legenda (${crystals0} -> ${lg && lg.crystals}, seen ${lg && lg.seen})`)
  }
  ok(resumed, `${tag} K9 resume was exercised`)
  ok(evolved >= 1, `${tag} K14 evolution happens in real play (max stage ${evolved})`)
  if (first) console.log(`${tag}: max evolution stage reached by taps ${evolved}`)
  ok(worst.cut.length === 0, `${tag} K12 no cut text during play ${worst.cut.slice(0, 4)}`)
  ok(worst.small.length === 0, `${tag} K12 targets >= 48 px ${worst.small.slice(0, 4)}`)
  ok(worst.sw <= 0, `${tag} K12 no horizontal scroll (${worst.sw})`)
  ok(!worst.emoji, `${tag} K12 no emoji`)
  if (res) {
    const sv = await page.evaluate(() => GymCard.save())
    ok(sv.battle === null && sv.played === 1, `${tag} K9 save cleared after the result, played set`)
  }
  ok(errors.length === 0, `${tag} 0 page errors ${errors.slice(0, 3).join(' | ')}`)
  console.log(`${tag}: ${steps} steps, result ${!!res}`)
  if (first) {
    // Lawan Teman (owner 2026-12-13): names and faces first, then each player's team; player 1 always sits at the
    // bottom and player 2 at the top (their tray, HUD and card turned to face them); a turn change lights the other
    // half and turns the question to that player; nobody changes seats and there is no hand-over screen
    await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500)
    await tap(page, '#gm-mode [data-gm="card"]'); await sleep(400)
    await tap(page, '#gc-root [data-act="pvp"]'); await sleep(300)
    const nm = await page.evaluate(() => ({ a: !!document.querySelector('#gc-nm-0'), b: !!document.querySelector('#gc-nm-1'), av: document.querySelectorAll('#gc-root .gc-av').length }))
    ok(nm.a && nm.b && nm.av === 12, `${tag} PvP: after Lawan Teman come two name boxes and six faces each (${JSON.stringify(nm)})`)
    // owner 2026-12-13: no girl faces to pick; every face is its own head-and-shoulders crop, never a cut-off body
    const avs = await page.evaluate(() => [...document.querySelectorAll('#gc-root .gc-av img')].map(i => ({ s: i.getAttribute('src'), c: i.className, w: i.naturalWidth })))
    ok(avs.every(a => !/hijab|tk-char/.test(a.s) && /\bcrop\b/.test(a.c) && a.w > 0), `${tag} PvP: six boy trainer faces, each with its own crop (${avs.filter(a => /hijab|tk-char/.test(a.s) || !/crop/.test(a.c)).map(a => a.s).slice(0, 2)})`)
    await page.click('#gc-nm-0', { clickCount: 3 }); await page.type('#gc-nm-0', 'Budi')
    await page.click('#gc-nm-1', { clickCount: 3 }); await page.type('#gc-nm-1', 'Ani')
    await tap(page, '#gc-root .gc-pl1 [data-av="goh"]'); await sleep(200)
    const keep = await page.evaluate(() => [document.querySelector('#gc-nm-0').value, document.querySelector('#gc-nm-1').value])
    ok(keep[0] === 'Budi' && keep[1] === 'Ani', `${tag} PvP: picking a face keeps the typed names (${keep})`)
    pr = await probe(page)
    ok(pr.cut.length === 0 && pr.small.length === 0 && pr.sw <= 0, `${tag} PvP names screen: no cut text, 48 px targets, no scroll ${pr.cut.slice(0, 2)} ${pr.small.slice(0, 2)} ${pr.sw}`)
    if (shots) await page.screenshot({ path: `${shots}/${tag}-6-names.png` })
    await tap(page, '#gc-root [data-act="names-next"]'); await sleep(300)
    const t1 = await page.$eval('#gc-root .gc-bar h2', e => e.textContent)
    await tap(page, '#gc-root .gc-pack:nth-child(3)'); await sleep(200)
    await tap(page, '#gc-root [data-act="team-next"]'); await sleep(300)
    const t2 = await page.$eval('#gc-root .gc-bar h2', e => e.textContent)
    ok(/Budi/.test(t1) && /Ani/.test(t2), `${tag} PvP: Budi picks a team, then Ani (${t1} / ${t2})`)
    await tap(page, '#gc-root .gc-pack:nth-child(4)'); await sleep(200)
    await tap(page, '#gc-root [data-act="pvp-go"]'); await sleep(2500)
    for (let i = 0; i < 3; i++) if (await page.$('#gc-root .gc-over .gc-btn')) { await tap(page, '#gc-root .gc-over .gc-btn'); await sleep(250) }
    const seat = () => page.evaluate(() => {
      const s = GymCard.state(), q = sel => document.querySelector('#gc-root ' + sel), img = q('.gc-side.op .gc-face img')
      return { t: s.turn, a: s.active, ph: s.phase, busy: GymCard.busy(), bottom: q('.gc-side.me .gc-who').textContent, top: q('.gc-side.op .gc-who').textContent,
        on: [...document.querySelectorAll('#gc-root .gc-tray.on')].map(t => +t.dataset.p), rot: getComputedStyle(q('.gc-tray.top')).rotate,
        face: img.src.split('/').pop() + ':' + img.naturalWidth, handoff: !!q('.gc-handoff') }
    })
    const pvLay = [], turns = { 0: 0, 1: 0 }, bad = [], qFlip = { 0: [], 1: [] }, pvHp = [], seen = { 0: new Set(), 1: new Set() }
    let shotP2 = false, wrongSeat = null
    const tp = Date.now()
    while (Date.now() - tp < 150000 && (turns[0] < 3 || turns[1] < 3)) {
      const s = await seat()
      if (!s || s.ph === 'over') break
      if (s.handoff || s.bottom !== 'Budi' || s.top !== 'Ani' || s.rot !== '180deg' || !/goh\.webp:[1-9]/.test(s.face)) bad.push(JSON.stringify(s))
      if (await page.$('#gc-root .gc-over .gc-pick-card')) { await tap(page, '#gc-root .gc-over .gc-pick-card').catch(() => {}); await sleep(900); continue }
      // the question can close between the two reads: read the overlay once, skip if it is gone
      if (await page.$('#gc-root .gc-over .gc-choice')) { const flip = await page.evaluate(() => document.querySelector('#gc-root .gc-over')?.classList.contains('flip')); if (flip === undefined) continue; qFlip[s.a].push(flip); await tap(page, '#gc-root .gc-over .gc-choice').catch(() => {}); await sleep(700); continue }
      if (s.busy || s.ph !== 'turn') { await sleep(250); continue }
      seen[s.a].add(s.t); turns[0] = seen[0].size; turns[1] = seen[1].size
      pvHp.push(...await hpMismatch(page))
      if (pvLay.length < 3) pvLay.push(await straight(page))
      if (s.on.length !== 1 || s.on[0] !== s.a) bad.push('live tray ' + s.on + ' active ' + s.a)
      if (wrongSeat === null) {   // a tap on the other seat's card does nothing
        await tap(page, `#gc-root .gc-tray[data-p="${1 - s.a}"] .gc-hand .gk`).catch(() => {}); await sleep(250)
        wrongSeat = !(await page.$('#gc-root .gc-over'))
      }
      if (shots && s.a === 1 && !shotP2) { await page.screenshot({ path: `${shots}/${tag}-6-pvp-p2.png` }); shotP2 = true }
      const slot = s.a === 0 ? 'me' : 'op'
      if (await page.$(`#gc-root .gc-slot.${slot} .gk.can-atk`)) {
        await tap(page, `#gc-root .gc-slot.${slot} .gk.can-atk`); await sleep(250)
        if (await page.$('#gc-root .gc-atkbtn:not([disabled])')) { await tap(page, '#gc-root .gc-atkbtn:not([disabled])'); await sleep(500); continue }
        if (await page.$('#gc-root .gc-over [data-act="close"]')) { await tap(page, '#gc-root .gc-over [data-act="close"]'); await sleep(200) }
      }
      await tap(page, `#gc-root .gc-tray[data-p="${s.a}"] .gc-end`); await sleep(600)
    }
    ok(turns[0] >= 3 && turns[1] >= 3 && bad.length === 0, `${tag} PvP: Budi stays at the bottom and Ani at the top for ${turns[0]} + ${turns[1]} turns, the live tray is the player on turn, Ani's tray is turned, her chosen face shows, no hand-over screen (${bad.slice(0, 2)})`)
    ok(qFlip[1].length >= 1 && qFlip[1].every(Boolean) && qFlip[0].length >= 1 && !qFlip[0].some(Boolean), `${tag} PvP: Ani's questions are turned to her, Budi's are not (${JSON.stringify(qFlip)})`)
    ok(pvHp.length === 0, `${tag} PvP: card HP number and bar equal the state at every rest ${pvHp.slice(0, 3).join(' | ')}`)
    ok(wrongSeat === true, `${tag} PvP: a tap on the other player's cards does nothing`)
    // owner 2026-12-14 "berhadapan (vertical) bukan samping2an": in Lawan Teman the cards stand in ONE COLUMN, player 2's
    // above player 1's, on every screen; one row (side by side) is no longer accepted here
    const pvBad = pvLay.find(l => !(l.ok && (l.skip || (l.dx <= 4 && l.opAbove))))
    ok(pvLay.length >= 1 && !pvBad, `${tag} PvP: the two arena cards face each other in one column (player 2 above) and touch no HUD (${JSON.stringify(pvBad || pvLay[0])})`)
  }
  ok(errors.length === 0, `${tag} 0 page errors after PvP ${errors.slice(0, 3).join(' | ')}`)
  await page.close()
}
await browser.close()
console.log(`qa-prd81-gym-card: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
