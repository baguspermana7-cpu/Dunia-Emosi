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
  assert.equal(core.clampScale(12), 10)   // v66.13: top 1000 % (was 200 %)
  assert.equal(core.clampScale(9), 9)
  assert.equal(core.clampScale(0.01), 0.4)
  const big = core.patch(board, 1, { scale: 1.4 }), live = core.patchLive(board, 1, { scale: 1.8 })
  assert.equal(big.stamps[1].scale, 1.4)
  assert.equal(live.history, board.history)                         // a pinch in flight adds no undo step
  assert.equal(core.merge(board, live).history.length, board.history.length + 1)
  assert.equal(core.removeAt(board, 1).stamps.length, 1)
  assert.equal(core.restore(core.serialise(big)).stamps[1].scale, 1.4)
  const bad = fields => core.restore(JSON.stringify({ v: 1, stamps: [{ ...board.stamps[1], ...fields }] })).stamps.length
  assert.equal(bad({}), 1)
  for (const fields of [{ scale: 10.5 }, { scale: 0.2 }, { scale: 'x' }, { parts: { eye: 'laser', mouth: 'cat' } }, { parts: { eye: 'star' } }, { parts: { eye: 'star', mouth: 'cat', hat: 1 } }, { parts: undefined }]) assert.equal(bad(fields), 0)
  assert.equal(bad({ vector: 'block', parts: parts }), 0)           // parts belong to custom faces only
  // PRD-88 17.6: hue 101 is the neutral pot (white, grey, black); 102 and -1 are still refused; a cheek part is a part
  assert.equal(bad({ vector: 'block', parts: undefined, hue: 101, brightness: 47 }), 1)
  for (const hue of [102, -1, 100.5]) assert.equal(bad({ vector: 'block', parts: undefined, hue }), 0)
  assert.equal(bad({ parts: { ...parts, cheek: 'freckles' } }), 1)
  assert.equal(bad({ parts: { ...parts, cheek: 'beard' } }), 0)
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
// PRD-86 G1: settle drops floating blocks, keeps supported ones, is idempotent, never mutates, keeps count, carries faces
{
  const GROUND_Y = 8
  const unit = { key: 'unit', vector: 'block', cells: [[0, 0]] }
  const face = { key: 'face-custom', vector: 'face-custom', cells: [[0, 0]] }
  const parts = { eye: 'star', mouth: 'smile', brow: 'raised', topper: 'none' }

  // a floating block drops to the ground
  let s = core.place(core.create(), unit, 0, 2, 12, 0)
  let settled = core.settle(s, GROUND_Y)
  assert.equal(settled.stamps[0].y, GROUND_Y - 1, 'floating block did not drop to ground: y=' + settled.stamps[0].y)

  // a block drops onto the block under its column
  s = core.place(core.place(core.create(), unit, 0, GROUND_Y - 1, 12, 0), unit, 0, 3, 40, 0)
  settled = core.settle(s, GROUND_Y)
  assert.deepEqual([settled.stamps[0].y, settled.stamps[1].y], [GROUND_Y - 1, GROUND_Y - 2], 'block did not land on the one below')

  // a supported tower is unchanged (deep-equal)
  const tower = core.place(core.place(core.create(), unit, 0, GROUND_Y - 1, 12, 0), unit, 0, GROUND_Y - 2, 30, 0)
  settled = core.settle(tower, GROUND_Y)
  assert.deepEqual(settled.stamps, tower.stamps, 'supported tower changed')

  // idempotent: settle(settle(x)) deep-equals settle(x)
  assert.deepEqual(core.settle(settled, GROUND_Y).stamps, settled.stamps, 'settle not idempotent')

  // never mutates the input
  s = core.place(core.create(), unit, 0, 2, 12, 0)
  const beforeJson = JSON.stringify(s)
  core.settle(s, GROUND_Y)
  assert.equal(JSON.stringify(s), beforeJson, 'settle mutated its input')

  // keeps the block count
  s = core.place(core.place(core.create(), unit, 3, 2, 12, 0), unit, 7, 1, 40, 0)
  settled = core.settle(s, GROUND_Y)
  assert.equal(settled.stamps.length, s.stamps.length, 'settle changed stamp count')

  // faces move with their block
  s = core.place(core.place(core.create(), unit, 0, 2, 12, 0), face, 0, 2, 12, 0, 0, parts)
  settled = core.settle(s, GROUND_Y)
  assert.deepEqual([settled.stamps[0].y, settled.stamps[1].y], [GROUND_Y - 1, GROUND_Y - 1], 'face did not follow its block')

  // frozen input: a mutation would throw in strict mode; an L-shaped stamp rests by ANY cell, not only its lowest row
  const deepFreeze = o => { Object.values(o).forEach(v => { if (v && typeof v === 'object') deepFreeze(v) }); return Object.freeze(o) }
  const siku = { key: 'siku', vector: 'block', cells: [[0, 0], [1, 0], [0, 1]] }
  const bent = deepFreeze(core.place(core.create(), siku, 0, 0, 12, 0))
  assert.equal(core.settle(bent, GROUND_Y).stamps[0].y, GROUND_Y - 2, 'L stamp should rest by its lowest cell')
  // a floating stack of two drops together and keeps its shape; a block already on the ground row stays
  const stack = deepFreeze(core.place(core.place(core.place(core.create(), unit, 5, GROUND_Y - 1, 12, 0), unit, 0, 0, 12, 0), unit, 0, -1, 40, 0))
  const stacked = core.settle(stack, GROUND_Y)
  assert.deepEqual(stacked.stamps.map(stamp => stamp.y), [GROUND_Y - 1, GROUND_Y - 1, GROUND_Y - 2])
  // nothing floats: the very same state comes back, so a tap adds no undo step
  assert.equal(core.settle(stacked, GROUND_Y), stacked)
  assert.equal(core.settle(core.create(), GROUND_Y).stamps.length, 0)
  // one pass is one undo step
  assert.equal(stacked.history.length, stack.history.length + 1)
  assert.equal(core.undo(stacked).stamps, stack.stamps)
  // saved like any edit
  assert.deepEqual(core.restore(core.serialise(stacked)).stamps, stacked.stamps)
  console.log('RED/GREEN settle — drops to ground, lands on block below, supported tower unchanged, idempotent, no mutation, count kept, face follows')
}

rejectMutation(7, 'row < lowest ? row : lowest, groundY)', 'row < lowest ? row : lowest, Infinity)', model => {   // a block over empty space lands on the ground
  const unit = { key: 'unit', vector: 'block', cells: [[0, 0]] }
  assert.equal(model.settle(model.place(model.create(), unit, 4, -2, 12, 0)).stamps[0].y, model.GROUND_Y - 1)
})
rejectMutation(8, 'moving.has(home)', 'false', model => {   // faces must ride with the block
  const unit = { key: 'unit', vector: 'block', cells: [[0, 0]] }, face = { key: 'face-custom', vector: 'face-custom', cells: [[0, 0]] }
  const board = model.place(model.place(model.create(), unit, 0, 0, 12, 0), face, 0, 0, 12, 0, 0, { eye: 'round', mouth: 'smile' })
  const landed = model.settle(board)
  assert.equal(landed.stamps[1].y, landed.stamps[0].y)
})
// PRD-97 accessories: a free accessory round-trips; every bad field is refused (A8). The mutation drops the check.
rejectMutation(9, "(stamp.vector === 'acc' && validAcc(stamp))", 'true', model => {
  const unit = { key: 'unit', vector: 'block', cells: [[0, 0]] }
  const board = model.place(model.create(), unit, 0, 0, 12, 0)
  const acc = { key: 'acc', vector: 'acc', x: 0, y: 0, hue: 0, brightness: 0, cells: [[0, 0]], acc: 'star', ox: 1.37, oy: -2.4, s: 1.5, rot: 45, flip: true, z: 3, color: '#f4c430' }
  const good = { v: 1, stamps: board.stamps.concat(acc) }
  assert.deepEqual(model.restore(JSON.stringify(good)).stamps[1], acc)
  const bad = fields => model.restore(JSON.stringify({ v: 1, stamps: board.stamps.concat({ ...acc, ...fields }) })).stamps.length
  for (const fields of [{ ox: null }, { ox: 'x' }, { s: 0 }, { s: .009 }, { s: 10.5 }, { s: '1' }, { rot: 400 }, { rot: -1 }, { color: 'red' }, { z: 1.5 }, { acc: 'Bad Id' }, { cells: [[0, 0], [1, 0]] }, { vector: 'block' }])
    assert.equal(bad(fields), 0, 'accepted ' + JSON.stringify(fields))
  assert.equal(model.restore(JSON.stringify({ v: 1, stamps: [{ ...acc, acc: undefined }] })).stamps.length, 0)   // an acc stamp without its item
  assert.equal(model.occupied(model.restore(JSON.stringify(good))).size, 1)   // an accessory never occupies a cell
})
// PRD-101: a number or sign shape (sym-*) may carry a custom face inside its stamp; a bad face costs the face, not the work.
// The mutation lets any face through (the check is replaced by true).
rejectMutation(10, 'return !!stamp.face && typeof stamp.face', 'return true || typeof stamp.face', model => {
  const sym = { key: 'acc', vector: 'acc', x: 0, y: 0, hue: 0, brightness: 0, cells: [[0, 0]], acc: 'sym-3', ox: 0, oy: 0, s: 1, rot: 0, flip: false, z: 0, color: '#f4c430' }
  const parts = { eye: 'round', mouth: 'smile', brow: 'raised', topper: 'none', cheek: 'blush' }
  const withFace = { ...sym, face: { parts } }
  assert.deepEqual(model.restore(JSON.stringify({ v: 1, stamps: [withFace] })).stamps[0], withFace)   // kept byte for byte
  assert.equal(model.serialise(model.restore(JSON.stringify({ v: 1, stamps: [withFace] }))), JSON.stringify({ v: 1, stamps: [withFace] }))
  const loaded = face => model.restore(JSON.stringify({ v: 1, stamps: [sym, { ...sym, z: 1, face }] })).stamps
  for (const face of [{ parts: { ...parts, eye: 'no-such-eye' } }, { parts: null }, {}, null, 'x', [], { parts: { ...parts, pic: 'Z9' } }]) {
    const stamps = loaded(face)
    assert.equal(stamps.length, 2, 'a bad face emptied the work: ' + JSON.stringify(face))
    assert.equal('face' in stamps[1], false, 'kept a bad face ' + JSON.stringify(face))
  }
  const notSym = model.restore(JSON.stringify({ v: 1, stamps: [{ ...withFace, acc: 'star' }] })).stamps   // a plain shape takes no face
  assert.equal(notSym.length, 1)
  assert.equal('face' in notSym[0], false)
})
console.log('PASS Bengkel core — placement, colours, connected cells, whole-stamp erase, round-trip, corrupt data, 100 undo steps, settle')
