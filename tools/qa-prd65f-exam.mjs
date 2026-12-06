#!/usr/bin/env node
// qa-prd65f-exam — PRD-65F (docs/prd/PRD-65-sim-simulasi-berkendara.md §65F): the exam simulation works like an exam.
// Real browser at 390x844, 844x390 and 1280x800.
// F1 "Mulai ujian" opens an in-page chooser: "Seperti ujian asli" shows no right/wrong until the end and lets an answer
//    change; "Belajar" marks each answer at once; English-only text shows the English question only; the last choice
//    is remembered after a reload.
// F2 (390x844) every sign question of the bank: the sign sits beside the question (120-140 px wide); in English-only
//    mode the question, sign and all 4 options sit between the top bar and the action bar for all of them, in
//    bilingual mode for >= 90 %, and the rest keep the question + sign + first option in view; after "Berikutnya" the
//    question top is in view again.
// F3 during the exam the module tab bar is hidden; "Keluar" opens an in-page dialog (window.confirm never called);
//    "Simpan dan keluar" returns home with a resume button, and resuming restores questions, answers and flags.
// F4 the question map lists every question with answered / flagged / current state; a cell jumps to its question;
//    a flag survives navigation and save-and-quit; submitting asks first and states the unanswered count.
// F5 the timer has a bar and mm:ss; at 5:00 left a warning in words appears; at 0 the exam submits itself and the
//    result says so (clock moved by shifting run.t0, the page's own start time).
// F6 result: pass/fail banner with icon + word, score, pass mark, time used, a bar per topic; "Latih topik terlemah"
//    starts practice on the weakest topic; "Ulang yang salah" starts the wrong list.
// F7 two exams in a row for one family member overlap no more than the bank allows (sum over topics of
//    max(0, 2 x seats - topic size)); the measured overlap is printed.
// Usage: QA_BASE=http://127.0.0.1:8251 node tools/qa-prd65f-exam.mjs   (SHOTS=dir to save screenshots)
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, ''), SHOTS = process.env.SHOTS || ''
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const { default: puppeteer } = await import('puppeteer')
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/65f-${n}.png` }) }
// a button low on the page may sit under the fixed tab bar after the browser's own "if needed" scroll: centre it first,
// as a person scrolls before tapping
const tapC = async (p, sel) => { await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await sleep(120); await p.tap(sel) }
const click = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true }, sel)
const shown = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' }, sel)
const dlgOpen = (p, id) => p.evaluate(id => { const d = document.getElementById(id); return !!d && d.open }, id)
async function openPage (ctx, w, h, errs) {
  const p = await ctx.newPage()
  p.on('pageerror', e => errs.push(String(e).slice(0, 160)))
  p.on('dialog', d => { errs.push('native dialog: ' + d.type()); d.dismiss() })
  await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: true })
  await p.goto(BASE + '/games/ujian-sim-abudhabi.html', { waitUntil: 'load' })
  await p.waitForFunction(() => window.__uaeSim && document.querySelector('[data-act="exam"]'), { timeout: 15000 }); await sleep(400)
  await p.evaluate(() => { window.UAEI18N && window.UAEI18N.set('id'); window.__confirmCalls = 0; const c = window.confirm; window.confirm = function () { window.__confirmCalls++; return c.apply(this, arguments) } })
  return p
}
// open the chooser, pick a mode (and English-only), start
async function begin (p, mode, enOnly) {
  await tapC(p, '.u-panel [data-act="exam"]'); await p.waitForFunction(() => document.getElementById('d-exam') && document.getElementById('d-exam').open, { timeout: 5000 }).catch(() => {})
  await p.evaluate((m, e) => { document.querySelector(`#d-exam input[name="exam-mode"][value="${m}"]`).click(); const c = document.getElementById('exam-en'); if (c.checked !== e) c.click() }, mode, !!enOnly)
  await p.tap('#exam-go'); await p.waitForFunction(() => window.__uaeSim.run() && document.querySelector('.u-opt'), { timeout: 5000 }).catch(() => {}); await sleep(150)
}
const cur = p => p.evaluate(() => { const r = window.__uaeSim.run(); return r && { i: r.i, n: r.qs.length, a: r.qs[r.i].q.a, id: r.qs[r.i].q.id, sign: !!r.qs[r.i].q.sign, topic: r.qs[r.i].q.topic, pick: r.picks[r.i], mode: r.mode } })
async function answerAll (p, how) {   // how: 'right' | 'first'
  const n = (await cur(p)).n
  for (let k = 0; k < n; k++) {
    await p.evaluate(h => { const r = window.__uaeSim.run(), q = r.qs[r.i].q; document.querySelector(h === 'right' ? `.u-opt[data-oi="${q.a}"]` : '.u-opt').click() }, how)
    if (k < n - 1) await click(p, '#q-next')
  }
}
try {
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    const tag = `${w}x${h}`, errs = [], ctx = await b.createBrowserContext()
    let p = await openPage(ctx, w, h, errs)
    // ---- F1 chooser + real mode ----
    await tapC(p, '.u-panel [data-act="exam"]'); await sleep(300)
    const ch = await p.evaluate(() => ({ open: !!document.getElementById('d-exam') && document.getElementById('d-exam').open, modes: [...document.querySelectorAll('#d-exam input[name="exam-mode"]')].map(x => x.value).join(','), run: !!window.__uaeSim.run() }))
    ok(ch.open && ch.modes === 'real,learn' && !ch.run, `F1 ${tag}: "Mulai ujian" opens the chooser (${ch.modes}), no exam started yet`)
    if (w === 390) await shot(p, 'chooser-390')
    await click(p, '#d-exam [data-act="dlg-close"]'); await sleep(150)
    await begin(p, 'real', false)
    let c = await cur(p)
    await p.evaluate(a => document.querySelector(`.u-opt[data-oi="${(a + 1) % 4}"]`).click(), c.a); await sleep(150)
    const r1 = await p.evaluate(() => ({ marks: document.querySelectorAll('.u-opt.is-right, .u-opt.is-wrong').length, ex: !document.getElementById('q-explain').hidden, checked: document.querySelectorAll('.u-opt[aria-checked="true"]').length }))
    await p.evaluate(a => document.querySelector(`.u-opt[data-oi="${a}"]`).click(), c.a); await sleep(150)
    c = await cur(p)
    ok(r1.marks === 0 && !r1.ex && r1.checked === 1 && c.pick === c.a && c.mode === 'real', `F1 ${tag}: "Seperti ujian asli" shows ${r1.marks} marks, explanation ${r1.ex}, the answer can change (now ${c.pick}, right ${c.a})`)
    // ---- F3 tab bar hidden, one action bar ----
    const tabs = await shown(p, '.u-tabs'), bars = await p.evaluate(() => [...document.querySelectorAll('.u-qnav, .u-gobar')].filter(e => e.getClientRects().length && getComputedStyle(e).display !== 'none' && !e.hidden).length)
    ok(!tabs && bars === 1, `F3 ${tag}: during the exam the module tab bar is ${tabs ? 'shown' : 'hidden'}, action bars ${bars}`)
    // ---- F4 flag + map + jump ----
    await click(p, '#q-next'); await sleep(100)
    await p.tap('#q-flag'); await sleep(100)
    const fl = await p.$eval('#q-flag', e => e.getAttribute('aria-pressed'))
    await p.tap('#q-map'); await sleep(250)
    const mp = await p.evaluate(() => { const cells = [...document.querySelectorAll('#d-map .u-map-cell')]; return { open: document.getElementById('d-map').open, n: cells.length, c0: cells[0] && cells[0].dataset.ans, f1: cells[1] && cells[1].dataset.flag, cur: cells.findIndex(x => x.getAttribute('aria-current') === 'step'), lab: cells[1] && cells[1].getAttribute('aria-label'), icons: cells[1] && cells[1].querySelectorAll('svg').length } })
    ok(fl === 'true' && mp.open && mp.n === c.n && mp.c0 === 'true' && mp.f1 === 'true' && mp.cur === 1 && /ditandai/.test(mp.lab) && mp.icons >= 1, `F4 ${tag}: map ${mp.n} cells, q1 answered ${mp.c0}, q2 flagged ${mp.f1} with icon ${mp.icons}, current ${mp.cur + 1}, label "${mp.lab}"`)
    if (w === 390) await shot(p, 'map-390')
    // jump to a sign question (F2 too)
    const si = await p.evaluate(() => window.__uaeSim.run().qs.findIndex((x, i) => i > 4 && x.q.sign))
    await p.evaluate(i => document.querySelector(`#d-map .u-map-cell[data-i="${i}"]`).click(), si); await sleep(300)
    c = await cur(p)
    ok(c.i === si && !(await dlgOpen(p, 'd-map')), `F4 ${tag}: tapping cell ${si + 1} jumps to question ${c.i + 1} and closes the map`)
    if (w === 390) {
      // every sign question of the bank, drawn into this slot one at a time, in bilingual and in English-only mode
      const all = await p.evaluate(async () => {
        const r = window.__uaeSim.run(), keep = r.qs[r.i], keepEn = r.enOnly, out = { bi: [], en: [] }
        const wait = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)))
        for (const mode of ['bi', 'en']) {
          r.enOnly = mode === 'en'
          for (const q of window.UAESim.questions.filter(x => x.sign)) {
            r.qs[r.i] = { q, order: [0, 1, 2, 3] }
            document.getElementById('q-flag').click(); document.getElementById('q-flag').click()   // re-render this question
            window.scrollTo(0, 0); await wait()
            const top = document.querySelector('.u-top').getBoundingClientRect().bottom, nav = document.querySelector('.u-qnav').getBoundingClientRect().top
            const qt = document.getElementById('q-text').getBoundingClientRect(), sg = document.querySelector('#q-sign svg, #q-sign img').getBoundingClientRect()
            const op = [...document.querySelectorAll('#q-opts .u-opt')].map(o => o.getBoundingClientRect())
            const head = qt.top >= top - 1 && Math.max(qt.bottom, sg.bottom) <= nav + 1
            out[mode].push({ id: q.id, all: head && Math.max(...op.map(o => o.bottom)) <= nav + 1, first: head && op[0].bottom <= nav + 1, sw: Math.round(sg.width), over: Math.round(Math.max(...op.map(o => o.bottom)) - nav) })
          }
        }
        r.qs[r.i] = keep; r.enOnly = keepEn; document.getElementById('q-flag').click(); document.getElementById('q-flag').click(); window.scrollTo(0, 0)
        return out
      })
      const n = all.en.length, enFit = all.en.filter(x => x.all).length, biFit = all.bi.filter(x => x.all).length, rest = all.bi.filter(x => !x.all), restOk = rest.filter(x => x.first).length
      const sw = [...all.en, ...all.bi].map(x => x.sw), worst = rest.sort((x, y) => y.over - x.over)[0]
      // F2 (coordinator 2026-12-06): phones put the sign beside the question (120-140 px), so the four options fit
      ok(n >= 40 && Math.min(...sw) >= 120 && Math.max(...sw) <= 140, `F2 ${tag}: ${n} sign questions, sign beside the question ${Math.min(...sw)}-${Math.max(...sw)} px wide (law 120-140)`)
      ok(enFit === n, `F2 ${tag}: English-only: ${enFit} of ${n} sign questions fit (question, sign and all 4 options above the action bar)${enFit === n ? '' : ' (not: ' + all.en.filter(x => !x.all).map(x => x.id + ' +' + x.over).join(', ') + ')'}`)
      ok(biFit >= Math.ceil(0.9 * n) && restOk === rest.length, `F2 ${tag}: bilingual: ${biFit} of ${n} fit (law >= ${Math.ceil(0.9 * n)}); the other ${rest.length} keep question + sign + first option in view: ${restOk}${worst ? ' (worst ' + worst.id + ' +' + worst.over + ' px)' : ''}`)
      await p.evaluate(() => window.scrollTo(0, 0)); await sleep(150)
      await shot(p, 'sign-390')
      await p.evaluate(() => window.scrollTo(0, 600)); await sleep(100)
      await p.tap('#q-next'); await sleep(250)
      const back = await p.evaluate(() => ({ t: document.getElementById('q-count').getBoundingClientRect().top, bar: document.querySelector('.u-top').getBoundingClientRect().bottom, sy: scrollY }))
      ok(back.t >= back.bar - 1 && back.t < 200, `F2 ${tag}: after "Berikutnya" the question top is in view (count row at ${Math.round(back.t)}, bar ${Math.round(back.bar)})`)
    }
    // ---- F3 quit dialog, save and quit, resume ----
    const before = await p.evaluate(() => { const r = window.__uaeSim.run(); return { ids: r.qs.map(x => x.q.id).join(), picks: JSON.stringify(r.picks), flags: JSON.stringify(r.flags) } })
    await p.tap('#q-quit'); await sleep(250)
    const qd = await p.evaluate(() => ({ open: document.getElementById('d-quit').open, btns: [...document.querySelectorAll('#d-quit button')].map(x => x.id).join(), conf: window.__confirmCalls }))
    ok(qd.open && /quit-save/.test(qd.btns) && /quit-drop/.test(qd.btns) && /quit-cancel/.test(qd.btns) && qd.conf === 0, `F3 ${tag}: "Keluar" opens an in-page dialog (${qd.btns}), window.confirm calls ${qd.conf}`)
    await p.tap('#quit-save'); await sleep(300)
    const hm = await p.evaluate(() => ({ home: !document.getElementById('v-home').hidden, resume: !document.getElementById('btn-resume').hidden, tabs: document.querySelector('.u-tabs').getClientRects().length > 0 }))
    ok(hm.home && hm.resume && hm.tabs, `F3 ${tag}: "Simpan dan keluar" returns home with a resume button ${hm.resume}, tab bar back ${hm.tabs}`)
    await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__uaeSim, { timeout: 15000 }); await sleep(300)
    await tapC(p, '#btn-resume'); await sleep(300)
    const after = await p.evaluate(() => { const r = window.__uaeSim.run(); return r && { ids: r.qs.map(x => x.q.id).join(), picks: JSON.stringify(r.picks), flags: JSON.stringify(r.flags), mode: r.mode } })
    ok(after && after.ids === before.ids && after.picks === before.picks && after.flags === before.flags && after.mode === 'real', `F3/F4 ${tag}: after a reload, resume restores the same questions, answers and flags (mode ${after && after.mode})`)
    // ---- F5 timer ----
    const tb = await p.evaluate(() => ({ bar: !!document.querySelector('#q-tbar') && document.querySelector('#q-tbar').getClientRects().length > 0, t: document.getElementById('q-timer').textContent }))
    await p.evaluate(() => { const r = window.__uaeSim.run(); r.t0 = Date.now() - (r.limit - 299) * 1000 }); await sleep(800)
    const wn = await p.evaluate(() => { const e = document.getElementById('q-warn'); return { shown: !!e && !e.hidden && e.getClientRects().length > 0, t: e ? e.textContent : '', timer: document.getElementById('q-timer').textContent, mark: document.getElementById('q-timer').dataset.warn } })
    ok(tb.bar && /\d+:\d\d/.test(tb.t) && wn.shown && /5 menit/.test(wn.t) && wn.mark === 'true', `F5 ${tag}: timer "${tb.t}" with a bar ${tb.bar}; at 4:59 the warning reads "${wn.t}" (timer "${wn.timer}")`)
    if (w === 390) { await p.evaluate(() => window.scrollTo(0, 0)); await shot(p, 'warn-390') }
    // ---- F4 submit asks first ----
    await p.evaluate(() => { const r = window.__uaeSim.run(); r.i = r.qs.length - 1 }); await click(p, '#q-prev'); await click(p, '#q-next'); await sleep(100)
    const unanswered = await p.evaluate(() => { const r = window.__uaeSim.run(); return r.qs.filter((_, i) => r.picks[i] == null).length })
    await click(p, '#q-next'); await sleep(250)
    const sd = await p.evaluate(() => ({ open: document.getElementById('d-submit').open, t: document.getElementById('submit-msg').textContent, run: !!window.__uaeSim.run() }))
    ok(sd.open && sd.run && sd.t.includes(unanswered + ' belum dijawab'), `F4 ${tag}: submit asks first: "${sd.t}" (${unanswered} unanswered)`)
    await p.tap('#submit-no'); await sleep(150)
    // ---- F5 auto-submit at 0 ----
    await p.evaluate(() => { const r = window.__uaeSim.run(); r.t0 = Date.now() - (r.limit + 1) * 1000 }); await sleep(900)
    const as = await p.evaluate(() => ({ res: !document.getElementById('v-result').hidden, note: document.getElementById('r-note').textContent, dlg: document.getElementById('d-submit').open }))
    ok(as.res && /Waktu habis/.test(as.note) && !as.dlg, `F5 ${tag}: at 0:00 the exam submits itself: "${as.note}"`)
    // ---- F6 fail result ----
    const fr = await p.evaluate(() => { const bn = document.getElementById('r-banner'); return { pass: bn.dataset.pass, svg: !!bn.querySelector('svg'), word: bn.textContent.trim(), meta: document.getElementById('r-meta').textContent, bars: document.querySelectorAll('#r-topics .u-progress').length, rows: document.querySelectorAll('#r-topics tr').length, prim: document.querySelector('#v-result .u-btn-primary') && document.querySelector('#v-result .u-btn-primary').id } })
    ok(fr.pass === 'false' && fr.svg && /Belum lulus/.test(fr.word) && /Batas lulus 36/.test(fr.meta) && /Waktu/.test(fr.meta) && fr.bars === fr.rows && fr.rows >= 5 && fr.prim === 'r-weak', `F6 ${tag}: fail banner "${fr.word}" icon ${fr.svg}, meta "${fr.meta}", ${fr.bars} bars for ${fr.rows} topics, primary #${fr.prim}`)
    if (w === 390) { await p.evaluate(() => window.scrollTo(0, 0)); await shot(p, 'result-fail-390') }
    const weak = await p.evaluate(() => { const b = document.getElementById('r-weak'); return b.dataset.topic })
    await tapC(p, '#r-weak'); await sleep(250)
    const wr = await p.evaluate(() => { const r = window.__uaeSim.run(); return r && { kind: r.kind, topics: [...new Set(r.qs.map(x => x.q.topic))].join() } })
    ok(wr && wr.kind === 'topic' && wr.topics === weak, `F6 ${tag}: "Latih topik terlemah" starts practice on ${weak} (${wr && wr.kind}: ${wr && wr.topics})`)
    await click(p, '#q-quit'); await sleep(200)
    // ---- F1 remembered, learn mode marks; F6 pass ----
    await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__uaeSim, { timeout: 15000 }); await sleep(300)
    await tapC(p, '.u-panel [data-act="exam"]'); await sleep(250)
    const rem = await p.evaluate(() => document.querySelector('#d-exam input[name="exam-mode"]:checked').value)
    ok(rem === 'real', `F1 ${tag}: the chooser remembers the last mode after a reload (${rem})`)
    await click(p, '#d-exam [data-act="dlg-close"]'); await sleep(100)
    await begin(p, 'learn', false)
    c = await cur(p)
    // one wrong answer on purpose, so the wrong list has something for "Ulang yang salah"; 44 of 45 still passes
    await p.evaluate(a => document.querySelector(`.u-opt[data-oi="${(a + 1) % 4}"]`).click(), c.a); await sleep(150)
    const lm = await p.evaluate(() => ({ marks: document.querySelectorAll('.u-opt.is-right, .u-opt.is-wrong').length, ex: !document.getElementById('q-explain').hidden }))
    ok(lm.marks === 2 && lm.ex, `F1 ${tag}: "Belajar" marks the answer at once (${lm.marks} mark, explanation ${lm.ex})`)
    await click(p, '#q-next')
    for (let k = 1; k < c.n; k++) { await p.evaluate(() => { const r = window.__uaeSim.run(), q = r.qs[r.i].q; document.querySelector(`.u-opt[data-oi="${q.a}"]`).click() }); if (k < c.n - 1) await click(p, '#q-next') }
    await click(p, '#q-next'); await sleep(250)
    const sd2 = await p.evaluate(() => ({ open: document.getElementById('d-submit').open, t: document.getElementById('submit-msg').textContent }))
    await p.tap('#submit-yes'); await sleep(300)
    const pr = await p.evaluate(() => { const bn = document.getElementById('r-banner'); return { pass: bn.dataset.pass, word: bn.textContent.trim(), score: document.getElementById('r-score').textContent, note: document.getElementById('r-note').textContent } })
    ok(sd2.open && /0 belum dijawab/.test(sd2.t) && pr.pass === 'true' && /Lulus/.test(pr.word) && pr.score.trim() === (c.n - 1) + ' / ' + c.n && !/Waktu habis/.test(pr.note), `F6 ${tag}: submit confirm "${sd2.t}", pass banner "${pr.word}", score ${pr.score}`)
    if (w === 390) { await p.evaluate(() => window.scrollTo(0, 0)); await shot(p, 'result-pass-390') }
    await tapC(p, '#r-redo').catch(() => {}); await sleep(200)
    const rr = await p.evaluate(() => { const r = window.__uaeSim.run(); return r ? r.kind : null })
    ok(rr === 'wrong', `F6 ${tag}: "Ulang yang salah" starts the wrong list (${rr})`)
    await click(p, '#q-quit'); await sleep(150)
    // ---- F1 English only ----
    await begin(p, 'real', true)
    const eo = await p.evaluate(() => { const r = window.__uaeSim.run(), q = r.qs[r.i].q; return { t: document.getElementById('q-text').textContent.trim(), en: q.q.en, sub: document.querySelectorAll('#q-text .u-q-en, #q-opts .u-en').length } })
    ok(eo.t === eo.en && eo.sub === 0, `F1 ${tag}: English only shows "${eo.t.slice(0, 40)}" with ${eo.sub} second-language lines`)
    // ---- F7 overlap: two fresh exams in a row for this family member ----
    await p.tap('#q-quit'); await sleep(150); await p.tap('#quit-drop'); await sleep(200)
    await p.evaluate(() => { const s = window.__uaeSim.state(); s.draws = {} })   // start the measure from a clean history
    const ids = []
    for (let k = 0; k < 2; k++) {
      await begin(p, 'real', false)
      ids.push(await p.evaluate(() => window.__uaeSim.run().qs.map(x => ({ id: x.q.id, t: x.q.topic }))))
      await p.tap('#q-quit'); await sleep(150); await p.tap('#quit-drop'); await sleep(200)
    }
    const sizes = await p.evaluate(() => { const o = {}; window.UAESim.questions.forEach(q => { o[q.topic] = (o[q.topic] || 0) + 1 }); return o })
    const seats = {}; ids[0].forEach(x => { seats[x.t] = (seats[x.t] || 0) + 1 })
    const minOv = Object.keys(seats).reduce((a, t) => a + Math.max(0, 2 * seats[t] - sizes[t]), 0)
    const set0 = new Set(ids[0].map(x => x.id)), ov = ids[1].filter(x => set0.has(x.id)).length
    ok(ov <= minOv, `F7 ${tag}: two exams in a row share ${ov} of ${ids[0].length} questions (lowest the bank allows: ${minOv}; seats ${JSON.stringify(seats)})`)
    ok(!errs.length, `${tag}: page errors / native dialogs ${errs.length} ${errs.slice(0, 2).join(' | ')}`)
    await ctx.close()
  }
} catch (e) { ok(false, 'crash: ' + String(e && e.stack || e).slice(0, 400)) }
await b.close()
console.log(`qa-prd65f-exam: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
