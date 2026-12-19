// Gate: PRD-81c Turnamen 4 anak (Duel Kartu, gym-pokemon.html), real taps in a real browser.
//   T1 Lawan Teman offers "Duel 2 pemain | Turnamen 4 pemain"; Turnamen asks 4 names, each with the faces
//   T2 typed names and a picked face make the bracket: Semifinal 1 (1 vs 2), Semifinal 2 (3 vs 4), the final waiting;
//      Semifinal 1 is marked next and the button starts it
//   T3 a cup match is a Lawan Teman duel between that match's two players (team picks titled with their names);
//      its result moves the winner on by itself (ribbon, cup line, then the bracket)
//   T4 a draw is played again (the match stays next)
//   T5 back from a cup match's team pick leaves the match unplayed; a reload in the middle of a cup duel resumes it,
//      and its result still feeds the bracket
//   T6 the final crowns a champion ("Juara: <name>", Turnamen baru); the saved Lawan Teman names are untouched
//   T7 at 390x844, 844x390, 800x1280, 1280x800, 320x568: the names screen and the bracket with a champion have no cut
//      text, no sideways scroll, targets >= 48 px, 0 emoji, 0 page errors
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd81c-cup.mjs [shots dir]
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SHOTS = process.argv[2] || ''
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const EMOJI = /\p{Extended_Pictographic}/u

async function tap (p, sel) {
  for (let i = 0; i < 20; i++) {
    const el = await p.$(sel)
    if (el) { await el.evaluate(e => e.scrollIntoView({ block: 'center', inline: 'nearest' })); const r = await el.boundingBox(); if (r) { await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return true } }
    await sleep(150)
  }
  throw new Error('no ' + sel)
}
const scr = p => p.evaluate(() => { const s = document.querySelector('#gc-root .gc-screen'); return s && s.getAttribute('data-scr') })
const waitScr = (p, s, ms = 12000) => p.waitForFunction(s => { const e = document.querySelector('#gc-root .gc-screen'); return e && e.getAttribute('data-scr') === s }, { timeout: ms }, s)
async function openCards (p) {
  await p.goto(BASE + '/games/gym-pokemon.html', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(900)
  await p.evaluate(() => { const o = document.getElementById('pkg-overlay'); if (o && getComputedStyle(o).display !== 'none') document.querySelector('#pkg-grid .pkg-card').click() })
  await sleep(300); await p.evaluate(() => window.GymCard.open({})); await waitScr(p, 'mode')
}
const bracket = p => p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-cup-m')].map(m => ({ now: m.classList.contains('now'),
  rows: [...m.querySelectorAll('.gc-cup-p')].map(r => (r.classList.contains('win') ? '+' : r.classList.contains('out') ? '-' : r.classList.contains('tbd') ? '?' : '') + r.querySelector('b').textContent) })))
// play the next cup match through its team picks, then end it: seat 0 or 1 wins, or null = a draw
async function playMatch (p, seat, beforeEnd) {
  await tap(p, '#gc-root [data-act="cup-play"]'); await waitScr(p, 'team')
  const t1 = await p.evaluate(() => document.querySelector('#gc-root .gc-bar h2').textContent)
  await tap(p, '#gc-root [data-act="team-next"]'); await waitScr(p, 'team2')
  const t2 = await p.evaluate(() => document.querySelector('#gc-root .gc-bar h2').textContent)
  await tap(p, '#gc-root [data-act="pvp-go"]')
  await p.waitForFunction(() => GymCard.state() && GymCard.state().players, { timeout: 10000 })
  const names = await p.evaluate(() => GymCard.state().players.map(x => x.name))
  if (beforeEnd) await beforeEnd()
  await endDuel(p, seat)
  return { t1, t2, names }
}
async function endDuel (p, seat) {
  await p.waitForFunction(() => GymCard.state() && GymCard.state().players, { timeout: 10000 }); await sleep(600)
  await p.evaluate(seat => { const st = GymCard.state(); [...document.querySelectorAll('#gc-root .gc-over')].forEach(o => o.remove())
    st.players[0].lp = seat === 1 ? 0 : 10; st.players[1].lp = seat === 0 ? 0 : 10; st.winner = seat; st.phase = 'over'; GymCard._result() }, seat)
  await p.waitForFunction(() => document.querySelectorAll('#gc-root .gc-winban').length >= 1, { timeout: 6000 }).catch(() => {})
  const res = await p.evaluate(() => ({ ban: [...document.querySelectorAll('#gc-root .gc-winban b')].map(b => b.textContent)[0], line: (document.querySelector('#gc-root .gc-cup-line') || {}).textContent || '' }))
  // v66.9: a Lawan Teman result (cup matches too) first opens a 3-card pack; its "Selesai" leads back to the bracket
  const scr = await p.waitForFunction(() => { const e = document.querySelector('#gc-root .gc-screen'), s = e && e.getAttribute('data-scr'); return (s === 'cup' || s === 'pack') && s }, { timeout: 15000 }).then(h => h.jsonValue())
  res.pack = scr === 'pack'
  if (res.pack) {
    await tap(p, '#gc-root .gc-seal'); await p.waitForSelector('#gc-root [data-act="pk-all"]', { timeout: 4000 }); await tap(p, '#gc-root [data-act="pk-all"]')
    await p.waitForSelector('#gc-root [data-act="pk-done"]', { timeout: 6000 }); await tap(p, '#gc-root [data-act="pk-done"]')
  }
  await waitScr(p, 'cup', 15000)
  return res
}
const probe = p => p.evaluate(src => {
  const root = document.getElementById('gc-root'), bad = []
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' }
  root.querySelectorAll('.gc-bar h2, .gc-btn, .gc-cupsw-b, .gc-cup-m h3, .gc-cup-p b, .gc-cup-champ b, .gc-pl-h, .gc-nm').forEach(e => {
    if (vis(e) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) bad.push('cut ' + e.className + ' "' + (e.value || e.textContent).slice(0, 24) + '"') })
  root.querySelectorAll('button, input').forEach(b => { if (!vis(b)) return; const r = b.getBoundingClientRect(); if (r.width < 47.5 || r.height < 47.5) bad.push('small ' + b.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)) })
  const sc = root.querySelector('.gc-screen'); if (sc && sc.scrollWidth > sc.clientWidth + 1) bad.push('sideways ' + sc.scrollWidth + '>' + sc.clientWidth)
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page sideways')
  if (new RegExp(src, 'u').test(root.innerText)) bad.push('emoji')
  return bad
}, EMOJI.source)

const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
try {
  // T1-T6: the whole cup at 390x844 with real taps
  {
    const c = await b.createBrowserContext(), p = await c.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 140)))
    await p.setViewport({ width: 390, height: 844 })
    await openCards(p)
    await tap(p, '#gc-root [data-act="pvp"]'); await waitScr(p, 'names')
    const pvpNames = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-nm')].map(i => i.value))
    const sw = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-cupsw-b')].map(x => x.textContent + ':' + x.getAttribute('aria-checked')))
    await tap(p, '#gc-root .gc-cupsw-b[data-act="cup"]'); await waitScr(p, 'cup-names')
    const four = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-pl')].map(s => ({ in: !!s.querySelector('input.gc-nm'), faces: s.querySelectorAll('.gc-av').length })))
    ok(sw.join() === 'Duel 2 pemain:true,Turnamen 4 pemain:false' && four.length === 4 && four.every(x => x.in && x.faces >= 4),
      `T1 switch ${sw.join(' | ')}; Turnamen asks ${four.length} players, each with a name and ${four.map(x => x.faces).join('/')} faces`)
    const NM = ['Ali', 'Budi', 'Cici', 'Dodi']
    for (let i = 0; i < 4; i++) { await tap(p, `#gc-root #gc-cnm-${i}`); await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control'); await p.keyboard.type(NM[i]) }
    await tap(p, '#gc-root [data-act="cup-av"][data-p="2"][data-av="clemont"]'); await waitScr(p, 'cup-names')
    const kept = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-nm')].map(i => i.value).join())
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/81c-names-390x844.png` })
    await tap(p, '#gc-root [data-act="cup-go"]'); await waitScr(p, 'cup')
    const br0 = await bracket(p), btn0 = await p.evaluate(() => document.querySelector('#gc-root .gc-dock .gc-btn').textContent), av3 = await p.evaluate(() => GymCard.save().cup.players[2].av)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/81c-bracket-390x844.png` })
    ok(kept === NM.join() && av3 === 'clemont' && JSON.stringify(br0.map(m => m.rows)) === JSON.stringify([['Ali', 'Budi'], ['Cici', 'Dodi'], ['?Menunggu pemenang', '?Menunggu pemenang']]) && br0[0].now && !br0[1].now && btn0 === 'Mulai Semifinal 1',
      `T2 names kept through a face pick (${kept}), face ${av3}; bracket ${JSON.stringify(br0.map(m => m.rows))}, next ${br0.findIndex(m => m.now)}, button "${btn0}"`)
    // T5a: back from the team pick leaves Semifinal 1 unplayed
    await tap(p, '#gc-root [data-act="cup-play"]'); await waitScr(p, 'team')
    await tap(p, '#gc-root [data-act="start-names"]'); await waitScr(p, 'cup')
    const back = await p.evaluate(() => ({ playing: GymCard.save().cup.playing, next: !!document.querySelector('#gc-root .gc-cup-m.now') }))
    // T3: Semifinal 1, Budi (seat 1) wins
    const m1 = await playMatch(p, 1)
    const r1 = await p.evaluate(() => GymCard.save().cup), br1 = await bracket(p)
    ok(m1.t1 === 'Ali: pilih tim' && m1.t2 === 'Budi: pilih tim' && m1.names.join() === 'Ali,Budi' && JSON.stringify(br1[0].rows) === '["-Ali","+Budi"]' && br1[2].rows[0] === 'Budi' && br1[1].now,
      `T3 Semifinal 1 is Lawan Teman ${m1.names.join(' vs ')} (picks "${m1.t1}", "${m1.t2}"); after it: ${JSON.stringify(br1[0].rows)}, final ${JSON.stringify(br1[2].rows)}, next Semifinal 2 ${br1[1].now}`)
    // T4: Semifinal 2 ends in a draw and is played again
    await tap(p, '#gc-root [data-act="cup-play"]'); await waitScr(p, 'team'); await tap(p, '#gc-root [data-act="team-next"]'); await waitScr(p, 'team2'); await tap(p, '#gc-root [data-act="pvp-go"]')
    const dr = await endDuel(p, null), br2 = await bracket(p)
    ok(dr.ban === 'Seri!' && dr.pack && /diulang/.test(dr.line) && br2[1].now && br2[1].rows.every(x => !/^[+-]/.test(x)), `T4 draw: ribbon "${dr.ban}", pack then back to the bracket ${dr.pack}, "${dr.line}", Semifinal 2 still next ${br2[1].now} ${JSON.stringify(br2[1].rows)}`)
    // T5b: reload in the middle of the Semifinal 2 duel, resume it, Cici (seat 0) wins
    await tap(p, '#gc-root [data-act="cup-play"]'); await waitScr(p, 'team'); await tap(p, '#gc-root [data-act="team-next"]'); await waitScr(p, 'team2'); await tap(p, '#gc-root [data-act="pvp-go"]')
    await p.waitForFunction(() => GymCard.state() && GymCard.state().players, { timeout: 10000 }); await sleep(800)
    await openCards(p)
    const resumeBtn = await p.evaluate(() => (document.querySelector('#gc-root [data-act="resume"]') || {}).textContent || '')
    await tap(p, '#gc-root [data-act="resume"]')
    const r5 = await endDuel(p, 0), br3 = await bracket(p)
    ok(back.playing === null && back.next && /Lanjutkan duel/.test(resumeBtn) && /Semifinal 2 selesai/.test(r5.line) && JSON.stringify(br3[1].rows) === '["+Cici","-Dodi"]' && JSON.stringify(br3[2].rows) === '["Budi","Cici"]' && br3[2].now,
      `T5 back from the team pick: playing ${back.playing}, still next ${back.next}; reload mid-duel: "${resumeBtn}", then "${r5.line}", Semifinal 2 ${JSON.stringify(br3[1].rows)}, final ${JSON.stringify(br3[2].rows)}`)
    // T6: the final, Cici (seat 1) wins
    const mf = await playMatch(p, 1), brF = await bracket(p)
    const champ = await p.evaluate(() => ({ text: (document.querySelector('#gc-root .gc-cup-champ b') || {}).textContent, crown: !!document.querySelector('#gc-root .gc-cup-champ .gc-cup-crown'), btn: document.querySelector('#gc-root .gc-dock .gc-btn').getAttribute('data-act') }))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/81c-champion-390x844.png` })
    await tap(p, '#gc-root [data-act="start-mode"]'); await waitScr(p, 'mode'); await tap(p, '#gc-root [data-act="pvp"]'); await waitScr(p, 'names')
    const pvpAfter = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-nm')].map(i => i.value))
    ok(mf.names.join() === 'Budi,Cici' && champ.text === 'Juara: Cici' && champ.crown && champ.btn === 'cup-new' && JSON.stringify(brF[2].rows) === '["-Budi","+Cici"]' && pvpAfter.join() === pvpNames.join() && errs.length === 0,
      `T6 final ${mf.names.join(' vs ')}: "${champ.text}", crown ${champ.crown}, button ${champ.btn}; Lawan Teman names before ${pvpNames.join('/')} after ${pvpAfter.join('/')}; page errors ${errs.length} ${errs[0] || ''}`)
    await c.close()
  }
  // T7 layout at 5 sizes: the names screen and the bracket with a champion
  for (const [w, h] of [[390, 844], [844, 390], [800, 1280], [1280, 800], [320, 568]]) {
    const c = await b.createBrowserContext(), p = await c.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 140)))
    await p.setViewport({ width: w, height: h })
    await openCards(p)
    await tap(p, '#gc-root [data-act="pvp"]'); await waitScr(p, 'names'); await tap(p, '#gc-root .gc-cupsw-b[data-act="cup"]'); await waitScr(p, 'cup-names')
    for (let i = 0; i < 4; i++) { await tap(p, `#gc-root #gc-cnm-${i}`); await p.keyboard.down('Control'); await p.keyboard.press('KeyA'); await p.keyboard.up('Control'); await p.keyboard.type('Abcdefghijk' + i) }
    await p.evaluate(() => document.activeElement && document.activeElement.blur())
    const l1 = await probe(p)
    await tap(p, '#gc-root [data-act="cup-go"]'); await waitScr(p, 'cup')
    const l2 = await probe(p)
    for (const s of [0, 1, 0]) await playMatch(p, s)
    const l3 = await probe(p), champ = await p.evaluate(() => !!document.querySelector('#gc-root .gc-cup-champ'))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/81c-champion-${w}x${h}.png` })
    const all = [...l1.map(x => 'names: ' + x), ...l2.map(x => 'bracket: ' + x), ...l3.map(x => 'champion: ' + x)]
    ok(champ && all.length === 0 && errs.length === 0, `T7 ${w}x${h}: champion shown ${champ}; layout defects ${all.length} ${all.slice(0, 3).join(' | ')}; page errors ${errs.length} ${errs[0] || ''}`)
    await c.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + (e && e.stack || e).toString().slice(0, 400)) }
await b.close()
console.log(`qa-prd81c-cup: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
