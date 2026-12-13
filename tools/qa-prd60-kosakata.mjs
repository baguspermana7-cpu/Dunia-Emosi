#!/usr/bin/env node
// PRD-60 section 27: Kosakata in a real browser. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd60-kosakata.mjs [shots dir]
//   K1 map: a path of level nodes (far locked word-bank levels counted, not drawn); topic level 1 open and marked
//      "Mulai", level 2 locked, each word-bank unit open at its first level (PRD-66B); no emoji; 0 horizontal scroll
//   K2 a whole level 1 played with right answers: every step kind renders, the button is on screen and >= 48 px,
//      the lesson reaches the bottom of the screen (no empty lower half), 3 stars, level 2 opens, points rise
//   K3 a wrong answer: the bottom sheet turns red and names the right answer; the level then gives fewer than 3 stars
//   K4 progress survives a reload; switching the learner changes the number of levels
//   K5 a late level (stage 3 or 4) asks to spell or type and runs a speed round that ends by itself
//   K6 due words come back two days later as one review session that changes no level
//   K8 spelling: tap a placed letter to send it back; Hapus empties the word
// at 390x844, 1000x657 and 844x390
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SHOTS = process.argv[2] || ''
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })
const st = p => p.evaluate(() => window.__kosakata.state())
let spellUndo = 0

// answer the step on screen; right = give the right answer
async function answer (p, right) {
  const s = await p.evaluate(() => window.__kosakata.step())
  if (s.t === 'meet') { await p.click('#kv-go'); return s.t }
  if (s.t === 'match') {
    for (const pr of s.pairs) for (const side of ['en', 'id']) { const el = await p.$(`.kv-pair[data-side="${side}"][data-w="${pr.w}"]`); const box = await el.boundingBox(); if (!box || box.y < 0 || box.y + box.height > (await p.evaluate(() => innerHeight)) + 1) throw new Error('pair button off screen: ' + JSON.stringify(box)); const hit = await el.evaluate(e => { const r = e.getBoundingClientRect(); return [[r.left + 6, r.top + 6], [r.right - 6, r.bottom - 6]].every(([x, y]) => e.contains(document.elementFromPoint(x, y))) }); if (!hit) throw new Error('pair button covered by another element: ' + JSON.stringify(box)); await el.click() }
    await p.click('#kv-go'); return s.t
  }
  if (s.t === 'kilat') {
    for (const c of s.cards) { await p.waitForSelector('.kv-opt[data-truth]:not([disabled])'); await p.click(`.kv-opt[data-truth="${(right ? c.truth : !c.truth) ? 1 : 0}"]`); await sleep(330) }
    await p.waitForFunction(() => window.__kosakata.state().lesson.done, { timeout: 8000 }); await p.click('#kv-go'); return s.t
  }
  if (s.opts) { const pick = right ? s.answer : s.opts.find(o => o !== s.answer); await p.evaluate(v => [...document.querySelectorAll('.kv-opt')].find(e => e.dataset.opt === v).click(), pick) }
  else if (s.t === 'spell') {
    const order = []; const used = new Set()
    for (const ch of (right ? s.en : s.en.split('').reverse().join(''))) { const i = s.letters.findIndex((c, k) => c === ch && !used.has(k)); used.add(i); order.push(i) }
    // K8 (owner 2026-12-13 "nggak ada tombol clear atau kembalikan huruf yang salah"): a placed letter goes back with a
    // tap on it, the others close up; Hapus empties the word and Periksa locks again
    if (right && order.length >= 2) {
      await p.click(`.kv-tile[data-tile="${order[1]}"]`); await p.click(`.kv-tile[data-tile="${order[0]}"]`)
      const look = () => p.evaluate(() => ({ slots: [...document.querySelectorAll('.kv-slot')].map(e => e.textContent), used: [...document.querySelectorAll('.kv-tile.used')].map(e => +e.dataset.tile), clear: !document.getElementById('kv-clear').disabled, go: !document.getElementById('kv-go').disabled }))
      const a = await look()
      if (SHOTS && !spellUndo) await p.screenshot({ path: `${SHOTS}/kv-spell-undo-${p.viewport().width}.png` })
      await p.click('.kv-slot[data-slot="0"]'); const b1 = await look()
      await p.click('#kv-clear'); const c1 = await look()
      const L = s.letters
      const good = a.slots[0] === L[order[1]] && a.slots[1] === L[order[0]] && a.clear &&
        b1.slots[0] === L[order[0]] && b1.slots[1] === '' && !b1.used.includes(order[1]) && b1.used.includes(order[0]) &&
        c1.slots.every(x => x === '') && c1.used.length === 0 && !c1.clear && !c1.go
      if (!spellUndo++ || !good) ok(good, `K8 tap a placed letter: it goes back (${a.slots.join('')} -> ${b1.slots.join('')}), Hapus empties the word (${JSON.stringify(c1)})`)
    }
    for (const i of order) await p.click(`.kv-tile[data-tile="${i}"]`)
  } else if (s.t === 'typed') await p.type('#kv-type', right ? s.en : 'zzz')
  await p.click('#kv-go')                                   // Periksa
  return s.t
}
const geometry = p => p.evaluate(() => {
  const go = document.getElementById('kv-go').getBoundingClientRect(), stage = document.getElementById('kv-stage').getBoundingClientRect()
  return { goBottom: Math.round(go.bottom), goH: Math.round(go.height), vh: innerHeight, scrollX: document.documentElement.scrollWidth - innerWidth, scrollY: document.documentElement.scrollHeight - innerHeight, stageH: Math.round(stage.height),
    small: [...document.querySelectorAll('#kv-lesson button:not([hidden])')].filter(e => e.offsetParent && (e.offsetHeight < 48 || e.offsetWidth < 48)   /* layout size: the entrance animation scales the box */).map(e => e.className).slice(0, 3) }
})

try {
  for (const [w, h] of [[390, 844], [1000, 657], [844, 390]]) {
    const c = await b.createBrowserContext(), p = await c.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 140)))
    await p.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
    await p.goto(BASE + '/games/english-kosakata.html', { waitUntil: 'load' })
    await p.waitForFunction(() => window.__kosakata && document.querySelectorAll('.kv-node').length > 10, { timeout: 15000 })
    // PRD-66B: the word bank joins the map once its level files have loaded; measure the map after that
    await p.waitForFunction(() => { const k = window.__kosakata, s = window.EnglishBankShipped; return !k.bank || !s || k.bank().loaded.length === s.levels.length }, { timeout: 30000 })
    const tag = `${w}x${h}`
    const m = await p.evaluate(() => ({ nodes: document.querySelectorAll('.kv-node').length, open: [...document.querySelectorAll('.kv-node:not([disabled])')].filter(n => !/Kata umum \d+,/.test(n.getAttribute('aria-label'))).length, bankOpen: [...document.querySelectorAll('.kv-node:not([disabled])')].filter(n => /Kata umum \d+, bagian 1,/.test(n.getAttribute('aria-label'))).length, more: [...document.querySelectorAll('.kv-more')].reduce((a, e) => a + parseInt(e.textContent), 0), cur: (document.querySelector('.kv-cur') || {}).dataset?.level, bubble: (document.querySelector('.kv-bubble') || {}).textContent,
      units: document.querySelectorAll('.kv-unit').length, bankUnits: [...document.querySelectorAll('.kv-unit b')].filter(e => /^Kata umum \d+$/.test(e.textContent)).length, sndRight: Math.round(innerWidth - document.getElementById('kv-snd').getBoundingClientRect().right), tabsTop: Math.round(document.getElementById('kv-modes').getBoundingClientRect().top - document.querySelector('.u-top').getBoundingClientRect().bottom), emoji: /\p{Extended_Pictographic}/u.test(document.body.innerText), sx: document.documentElement.scrollWidth - innerWidth,
      xs: [...document.querySelectorAll('.kv-row')].slice(0, 8).map(e => Math.round(e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2)) }))
    const s0 = await st(p)
    ok(m.nodes + m.more === s0.levels && m.open === 1 && m.bankOpen === m.bankUnits && m.bankUnits >= 1 && m.cur === '1' && m.bubble === 'Mulai' && m.units >= 10 && !m.emoji && m.sx <= 0 && new Set(m.xs).size >= 4 && m.sndRight <= Math.max(24, (w - 880) / 2 + 24) && m.tabsTop >= 0,
      `K1 ${tag}: ${m.nodes} nodes + ${m.more} counted for ${s0.levels} levels in ${m.units} units, ${m.open} topic level open, ${m.bankOpen} bank units open at their first level, current ${m.cur} "${m.bubble}", path x positions ${m.xs.slice(0, 5).join(' ')}, emoji ${m.emoji}, horizontal scroll ${m.sx}; sound button ${m.sndRight} px from the right edge, learner tabs ${m.tabsTop} px below the top bar`)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/kv-map-${tag}.png` })

    // K2: level 1, all right
    await p.click('.kv-node[data-level="1"]'); await p.waitForSelector('#kv-sheet:not([hidden])'); await sleep(300)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/kv-sheet-${tag}.png` })
    await p.click('#kv-start'); await p.waitForFunction(() => window.__kosakata.state().lesson)
    const kinds = {}, geo = [], arts = []
    for (let guard = 0; guard < 80; guard++) {
      const s = await st(p); if (s.screen !== 'kv-lesson') break
      await sleep(120)
      const g = await geometry(p); geo.push(g)
      const art = await p.evaluate(() => { const a = document.querySelector('#kv-stage .kv-art'), s = document.getElementById('kv-stage'); return a ? Math.max(a.offsetWidth / s.clientWidth, a.offsetHeight / s.clientHeight) : null }); if (art !== null) arts.push(art)
      const kind = s.lesson.kind
      if (SHOTS && !kinds[kind]) { await sleep(450); await p.screenshot({ path: `${SHOTS}/kv-${kind}-${tag}.png` }) }
      kinds[kind] = (kinds[kind] || 0) + 1
      const t = await answer(p, true)
      if (t !== 'meet' && t !== 'match' && t !== 'kilat') {
        const fb = await p.evaluate(() => ({ cls: document.getElementById('kv-foot').className, text: document.getElementById('kv-fb').textContent }))
        if (!/\bok\b/.test(fb.cls)) geo.push({ wrongFb: fb.text })
        if (SHOTS && !kinds.fb) { kinds.fb = 1; await sleep(300); await p.screenshot({ path: `${SHOTS}/kv-fb-${tag}.png` }) }
        await p.click('#kv-go')
      }
    }
    const done = await st(p), stars1 = await p.evaluate(() => window.__kosakata.stars(1))
    const tall = h >= 560
    const badGeo = geo.filter(g => g.wrongFb || g.scrollX > 0 || g.goH < 47.5 || g.goBottom > g.vh + 1 || (g.small && g.small.length) || (tall && (g.goBottom < g.vh * 0.93 || g.scrollY > 1)))
    ok(done.screen === 'kv-done' && stars1 === 3 && done.xp > 0 && kinds.meet >= 3 && kinds.en2id >= 3 && kinds.id2en >= 3 && kinds.match === 1 && badGeo.length === 0 && errs.length === 0 && arts.length >= 6 && (!tall || Math.min(...arts) >= 0.3),
      `K2 ${tag}: level 1 played right: kinds ${Object.entries(kinds).filter(([k]) => k !== 'fb').map(([k, v]) => k + ' ' + v).join(', ')}; ${stars1} stars, ${done.xp} points; ${geo.length} screens measured, ${badGeo.length} with a layout defect ${badGeo[0] ? JSON.stringify(badGeo[0]).slice(0, 160) : ''}; button bottom at ${Math.min(...geo.map(g => g.goBottom || 9e9))} to ${Math.max(...geo.map(g => g.goBottom || 0))} of ${h}; picture takes at least ${Math.round(Math.min(...arts) * 100)} % of the stage on ${arts.length} screens; page errors ${errs.length} ${errs[0] || ''}`)
    if (SHOTS) { await sleep(900); await p.screenshot({ path: `${SHOTS}/kv-done-${tag}.png` }) }
    await p.click('#kv-tomap'); await sleep(300)
    const after = await p.evaluate(() => ({ open: [...document.querySelectorAll('.kv-node:not([disabled])')].filter(n => !/Kata umum \d+,/.test(n.getAttribute('aria-label'))).length, cur: document.querySelector('.kv-cur').dataset.level, done1: document.querySelector('.kv-node[data-level="1"]').classList.contains('kv-done') }))
    ok(after.open === 2 && after.cur === '2' && after.done1, `K2b ${tag}: after the pass ${after.open} levels are open, current is level ${after.cur}, level 1 shown as done ${after.done1}`)

    if (w === 390) {
      // K3: one wrong answer in level 2
      await p.evaluate(() => window.__kosakata.start(2, 77)); await sleep(200)
      let red = null
      for (let guard = 0; guard < 80; guard++) {
        const s = await st(p); if (s.screen !== 'kv-lesson') break
        const k = s.lesson.kind, wrongNow = !red && k !== 'meet' && k !== 'match' && k !== 'kilat'
        const step = await p.evaluate(() => window.__kosakata.step())
        const t = await answer(p, !wrongNow)
        if (wrongNow) { red = await p.evaluate(() => ({ cls: document.getElementById('kv-foot').className, text: document.getElementById('kv-fb').textContent })); red.want = step.answer; if (SHOTS) { await sleep(300); await p.screenshot({ path: `${SHOTS}/kv-wrong-${tag}.png` }) } }
        if (t !== 'meet' && t !== 'match' && t !== 'kilat') await p.click('#kv-go')
      }
      const stars2 = await p.evaluate(() => window.__kosakata.stars(2))
      ok(red && /\bno\b/.test(red.cls) && red.text.includes(red.want) && stars2 >= 1 && stars2 <= 3, `K3: a wrong answer turns the sheet red (${red && red.cls}) and shows "${red && red.text.slice(0, 60)}" (right answer ${red && red.want}); level 2 ends with ${stars2} stars`)
      // K4
      const xp = (await st(p)).xp
      await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__kosakata)
      const back = await st(p), keep = await p.evaluate(() => [window.__kosakata.stars(1), window.__kosakata.stars(2)])
      await p.click('.kv-mode[data-mode="dewasa"]'); await sleep(200); const adult = (await st(p)).levels
      await p.click('.kv-mode[data-mode="kecil"]'); await sleep(200); const kid = (await st(p)).levels
      await p.click('.kv-mode[data-mode="sd"]'); await sleep(200)
      ok(back.xp === xp && keep[0] === 3 && keep[1] === stars2 && adult > back.levels && kid < back.levels, `K4: after a reload points ${back.xp} (was ${xp}), stars ${keep.join('/')}; levels: small child ${kid}, school ${back.levels}, adult ${adult}`)
      // K6: no review on the day of learning; two days later the due words come back as "Ulangan hari ini"
      const sameDay = await p.evaluate(() => ({ btn: !!document.getElementById('kv-review'), due: window.__kosakata.state().due }))
      await p.evaluate(() => { const R = Date, shift = 2 * 864e5; window.Date = class extends R { constructor (...a) { if (a.length) super(...a); else super(R.now() + shift) } static now () { return R.now() + shift } } })
      await p.click('.kv-mode[data-mode="sd"]'); await sleep(250)
      const later = await p.evaluate(() => ({ btn: (document.getElementById('kv-review') || {}).textContent || '', due: window.__kosakata.state().due }))
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/kv-review-${tag}.png` })
      let revKinds = {}, revEnd = null
      if (later.btn) {
        await p.click('#kv-review'); await p.waitForFunction(() => window.__kosakata.state().lesson)
        for (let guard = 0; guard < 40; guard++) { const s = await st(p); if (s.screen !== 'kv-lesson') break; revKinds[s.lesson.kind] = (revKinds[s.lesson.kind] || 0) + 1; const t = await answer(p, true); if (t !== 'meet' && t !== 'match' && t !== 'kilat') await p.click('#kv-go') }
        revEnd = await p.evaluate(() => ({ h: document.getElementById('kv-done-h').textContent, again: document.getElementById('kv-again').hidden, due: window.__kosakata.state().due, s1: window.__kosakata.stars(1) }))
        await p.click('#kv-tomap'); await sleep(200)
      }
      ok(!sameDay.btn && sameDay.due === 0 && /Ulangan hari ini: 10 kata/.test(later.btn) && later.due === 12 && revEnd && revEnd.h === 'Ulangan selesai' && revEnd.again && revEnd.due === 2 && revEnd.s1 === 3 && !revKinds.meet,
        `K6: on the day of learning due ${sameDay.due}, button ${sameDay.btn}; two days later "${later.btn}" (due ${later.due}); session kinds ${Object.entries(revKinds).map(([k, v]) => k + ' ' + v).join(', ')}; ended "${revEnd && revEnd.h}", due left ${revEnd && revEnd.due}, level 1 stars still ${revEnd && revEnd.s1}`)
      // K7 (PRD-63 B6): finishing the last level of a topic puts one badge in the child's collection book, once
      const book = () => p.evaluate(() => (window.RewardBook ? window.RewardBook.list() : []).filter(e => e.src === 'kosakata').map(e => e.id + '|' + e.title))
      const before = await book(), shown = []
      for (const round of [1, 2]) {
        await p.evaluate(() => window.__kosakata.start(3, 11)); await sleep(200)
        for (let guard = 0; guard < 80; guard++) { const s = await st(p); if (s.screen !== 'kv-lesson') break; const t = await answer(p, true); if (t !== 'meet' && t !== 'match' && t !== 'kilat') await p.click('#kv-go') }
        shown.push(await p.evaluate(() => (document.getElementById('kv-badge') || {}).textContent || ''))
        if (SHOTS && round === 1) { await sleep(900); await p.screenshot({ path: `${SHOTS}/kv-badge-${tag}.png` }) }
      }
      const got = await book()
      ok(before.length === 0 && got.length === 1 && /^kosakata_sd_/.test(got[0]) && /Lencana baru/.test(shown[0]) && shown[1] === '', `K7: badges before ${before.length}; after the topic's last level: ${got.join(' ; ')}; result screen says "${shown[0]}"; a second pass gives no second badge (${got.length}, "${shown[1]}")`)
      await p.click('#kv-tomap'); await sleep(200)
      // K5: a late level
      const late = back.levels
      await p.evaluate(n => window.__kosakata.start(n, 5), late); await sleep(200)
      const seen = {}; let t0 = Date.now(), kilatLeft = null
      for (let guard = 0; guard < 90; guard++) {
        const s = await st(p); if (s.screen !== 'kv-lesson') break
        const k = s.lesson.kind; seen[k] = (seen[k] || 0) + 1
        if (k === 'kilat') {                                  // answer nothing: the round must end by itself
          if (SHOTS) { await sleep(300); await p.screenshot({ path: `${SHOTS}/kv-kilat-${tag}.png` }) }
          t0 = Date.now(); await p.waitForFunction(() => window.__kosakata.state().lesson.done, { timeout: 40000 }).catch(() => {}); kilatLeft = Date.now() - t0
          await p.click('#kv-go'); continue
        }
        if (SHOTS && seen[k] === 1 && (k === 'spell' || k === 'typed' || k === 'cloze' || k === 'listen')) { await sleep(400); await p.screenshot({ path: `${SHOTS}/kv-${k}-${tag}.png` }) }
        const t = await answer(p, true)
        if (t !== 'meet' && t !== 'match') await p.click('#kv-go')
      }
      const end = await st(p)
      ok(end.screen === 'kv-done' && (seen.spell || seen.typed) && seen.kilat === 1 && kilatLeft !== null && kilatLeft < 36000 && errs.length === 0, `K5: level ${late} (last): kinds ${Object.entries(seen).map(([k, v]) => k + ' ' + v).join(', ')}; the speed round with no answers ended by itself after ${kilatLeft} ms; ended on ${end.screen}; page errors ${errs.length} ${errs[0] || ''}`)
    }
    await c.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e.stack || e).slice(0, 400)) }
ok(spellUndo >= 1, `K8 the letter undo was played (${spellUndo} spell steps)`)
await b.close()
console.log(`qa-prd60-kosakata: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
