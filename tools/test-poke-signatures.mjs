// Gate: Duel Kartu per-type attack signatures (owner 2026-12-19 "projectile dan effect serangannya kurang cinematic").
// Node only, no browser: vfx-poke.js runs against a stub DOM + a virtual clock, and every type is recorded.
//   L1  all 18 types produce a different effect (motion kind + node labels + count + duration), no two share a signature
//   L2  a KO / big hit is longer AND denser than a normal hit for every type; normal <= 900 ms, big 1400-2200 ms
//   L3  reduced motion (PRD-105): the gentle attack, it flies and lands, no cinematic frame, <= 900 ms
//   L4a every node a signature creates is removed again (created == removed), the landing comes before the end
//   node tools/test-poke-signatures.mjs            # prints one line per type with --table
import { readFileSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const TABLE = process.argv.includes('--table')
const TYPES = ['fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy','normal']
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }

function run (type, { big = false, ko = false, reduced = false } = {}) {
  let T = 0, seq = 0
  const timers = [], created = [], removed = new Set(), anims = [], plays = [], projectiles = [], fxLog = []
  const body = { children: [], appendChild (n) { n.parentNode = body; body.children.push(n); return n }, removeChild (n) { body.children = body.children.filter(c => c !== n); n.parentNode = null; removed.add(n); return n } }
  const mkEl = tag => {
    const n = { tag, style: {}, attrs: {}, parentNode: null, firstChild: null, _kids: [],
      setAttribute (k, v) { n.attrs[k] = String(v); if (k === 'data-vfx') fxLog.push(String(v)) }, getAttribute (k) { return n.attrs[k] == null ? null : n.attrs[k] }, removeAttribute (k) { delete n.attrs[k] }, hasAttribute (k) { return k in n.attrs },
      appendChild (c) { c.parentNode = n; n._kids.push(c); return c }, remove () { if (n.parentNode) n.parentNode.removeChild(n) },
      animate (kf, opts) { const a = { node: n, kf, dur: opts.duration, delay: opts.delay || 0, t0: T, loop: opts.iterations === Infinity, onfinish: null, cancel () {} }; anims.push(a); if (a.loop) return a; timers.push({ at: T + a.delay + a.dur, id: seq++, fn: () => a.onfinish && a.onfinish() }); return a } }
    created.push(n); return n
  }
  const setT = (fn, ms) => { timers.push({ at: T + (ms || 0), id: seq++, fn }); return seq }
  const win = { setTimeout: setT, clearTimeout () {}, requestAnimationFrame: fn => setT(() => fn(T), 16), matchMedia: () => ({ matches: reduced }),
    performance: { now: () => T }, Math, JSON, Object, Array, String, Number, Promise, console }
  const SET = h => ({ hue: h, hs: 1, windup: { id: 'w', filter: '' }, head: { id: 'h', filter: '' }, trail: { id: 't', filter: '' }, impact: { id: 'IMPACT', filter: '' }, crit: { id: 'c', filter: '' }, flare: { id: 'f', filter: '' } })
  let landAt = null
  win.VFX = {
    db: () => true, sets: ty => SET(ty === 'fire' ? 20 : ty === 'grass' ? 110 : 200), bake () {}, preload () {},
    play (id, opts) { plays.push({ id, opts, t0: T }); if (id === 'IMPACT' && landAt == null) landAt = T; return { stop () {}, move () {}, el: null } },
    projectile (id, from, to, opts) { projectiles.push({ id, dur: opts.duration, t0: T }); if (opts.onStep) setT(() => opts.onStep(from.x, from.y, 0.5, 0, 100), 50); setT(() => { if (opts.onEnd) opts.onEnd(to); if (opts.onHit) opts.onHit() }, opts.duration); return {} }
  }
  win.document = { body, createElement: mkEl, createElementNS: (ns, tag) => mkEl(tag), hidden: false }
  win.window = win; win.globalThis = win
  const ctx = vm.createContext(win)
  vm.runInContext(readFileSync(path.join(ROOT, 'games/vfx-poke.js'), 'utf8'), ctx, { filename: 'games/vfx-poke.js' })
  const P = win.VFX.Poke
  const from = { x: 120, y: 640, w: 150, h: 200 }, to = { x: 270, y: 200, w: 150, h: 200 }
  // the new entry point when present, else the old one (so the gate is red on the old code)
  const call = P.signature || P.launch
  const ret = call(type, from, to, { duration: 300, big, ko, arena: null, superEff: big && !ko })
  let guard = 0
  while (timers.length && guard++ < 20000) { timers.sort((a, b) => a.at - b.at || a.id - b.id); const t = timers.shift(); T = t.at; try { t.fn() } catch (e) { throw new Error(type + ': ' + e.stack) } }
  const labels = [...new Set(fxLog)].sort()
  const leakedNodes = created.filter(n => n.attrs['data-vfx'] && n.parentNode)
  let end = 0
  for (const a of anims) if (!a.loop) end = Math.max(end, a.t0 + a.delay + a.dur)   // a 3D piece's endless tumble ends when its node is dropped
  for (const p of plays) end = Math.max(end, p.t0 + (p.opts.duration || 600))
  for (const p of projectiles) end = Math.max(end, p.t0 + p.dur)
  const sweepAnim = anims.some(a => a.kf.some(k => k.transform && /translate|rotate|scale/.test(k.transform)) && !a.node.attrs['data-vfx']) || anims.some(a => a.kf.some(k => k.transform && /translate/.test(k.transform)))
  const info = { kind: (ret && ret.kind) || (projectiles.length ? 'projectile' : 'none'), nodes: fxLog.length + plays.length, labels, end, land: landAt == null ? (ret && ret.landMs) || end : landAt,
    sweep: projectiles.length > 0 || sweepAnim, plays: plays.map(p => p.id), leaked: leakedNodes.length, ret, models: [...new Set(created.map(n => n.attrs['data-vfx3d']).filter(Boolean))].sort() }
  return info
}

const rows = {}
for (const t of TYPES) { rows[t] = { n: run(t), big: run(t, { big: true }), ko: run(t, { big: true, ko: true }), red: run(t, { reduced: true }) } }
if (TABLE) for (const t of TYPES) { const r = rows[t]; console.log(t.padEnd(9), r.n.kind.padEnd(18), 'normal', String(r.n.nodes).padStart(3), 'nodes', String(r.n.end).padStart(5), 'ms | big', String(r.big.nodes).padStart(3), 'nodes', String(r.big.end).padStart(5), 'ms land', r.big.land, '| reduced', r.red.nodes, 'nodes', r.red.end, 'ms sweep', r.red.sweep) }

// L1: every type its own effect
{
  const sig = t => JSON.stringify([rows[t].n.kind, rows[t].n.labels, rows[t].n.nodes, Math.round(rows[t].n.end / 50)])
  const bySig = {}; for (const t of TYPES) (bySig[sig(t)] = bySig[sig(t)] || []).push(t)
  const dup = Object.values(bySig).filter(v => v.length > 1)
  ok(dup.length === 0, `L1 no two of the 18 types share a signature (shared: ${dup.map(v => v.join('+')).join(' ; ') || 'none'})`)
  const kinds = new Set(TYPES.map(t => rows[t].n.kind))
  ok(kinds.size === 18, `L1 18 distinct motion kinds (${kinds.size}: ${[...kinds].join(',')})`)
}
// L2: stakes
{
  const bad = []
  for (const t of TYPES) {
    const r = rows[t]
    for (const k of ['big', 'ko']) if (!(r[k].nodes > r.n.nodes && r[k].end > r.n.end)) bad.push(t + '/' + k + ' ' + r[k].nodes + 'n ' + r[k].end + 'ms vs ' + r.n.nodes + 'n ' + r.n.end + 'ms')
  }
  ok(bad.length === 0, `L2 big/KO is longer and denser than a normal hit for every type (violations: ${bad.slice(0, 4).join(' ; ') || 'none'})`)
  const slow = TYPES.filter(t => rows[t].n.end > 900), shortBig = TYPES.filter(t => rows[t].ko.end < 1400 || rows[t].ko.end > 2200)
  ok(slow.length === 0, `L2 a normal hit is <= 900 ms (over: ${slow.map(t => t + ' ' + rows[t].n.end).join(', ') || 'none'})`)
  ok(shortBig.length === 0, `L2 a KO hit is 1400-2200 ms (outside: ${shortBig.map(t => t + ' ' + rows[t].ko.end).join(', ') || 'none'})`)
}
// L3 (PRD-105, owner 2026-12-21: no attack effects on a tablet with reduced motion): reduced motion is the GENTLE attack,
// never none: the projectile still flies and the impact still plays, with no cinematic frame (letterbox, vignette,
// shatter: the sig:* nodes) and inside 900 ms. Before: kind 'fade', 0 projectiles, 0 impacts.
{
  const bad = TYPES.filter(t => { const r = rows[t].red; return r.kind !== 'gentle' || !r.sweep || !r.plays.includes('IMPACT') || r.labels.some(l => /^sig/.test(l)) || r.end > 900 })
  ok(bad.length === 0, `L3 reduced motion is gentle, not none: it flies, lands, no cinematic frame, <= 900 ms (violations: ${bad.map(t => t + ' ' + rows[t].red.kind + ' sweep=' + rows[t].red.sweep + ' ' + rows[t].red.end + 'ms').join(', ') || 'none'})`)
}
// L4a: clean-up + landing before the end
{
  const leak = TYPES.filter(t => ['n', 'big', 'ko', 'red'].some(k => rows[t][k].leaked > 0))
  ok(leak.length === 0, `L4 every created effect node is removed again (leaking: ${leak.join(', ') || 'none'})`)
  const late = TYPES.filter(t => rows[t].ko.land > rows[t].ko.end || rows[t].ko.land < 200)
  ok(late.length === 0, `L4 the impact lands inside the effect and not instantly (bad: ${late.map(t => t + ' land ' + rows[t].ko.land + ' end ' + rows[t].ko.end).join(', ') || 'none'})`)
}
// L5 (2026-12-19 "banyak vfx utk pertarungan"): every type throws 3D Sculta pieces on a big hit, each strip exists
{
  const none = TYPES.filter(t => !rows[t].big.models.length)
  ok(none.length === 0, `L5 every type throws 3D pieces on a big hit (without: ${none.join(', ') || 'none'})`)
  const all = [...new Set(TYPES.flatMap(t => [...rows[t].big.models, ...rows[t].ko.models]))].sort()
  const missing = all.filter(m => { try { return readFileSync(path.join(ROOT, 'games/assets/vfx3d', m + '.webp')).length < 4000 } catch (_) { return true } })
  ok(all.length >= 15 && missing.length === 0, `L5 ${all.length} different 3D pieces in use (${all.join(',')}), every strip file exists (missing: ${missing.join(',') || 'none'})`)
  const red = TYPES.filter(t => rows[t].red.models.length)
  ok(red.length === 0, `L5 reduced motion throws no 3D pieces (with: ${red.join(', ') || 'none'})`)
}
console.log(fail ? `\n${fail} FAILED, ${pass} passed` : `\nALL ${pass} CHECKS PASS`)
process.exit(fail ? 1 : 0)
