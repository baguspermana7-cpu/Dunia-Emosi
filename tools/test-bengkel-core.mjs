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
