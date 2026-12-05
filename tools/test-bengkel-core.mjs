import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import core from '../games/data/bengkel-balok-core.js'

const stamp = { key: 'siku', cells: [[0, 0], [1, 0], [0, 1]], vector: 'block' }
const empty = core.create()
const placed = core.place(empty, stamp, -4, 3, 20, 5)
const joined = core.place(placed, stamp, -2, 3, 60, -10)
assert.equal(core.count(empty), 0)
assert.equal(core.count(joined), 6)
assert.equal(core.groups(joined).length, 1)
assert.equal(joined.stamps[0].hue, 20)
const erased = core.erase(joined, -3, 3)
assert.equal(core.count(erased), 3)
assert.equal(core.serialise(core.undo(erased)), core.serialise(joined))
assert.equal(core.serialise(core.undo(core.clear(joined))), core.serialise(joined))
assert.equal(core.serialise(core.restore(core.serialise(joined))), core.serialise(joined))
for (const damaged of ['{', 'null', '[]', '{"v":1,"stamps":[null]}']) {
  assert.equal(core.count(core.restore(damaged)), 0)
}
let history = empty
for (let i = 0; i < 105; i++) history = core.place(history, stamp, i * 3, 0, 20, 0)
for (let i = 0; i < 100; i++) history = core.undo(history)
assert.equal(history.stamps.length, 5)
assert.equal(core.undo(history), history)

// PRD-62 section 11: an optional pattern per stamp; old work without one stays valid, a bad one is refused
{
  const unit = { key: 'unit', vector: 'block', cells: [[0, 0]] }
  const plain = core.place(core.create(), unit, 0, 0, 12, 0), dotted = core.place(plain, unit, 1, 0, 12, 0, 2)
  assert.equal('pattern' in plain.stamps[0], false)
  assert.equal(dotted.stamps[1].pattern, 2)
  assert.equal(core.restore(core.serialise(dotted)).stamps.length, 2)
  for (const bad of [7, 'x', 0, 1.5]) assert.equal(core.restore(JSON.stringify({ v: 1, stamps: [{ ...dotted.stamps[1], pattern: bad }] })).stamps.length, 0)
  assert.equal(core.place(plain, unit, 2, 0, 12, 0, 9).stamps[1].pattern, undefined)
  console.log('RED/GREEN pattern — 1 to 4 kept, none allowed, 7, "x", 0 and 1.5 refused')
}

// PRD-62 section 10: a finger stroke of several placements is one undo step
{
  const unit = { key: 'unit', vector: 'block', cells: [[0, 0]] }
  const start = core.place(core.create(), unit, 0, 0, 12, 0)
  let stroke = start
  for (let x = 1; x <= 5; x++) stroke = core.place(stroke, unit, x, 0, 12, 0)
  const merged = core.merge(start, stroke)
  assert.equal(merged.stamps.length, 6)
  assert.equal(merged.history.length, start.history.length + 1)
  assert.equal(core.undo(merged).stamps, start.stamps)
  assert.throws(() => assert.equal(core.undo(stroke).stamps, start.stamps), { code: 'ERR_ASSERTION' })   // red: without merge, undo removes one block only
  assert.equal(core.merge(start, start), start)
  console.log('RED/GREEN stroke — five placements undo as one step only after merge')
}
const source = readFileSync(new URL('../games/data/bengkel-balok-core.js', import.meta.url), 'utf8')
function rejectMutation(law, original, replacement, verify) {
  assert.ok(source.includes(original))
  const module = { exports: {} }
  runInNewContext(source.replace(original, replacement), { module })
  assert.throws(() => verify(module.exports), { code: 'ERR_ASSERTION' })
  verify(core)
  console.log('RED/GREEN L' + law + ' — model regression rejected, original passed')
}

rejectMutation(2, 'key: stamp.key, vector: stamp.vector, x, y, hue, brightness,',
  'key: stamp.key, vector: stamp.vector, x, y, hue: 0, brightness: 0,', model => {
    const first = model.place(model.create(), stamp, 0, 0, 20, 5)
    const second = model.place(first, stamp, 3, 0, 60, -10)
    assert.equal(second.stamps[0].hue, 20)
    assert.equal(second.stamps[1].brightness, -10)
  })
rejectMutation(3, 'const HISTORY_LIMIT = 100', 'const HISTORY_LIMIT = 99', model => {
  let board = model.create()
  for (let i = 0; i < 105; i++) board = model.place(board, stamp, i * 3, 0, 20, 0)
  for (let i = 0; i < 100; i++) board = model.undo(board)
  assert.equal(board.stamps.length, 5)
})
rejectMutation(6, 'data.stamps.every(validStamp)', 'true', model => {
  assert.equal(model.restore('{"v":1,"stamps":[null]}').stamps.length, 0)
})
console.log('PASS Bengkel core — placement, colours, connected cells, whole-stamp erase, round-trip, corrupt data, 100 undo steps')
