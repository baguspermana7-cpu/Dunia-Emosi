;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.BengkelCore = factory()
})(globalThis, function () {
  'use strict'

  const HISTORY_LIMIT = 100
  const STAMP_LIMIT = 5000
  const pointKey = (x, y) => x + ',' + y
  // PRD-82: the parts a face is made of. 'none' is allowed for brows and toppers only.
  const FACE_PARTS = {
    eye: ['round', 'oval', 'sleepy', 'wink', 'star', 'glasses'],
    mouth: ['smile', 'grin', 'o', 'tongue', 'cat', 'flat'],
    brow: ['none', 'straight', 'raised', 'tilted', 'furrowed'],
    topper: ['none', 'hat', 'cap', 'crown', 'flower', 'propeller', 'headband']
  }
  const SCALE_MIN = 0.4, SCALE_MAX = 2
  const clampScale = n => Math.round(Math.min(SCALE_MAX, Math.max(SCALE_MIN, n)) * 100) / 100
  const create = () => ({ stamps: [], history: [] })
  const edit = (state, stamps) => ({
    stamps,
    history: state.history.concat([state.stamps]).slice(-HISTORY_LIMIT)
  })

  // pattern (PRD-62 section 11): 0 plain (not stored), 1 stripes, 2 dots, 3 rainbow, 4 shimmer
  // parts/scale (PRD-82): combinable face parts and face scale factor
  function place(state, stamp, x, y, hue, brightness, pattern, parts, scale) {
    if (state.stamps.length >= STAMP_LIMIT) return state
    const entry = {
      key: stamp.key, vector: stamp.vector, x, y, hue, brightness,
      ...(integer(pattern, 1, 4) ? { pattern } : {}),
      cells: stamp.cells.map(([dx, dy]) => [dx, dy])
    }
    if (validParts(parts)) entry.parts = { ...parts }
    if (typeof scale === 'number' && scale !== 1 && scale >= SCALE_MIN && scale <= SCALE_MAX) entry.scale = scale
    return edit(state, state.stamps.concat(entry))
  }

  function hit(state, x, y) {
    return state.stamps.findLastIndex(stamp =>
      stamp.cells.some(([dx, dy]) => stamp.x + dx === x && stamp.y + dy === y))
  }

  function erase(state, x, y) {
    const index = hit(state, x, y)
    return index < 0 ? state : edit(state, state.stamps.filter((_, i) => i !== index))
  }

  // one finger stroke (many placements or erasures) becomes one undo step
  const merge = (before, after) => before.stamps === after.stamps ? before : edit(before, after.stamps)

  // PRD-82. A decoration (face, trim, sign) belongs to the block under its first cell: it moves with that block.
  function hitBlock(state, x, y) {
    return state.stamps.findLastIndex(stamp => stamp.vector === 'block' &&
      stamp.cells.some(([dx, dy]) => stamp.x + dx === x && stamp.y + dy === y))
  }

  function attached(state, index) {
    const block = state.stamps[index]
    if (!block || block.vector !== 'block') return [index]
    const own = new Set(block.cells.map(([dx, dy]) => pointKey(block.x + dx, block.y + dy)))
    const list = [index]
    state.stamps.forEach((stamp, i) => {
      if (i !== index && stamp.vector !== 'block' && own.has(pointKey(stamp.x + stamp.cells[0][0], stamp.y + stamp.cells[0][1]))) list.push(i)
    })
    return list
  }

  // move some stamps by whole cells: one undo step
  function move(state, indices, dx, dy) {
    if (!indices.length || (!dx && !dy)) return state
    const set = new Set(indices)
    return edit(state, state.stamps.map((stamp, i) => set.has(i) ? { ...stamp, x: stamp.x + dx, y: stamp.y + dy } : stamp))
  }

  // change one stamp's fields (a face's size): one undo step. patchLive does the same without a history step,
  // for a pinch in flight; merge(base, live) then makes the whole pinch one step.
  const patched = (state, index, fields) => state.stamps.map((stamp, i) => i === index ? { ...stamp, ...fields } : stamp)
  const patch = (state, index, fields) => state.stamps[index] ? edit(state, patched(state, index, fields)) : state
  const patchLive = (state, index, fields) => state.stamps[index] ? { stamps: patched(state, index, fields), history: state.history } : state
  const removeAt = (state, index) => state.stamps[index] ? edit(state, state.stamps.filter((_, i) => i !== index)) : state

  const clear = state => state.stamps.length ? edit(state, []) : state
  const undo = state => state.history.length ? {
    stamps: state.history.at(-1), history: state.history.slice(0, -1)
  } : state

  function occupied(state) {
    const cells = new Map()
    for (const stamp of state.stamps) {
      if (stamp.vector !== 'block') continue
      for (const [dx, dy] of stamp.cells) {
        const x = stamp.x + dx
        const y = stamp.y + dy
        cells.set(pointKey(x, y), { x, y, stamp })
      }
    }
    return cells
  }

  function groups(state) {
    const pending = occupied(state)
    const result = []
    for (const [key, cell] of pending) {
      pending.delete(key)
      const group = [cell]
      for (const { x, y } of group) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const next = pointKey(x + dx, y + dy)
          if (pending.has(next)) group.push(pending.get(next))
          pending.delete(next)
        }
      }
      result.push(group)
    }
    return result
  }

  const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
  function validParts(parts) {
    return !!parts && typeof parts === 'object' && !Array.isArray(parts) &&
      FACE_PARTS.eye.includes(parts.eye) && FACE_PARTS.mouth.includes(parts.mouth) &&
      FACE_PARTS.brow.includes(parts.brow ?? 'none') && FACE_PARTS.topper.includes(parts.topper ?? 'none') &&
      Object.keys(parts).every(key => key in FACE_PARTS)
  }
  function validStamp(stamp) {
    return stamp && typeof stamp.key === 'string' && /^[a-z0-9-]{1,64}$/.test(stamp.key) &&
      typeof stamp.vector === 'string' && /^[a-z0-9-]{1,64}$/.test(stamp.vector) &&
      integer(stamp.x, -1000000, 1000000) && integer(stamp.y, -1000000, 1000000) &&
      integer(stamp.hue, 0, 100) && integer(stamp.brightness, -50, 50) &&
      (stamp.pattern === undefined || integer(stamp.pattern, 1, 4)) &&
      (stamp.flip === undefined || typeof stamp.flip === 'boolean') &&   // PRD-85 mirrored face
      (stamp.scale === undefined || (typeof stamp.scale === 'number' && stamp.scale >= SCALE_MIN && stamp.scale <= SCALE_MAX)) &&
      (stamp.parts === undefined ? stamp.vector !== 'face-custom' : (stamp.vector === 'face-custom' && validParts(stamp.parts))) &&
      Array.isArray(stamp.cells) && stamp.cells.length > 0 && stamp.cells.length <= 100 &&
      stamp.cells.every(cell => Array.isArray(cell) && cell.length === 2 &&
        cell.every(n => integer(n, -100, 100)))
  }

  function restore(raw) {
    try {
      const data = JSON.parse(raw)
      if (data?.v === 1 && Array.isArray(data.stamps) &&
          data.stamps.length <= STAMP_LIMIT && data.stamps.every(validStamp)) {
        return { stamps: data.stamps, history: [] }
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
    return create()
  }

  return { create, place, hit, erase, clear, undo, merge, occupied, groups,
    FACE_PARTS, SCALE_MIN, SCALE_MAX, clampScale, validParts, hitBlock, attached, move, patch, patchLive, removeAt,
    count: state => occupied(state).size,
    serialise: state => JSON.stringify({ v: 1, stamps: state.stamps }), restore }
})
