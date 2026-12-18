// Gate: PRD-81c Turnamen 4 anak, the bracket (games/data/gc-cup.js), pure node.
//   C1 semis 0-1 and 2-3, the winners meet in the final, the final's winner is champion; seat 0/1 maps to the
//      match's own players
//   C2 a draw replays the same match; only the next match may start; a result for another match or twice is ignored
//   C3 immutable: no call changes the cup it was given (deep-frozen input)
//   C4 2000 random cups: always exactly 3 decided matches and one champion who won both of their matches;
//      valid() holds after every step and a JSON round trip; broken saves are refused
// Run: node tools/test-gc-cup.mjs
import fs from 'fs'
const g = {}; new Function('globalThis', fs.readFileSync(new URL('../games/data/gc-cup.js', import.meta.url), 'utf8'))(g)
const K = g.GCCup
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const P = ['Ali', 'Budi', 'Cici', 'Dodi'].map((name, i) => ({ name, av: 'a' + i }))
const freeze = o => { Object.values(o).forEach(v => { if (v && typeof v === 'object') freeze(v) }); return Object.freeze(o) }

// C1
{
  let c = K.create(P)
  c = K.record(K.start(c, 0), 0, 1)        // Budi beats Ali
  c = K.record(K.start(c, 1), 1, 0)        // Cici beats Dodi
  const fin = K.pair(c, 2).map(p => p && p.name)
  c = K.record(K.start(c, 2), 2, 0)        // Budi wins the final
  ok(fin.join() === 'Budi,Cici' && c.champ === 1 && K.next(c) === -1 && c.players[c.champ].name === 'Budi',
    `C1 semis then final: final ${fin.join(' vs ')}, champion ${c.players[c.champ] && c.players[c.champ].name}, next ${K.next(c)}`)
}
// C2
{
  let c = K.start(K.create(P), 0)
  const d = K.record(c, 0, null)
  const early = K.start(K.create(P), 1), twice = K.record(K.record(K.start(K.create(P), 0), 0, 0), 0, 1), other = K.record(c, 1, 0)
  ok(d.m[0].w === null && d.playing === null && K.next(d) === 0 && early.playing === null && twice.m[0].w === 0 && other === c,
    `C2 draw replays (next ${K.next(d)}), match 1 cannot start first (${early.playing}), a second result is ignored (winner ${twice.m[0].w}), a result for another match is ignored (${other === c})`)
}
// C3
{
  const c = freeze(K.start(K.create(P), 0)), before = JSON.stringify(c)
  let threw = ''
  try { K.record(c, 0, 0); K.start(c, 0); K.next(c); K.pair(c, 2); K.valid(c) } catch (e) { threw = e.message }
  ok(!threw && JSON.stringify(c) === before, `C3 immutable: no call changes the cup it was given ${threw}`)
}
// C4
{
  let seed = 9, bad = 0, champOk = 0, steps = 0
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  for (let n = 0; n < 2000; n++) {
    let c = K.create(P)
    for (let guard = 0; guard < 40 && K.next(c) >= 0; guard++) {
      const i = K.next(c); c = K.start(c, i); if (!K.valid(c)) bad++
      const r = rnd(); c = K.record(c, i, r < 0.15 ? null : (r < 0.575 ? 0 : 1)); steps++
      if (!K.valid(c) || !K.valid(JSON.parse(JSON.stringify(c)))) bad++
    }
    const ch = c.champ, won = c.m.filter(m => m.w === ch).length
    if (ch != null && c.m.every(m => m.w != null) && won === 2) champOk++
  }
  const broken = [null, {}, { v: 1 }, Object.assign(K.create(P), { champ: 2 }), Object.assign(K.create(P), { playing: 2 }),
    (() => { const c = K.create(P); c.m[0].w = 3; return c })(), (() => { const c = K.create(P); c.players[1] = { name: 5, av: '' }; return c })()]
  ok(bad === 0 && champOk === 2000, `C4 2000 random cups (${steps} steps, 15 % draws): invalid states ${bad}, champion who won both matches ${champOk}/2000`)
  ok(broken.every(x => !K.valid(x)), `C4 broken saves refused: ${broken.map(x => K.valid(x)).join(',')}`)
}
console.log(`test-gc-cup: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
