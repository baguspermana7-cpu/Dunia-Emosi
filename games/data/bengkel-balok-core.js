;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.BengkelCore = factory()
})(globalThis, function () {
  'use strict'

  const HISTORY_LIMIT = 100
  const STAMP_LIMIT = 5000
  const pointKey = (x, y) => x + ',' + y
  const create = () => ({ stamps: [], history: [] })
  const edit = (state, stamps) => ({
    stamps,
    history: state.history.concat([state.stamps]).slice(-HISTORY_LIMIT)
  })

  // pattern (PRD-62 section 11): 0 plain (not stored), 1 stripes, 2 dots, 3 rainbow, 4 shimmer
  function place(state, stamp, x, y, hue, brightness, pattern) {
    if (state.stamps.length >= STAMP_LIMIT) return state
    return edit(state, state.stamps.concat({
      key: stamp.key, vector: stamp.vector, x, y, hue, brightness,
      ...(integer(pattern, 1, 4) ? { pattern } : {}),
      cells: stamp.cells.map(([dx, dy]) => [dx, dy])
    }))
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
  function validStamp(stamp) {
    return stamp && typeof stamp.key === 'string' && /^[a-z0-9-]{1,64}$/.test(stamp.key) &&
      typeof stamp.vector === 'string' && /^[a-z0-9-]{1,64}$/.test(stamp.vector) &&
      integer(stamp.x, -1000000, 1000000) && integer(stamp.y, -1000000, 1000000) &&
      integer(stamp.hue, 0, 100) && integer(stamp.brightness, -50, 50) &&
      (stamp.pattern === undefined || integer(stamp.pattern, 1, 4)) &&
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
    count: state => occupied(state).size,
    serialise: state => JSON.stringify({ v: 1, stamps: state.stamps }), restore }
})
