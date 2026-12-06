// PRD-59 8.15: full audit of the relocation pages. Taps every control on every page at three sizes and in both
// languages, then loads each page with broken saved data. Fails on any page error, console error, failed request,
// sideways scroll, duplicate id, control without a name, broken image, or a page that draws nothing.
// Run: QA_BASE=http://127.0.0.1:8089 node tools/qa-prd59-audit.mjs   (A3_ONLY=1 runs only the bug tests)
import puppeteer from 'puppeteer'
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8089'
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const PAGES = ['relokasi-uae', 'pindah-abudhabi', 'visa-keluarga-uae', 'koper-uae', 'ujian-sim-abudhabi']
// AUDIT_FAST (CI): phone and desktop only; the full run adds the tablet
const SIZES = process.env.AUDIT_FAST ? [[390, 844], [1280, 800]] : [[390, 844], [800, 1280], [1280, 800]]
const KEYS = ['dunia-uae-docs-v1', 'dunia-uae-sim-v1', 'dunia-uae-family-v1', 'dunia-uae-family-meta-v1', 'dunia-uae-koper-v1']
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
async function open (w, h, f, before) {
  const p = await b.newPage(), errs = []
  await p.setViewport({ width: w, height: h, isMobile: w < 700, hasTouch: true })
  p.on('pageerror', e => errs.push('pageerror ' + String(e.message).slice(0, 160)))
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0, 160)) })
  p.on('requestfailed', r => errs.push('failed ' + r.url().slice(-70)))
  p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url().slice(-70)) })
  p.on('dialog', d => d.dismiss().catch(() => {}))
  if (before) await p.evaluateOnNewDocument(before.fn, before.arg)
  await p.goto(BASE + '/games/' + f + '.html', { waitUntil: 'load' }); await sleep(700)
  return { p, errs }
}
const health = p => p.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
  const ids = {}; document.querySelectorAll('[id]').forEach(e => { ids[e.id] = (ids[e.id] || 0) + 1 })
  const name = e => (e.getAttribute('aria-label') || e.textContent || e.title || '').trim() || (e.labels && e.labels[0] && e.labels[0].textContent.trim()) || (e.closest('label') && e.closest('label').textContent.trim())
  return {
    wide: document.documentElement.scrollWidth - innerWidth,
    dup: Object.keys(ids).filter(k => ids[k] > 1).slice(0, 4),
    noName: [...document.querySelectorAll('button, a[href], input:not([type=hidden]):not([hidden]), select')].filter(e => vis(e) && !name(e)).map(e => e.id || e.className || e.tagName).slice(0, 4),
    img: [...document.images].filter(i => vis(i) && i.complete && !i.naturalWidth).map(i => i.src.slice(-40)).slice(0, 4),
    text: document.querySelector('main, .u-wrap').innerText.trim().length,
    // PRD-69B: the SIM readiness card's one primary opens a practice round, so a first tap can land on a quiz
    // screen; in English-only mode one question with its answers is ~130-180 characters, not a blank page
    quiz: (q => !!q && !q.hidden && document.querySelectorAll('#q-opts > *').length >= 2)(document.getElementById('v-quiz')),
    undef: (document.body.innerText.match(/undefined|\[object Object\]|NaN\b/g) || []).slice(0, 3)
  }
})
const bad = h => h.wide > 1 || h.dup.length || h.noName.length || h.img.length || h.text < (h.quiz ? 80 : 200) || h.undef.length
try {
  // A1: tap everything
  for (const f of (process.env.A3_ONLY ? [] : PAGES)) for (const [w, h] of SIZES) for (const lang of ['id', 'en']) {
    const { p, errs } = await open(w, h, f)
    await p.evaluate(l => window.UAEI18N && window.UAEI18N.set(l), lang); await sleep(350)
    const first = await health(p)
    let taps = 0, worst = null, lastTap = ''
    for (let round = 0; round < 3; round++) {
      const n = await p.evaluate(() => {
        const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
        window.__q = [...document.querySelectorAll('button, summary, input[type=checkbox], a[href^="#"]')].filter(e => vis(e) && !e.disabled && e.id !== 'btn-print' && e.id !== 'btn-restore' && !e.dataset.trDone && e.id !== 'tr-undo-b' && e.dataset.act !== 'restore' && e.id !== 'kp-reset' && !/^(lang|btn-lang)/.test(e.id) && !e.closest('.u-lang') && e.dataset.act !== 'quit' && e.dataset.act !== 'backup' && e.id !== 'btn-backup')
        return window.__q.length
      })
      for (let i = 0; i < Math.min(n, 140); i++) {
        const lab = await p.evaluate(i => { if (!window.__q) return '__gone'; const e = window.__q[i]; if (e && e.isConnected) { e.scrollIntoView({ block: 'center' }); const l = (e.id || e.dataset.act || e.textContent || e.tagName).trim().slice(0, 40); e.click(); return l } return '' }, i).catch(() => '__gone'); taps++
        if (lab === '__gone') { await sleep(600); break }
        lastTap = lab || lastTap
        if (i % 12 === 0) { await sleep(30); const hh = await health(p).catch(() => null); if (!hh) { await sleep(900); break } if (bad(hh) && !worst) worst = { i, round, ...hh } } // a tap that reloads the page (mark as done, undo) ends the round
        await p.evaluate(() => { const x = document.getElementById('u-tipbox-x'), bx = document.getElementById('u-tipbox'); if (x && bx && (bx.matches(':popover-open') || bx.classList.contains('show'))) x.click() }).catch(() => {})
      }
      await sleep(120)
    }
    const last = await health(p)
    ok(errs.length === 0 && !bad(first) && !bad(last) && !worst, `A1 ${f} ${w}x${h} ${lang}: ${taps} taps, errors ${errs.length}${errs[0] ? ' (' + errs[0] + ')' : ''}; first ${bad(first) ? JSON.stringify(first) : 'clean'}, during ${worst ? JSON.stringify(worst) : 'clean'}, end ${bad(last) ? JSON.stringify(last) : 'clean'}`)
    await p.close()
  }
  // A2: broken saved data must not break a page
  const JUNK = { garbage: '{not json', nulls: 'null', array: '[1,2,3]', string: '"x"', wrongTypes: JSON.stringify({ v: 1, got: 'x', loc: 7, shut: [1], todo: 'y', steps: 5, state: 'z', kids: 'abc', filter: 9, place: {}, history: 'q', seen: 3, topics: [], start: 'not-a-date', fx: 'x', open: 4 }), ghosts: JSON.stringify({ v: 1, got: { 'no-such-item': 1 }, steps: { 'no-such-step': { status: 'done', got: { x: 1 } } }, s: { 'no-such-step': { status: 'done' } }, kids: [{ name: '<img src=x onerror=window.__xss=1>' }, { name: '' }, null, 5], filter: 'bogus', place: 'bogus', loc: 'bogus', shut: { bogus: true }, history: [{ total: 'a', score: null }, null], start: '2020-13-45' }) }
  for (const f of (process.env.A3_ONLY ? [] : PAGES)) for (const [kind, val] of Object.entries(JUNK)) {
    const { p, errs } = await open(390, 844, f, { fn: (a) => { try { a.keys.forEach(k => localStorage.setItem(k, a.val)) } catch (e) {} }, arg: { keys: KEYS, val } })
    const h = await health(p), xss = await p.evaluate(() => !!window.__xss)
    ok(errs.length === 0 && !bad(h) && !xss, `A2 ${f} with saved data "${kind}": errors ${errs.length}${errs[0] ? ' (' + errs[0] + ')' : ''}, ${bad(h) ? JSON.stringify(h) : 'draws clean'}, script from a saved name ran: ${xss}`)
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.close()
  }
  // A3: bugs found by the code review, each proven here (PRD-59 8.15)
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'uae-audit-'))
  const file = (name, obj) => { const f = path.join(tmp, name); fs.writeFileSync(f, JSON.stringify(obj)); return f }
  { // a place filter must not break "open step"
    const { p, errs } = await open(390, 844, 'pindah-abudhabi')
    await p.evaluate(() => document.querySelector('[data-act="place"][data-v="on"]').click()); await sleep(200)
    await p.evaluate(() => document.querySelector('#next [data-act="goto"]').click()); await sleep(300)
    const st = await p.evaluate(() => { const id = document.querySelector('#next [data-act="goto"]').dataset.id, e = document.getElementById('step-' + id); return { open: !!e && e.classList.contains('open'), seen: !!e && e.getBoundingClientRect().top < innerHeight } })
    ok(errs.length === 0 && st.open && st.seen, `A3 open step while the Online filter hides it: errors ${errs.length} ${errs[0] || ''}, step open ${st.open}, on screen ${st.seen}`)
    // money to prepare counts only steps not done
    await p.evaluate(() => { localStorage.removeItem('dunia-uae-docs-v1') }); await p.reload({ waitUntil: 'load' }); await sleep(600)
    const m0 = await p.evaluate(() => document.getElementById('sum-money').textContent)
    await p.evaluate(() => { const s = document.querySelector('.u-step'); s.querySelector('[data-act="status"][data-v="done"]').click() }); await sleep(300)
    const m1 = await p.evaluate(() => document.getElementById('sum-money').textContent)
    ok(m0 !== m1, `A3 money to prepare drops when a paid step is done: "${m0}" then "${m1}"`)
    await p.evaluate(() => localStorage.removeItem('dunia-uae-docs-v1')); await p.close()
  }
  { // backups: a documents backup is refused on the family page; a family backup carries the children and refreshes the schedule
    const { p, errs } = await open(390, 844, 'visa-keluarga-uae')
    const up = async f => { const i = await p.$('#file-restore'); await i.uploadFile(f); await sleep(500); return p.evaluate(() => document.getElementById('toast').textContent) }
    const before = await p.evaluate(() => localStorage.getItem('dunia-uae-family-v1'))
    const t1 = await up(file('docs.json', { tool: 'relokasi-dokumen', version: 1, data: { v: 1, steps: { passport: { status: 'done' } } } }))
    const after = await p.evaluate(() => localStorage.getItem('dunia-uae-family-v1'))
    ok(before === after && /alat lain/i.test(t1), `A3 a documents backup is refused on the family page: storage unchanged ${before === after}, message "${t1}"`)
    const packed = await p.evaluate(() => { const f = window.UAEStore.pack; return f ? JSON.stringify(f('dunia-uae-family-v1', 'relokasi-keluarga', ['dunia-uae-family-meta-v1'])) : '' })
    ok(/"kids"/.test(packed) && /relokasi-keluarga/.test(packed), `A3 the family backup carries the children (${packed.length} bytes, has kids ${/"kids"/.test(packed)})`)
    const crit = await p.evaluate(() => window.__uaeFamily.critical[0]), steps = {}; steps[crit] = { status: 'done', started: '', date: '2026-11-01', actual: '', note: '', bring: {} }
    const t2 = await up(file('fam.json', { tool: 'relokasi-keluarga', version: 1, data: { v: 1, steps }, extra: { 'dunia-uae-family-meta-v1': { kids: [{ name: 'Rani', stage: 'g2' }, { name: 'Bima', stage: 'g2' }, { name: 'Sari', stage: 'g2' }] } } })); await sleep(1500)
    const r = await p.evaluate(id => ({ first: window.__uaeFamily.critical[0] !== id && !document.querySelector('#tl-list a[data-id="' + id + '"]') && JSON.parse(localStorage.getItem('dunia-uae-family-v1')).steps[id].status === 'done' ? 'done' : 'stale', kids: (JSON.parse(localStorage.getItem('dunia-uae-family-meta-v1') || '{}').kids || []).map(k => k.name).join(',') }), crit)
    ok(r.first === 'done' && r.kids === 'Rani,Bima,Sari' && errs.length === 0, `A3 a family backup restores: the finished step ${crit} left the longest chain (${r.first}), children ${r.kids}, errors ${errs.length} ${errs[0] || ''}`)
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.close()
  }
  { // deleting a child keeps every other child's progress with that child
    const { p, errs } = await open(390, 844, 'visa-keluarga-uae', { fn: () => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('dunia-uae-family-meta-v1', JSON.stringify({ kids: [{ name: 'Rani', stage: 'g2' }, { name: 'Bima', stage: 'g2' }, { name: 'Sari', stage: 'g2' }] })); localStorage.setItem('dunia-uae-family-v1', JSON.stringify({ v: 1, steps: { 'c-passport-1': { status: 'done' }, 'c-passport-2': { status: 'doing' }, 'c-passport-3': { status: 'todo', note: 'sari' } } })) } })
    await p.evaluate(() => { document.querySelector('#kids details').open = true; document.querySelector('[data-kid-del="0"]').click() }); await sleep(1500)
    const r = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('dunia-uae-family-v1')).steps, k = JSON.parse(localStorage.getItem('dunia-uae-family-meta-v1')).kids; return { kids: k.map(x => x.name).join(','), s1: s['c-passport-1'] && s['c-passport-1'].status, s2: s['c-passport-2'] && s['c-passport-2'].note, s3: !!s['c-passport-3'] } })
    ok(r.kids === 'Bima,Sari' && r.s1 === 'doing' && r.s2 === 'sari' && !r.s3 && errs.length === 0, `A3 delete the first of three children: children ${r.kids}; Bima keeps "doing" (${r.s1}), Sari keeps her note (${r.s2}), no left-over third child (${!r.s3}); errors ${errs.length}`)
    await p.evaluate(() => { document.querySelector('#kids details').open = true; document.getElementById('kid-add').click() }); await sleep(1500)
    const fresh = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('dunia-uae-family-v1')).steps; return !s['c-passport-3'] })
    ok(fresh, `A3 a newly added child starts empty (${fresh})`)
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.close()
  }
  { // licence steps: a status tap keeps the place on the page; the saved exchange rate is used
    const { p, errs } = await open(390, 844, 'ujian-sim-abudhabi')
    await p.evaluate(() => document.querySelector('.u-quick [data-act="process"]').click()); await sleep(500)
    const txt0 = await p.evaluate(() => document.getElementById('v-process').innerText)
    const y = await p.evaluate(async () => { const all = document.querySelectorAll('[data-act="pstatus"][data-v="doing"]'), e = all[all.length - 1]; e.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 200)); const y0 = scrollY; e.click(); await new Promise(r => setTimeout(r, 300)); return { y0, y1: scrollY, focus: document.activeElement && document.activeElement.dataset.act } })
    ok(y.y0 > 300 && Math.abs(y.y1 - y.y0) < 200 && y.focus === 'pstatus', `A3 licence step status tap: page stays (${y.y0} then ${y.y1}), focus stays on the control (${y.focus})`)
    await p.evaluate(() => { localStorage.setItem('dunia-uae-docs-v1', JSON.stringify({ v: 1, steps: {}, fx: 9999 })) }); await p.reload({ waitUntil: 'load' }); await sleep(600)
    await p.evaluate(() => document.querySelector('.u-quick [data-act="process"]').click()); await sleep(500)
    const txt1 = await p.evaluate(() => document.getElementById('v-process').innerText)
    ok(txt0.replace(/Sedang|Belum|Selesai/g, '') !== txt1.replace(/Sedang|Belum|Selesai/g, '') && /Rp/.test(txt1), `A3 licence costs follow the saved exchange rate (text changes with rate 9999: ${txt0.replace(/Sedang|Belum|Selesai/g, '') !== txt1.replace(/Sedang|Belum|Selesai/g, '')})`)
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.reload({ waitUntil: 'load' }); await sleep(600)
    // exam: unanswered questions ask before submitting and do not fill the wrong list
    await p.evaluate(() => document.querySelector('.u-quick [data-act="exam"]').click()); await sleep(300)
    await p.evaluate(() => document.getElementById('exam-go').click()); await sleep(500)   // PRD-65F: mode chooser (Belajar)
    const n = await p.evaluate(() => window.__uaeSim.run().qs.length)
    for (let i = 0; i < n; i++) await p.evaluate(() => document.getElementById('q-next').click())
    await sleep(300)
    // PRD-65F: the question is asked in an in-page dialog, its text in #submit-msg
    const askEn = await p.evaluate(async () => { window.UAEI18N.set('en'); await new Promise(r => setTimeout(r, 400)); const t = document.getElementById('submit-msg').textContent; window.UAEI18N.set('id'); await new Promise(r => setTimeout(r, 400)); return t })
    ok(/^\d+ not answered, \d+ flagged\.$/.test(askEn), `A3 the ask-before-submit text is English in EN mode ("${askEn}")`)
    const ask = await p.evaluate(() => ({ result: !document.getElementById('v-result').hidden, msg: document.getElementById('submit-msg').textContent, open: document.getElementById('d-submit').open }))
    await p.evaluate(() => document.getElementById('submit-yes').click()); await sleep(500)
    const fin = await p.evaluate(() => ({ result: !document.getElementById('v-result').hidden, q: Object.keys(window.__uaeSim.state().q || {}).length, h: window.__uaeSim.state().history.length }))
    ok(!ask.result && new RegExp(String(n)).test(ask.msg) && fin.result && fin.h === 1 && fin.q === 0 && errs.length === 0, `A3 exam with ${n} unanswered: first tap asks ("${ask.msg.slice(0, 80)}"), second submits (${fin.result}), wrong list not filled (${fin.q} entries); errors ${errs.length} ${errs[0] || ''}`)
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.close()
  }
  { // packing: a map entry for a group the filter hides still opens it
    const { p, errs } = await open(390, 844, 'koper-uae')
    const r = await p.evaluate(async () => { document.querySelector('[data-loc-f="jangan"]').click(); await new Promise(r => setTimeout(r, 150)); const gone = [...document.querySelectorAll('#kg-nav [data-kg-go]')].map(a => a.dataset.kgGo).filter(id => !document.getElementById('kg-' + id)); if (!gone.length) return { none: true }; document.querySelector('[data-kg-go="' + gone[0] + '"]').click(); await new Promise(r => setTimeout(r, 200)); const e = document.getElementById('kg-' + gone[0]); return { gone: gone.length, shown: !!e && e.getBoundingClientRect().height > 0 } })
    ok(!r.none && r.shown && errs.length === 0, `A3 packing map: ${r.gone} groups hidden by the "do not bring" filter; tapping one shows it (${r.shown}); errors ${errs.length}`)
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.close()
  }
  // A4 (PRD-59 8.16): the flow map on the landing page says what the step data says
  for (const [w, h] of [[390, 844], [800, 1280], [1280, 800]]) {
    const { p, errs } = await open(w, h, 'relokasi-uae'), rows = []
    for (const tr of ['family', 'docs', 'sim']) {
      await p.evaluate(tr => document.querySelector('[data-alur="' + tr + '"]').click(), tr); await sleep(350)
      await p.evaluate(() => document.querySelectorAll('#alur-chart details').forEach(d => { d.open = true })); await sleep(120) // 8.18: parts fold; A4 measures them open
      rows.push(await p.evaluate(tr => {
        const q = s => [...document.querySelectorAll(s)], A = window.__uaeAlur, nodes = q('#alur-chart .u-fl-node')
        const num = {}; nodes.forEach(n => { num[n.dataset.id] = +n.querySelector('.u-fl-n').textContent })
        // every "needs" is shown exactly once: as the rail from the step directly above, or as a number on the step
        const paths = nodes.filter(n => n.dataset.prev).map(n => ({ dataset: { from: n.dataset.prev, to: n.dataset.id } }))
        const up = nodes.filter(n => { const li = n.parentElement.previousElementSibling; return n.dataset.prev ? !(li && li.firstElementChild.dataset.id === n.dataset.prev) : !!li }).length
        const rect = nodes.map(n => n.getBoundingClientRect()), hit = rect.some((a, i) => rect.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1))
        const wrongWait = nodes.filter(n => { const t = n.querySelector('.u-fl-w b'), said = (t ? t.textContent.split(', ').map(Number) : []).concat(n.dataset.prev ? [num[n.dataset.prev]] : []).sort((a, b) => a - b).join(); return said !== (A.need[n.dataset.id] || []).join() }).length
        const edges = Object.values(A.need).reduce((a, l) => a + l.length, 0), shown = nodes.reduce((a, n) => a + (n.dataset.prev ? 1 : 0) + (n.querySelector('.u-fl-w b') ? n.querySelector('.u-fl-w b').textContent.split(', ').length : 0), 0)
        const bars = q('#alur-time-all li'), by = {}; bars.forEach(b => { by[b.dataset.id] = b })
        const early = paths.filter(e => by[e.dataset.to] && +by[e.dataset.to].dataset.s < +by[e.dataset.from].dataset.s).length
        const off = q('#alur-time i, #alur-time-all i').filter(i => parseFloat(i.style.left) + parseFloat(i.style.width) > 101.5 || parseFloat(i.style.left) < 0).length
        return { tr, nodes: nodes.length, steps: A.steps, paths: shown, edges, rails: paths.length, up, hit, small: rect.filter(r => r.height < 44).length, wrongWait, parts: q('#alur-time li').length, bars: bars.length, early, off, none: !document.getElementById('alur-none').hidden, wide: document.documentElement.scrollWidth - innerWidth, pressed: document.querySelector('[data-alur="' + tr + '"]').getAttribute('aria-pressed') }
      }, tr))
    }
    const bad = rows.filter(r => r.nodes !== r.steps || r.paths !== r.edges || r.up || r.hit || r.small || r.wrongWait || r.early || r.off || r.wide > 1 || r.pressed !== 'true' || (r.tr === 'family' ? (r.parts !== 5 || r.bars !== r.steps || r.none) : (!r.none || r.bars)))
    ok(bad.length === 0 && errs.length === 0, `A4 flow map ${w}x${h}: ${rows.map(r => `${r.tr} ${r.nodes} steps, ${r.edges} needs = ${r.rails} rails + ${r.paths - r.rails} written`).join(', ')}; each rail joins neighbours, no step overlaps, every need shown once, bars follow the order; failing ${bad.length} ${JSON.stringify(bad[0] || '')}; errors ${errs.length} ${errs[0] || ''}`)
    if (w === 390) {
      await p.evaluate(() => { localStorage.setItem('dunia-uae-family-v1', JSON.stringify({ v: 1, steps: { [window.__first = document.querySelector('[data-alur="family"]') && 'x']: {} } })) })
      const id = await p.evaluate(() => { document.querySelector('[data-alur="family"]').click(); return document.querySelector('#alur-chart .u-fl-node').dataset.id })
      await p.evaluate(id => localStorage.setItem('dunia-uae-family-v1', JSON.stringify({ v: 1, steps: { [id]: { status: 'done', started: '', date: '2026-11-01', actual: '', note: '', bring: {} } } })), id)
      await p.reload({ waitUntil: 'load' }); await sleep(700)
      const st = await p.evaluate(id => ({ k: document.querySelector('#alur-chart .u-fl-node[data-id="' + id + '"]').dataset.k, tab: document.querySelector('[data-alur="family"]').textContent, href: document.querySelector('#alur-chart .u-fl-node[data-id="' + id + '"]').getAttribute('href') }), id)
      await p.goto(BASE + '/games/' + st.href, { waitUntil: 'load' }); await sleep(700)
      const opened = await p.evaluate(id => { const e = document.getElementById('step-' + id); return !!e && e.classList.contains('open') }, id)
      ok(st.k === 'done' && /\(1\/\d+\)/.test(st.tab) && opened, `A4 flow map follows saved status: box ${id} is "${st.k}", tab "${st.tab}", its link opens that step (${opened})`)
      await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS)
    }
    await p.close()
  }
  // A5 (PRD-59 8.18): easier on a phone. The parts of the flow map fold, and the open tasks in Indonesia can be sent.
  {
    const { p, errs } = await open(390, 844, 'relokasi-uae')
    await p.evaluate(() => { window.__copied = null; Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve() } }, configurable: true }) })
    const fold = await p.evaluate(() => {
      const d = [...document.querySelectorAll('#alur-chart details.u-rl-part')], sum = d.map(x => x.querySelector('summary')).filter(Boolean)
      const firstOpen = d.findIndex(x => x.open), open0 = d.filter(x => x.open).length, all = document.getElementById('alur-all')
      const h0 = document.getElementById('alur').getBoundingClientRect().height
      if (all) all.click()
      const allOpen = d.length > 0 && d.every(x => x.open), h1 = document.getElementById('alur').getBoundingClientRect().height
      if (all) all.click()
      return { parts: d.length, open: open0, firstOpen, small: sum.filter(x => x.getBoundingClientRect().height < 48).length, allOpen, h0: Math.round(h0), h1: Math.round(h1), closedAgain: d.every(x => !x.open), nodes: document.querySelectorAll('#alur-chart .u-fl-node').length, steps: window.__uaeAlur.steps }
    })
    ok(fold.parts >= 4 && fold.open === 1 && fold.firstOpen === 0 && fold.small === 0 && fold.allOpen && fold.closedAgain && fold.nodes === fold.steps && fold.h0 < fold.h1 * 0.5 && errs.length === 0,
      `A5 flow map folds at 390x844: ${fold.parts} parts, ${fold.open} open at load (index ${fold.firstOpen}), headers under 48 px: ${fold.small}, "open all" opens all (${fold.allOpen}) and closes all (${fold.closedAgain}), ${fold.nodes}/${fold.steps} steps kept, section ${fold.h0} px folded against ${fold.h1} px open`)
    const share = async () => { await p.evaluate(() => { window.__copied = null; const b = document.getElementById('alur-share'); if (b) b.click() }); await sleep(250); return p.evaluate(() => ({ t: window.__copied, msg: (document.getElementById('alur-share-msg') || {}).textContent || '', hidden: !document.getElementById('alur-share') || document.getElementById('alur-share').hidden })) }
    const want = () => p.evaluate(() => { const A = window.UAEFlow, saved = A.migrate(UAEStore.read(UAEStore.KEYS.family, {})); return [...document.querySelectorAll('#alur-chart .u-fl-node')].map(n => ({ id: n.dataset.id, n: n.querySelector('.u-fl-n').textContent, title: n.querySelector('.u-fl-t').textContent, id_: !!n.querySelector('.u-at-id'), done: A.state(saved, n.dataset.id).status === 'done' })) })
    const s1 = await share(), w1 = await want()
    const need1 = w1.filter(x => x.id_ && !x.done).sort((x, y) => x.n - y.n), lines1 = (s1.t || '').split('\n').filter(l => /^\d+\. /.test(l))
    const exact1 = lines1.length === need1.length && need1.every((x, i) => lines1[i] === x.n + '. ' + x.title)
    ok(!!s1.t && need1.length > 0 && exact1 && /disalin/i.test(s1.msg) && errs.length === 0, `A5 send tasks: the copied text lists the ${need1.length} open steps in Indonesia, in order and nothing else (${lines1.length} lines, exact ${exact1}); message "${s1.msg.slice(0, 60)}"`)
    // a finished step leaves the list
    const gone = need1[0]
    await p.evaluate(id => { const k = UAEStore.KEYS.family, v = UAEStore.read(k, {}); v.v = v.v || 1; v.steps = v.steps || {}; v.steps[id] = Object.assign({}, v.steps[id], { status: 'done' }); UAEStore.write(k, v) }, gone.id)
    await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(900)
    await p.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve() } }, configurable: true }) })
    const s2 = await share(), lines2 = (s2.t || '').split('\n').filter(l => /^\d+\. /.test(l))
    ok(lines2.length === need1.length - 1 && !lines2.includes(gone.n + '. ' + gone.title), `A5 send tasks follows saved status: step ${gone.n} marked done, list ${need1.length} -> ${lines2.length}, that step gone`)
    await p.evaluate(() => document.querySelector('[data-alur="sim"]').click()); await sleep(300)
    const s3 = await share()
    ok(s3.hidden && !s3.t, `A5 the licence tab has no step in Indonesia: send button hidden (${s3.hidden}), nothing copied`)
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS)
    await p.close()
  }
  // A6 (PRD-59 8.19): one link carries all the notes to another phone.
  {
    const stub = () => { window.__copied = null; Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve() } }, configurable: true }) }
    const snap = p => p.evaluate(keys => { const o = {}; keys.forEach(k => { o[k] = localStorage.getItem(k) }); return o }, KEYS)
    const seed = () => { const K = UAEStore.KEYS
      UAEStore.write(K.docs, { v: 1, steps: { a1: { status: 'done', note: 'catatan é 1' } }, fx: 4400 }); UAEStore.write(K.family, { v: 1, steps: { f1: { status: 'done' } } })
      UAEStore.write(K.familyMeta, { kids: [{ name: 'Anak Satu' }, { name: 'Anak Dua' }], start: '2026-12-01' }); UAEStore.write(K.koper, { got: { x1: true, x2: true } })
      UAEStore.write(K.sim, { history: [{ score: 9, total: 10 }], process: { steps: { s1: { status: 'done' } } } }) }
    const linkOf = async (p) => { await p.evaluate(stub); await p.evaluate(() => { const b = document.getElementById('bw-send'); if (b) b.click() }); await sleep(500); return p.evaluate(() => { const b = document.getElementById('bw-send'); return { t: window.__copied, h: b ? Math.round(b.getBoundingClientRect().height) : 0, msg: (document.getElementById('bw-msg') || {}).textContent || '' } }) }
    const { p, errs } = await open(390, 844, 'relokasi-uae')
    await p.evaluate(seed); await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(900)
    const sent = await linkOf(p), src = await snap(p)
    const links = (sent.t || '').match(/https?:\/\/\S+/g) || [], link = links[0] || ''
    ok(links.length === 1 && /relokasi-uae\.html#bawa=[zj]\.[\w-]+$/.test(link) && sent.h >= 44 && /disalin/i.test(sent.msg) && errs.length === 0, `A6 send at 390x844: ${links.length} link in the copied text (${link.length} characters), button ${sent.h} px, message "${sent.msg.slice(0, 50)}", page errors ${errs.length}`)
    // the receiving phone: its own quiz history, nothing else
    const go = async (url) => { await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.evaluate(() => UAEStore.write(UAEStore.KEYS.sim, { history: [{ score: 3, total: 10 }] })); await p.goto('about:blank'); await p.goto(url, { waitUntil: 'domcontentloaded' }); await sleep(900); return p.evaluate(() => { const e = document.getElementById('bw-in'); return { shown: !!e && !e.hidden && e.getBoundingClientRect().height > 0, date: (document.getElementById('bw-in-date') || {}).textContent || '', bad: !!document.getElementById('bw-in-bad') && !document.getElementById('bw-in-bad').hidden, yes: !!document.getElementById('bw-yes') && !document.getElementById('bw-yes').hidden } }) }
    const hist = s => { try { return JSON.stringify(JSON.parse(s['dunia-uae-sim-v1']).history) } catch (e) { return 'none' } }
    const proc = s => { try { return JSON.stringify(JSON.parse(s['dunia-uae-sim-v1']).process) } catch (e) { return 'none' } }
    const four = s => KEYS.filter(k => k !== 'dunia-uae-sim-v1').map(k => s[k]).join('|')
    const in1 = await go(link), before = await snap(p)
    await p.evaluate(() => document.getElementById('bw-no') && document.getElementById('bw-no').click()); await sleep(300)
    const afterNo = await snap(p), hashNo = await p.evaluate(() => location.hash)
    ok(in1.shown && /^\d{4}-\d{2}-\d{2}/.test(in1.date) && four(before) === '|||' && four(afterNo) === four(before) && !/bawa/.test(hashNo), `A6 receive, cancel: panel shown (${in1.shown}), saved date "${in1.date}", nothing written before or after "Batal" (${four(afterNo) === four(before)}), address hash "${hashNo}"`)
    const in2 = await go(link)
    await p.evaluate(() => document.getElementById('bw-yes') && document.getElementById('bw-yes').click()); await sleep(1500)
    const afterYes = await snap(p), hashYes = await p.evaluate(() => location.hash)
    ok(in2.shown && four(afterYes) === four(src) && proc(afterYes) === proc(src) && !/bawa/.test(hashYes), `A6 receive, replace: 4 stores equal to the sender (${four(afterYes) === four(src)}), licence steps equal (${proc(afterYes) === proc(src)}), address hash "${hashYes}"`)
    ok(hist(afterYes) === '[{"score":3,"total":10}]', `A6 the receiving phone keeps its quiz history: ${hist(afterYes)}`)
    const in3 = await go(link.slice(0, link.length - 9) + 'A'), s3 = await snap(p)
    ok(in3.shown && in3.bad && !in3.yes && four(s3) === four(before) && errs.length === 0, `A6 damaged link: message shown (${in3.bad}), no replace button (${!in3.yes}), nothing written (${four(s3) === four(before)}), page errors ${errs.length}`)
    // a browser without compression still round-trips
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'domcontentloaded' }); await sleep(600)
    await p.evaluate(seed); await p.evaluate(() => { window.CompressionStream = undefined })
    const plainSent = await linkOf(p), plainLink = ((plainSent.t || '').match(/https?:\/\/\S+/) || [''])[0], srcP = await snap(p)
    const in4 = await go(plainLink)
    await p.evaluate(() => document.getElementById('bw-yes') && document.getElementById('bw-yes').click()); await sleep(1500)
    const afterP = await snap(p)
    ok(/#bawa=j\./.test(plainLink) && in4.shown && four(afterP) === four(srcP), `A6 without CompressionStream: plain link (${plainLink.length} characters) round-trips (${four(afterP) === four(srcP)})`)
    // A7 (PRD-59 8.20): the receiving phone merges by default, so a tick made on either phone survives
    {
      await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS)
      await p.evaluate(() => { const K = UAEStore.KEYS
        UAEStore.write(K.family, { v: 1, steps: { f1: { status: 'doing' }, mine: { status: 'done', date: '2026-11-30' } } }); UAEStore.write(K.koper, { v: 1, got: { mineBag: true } })
        UAEStore.write(K.sim, { history: [{ score: 3, total: 10 }], process: { steps: { m1: { status: 'done' } } } }) })
      await p.goto('about:blank'); await p.goto(link, { waitUntil: 'domcontentloaded' }); await sleep(900)
      const ui = await p.evaluate(() => { const v = id => { const e = document.getElementById(id); return e && !e.hidden ? Math.round(e.getBoundingClientRect().height) : 0 }; return { merge: v('bw-merge'), yes: v('bw-yes'), no: v('bw-no'), focus: (document.activeElement || {}).id, sw: document.documentElement.scrollWidth } })
      await p.evaluate(() => document.getElementById('bw-merge') && document.getElementById('bw-merge').click()); await sleep(1500)
      const m = await p.evaluate(() => { const K = UAEStore.KEYS, f = UAEStore.read(K.family, {}).steps || {}, g = UAEStore.read(K.koper, {}).got || {}, s = UAEStore.read(K.sim, {}), ps = (s.process || {}).steps || {}
        return { f1: (f.f1 || {}).status, mine: (f.mine || {}).status, bag: !!g.mineBag && !!g.x1 && !!g.x2, sim: (ps.m1 || {}).status + '/' + (ps.s1 || {}).status, hist: JSON.stringify(s.history), hash: location.hash } })
      ok(ui.merge >= 44 && ui.yes >= 44 && ui.no >= 44 && ui.focus === 'bw-merge' && ui.sw <= 390, `A7 receive panel at 390x844: merge ${ui.merge} px, replace ${ui.yes} px, cancel ${ui.no} px, focus on "${ui.focus}", page width ${ui.sw}`)
      ok(m.f1 === 'done' && m.mine === 'done' && m.bag && m.sim === 'done/done' && m.hist === '[{"score":3,"total":10}]' && !/bawa/.test(m.hash) && errs.length === 0, `A7 merge: sender's finished step ${m.f1}, this phone's own finished step ${m.mine}, suitcase of both ${m.bag}, licence steps ${m.sim}, quiz history ${m.hist}, hash "${m.hash}", page errors ${errs.length}`)
    }
    { // a phone with no licence data yet: the licence steps that arrive must survive the reader the pages use
      for (const how of ['bw-yes', 'bw-merge']) {
        await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS)
        await p.goto('about:blank'); await p.goto(link, { waitUntil: 'domcontentloaded' }); await sleep(900)
        await p.evaluate(id => document.getElementById(id).click(), how); await sleep(1500)
        const got = await p.evaluate(() => { const m = UAEQuiz.migrate(UAEStore.read(UAEStore.KEYS.sim, {})); return ((m.process.steps || {}).s1 || {}).status + ' v' + m.v + ' tracker ' + (window.__uaeTracker.next || [])[1] })
        ok(/^done v1 /.test(got) && !/tracker s1$/.test(got), `A7 new phone, ${how}: licence step s1 read by the pages as "${got}"`)
      }
    }
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS)
    await p.close()
  }
  // A8 (PRD-59 8.21): a search box narrows the long lists; it reads the text on screen, so it works in both languages
  for (const [f, word, en] of [['visa-keluarga-uae', 'akta', 'birth'], ['pindah-abudhabi', 'emirates', 'emirates'], ['koper-uae', 'paspor', 'passport']]) {
    const { p, errs } = await open(390, 844, f)
    const ITEM = '.u-steps > li, .u-kps > li'
    const look = () => p.evaluate(sel => { const vis = e => e.getClientRects().length > 0, li = [...document.querySelectorAll(sel)], inp = document.getElementById('u-find'), n = document.getElementById('u-find-n'), x = document.getElementById('u-find-x')
      return { all: li.length, shown: li.filter(vis).length, heads: [...document.querySelectorAll('.u-phase')].filter(vis).length, h: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth,
        box: inp ? Math.round(inp.getBoundingClientRect().height) : 0, font: inp ? parseFloat(getComputedStyle(inp).fontSize) : 0, say: n ? n.textContent.trim() : '', x: x && vis(x) ? Math.round(x.getBoundingClientRect().height) : 0 } }, ITEM)
    const type = async t => { await p.evaluate(() => { const i = document.getElementById('u-find'); if (i) { i.value = ''; i.focus() } }); if (await p.$('#u-find')) await p.type('#u-find', t); await sleep(350) }
    const hits = t => p.evaluate((sel, w) => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length > 0).every(e => e.innerText.toLowerCase().includes(w)), ITEM, t)   // innerText: only what the reader can see
    const a = await look()
    await type(word); const s = await look(), right = await hits(word)
    ok(a.box >= 48 && a.font >= 16 && s.shown > 0 && s.shown < a.all && right && s.h < a.h && s.sw <= 390 && /\d/.test(s.say) && s.x >= 44, `A8 ${f} "${word}": box ${a.box} px, font ${a.font} px, ${s.shown} of ${a.all} shown, every shown item has the word (${right}), page ${a.h} -> ${s.h} px, says "${s.say}", clear button ${s.x} px`)
    await type('zzqq'); const z = await look()
    ok(z.shown === 0 && z.heads === 0 && z.say.length > 8 && !/\d/.test(z.say), `A8 ${f} no match: ${z.shown} shown, ${z.heads} group headings, says "${z.say}"`)
    await p.evaluate(() => { const x = document.getElementById('u-find-x'); if (x) x.click() }); await sleep(300); const c = await look()
    ok(c.shown === a.shown && c.say === '' && c.x === 0 && c.h === a.h, `A8 ${f} clear: ${c.shown} of ${a.shown} back, says "${c.say}", page ${c.h} px`)
    await p.evaluate(() => { const g = document.querySelector('[data-lang="en"]'); if (g) g.click() }); await sleep(500)
    await type(en); const e = await look(), rightEn = await hits(en)
    ok(e.shown > 0 && e.shown < a.all && rightEn && /found/.test(e.say), `A8 ${f} English "${en}": ${e.shown} shown, every shown item has the word (${rightEn}), says "${e.say}"`)
    if (f !== 'koper-uae') {   // 8.23: a word that is only inside the folded part of a step finds the step and shows where
      await type('')
      const deep = await p.evaluate(() => { const heads = [...document.querySelectorAll('.u-step-head')].map(e => e.textContent.toLowerCase()).join(' ')
        for (const dd of document.querySelectorAll('.u-step-body dd')) for (const w of dd.textContent.toLowerCase().split(/[^a-z]+/)) if (w.length >= 7 && !heads.includes(w)) return w
        return '' })
      await type(deep); const d = await look(), seen = await hits(deep)
      const ln = await p.evaluate(w => { const v = [...document.querySelectorAll('.u-find-in')].filter(e => e.getClientRects().length > 0); return { n: v.length, has: v.every(e => e.innerText.toLowerCase().includes(w)), max: Math.max(0, ...v.map(e => e.innerText.length)), first: v[0] ? v[0].innerText.slice(0, 70) : '' } }, deep)
      await p.focus('#u-find'); await p.keyboard.press('Escape'); await sleep(200); const left = await p.evaluate(() => document.querySelectorAll('.u-find-in').length)
      ok(deep && d.shown > 0 && d.shown < a.all && seen && ln.n === d.shown && ln.has && /^Inside the step:/.test(ln.first) && ln.max < 160 && d.sw <= 390 && left === 0, `A8 ${f} word inside a step "${deep}": ${d.shown} shown, word on screen in each (${seen}), ${ln.n} place lines, longest ${ln.max} chars, page width ${d.sw}, lines left after clear ${left}; first: "${ln.first}"`)
    }
    if (f === 'koper-uae') { // a folded group still gives up its items, a tick keeps the search, a map entry ends it
      await p.evaluate(() => document.getElementById('u-find-x').click()); await sleep(200)
      await p.evaluate(() => document.querySelector('.u-kg-head').click()); await sleep(300)
      const shut = await p.evaluate(() => document.querySelector('.u-kg-body').hidden)
      await type(en); const f1 = await look()
      const said = await p.evaluate(() => document.querySelector('.u-kg-head').getAttribute('aria-expanded'))
      await p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length > 0)[0].querySelector('input').click(), ITEM); await sleep(400)
      const f2 = await look(), got = await p.evaluate(() => Object.keys(UAEStore.read(UAEStore.KEYS.koper, {}).got || {}).length)
      await p.evaluate(() => document.querySelector('.u-pmap a').click()); await sleep(400); const f3 = await look()
      ok(said === 'true' && shut && f1.shown === e.shown && f2.shown === f1.shown && got === 1 && f3.shown === a.all && f3.say === '', `A8 ${f} folded group: folded ${shut}, search still shows ${f1.shown} of ${e.shown}; after a tick ${f2.shown} shown and ${got} saved; after a map tap ${f3.shown} of ${a.all} shown`)
      await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS)
    }
    if (f === 'visa-keluarga-uae') { // a button that leads to a step ends the search; a status tap keeps its place
      await p.evaluate(() => document.querySelector('[data-lang="id"]').click()); await sleep(300)
      await type('zzqq')
      const go = await p.evaluate(async () => { const g = document.querySelector('#next [data-act="goto"]'); g.click(); await new Promise(r => setTimeout(r, 400)); const li = document.getElementById('step-' + g.dataset.id); return { seen: li.getClientRects().length > 0, open: li.classList.contains('open'), q: document.getElementById('u-find').value } })
      ok(go.seen && go.open && go.q === '', `A8 ${f} "open the step" during a search: step on screen ${go.seen}, open ${go.open}, search box "${go.q}"`)
      await type('belum')
      const fo = await p.evaluate(async sel => { const li = [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length > 0)[0]; if (!li.classList.contains('open')) li.querySelector('.u-step-head').click(); li.querySelector('[data-act="status"][data-v="done"]').click(); await new Promise(r => setTimeout(r, 500)); const a = document.activeElement; return { tag: a.tagName, seen: a.getClientRects().length > 0, v: a.dataset.v || '' } }, ITEM)
      ok(fo.tag === 'BUTTON' && fo.seen && fo.v === 'done', `A8 ${f} status tap during a search: focus on ${fo.tag} "${fo.v}", on screen ${fo.seen}`)
      await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS)
    }
    ok(errs.length === 0, `A8 ${f}: page errors ${errs.length} ${errs[0] || ''}`)
    await p.evaluate(() => localStorage.removeItem('dunia-uae-lang-v1')); await p.close()
  }
  // A10 (PRD-59 8.24): the landing page is about 5,000 px at 390 px; a row of jump links under the four tools leads to its parts
  {
    const { p, errs } = await open(390, 844, 'relokasi-uae')
    for (const lang of ['id', 'en']) {
      await p.evaluate(l => window.UAEI18N && window.UAEI18N.set(l), lang); await sleep(350)
      const j = await p.evaluate(() => { const a = [...document.querySelectorAll('#u-jump a')]; return { n: a.length, h: a.map(e => Math.round(e.getBoundingClientRect().height)), t: a.map(e => e.textContent.trim()), top: a[0] ? Math.round(a[0].getBoundingClientRect().top + scrollY) : -1, sw: document.documentElement.scrollWidth, bar: Math.round(document.querySelector('.u-top').getBoundingClientRect().bottom) } })
      const land = []
      for (let k = 0; k < j.n; k++) {
        await p.evaluate(() => scrollTo(0, 0)); await p.evaluate(k => document.querySelectorAll('#u-jump a')[k].click(), k); await sleep(450)
        land.push(await p.evaluate(k => { const a = document.querySelectorAll('#u-jump a')[k], t = document.getElementById(a.getAttribute('href').slice(1)); return t ? Math.round(t.getBoundingClientRect().top) : -999 }, k))
      }
      ok(j.n === 4 && j.h.every(h => h >= 44) && j.top > 0 && j.top < 1100 && j.sw <= 390 && land.every(y => y >= j.bar && y < 700) && (lang === 'id' || j.t.every(t => !/Sekarang|Peta|Pindah/.test(t))), `A10 ${lang}: ${j.n} jump links at ${j.top} px, heights ${j.h.join('/')}, "${j.t.join('", "')}", page width ${j.sw}; after a tap the part starts on screen at ${land.join('/')} px (bar ends at ${j.bar})`)
    }
    ok(errs.length === 0, `A10: page errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  // A9 (PRD-59 8.22): the step to do now is marked done on the landing page itself, and one tap takes it back
  {
    const { p, errs } = await open(390, 844, 'relokasi-uae')
    const snap = () => p.evaluate(keys => keys.map(k => localStorage.getItem(k) || '').join('|'), KEYS)
    const read = () => p.evaluate(() => { const t = window.__uaeTracker || {}, u = document.getElementById('tr-undo'), vis = e => !!e && e.getClientRects().length > 0
      return { next: (t.next || []).join(','), lead: t.lead, done: t.done, btn: [...document.querySelectorAll('[data-tr-done]')].filter(vis).map(e => Math.round(e.getBoundingClientRect().height)), bar: vis(u), barText: u ? u.textContent.replace(/\s+/g, ' ').trim() : '', undo: vis(document.getElementById('tr-undo-b')) ? Math.round(document.getElementById('tr-undo-b').getBoundingClientRect().height) : 0, sw: document.documentElement.scrollWidth } })
    const s0 = await snap(), r0 = await read()
    ok(r0.btn.length === 4 && r0.btn.every(h => h >= 44) && !r0.bar && r0.sw <= 390, `A9 buttons at 390x844: ${r0.btn.length} "mark done" buttons, heights ${r0.btn.join('/')} px, undo bar shown ${r0.bar}, page width ${r0.sw}`)
    for (const i of [1, 2, 3]) { // the three "now" cards: work documents, family visa, licence
      const was = await read(), before = await snap()
      const title = await p.evaluate(i => { const b = document.querySelectorAll('#tr-next [data-tr-done]')[i - 1]; const t = b.closest('li').querySelector('b').textContent; b.click(); return t }, i)
      await sleep(1500)
      const now = await read()
      ok(now.done === was.done + 1 && now.next !== was.next && now.bar && now.barText.includes(title) && now.undo >= 44, `A9 card ${i} "${title.slice(0, 30)}": done ${was.done} -> ${now.done}, next steps changed (${now.next !== was.next}), bar says "${now.barText.slice(0, 60)}", undo button ${now.undo} px`)
      await p.evaluate(() => document.getElementById('tr-undo-b').click()); await sleep(1500)
      const back = await read(), after = await snap()
      ok(after === before && back.done === was.done && back.next === was.next && !back.bar, `A9 card ${i} undo: saved data identical ${after === before}, done ${back.done}, bar shown ${back.bar}`)
    }
    const lead0 = (await read()).lead
    await p.evaluate(() => document.getElementById('start-done').click()); await sleep(1500)
    const l1 = await read(), st = await p.evaluate(id => { const K = UAEStore.KEYS, x = (UAEStore.read(K.family, {}).steps || {})[id] || {}; return x.status + ' ' + (x.date || '') }, lead0)
    ok(/^done \d{4}-\d\d-\d\d$/.test(st) && l1.lead !== lead0 && l1.bar, `A9 "start here": step ${lead0} saved as "${st}", next lead ${l1.lead}, bar shown ${l1.bar}`)
    await p.reload({ waitUntil: 'load' }); await sleep(700)
    const l2 = await read()
    ok(!l2.bar && l2.lead === l1.lead, `A9 a second load: bar shown ${l2.bar} (the undo is offered once), lead still ${l2.lead}`)
    ok(errs.length === 0, `A9 page errors ${errs.length} ${errs[0] || ''}`)
    await p.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), KEYS); await p.close()
  }
  fs.rmSync(tmp, { recursive: true, force: true })
} finally { await b.close() }
console.log(`qa-prd59-audit: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
