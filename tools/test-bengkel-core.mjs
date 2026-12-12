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
// PRD-82: faces made of parts, sizes 0.4 to 2, moving a block carries its face, one undo step each
{
  const unit = { key: 'unit', vector: 'block', cells: [[0, 0]] }, face = { key: 'face-custom', vector: 'face-custom', cells: [[0, 0]] }
  const parts = { eye: 'star', mouth: 'cat', brow: 'tilted', topper: 'crown' }
  const board = core.place(core.place(core.create(), unit, 2, 1, 12, 0), face, 2, 1, 12, 0, 0, parts)
  assert.deepEqual(board.stamps[1].parts, parts)
  assert.equal('scale' in board.stamps[1], false)
  assert.deepEqual(core.attached(board, 0), [0, 1])                 // the face is on the block
  assert.deepEqual(core.attached(board, 1), [1])
  assert.equal(core.hitBlock(board, 2, 1), 0)
  assert.equal(core.hitBlock(board, 9, 9), -1)
  const moved = core.move(board, core.attached(board, 0), 3, -2)
  assert.deepEqual([moved.stamps[0].x, moved.stamps[0].y, moved.stamps[1].x, moved.stamps[1].y], [5, -1, 5, -1])
  assert.equal(core.undo(moved).stamps, board.stamps)               // one step brings both back
  assert.equal(core.clampScale(9), 2)
  assert.equal(core.clampScale(0.01), 0.4)
  const big = core.patch(board, 1, { scale: 1.4 }), live = core.patchLive(board, 1, { scale: 1.8 })
  assert.equal(big.stamps[1].scale, 1.4)
  assert.equal(live.history, board.history)                         // a pinch in flight adds no undo step
  assert.equal(core.merge(board, live).history.length, board.history.length + 1)
  assert.equal(core.removeAt(board, 1).stamps.length, 1)
  assert.equal(core.restore(core.serialise(big)).stamps[1].scale, 1.4)
  const bad = fields => core.restore(JSON.stringify({ v: 1, stamps: [{ ...board.stamps[1], ...fields }] })).stamps.length
  assert.equal(bad({}), 1)
  for (const fields of [{ scale: 2.5 }, { scale: 0.2 }, { scale: 'x' }, { parts: { eye: 'laser', mouth: 'cat' } }, { parts: { eye: 'star' } }, { parts: { eye: 'star', mouth: 'cat', hat: 1 } }, { parts: undefined }]) assert.equal(bad(fields), 0)
  assert.equal(bad({ vector: 'block', parts: parts }), 0)           // parts belong to custom faces only
  console.log('RED/GREEN faces — parts and size 0.4 to 2 kept, 2.5, 0.2, unknown eye, missing mouth refused; a moved block carries its face as one undo step')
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
