#!/usr/bin/env node
// PRD-60 English Adventure with no internet. The page is opened once online, as a family does at home; then the
// server is KILLED (the worker's own requests die too, which a page-level "offline" switch does not do) and:
//   O1 the page opens again
//   O2 a lesson starts in every mode at a level that was never opened online (its sentences were fetched ahead)
//   O3 a picture question shows its picture
//   O4 nothing on the page reports an error
// Serves the tree itself on a free port. Run: node tools/qa-prd60-offline.mjs
import puppeteer from 'puppeteer'
import net from 'node:net'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
const ROOT = path.resolve(new URL('.', import.meta.url).pathname, '..')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const port = await new Promise(res => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const n = s.address().port; s.close(() => res(n)) }) })
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' })
const U = `http://127.0.0.1:${port}/games/english-adventure.html`
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })
try {
  for (let i = 0; i < 40; i++) { try { await fetch(U, { method: 'HEAD' }); break } catch (e) { await sleep(250) } }
  const p = await b.newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 120)))
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await p.goto(U, { waitUntil: 'load', timeout: 60000 })
  await p.waitForFunction(() => !!navigator.serviceWorker.controller, { timeout: 30000 }).catch(() => {})
  await sleep(3000)   // the worker's activate may broadcast a reload
  await p.goto(U, { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction(() => window.__english, { timeout: 15000 })
  const ctl = await p.evaluate(() => !!navigator.serviceWorker.controller)
  // the page fetches its sentences and pictures ahead once it is idle; wait for it to say so
  const warm = await p.waitForFunction(() => { const w = window.__english.warm && window.__english.warm(); return w && w.done >= w.total ? w : null }, { timeout: 90000 }).then(h => h.jsonValue()).catch(() => null)
  ok(ctl && warm && warm.total >= 100 && warm.failed === 0, `O0 online visit: worker in control ${ctl}; fetched ahead ${warm ? warm.done + ' of ' + warm.total + ' files, ' + warm.failed + ' failed' : 'no signal from the page'}`)
  const warmUrls = await p.evaluate(async base => { const out = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) if (/english-corpus\/|assets\/english\/|assets\/spelling\/(obj|audio)\//.test(r.url)) out.push(r.url.replace(base, '')); return [...new Set(out)] }, `http://127.0.0.1:${port}/`)
  console.log('  cached by kind: ' + JSON.stringify(warmUrls.reduce((o, u) => { const k = /corpus/.test(u) ? 'corpus' : /audio/.test(u) ? 'audio' : 'pics'; o[k] = (o[k] || 0) + 1; return o }, {})))
  srv.kill('SIGKILL'); await sleep(800)
  let dead = false; try { await fetch(U, { method: 'HEAD' }) } catch (e) { dead = true }
  let opened = false; try { await p.reload({ waitUntil: 'load', timeout: 30000 }); await p.waitForFunction(() => window.__english, { timeout: 10000 }); opened = true } catch (e) { /* stays false */ }
  ok(dead && opened, `O1 server dead (${dead}): the page opens again (${opened})`)
  const res = []
  if (opened) for (const [mode, level] of [['kecil', 4], ['kecil', 16], ['sd', 9], ['dewasa', 12]]) {
    await p.goto(U, { waitUntil: 'load', timeout: 30000 }).catch(() => {}); await p.waitForFunction(() => window.__english, { timeout: 10000 }).catch(() => {})
    await p.click('#en-set').catch(() => {}); await sleep(320); await p.click(`[data-mode="${mode}"]`).catch(() => {}); await p.click('[data-diff="mudah"]').catch(() => {}); await p.click('#en-set-done').catch(() => {}); await sleep(120)   // PRD-69A: settings sheet
    await p.evaluate((m, l) => { const st = window.__english.state(); st.placed = Object.assign({}, st.placed, { [m]: l - 1 }); document.getElementById('en-go').dataset.level = l }, mode, level)
    await p.click('#en-go').catch(() => {}); await sleep(2500)
    res.push(await p.evaluate((mode, level) => { const L = window.__english.lesson(), e = document.getElementById('en-err'), im = [...document.querySelectorAll('#en-prompt img')]
      return { mode, level, lesson: !!L && !document.getElementById('scr-lesson').hidden && L.list.length >= 4, err: !!e && !e.hidden, pics: L ? L.list.filter(q => q.ex.type === 'choose').length : 0, img: im.length ? im.every(i => i.complete && i.naturalWidth > 0) : null } }, mode, level))
  }
  ok(res.length === 4 && res.every(r => r.lesson && !r.err), `O2 lessons with the server dead: ${res.map(r => r.mode + ' ' + r.level + ' ' + (r.lesson ? 'starts' : 'DOES NOT START') + (r.err ? ' (error box)' : '')).join('; ') || 'none tried'}`)
  // O3: every picture of the lesson list, not only the one on screen
  const pic = opened ? await p.evaluate(async () => { const tk = ([...document.scripts].map(x => x.src).find(x => /english-page\.js/.test(x)) || '').split('?v=')[1], q = tk ? '?v=' + tk : ''   // the address the page itself asks for
    const P = window.EnglishPics || {}, paths = [...new Set(Object.keys(P).map(k => P[k][0]))]; let bad = 0; for (const u of paths) { const okk = await new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = '../' + u + q }); if (!okk) bad++ } return { n: paths.length, bad } }) : { n: 0, bad: -1 }
  const shown = res.filter(r => r.img !== null)
  ok(pic.n >= 100 && pic.bad === 0 && shown.every(r => r.img), `O3 pictures with the server dead: ${pic.bad} of ${pic.n} do not load; a picture question on screen in ${shown.length} of the lessons, loaded ${shown.filter(r => r.img).length}`)
  // O6: a spoken key word plays with the server dead (an <audio> asks with a Range header; the worker must answer it from its copy)
  const snd = opened ? await p.evaluate(async () => { const tk = ([...document.scripts].map(x => x.src).find(x => /english-page\.js/.test(x)) || '').split('?v=')[1], q = tk ? '?v=' + tk : ''
    const A = window.EnglishAudio || {}, ks = Object.keys(A), pick = [ks[0], ks[ks.length >> 1], ks[ks.length - 1]]; let bad = []
    for (const k of pick) { const sec = await new Promise(r => { const a = new Audio('../' + A[k] + q); a.muted = true; a.onloadedmetadata = () => r(a.duration); a.onerror = () => r(0); setTimeout(() => r(-1), 6000) }); if (!(sec > 0.15)) bad.push(k + ' ' + sec) }
    return { n: ks.length, pick, bad } }) : { n: 0, pick: [], bad: ['page did not open'] }
  ok(snd.n >= 100 && snd.bad.length === 0, `O6 spoken words with the server dead: ${snd.pick.join(', ')} of ${snd.n} tried, not playable: ${snd.bad.join('; ') || 'none'}`)
  // O5: the parent's "Unduh semua game" takes this game too: the page's own fetch-ahead list (asked while online
  // above, read here from the browser cache) is all in games/data/offline-manifest.json under "english"
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'games/data/offline-manifest.json'), 'utf8')).games.english
  const listed = new Set(man ? man.files : []), miss = warmUrls.filter(u => !listed.has(u))
  ok(!!man && warmUrls.length >= 100 && miss.length === 0, `O5 "Unduh semua game": ${man ? man.files.length : 0} files listed for English Adventure; of the ${warmUrls.length} the page fetches ahead, ${miss.length} are not listed ${miss.slice(0, 2).join(' ')}`)
  ok(errs.length === 0, `O4 page errors ${errs.length} ${errs[0] || ''}`)
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e && e.stack || e).slice(0, 300)) }
try { srv.kill('SIGKILL') } catch (e) { /* already dead */ }
await b.close()
console.log(`qa-prd60-offline: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
