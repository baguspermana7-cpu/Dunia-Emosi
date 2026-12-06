#!/usr/bin/env node
// qa-prd65-sim-feedback — PRD-65 §4 (docs/prd/PRD-65-sim-simulasi-berkendara.md): Persiapan SIM shows right/wrong and
// the explanation on every answer, in the exam too. Real browser, 390x844 and 1000x657.
// A1 exam, tap the RIGHT option: one option marked right, none wrong, explanation > 20 chars inside the viewport.
// A2 next question, tap a WRONG option: it is marked wrong, the right one right, explanation visible.
// A3 lock: another tap changes neither the marks nor the pick, and the question is recorded once.
// A4 marks are not colour only: every marked option holds an svg and a visually hidden word.
// A5 finish: "Semua" lists every question of the run with an explanation; the score equals the right picks made;
//    spaced repetition saw each question exactly once.
// A6 0 page errors, no sideways scroll, option tap targets >= 48 px.
// Usage: QA_BASE=http://127.0.0.1:8095 node tools/qa-prd65-sim-feedback.mjs
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))
// tap only when the option is really under the finger: an option still sliding in, or under the sticky bar, took the
// tap elsewhere at 1000x657 (runs 15/9, 17/7). The page itself is not at fault; a person taps what they see.
async function tapOpt (p, sel) {
  for (let t = 0; t < 20; t++) {
    const pt = await p.evaluate(sel => {
      const el = document.querySelector(sel); if (!el) return null
      el.scrollIntoView({ block: 'center' })
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y)
      return { x, y, on: !!hit && (hit === el || el.contains(hit)), still: !el.getAnimations || !el.getAnimations({ subtree: true }).some(a => a.playState === 'running') }
    }, sel)
    if (pt && pt.on && pt.still) { await p.touchscreen.tap(pt.x, pt.y); return true }
    await sleep(100)
  }
  await p.tap(sel); return false
}
const { default: puppeteer } = await import('puppeteer')
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
const marks = p => p.evaluate(() => {
  const r = window.__uaeSim.run(), opts = [...document.querySelectorAll('#q-opts .u-opt')]
  const ex = document.getElementById('q-explain'), er = ex.getBoundingClientRect()
  const vh = e => { const cs = getComputedStyle(e), rc = e.getBoundingClientRect(); return (rc.width <= 1 && rc.height <= 1) || cs.clipPath === 'inset(50%)' || /rect\(0/.test(cs.clip) }
  return {
    i: r.i, pick: r.picks[r.i], a: r.qs[r.i].q.a,
    right: opts.filter(o => o.classList.contains('is-right')).map(o => +o.dataset.oi),
    wrong: opts.filter(o => o.classList.contains('is-wrong')).map(o => +o.dataset.oi),
    plain: opts.filter(o => o.matches('.is-right, .is-wrong')).filter(o => !o.querySelector('svg') || ![...o.querySelectorAll('*')].some(e => vh(e) && /^(Benar|Salah|Correct|Wrong)$/.test(e.textContent.trim()))).length,
    // in view = not under the sticky top bar, and not under the sticky answer bar / tab bar at the bottom
    exShown: !ex.hidden, exLen: ex.textContent.trim().length,
    exIn: (() => { if (ex.hidden) return false; const top = document.querySelector('.u-top').getBoundingClientRect().bottom, lim = Math.min(innerHeight, document.querySelector('.u-qnav').getBoundingClientRect().top); return er.top >= top - 1 && (er.bottom <= lim + 1 || er.height > lim - top) })(),
    seen: Object.values(window.__uaeSim.state().q || {}).reduce((s, x) => s + x.seen, 0),
    ox: document.documentElement.scrollWidth - innerWidth,
    minH: Math.min(...opts.map(o => o.getBoundingClientRect().height))
  }
})
try {
  for (const [w, h] of [[390, 844], [1000, 657]]) {
    const ctx = await b.createBrowserContext()
    const p = await ctx.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e).slice(0, 160)))
    p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text().slice(0, 160)) })
    await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: true })
    await p.goto(BASE + '/games/ujian-sim-abudhabi.html', { waitUntil: 'load' }); await p.waitForFunction(() => window.__uaeSim && document.querySelector('[data-act="exam"]'), { timeout: 15000 }); await sleep(600)
    await p.evaluate(() => window.UAEI18N && window.UAEI18N.set('id')); await sleep(300)
    await p.tap('[data-act="exam"]'); await p.waitForFunction(() => window.__uaeSim.run() && document.querySelector('.u-opt'), { timeout: 15000 }); await sleep(200)   // fixed sleeps lost the race at 1000x657 under load (15/9, 17/7)
    const n = await p.evaluate(() => window.__uaeSim.run().qs.length)
    let rights = 0, wrongs = 0
    // A1 right
    let a = await p.evaluate(() => { const r = window.__uaeSim.run(); return r.qs[r.i].q.a })
    await tapOpt(p, `.u-opt[data-oi="${a}"]`); await p.waitForSelector('.u-opt.is-right', { timeout: 5000 }).catch(() => {}); await sleep(250); rights++
    let m = await marks(p)
    ok(m.right.length === 1 && m.right[0] === a && !m.wrong.length && m.exLen > 20 && m.exIn, `A1 ${w}x${h}: right pick marks [${m.right}] right, wrong [${m.wrong}], explanation ${m.exLen} chars, in view ${m.exIn}`)
    const fo = await p.evaluate(() => document.activeElement && document.activeElement.id)
    ok(fo === 'q-next', `A1 ${w}x${h}: "Berikutnya" has focus after answering (${fo})`)
    let plain = m.plain, minH = m.minH, ox = m.ox
    await p.tap('#q-next'); await p.waitForFunction(() => !document.querySelector('.u-opt.is-right'), { timeout: 5000 }).catch(() => {}); await sleep(150)
    // A2 wrong
    a = await p.evaluate(() => { const r = window.__uaeSim.run(); return r.qs[r.i].q.a })
    const bad = await p.evaluate(() => { const r = window.__uaeSim.run(), q = r.qs[r.i].q; return (q.a + 1) % q.opts.length })
    await tapOpt(p, `.u-opt[data-oi="${bad}"]`); await p.waitForSelector('.u-opt.is-wrong', { timeout: 5000 }).catch(() => {}); await sleep(250); wrongs++
    m = await marks(p)
    ok(m.wrong.length === 1 && m.wrong[0] === bad && m.right.length === 1 && m.right[0] === a && m.exShown && m.exLen > 20 && m.exIn, `A2 ${w}x${h}: wrong pick marks wrong [${m.wrong}] (picked ${bad}), right [${m.right}] (answer ${a}), explanation in view ${m.exIn}`)
    plain += m.plain; minH = Math.min(minH, m.minH); ox = Math.max(ox, m.ox)
    // A3 lock
    const before = m
    await tapOpt(p, `.u-opt[data-oi="${a}"]`); await sleep(200)
    m = await marks(p)
    ok(m.pick === bad && String(m.right) === String(before.right) && String(m.wrong) === String(before.wrong) && m.seen === 2, `A3 ${w}x${h}: second tap keeps pick ${m.pick} (was ${bad}), marks ${m.right}/${m.wrong}, recorded ${m.seen} times for 2 answers`)
    // A4 on both answered questions
    const nMarked = before.right.length + before.wrong.length
    ok(nMarked === 2 && plain === 0, `A4 ${w}x${h}: ${nMarked} marked options on the wrong answer, ${plain} of the marked ones without an svg and a hidden word`)
    // A5 answer the rest with the first option shown
    await p.tap('#q-next'); await sleep(100)
    for (let i = 2; i < n; i++) {
      const r = await p.evaluate(() => { const r = window.__uaeSim.run(), o = document.querySelector('#q-opts .u-opt'); return { oi: +o.dataset.oi, a: r.qs[r.i].q.a } })
      await p.tap('.u-opt')
      if (r.oi === r.a) rights++; else wrongs++
      if (i === 2) { const mm = await marks(p); plain += mm.plain; ok(mm.exIn, `A5 ${w}x${h}: explanation in view on question 3 too`) }
      await p.tap('#q-next')
    }
    await sleep(300)
    const res = await p.evaluate(() => ({ home: !document.getElementById('v-result').hidden, score: document.getElementById('r-score').textContent, st: window.__uaeSim.state() }))
    const seen = Object.values(res.st.q || {}).reduce((s, x) => s + x.seen, 0), right = Object.values(res.st.q || {}).reduce((s, x) => s + x.right, 0)
    ok(res.home && res.score.trim() === rights + ' / ' + n, `A5 ${w}x${h}: score "${res.score}" equals right picks ${rights} / ${n}`)
    ok(seen === n && right === rights, `A5 ${w}x${h}: spaced repetition recorded ${seen} answers (${right} right) for ${n} questions (${rights} right)`)
    const def = await p.evaluate(() => { const bs = [...document.querySelectorAll('#v-result button')].filter(x => /^(Salah saja|Semua)$/.test(x.textContent.trim())); return bs.map(x => x.textContent.trim() + ':' + x.getAttribute('aria-pressed')).join(',') })
    ok(/Salah saja:true/.test(def) && /Semua:false/.test(def), `A5 ${w}x${h}: filter defaults to "Salah saja" with ${wrongs} wrong (${def})`)
    const shownWrong = await p.$$eval('#r-list > .u-panel', l => l.filter(e => e.offsetParent !== null).length)
    ok(shownWrong === wrongs, `A5 ${w}x${h}: "Salah saja" shows ${shownWrong} items for ${wrongs} wrong`)
    await p.evaluate(() => [...document.querySelectorAll('#v-result button')].find(x => x.textContent.trim() === 'Semua').click()); await sleep(200)
    const list = await p.$$eval('#r-list > .u-panel', l => l.filter(e => e.offsetParent !== null).map(e => ({ you: /Jawaban Anda|Tidak dijawab/.test(e.textContent), ok: /Jawaban benar/.test(e.textContent), ex: Math.max(0, ...[...e.querySelectorAll('p.u-muted')].map(x => x.textContent.trim().length)) })))
    ok(list.length === n && list.every(x => x.you && x.ok && x.ex > 20), `A5 ${w}x${h}: "Semua" lists ${list.length} of ${n}, all with your answer, the right one and an explanation: ${list.every(x => x.you && x.ok && x.ex > 20)}`)
    const rox = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    ok(!errs.length && ox <= 0 && rox <= 0 && minH >= 48, `A6 ${w}x${h}: errors ${errs.length} ${errs.slice(0, 2).join(' | ')}, sideways ${Math.max(ox, rox)}, option min height ${Math.round(minH)}`)
    await ctx.close()
  }
} catch (e) { ok(false, 'crash: ' + String(e && e.stack || e).slice(0, 400)) }
await b.close()
console.log(`qa-prd65-sim-feedback: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
