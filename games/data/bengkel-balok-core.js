;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.BengkelCore = factory()
})(globalThis, function () {
  'use strict'

  const HISTORY_LIMIT = 100
  const STAMP_LIMIT = 5000
  const pointKey = (x, y) => x + ',' + y
  // PRD-82: the parts a face is made of. 'none' is allowed for brows, toppers and cheeks only.
  // PRD-88 17.2 (owner 2026-12-14, "karakter yang bervariasi"): more parts and a cheek part; a face without one is 'blush'.
  const FACE_PARTS = {
    eye: ['round', 'oval', 'sleepy', 'wink', 'star', 'glasses', 'heart', 'sparkle', 'dot', 'bold', 'shades', 'bigsmall', 'spiral', 'goggles', 'eyepatch', 'mask', 'three', 'cross'],
    mouth: ['smile', 'grin', 'o', 'tongue', 'cat', 'flat', 'bunny', 'laugh', 'frown', 'mustache', 'whistle', 'fangs', 'zigzag', 'grill', 'beard', 'smirk', 'gap'],
    brow: ['none', 'straight', 'raised', 'tilted', 'furrowed', 'thick', 'wavy'],
    topper: ['none', 'hat', 'cap', 'crown', 'flower', 'propeller', 'headband', 'spiky', 'beanie', 'hardhat', 'antenna', 'tophat', 'bowler', 'beret', 'ranger', 'catears', 'bearears', 'bunnyears', 'horns', 'halo', 'chef', 'cowboy', 'pirate', 'wizard', 'viking', 'party', 'sprout', 'headphones', 'grad'],
    cheek: ['blush', 'none', 'freckles', 'nose', 'plaster', 'clown', 'whiskers', 'sweat', 'tears', 'stars']
  }
  const SCALE_MIN = 0.4, SCALE_MAX = 10   // v66.13 owner: "ZOOM WAJAH BUAT BISA 1000%" (was 2)
  const GROUND_Y = 3   // PRD-86: the top edge of the ground row; blocks rest on row GROUND_Y - 1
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

  // PRD-86: settle, one deterministic gravity pass. The ground is the row GROUND_Y: a block cell on row GROUND_Y - 1
  // (or lower) rests on it. A block is supported when one of its cells rests on the ground or sits directly on a
  // supported block. Everything else floats; it drops straight down, rigidly, by the gap to the nearest support,
  // and the pass repeats until nothing floats. Faces and trims ride with the block under their first cell.
  // Returns a new state, never mutates the input, and returns the very same state when nothing floats.
  function settle(state, groundY = GROUND_Y) {
    let stamps = state.stamps
    for (;;) {
      const owner = new Map()
      stamps.forEach((stamp, i) => {
        if (stamp.vector === 'block') for (const [dx, dy] of stamp.cells) owner.set(pointKey(stamp.x + dx, stamp.y + dy), i)
      })
      const cellsOf = i => stamps[i].cells.map(([dx, dy]) => [stamps[i].x + dx, stamps[i].y + dy])
      const supported = new Set()
      const queue = []
      for (const i of new Set(owner.values())) {
        if (cellsOf(i).some(([, y]) => y + 1 >= groundY)) { supported.add(i); queue.push(i) }
      }
      for (let head = 0; head < queue.length; head++) {   // whatever sits on a supported block is supported
        for (const [x, y] of cellsOf(queue[head])) {
          const above = owner.get(pointKey(x, y - 1))
          if (above !== undefined && !supported.has(above)) { supported.add(above); queue.push(above) }
        }
      }
      const floating = [...new Set(owner.values())].filter(i => !supported.has(i))
      if (!floating.length) break
      const top = new Map()   // column -> rows held by a supported block
      for (const i of supported) for (const [x, y] of cellsOf(i)) top.set(x, (top.get(x) || []).concat(y))
      let drop = Infinity
      for (const i of floating) {
        for (const [x, y] of cellsOf(i)) {
          const floor = (top.get(x) || []).reduce((lowest, row) => row > y && row < lowest ? row : lowest, groundY)
          drop = Math.min(drop, floor - y - 1)
        }
      }
      if (!(drop >= 1)) break
      const moving = new Set(floating)
      stamps.forEach((stamp, i) => {   // a decoration travels with the block under its first cell
        if (stamp.vector === 'block') return
        const home = owner.get(pointKey(stamp.x + stamp.cells[0][0], stamp.y + stamp.cells[0][1]))
        if (home !== undefined && moving.has(home)) moving.add(i)
      })
      stamps = stamps.map((stamp, i) => moving.has(i) ? { ...stamp, y: stamp.y + drop } : stamp)
    }
    return stamps === state.stamps ? state : edit(state, stamps)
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
  // PRD-97 accessory: a free position (cells from its anchor cell's centre, unbounded but finite), a scale of the item's own size, a
  // rotation, a layer and its own colour. The item id is kept even when this page's library does not know it.
  const finite = (n, limit) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= limit
  function validAcc(stamp) {
    return typeof stamp.acc === 'string' && /^[a-z0-9-]{1,40}$/.test(stamp.acc) &&
      finite(stamp.ox, 200) && finite(stamp.oy, 200) &&
      typeof stamp.s === 'number' && stamp.s >= .01 && stamp.s <= 10 &&   // owner 2026-12-20: 1 % to 1000 %, aspect kept by the item
      typeof stamp.rot === 'number' && stamp.rot >= 0 && stamp.rot < 360 &&
      integer(stamp.z, -100000, 100000) && typeof stamp.color === 'string' && /^#[0-9a-f]{6}$/i.test(stamp.color) &&
      validSymFace(stamp) &&
      stamp.cells.length === 1
  }
  // PRD-101: a number or sign shape (id sym-*) may carry a custom face, kept inside its own stamp so it moves, turns,
  // flips, scales, copies, layers and undoes with the shape. Only the face parts the core already validates.
  function validSymFace(stamp) {
    if (stamp.face === undefined) return true
    return !!stamp.face && typeof stamp.face === 'object' && !Array.isArray(stamp.face) && /^sym-[a-z0-9-]{1,35}$/.test(stamp.acc) && validParts(stamp.face.parts)
  }
  // a picture face from the owner's sheets (games/data/bengkel-faces.js): version B or C, number 1-100, a or b in a G cell
  const validPic = pic => typeof pic === 'string' && /^[BC](?:100|[1-9][0-9]?)[ab]?$/.test(pic)
  function validParts(parts) {
    return !!parts && typeof parts === 'object' && !Array.isArray(parts) &&
      FACE_PARTS.eye.includes(parts.eye) && FACE_PARTS.mouth.includes(parts.mouth) &&
      FACE_PARTS.brow.includes(parts.brow ?? 'none') && FACE_PARTS.topper.includes(parts.topper ?? 'none') && FACE_PARTS.cheek.includes(parts.cheek ?? 'blush') &&
      (parts.pic === undefined || validPic(parts.pic)) &&
      Object.keys(parts).every(key => key in FACE_PARTS || key === 'pic')
  }
  function validStamp(stamp) {
    return stamp && typeof stamp.key === 'string' && /^[a-z0-9-]{1,64}$/.test(stamp.key) &&
      typeof stamp.vector === 'string' && /^[a-z0-9-]{1,64}$/.test(stamp.vector) &&
      integer(stamp.x, -1000000, 1000000) && integer(stamp.y, -1000000, 1000000) &&
      integer(stamp.hue, 0, 101) && integer(stamp.brightness, -50, 50)   /* hue 101 = neutral (white, grey, black), PRD-88 17.6 */ &&
      (stamp.pattern === undefined || integer(stamp.pattern, 1, 4)) &&
      (stamp.flip === undefined || typeof stamp.flip === 'boolean') &&   // PRD-85 mirrored face
      (stamp.fx === undefined || finite(stamp.fx, 1.5)) && (stamp.fy === undefined || finite(stamp.fy, 1.5)) &&   // v66.20 free face position
      (stamp.scale === undefined || (typeof stamp.scale === 'number' && stamp.scale >= SCALE_MIN && stamp.scale <= SCALE_MAX)) &&
      (stamp.parts === undefined ? stamp.vector !== 'face-custom' : (stamp.vector === 'face-custom' && validParts(stamp.parts))) &&
      (stamp.n === undefined ? stamp.vector !== 'num' : (stamp.vector === 'num' && integer(stamp.n, 0, 100))) &&   // v66.14 number tag
      (stamp.acc === undefined ? stamp.vector !== 'acc' : (stamp.vector === 'acc' && validAcc(stamp))) &&   // v66.17 accessory (PRD-97)
      Array.isArray(stamp.cells) && stamp.cells.length > 0 && stamp.cells.length <= 100 &&
      stamp.cells.every(cell => Array.isArray(cell) && cell.length === 2 &&
        cell.every(n => integer(n, -100, 100)))
  }

  const omitFace = ({ face, ...rest }) => rest

  function restore(raw) {
    try {
      const data = JSON.parse(raw)
      // PRD-101: a face that does not pass costs the shape its face, never the whole work
      if (data?.v === 1 && Array.isArray(data.stamps)) data.stamps = data.stamps.map(stamp => stamp?.vector === 'acc' && stamp.face !== undefined && !validSymFace(stamp) ? omitFace(stamp) : stamp)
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
    FACE_PARTS, SCALE_MIN, SCALE_MAX, GROUND_Y, settle, clampScale, validParts, validPic, validStamp, hitBlock, attached, move, patch, patchLive, removeAt,
    count: state => occupied(state).size,
    serialise: state => JSON.stringify({ v: 1, stamps: state.stamps }), restore }
})
