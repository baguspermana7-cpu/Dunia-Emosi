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
// PRD-65E (§65E): every answer explains the option picked, right or wrong.
// E2a right pick: "Pilihan Anda" + the reason of that option, no second line, and a "Dasar" line with a source link.
// E2b wrong pick: the picked option's reason AND "Jawaban benar" with the right option's reason, plus the "Dasar" line.
// E2c the same in English ("Your pick", "Correct answer", "Basis", the en reasons).
// E2e English mode leaves no Indonesian in the timer ("Sisa") or in a law-based question's rule line ("UU Federal", "Pasal").
// E2d result list ("Semua"): every answered item shows the reason of the user's pick; a wrong one also the right reason.
// Viewports 390x844, 1000x657, 1280x800; the feedback block stays in view after the auto-scroll (exIn).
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
// PRD-65E: what the feedback block says, against the bank's own reasons for this question
const why = (p, l) => p.evaluate(l => {
  const r = window.__uaeSim.run(), q = r.qs[r.i].q, pk = r.picks[r.i], ex = document.getElementById('q-explain')
  const line = k => { const e = ex.querySelector(`[data-why="${k}"]`); return e ? { t: e.textContent.replace(/\s+/g, ' ').trim(), w: (e.querySelector('b') || {}).textContent || '', svg: !!e.querySelector('svg') } : null }
  const b = ex.querySelector('[data-why="basis"]')
  return { pk, a: q.a, pick: line('pick'), right: line('right'), wantPick: q.why ? q.why[pk][l] : null, wantRight: q.why ? q.why[q.a][l] : null, optPick: q.opts[pk][l], optRight: q.opts[q.a][l],
    basis: b ? b.textContent : '', link: !!(b && b.querySelector('a[href^="http"]')) }
}, l)
const has = (line, s) => !!(line && s && line.t.includes(s))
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
    exIn: (() => { if (ex.hidden) return false; const top = document.querySelector('.u-top').getBoundingClientRect().bottom, lim = Math.min(innerHeight, document.querySelector('.u-qnav').getBoundingClientRect().top); return er.top >= top - 1 && (er.bottom <= lim - 7.5 || er.height > lim - top - 16) })(),   // PRD-65F: 8 px of air above the answer bar
    geo: (() => { const top = document.querySelector('.u-top').getBoundingClientRect().bottom, lim = Math.min(innerHeight, document.querySelector('.u-qnav').getBoundingClientRect().top); return `block ${Math.round(er.top)}-${Math.round(er.bottom)} between ${Math.round(top)} and ${Math.round(lim)}, scrollY ${Math.round(scrollY)}` })(),
    seen: Object.values(window.__uaeSim.state().q || {}).reduce((s, x) => s + x.seen, 0),
    ox: document.documentElement.scrollWidth - innerWidth,
    minH: Math.min(...opts.map(o => o.getBoundingClientRect().height))
  }
})
try {
  for (const [w, h] of [[390, 844], [1000, 657], [1280, 800]]) {
    const ctx = await b.createBrowserContext()
    const p = await ctx.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e).slice(0, 160)))
    p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text().slice(0, 160)) })
    await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: true })
    await p.goto(BASE + '/games/ujian-sim-abudhabi.html', { waitUntil: 'load' }); await p.waitForFunction(() => window.__uaeSim && document.querySelector('[data-act="exam"]'), { timeout: 15000 }); await sleep(600)
    await p.evaluate(() => window.UAEI18N && window.UAEI18N.set('id')); await sleep(300)
    await p.tap('[data-act="exam"]'); await p.waitForSelector('#d-exam[open]', { timeout: 5000 }); await p.tap('#exam-go'); await p.waitForFunction(() => window.__uaeSim.run() && document.querySelector('.u-opt'), { timeout: 15000 }); await sleep(200)   // fixed sleeps lost the race at 1000x657 under load (15/9, 17/7)
    const n = await p.evaluate(() => window.__uaeSim.run().qs.length)
    let rights = 0, wrongs = 0
    // A1 right
    let a = await p.evaluate(() => { const r = window.__uaeSim.run(); return r.qs[r.i].q.a })
    await tapOpt(p, `.u-opt[data-oi="${a}"]`); await p.waitForSelector('.u-opt.is-right', { timeout: 5000 }).catch(() => {}); await sleep(250); rights++
    let m = await marks(p)
    ok(m.right.length === 1 && m.right[0] === a && !m.wrong.length && m.exLen > 20 && m.exIn, `A1 ${w}x${h}: right pick marks [${m.right}] right, wrong [${m.wrong}], explanation ${m.exLen} chars, in view ${m.exIn}`)
    let y = await why(p, 'id')
    ok(has(y.pick, 'Pilihan Anda') && /Benar/.test(y.pick.w) && y.pick.svg && has(y.pick, y.optPick) && has(y.pick, y.wantPick) && !y.right && /Dasar/.test(y.basis) && y.link && m.exIn, `E2a ${w}x${h}: right pick says "${(y.pick || {}).t?.slice(0, 70)}…", own reason ${has(y.pick, y.wantPick)}, no second line ${!y.right}, Dasar+link ${/Dasar/.test(y.basis) && y.link}, in view ${m.exIn}`)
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
    y = await why(p, 'id')
    ok(has(y.pick, 'Pilihan Anda') && /Salah/.test(y.pick.w) && has(y.pick, y.optPick) && has(y.pick, y.wantPick) && has(y.right, 'Jawaban benar') && has(y.right, y.optRight) && has(y.right, y.wantRight) && /Dasar/.test(y.basis) && y.link && m.exIn, `E2b ${w}x${h}: wrong pick reason ${has(y.pick, y.wantPick)}, right reason ${has(y.right, y.wantRight)}, Dasar+link ${/Dasar/.test(y.basis) && y.link}, in view ${m.exIn}`)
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
    await p.waitForSelector('#d-submit[open]', { timeout: 5000 }); await p.tap('#submit-yes')   // PRD-65F: submitting asks first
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
    // E2d: match each item to its bank question by text and compare the shown reasons
    const rl = await p.evaluate(() => {
      // sign questions share one text ("Apa arti rambu ini?"): the item matches any question with that text whose
      // option + reason is the one shown
      return [...document.querySelectorAll('#r-list > .u-panel')].map(e => {
        const t = e.querySelector('p b').textContent.trim(), pk = e.querySelector('[data-why="pick"] .u-why-t'), rt = e.querySelector('[data-why="right"] .u-why-t')
        if (!pk) return { skip: true }
        const hit = window.UAESim.questions.filter(q => q.q.id === t).map(q => ({ q, oi: q.opts.findIndex((o, i) => pk.textContent === o.id + ' \u2014 ' + q.why[i].id) }))
          .filter(x => x.oi >= 0 && (x.oi === x.q.a || (rt && rt.textContent === x.q.opts[x.q.a].id + ' \u2014 ' + x.q.why[x.q.a].id)))
        return { okPick: !!hit.length, okRight: !!hit.length, basis: !!e.querySelector('[data-why="basis"] a') }
      })
    })
    const ans = rl.filter(x => !x.skip)
    ok(ans.length >= 2 && ans.every(x => x.okPick && x.okRight && x.basis), `E2d ${w}x${h}: ${ans.filter(x => x.okPick).length} of ${ans.length} answered items show the reason of the pick, ${ans.filter(x => x.okRight).length} the right reason when wrong, ${ans.filter(x => x.basis).length} a basis link`)
    const rox = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    ok(!errs.length && ox <= 0 && rox <= 0 && minH >= 48, `A6 ${w}x${h}: errors ${errs.length} ${errs.slice(0, 2).join(' | ')}, sideways ${Math.max(ox, rox)}, option min height ${Math.round(minH)}`)
    await ctx.close()
    // E2c English: right pick then wrong pick, in practice mode on a fresh page
    const ce = await b.createBrowserContext(), pe = await ce.newPage()
    pe.on('pageerror', e => errs.push(String(e).slice(0, 160)))
    await pe.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: true })
    await pe.goto(BASE + '/games/ujian-sim-abudhabi.html', { waitUntil: 'load' }); await pe.waitForFunction(() => window.__uaeSim && document.querySelector('[data-act="exam"]'), { timeout: 15000 }); await sleep(600)
    await pe.evaluate(() => window.UAEI18N.set('en')); await sleep(300)
    await pe.tap('[data-act="exam"]'); await pe.waitForSelector('#d-exam[open]', { timeout: 5000 }); await pe.tap('#exam-go'); await pe.waitForFunction(() => window.__uaeSim.run() && document.querySelector('.u-opt'), { timeout: 15000 }); await sleep(200)
    let ea = await pe.evaluate(() => { const r = window.__uaeSim.run(); return r.qs[r.i].q.a })
    await tapOpt(pe, `.u-opt[data-oi="${ea}"]`); await pe.waitForSelector('.u-opt.is-right', { timeout: 5000 }).catch(() => {}); await sleep(250)
    const e1 = await why(pe, 'en'), m1 = await marks(pe)
    await pe.tap('#q-next'); await pe.waitForFunction(() => !document.querySelector('.u-opt.is-right'), { timeout: 5000 }).catch(() => {}); await sleep(150)
    const eb = await pe.evaluate(() => { const r = window.__uaeSim.run(), q = r.qs[r.i].q; return (q.a + 1) % q.opts.length })
    await tapOpt(pe, `.u-opt[data-oi="${eb}"]`); await pe.waitForSelector('.u-opt.is-wrong', { timeout: 5000 }).catch(() => {}); await sleep(250)
    const e2 = await why(pe, 'en'), m2 = await marks(pe)
    ok(has(e1.pick, 'Your pick') && /Correct/.test(e1.pick.w) && has(e1.pick, e1.wantPick) && !e1.right && /Basis/.test(e1.basis) && e1.link && m1.exIn &&
      has(e2.pick, 'Your pick') && /Wrong/.test(e2.pick.w) && has(e2.pick, e2.wantPick) && has(e2.right, 'Correct answer') && has(e2.right, e2.wantRight) && /Basis/.test(e2.basis) && e2.link && m2.exIn,
    `E2c ${w}x${h} English: right "${(e1.pick || {}).t?.slice(0, 60)}…" reason ${has(e1.pick, e1.wantPick)}; wrong reason ${has(e2.pick, e2.wantPick)} + right reason ${has(e2.right, e2.wantRight)}; Basis+link ${e1.link && e2.link}; in view ${m1.exIn && m2.exIn}${m1.exIn && m2.exIn ? '' : ` (right: ${m1.geo}; wrong: ${m2.geo})`}`)
    // E2e: a question that cites a law article, then the timer, both in English
    await pe.evaluate(() => { const r = window.__uaeSim.run(), q = window.UAESim.questions.find(x => x.rule && /Pasal/.test(x.rule)); r.qs[r.i + 1] = { q, order: [0, 1, 2, 3] } })
    await pe.tap('#q-next'); await sleep(200)
    await tapOpt(pe, '.u-opt[data-oi="0"]'); await sleep(300)
    const e5 = await pe.evaluate(() => ({ basis: (document.querySelector('#q-explain [data-why="basis"]') || {}).textContent || '', timer: document.getElementById('q-timer').textContent }))
    ok(/Article/.test(e5.basis) && !/Pasal|UU Federal|Aturan pelaksana/.test(e5.basis) && /left/.test(e5.timer) && !/Sisa/.test(e5.timer),
      `E2e ${w}x${h} English: rule line "${e5.basis.slice(0, 70)}", timer "${e5.timer}"`)
    await ce.close()
  }
} catch (e) { ok(false, 'crash: ' + String(e && e.stack || e).slice(0, 400)) }
await b.close()
console.log(`qa-prd65-sim-feedback: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
