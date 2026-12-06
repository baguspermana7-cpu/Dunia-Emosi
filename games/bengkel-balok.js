;(function () {
  'use strict'

  const $ = id => document.getElementById(id)
  const core = globalThis.BengkelCore
  const canvas = $('world')
  const ctx = canvas.getContext('2d')
  const catalogue = $('catalog-dialog')
  const saveDialog = $('save-dialog')
  const SAVE_KEY = 'bengkel-balok-v1'
  const SLOT_COUNT = 3
  const ZOOM_MIN = 12, ZOOM_MAX = 72
  const POP_MS = 160, FADE_MS = 140, GLIDE_MS = 180, BLINK_EVERY = 4200, BLINK_MS = 140
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const born = new WeakMap()   // stamp -> time it was placed (for the pop)
  const drawAssets = new Map()
  const camera = { x: 0, y: 0, zoom: 20 }
  const pointers = new Map()
  const toolNames = { erase: 'Penghapus', dropper: 'Penetes', pan: 'Penggeser bidang' }
  let state = core.create(), entries = [], active = 0, rotation = 0
  let tool = 'stamp', hue = 12, brightness = 0, grid = true, night = false
  let pointer = null, hovering = false, gesture = null, clearTimer, noticeTimer, audio
  let slot = 0, slots = Array(SLOT_COUNT).fill(null), groups = []
  let width = 0, height = 0, fitted = false
  let gone = [], glide = null, animUntil = 0, raf = 0, blinkKey = ''
  // PRD-62 section 11: pattern for the next block; living characters (a block group that carries a face)
  const PATTERNS = ['polos', 'garis', 'bintik', 'pelangi', 'kilau']
  let pattern = 0, living = [], alive = new Set(), hops = new WeakMap(), gaze = null, liveRaf = 0

  const icons = {
    home: 'M3 11l9-7 9 7M6 10v10h12V10m-8 10v-6h4v6',
    sound: 'M4 9h4l5-4v14l-5-4H4zM16 8q5 4 0 8m3-10q7 6 0 12',
    silent: 'M4 9h4l5-4v14l-5-4H4zM16 9l5 6m0-6-5 6',
    stamp: 'M5 14h14v6H5zm3 0 2-4V5h4v5l2 4',
    erase: 'M4 14l9-10 7 7-8 9H9zM8 10l8 7m-4 3h9',
    dropper: 'M5 19l1-5 8-8m-2-2 8 8m-4-6 2-2 3 3-2 2M5 19l5-1 8-8',
    pan: 'M7 13V7q2-3 4 0v5-7q2-3 4 0v7-5q2-3 4 0v9l-4 5H9l-5-7q0-4 3-1z',
    rotate: 'M18 8a7 7 0 1 0 1 7M18 3v5h-5',
    undo: 'M9 5l-5 5 5 5m-5-5h10q6 0 6 7',
    search: 'M20 20l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    prev: 'M6 5v14m12-13-7 6 7 6z',
    next: 'M18 5v14M6 6l7 6-7 6z',
    left: 'M19 12H5m6-6-6 6 6 6',
    right: 'M5 12h14m-6-6 6 6-6 6',
    up: 'M12 19V5m-6 6 6-6 6 6',
    down: 'M12 5v14m-6-6 6 6 6-6',
    centre: 'M12 2v5m0 10v5M2 12h5m10 0h5m-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0z',
    grid: 'M8 3v18m8-18v18M3 8h18M3 16h18',
    night: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z',
    save: 'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6',
    close: 'M6 6l12 12M18 6 6 18'
  }

  function icon(element, key) {
    element.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="' + icons[key] + '"/></svg>'
  }

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
  const color = (h, b) => 'hsl(' + Math.round(h * 3.59) + ' 92% ' + clamp(54 + b * .7, 18, 92) + '%)'   // PRD-62 section 12: saturated, toy-bright
  const cellAt = (p, view = camera) => ({
    x: Math.floor((p.x - view.x) / view.zoom),
    y: Math.floor((p.y - view.y) / view.zoom)
  })
  const cursor = () => cellAt(pointer || { x: width / 2, y: height / 2 })
  const chosen = () => entries[active]

  function shape(entry) {
    let cells = entry.cells
    for (let i = 0; i < rotation; i++) {
      const bottom = Math.max(...cells.map(cell => cell[1]))
      cells = cells.map(([x, y]) => [bottom - y, x])
    }
    return { ...entry, cells }
  }

  // PRD-62 section 10: twelve original faces drawn in a 1x1 box. Each row: eyes, where they look, brows, mouth, cheeks.
  const FACES = [
    { eye: 'round', mouth: 'grin', cheeks: true },                                  // riang
    { eye: 'lid', mouth: 'smile' },                                                 // teduh
    { eye: 'round', look: [.25, -.3], brow: [-.5, .1], mouth: 'o-small' },          // penasaran
    { eye: 'wide', brow: [-.25, -.25], mouth: 'o' },                                // kaget
    { eye: 'round', look: [.35, 0], glasses: true, mouth: 'flat' },                 // jeli
    { eye: 'round', look: [-.1, .4], mouth: 'wavy', cheeks: true, blush: .75 },     // malu
    { eye: 'lid', low: true, mouth: 'yawn' },                                       // kantuk
    { eye: 'arc', brow: [.1, .1], mouth: 'smirk' },                                 // bangga
    { eye: 'squeeze', mouth: 'laugh', cheeks: true },                               // geli
    { eye: 'wink', mouth: 'smile', tilt: .12 },                                     // santai
    { eye: 'uneven', brow: [-.35, .35], mouth: 'wavy' },                            // bingung
    { eye: 'round', brow: [.4, .4], mouth: 'firm' }                                 // sigap
  ]
  const INK = '#2b1d14', WHITE = '#fffaf0'

  function drawFace(g, variant, shut) {
    const f = FACES[variant % FACES.length], look = drawFace.look || f.look || [0, 0]
    g.lineCap = g.lineJoin = 'round'
    if (f.cheeks) {
      g.fillStyle = 'rgba(255, 92, 120, ' + (f.blush || .55) + ')'
      for (const x of [.13, .87]) { g.beginPath(); g.ellipse(x, .64, .1, .065, 0, 0, Math.PI * 2); g.fill() }
    }
    for (const side of [-1, 1]) {
      const x = .5 + side * .2, y = .38, r = f.eye === 'wide' ? .175 : f.eye === 'uneven' ? (side < 0 ? .165 : .115) : .155
      const closed = shut || f.eye === 'arc' || f.eye === 'squeeze' || (f.eye === 'wink' && side > 0)
      g.strokeStyle = INK
      g.lineWidth = .05
      if (closed) {
        g.beginPath()
        if (f.eye === 'squeeze' && !shut) { g.moveTo(x - side * .12, y - .1); g.lineTo(x + side * .1, y); g.lineTo(x - side * .12, y + .1) }
        else if (f.eye === 'arc' && !shut) g.arc(x, y + .07, .13, Math.PI * 1.1, Math.PI * 1.9)
        else g.arc(x, y - .07, .13, Math.PI * .15, Math.PI * .85)
        g.stroke()
      } else {
        g.fillStyle = WHITE
        g.beginPath(); g.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); g.fill(); g.stroke()
        const pr = f.eye === 'wide' ? r * .42 : r * .6, px = x + look[0] * (r - pr), py = y + look[1] * (r - pr) + (f.eye === 'lid' ? r * .25 : 0)
        g.fillStyle = INK
        g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill()
        g.fillStyle = WHITE
        g.beginPath(); g.arc(px - pr * .36, py - pr * .38, pr * .36, 0, Math.PI * 2); g.fill()
        g.beginPath(); g.arc(px + pr * .38, py + pr * .34, pr * .16, 0, Math.PI * 2); g.fill()   // second, small sparkle
        if (f.eye === 'lid') {   // a heavy upper lid
          const drop = f.low ? r * .38 : 0
          g.save()
          g.beginPath(); g.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); g.clip()
          g.fillStyle = '#e3cfa8'
          g.fillRect(x - r, y - r * 1.2, r * 2, r * 1.2 + drop)
          g.restore()
          g.strokeStyle = INK; g.lineWidth = .04
          g.beginPath(); g.moveTo(x - r, y + drop); g.lineTo(x + r, y + drop); g.stroke()
          g.beginPath(); g.ellipse(x, y, r, r * 1.12, 0, 0, Math.PI * 2); g.stroke()
        }
      }
      if (f.glasses) {
        g.strokeStyle = INK; g.lineWidth = .04
        g.beginPath(); g.arc(x, y, .19, 0, Math.PI * 2); g.stroke()
        if (side < 0) { g.beginPath(); g.moveTo(.5 - .04, y); g.lineTo(.5 + .04, y); g.stroke() }
      }
      if (f.brow) {
        const lean = f.brow[side < 0 ? 0 : 1] * side * .09, by = Math.max(.07, y - r * 1.12 - .06)
        g.strokeStyle = INK; g.lineWidth = .05
        g.beginPath(); g.moveTo(x - .09, by + lean); g.lineTo(x + .09, by - lean); g.stroke()
      }
    }
    g.strokeStyle = INK
    g.lineWidth = .05
    const my = .74, m = f.mouth
    g.beginPath()
    if (m === 'grin' || m === 'laugh') {
      const deep = m === 'laugh' ? .3 : .25
      g.moveTo(.25, my - .06); g.quadraticCurveTo(.5, my + deep, .75, my - .06); g.closePath()
      g.fillStyle = '#7a1730'; g.fill()
      g.save(); g.clip()
      g.fillStyle = WHITE; g.fillRect(.25, my - .07, .5, .055)                                     // teeth
      g.fillStyle = '#ff7d94'; g.beginPath(); g.ellipse(.5, my + deep * .5, .12, .07, 0, 0, Math.PI * 2); g.fill()   // tongue
      g.restore()
      g.beginPath(); g.moveTo(.25, my - .06); g.quadraticCurveTo(.5, my + deep, .75, my - .06); g.closePath(); g.stroke()
      return
    }
    if (m === 'o' || m === 'o-small' || m === 'yawn') {
      const rx = m === 'o' ? .085 : m === 'yawn' ? .075 : .05, ry = m === 'o' ? .11 : m === 'yawn' ? .1 : .055
      g.ellipse(.5, my + .03, rx, ry, 0, 0, Math.PI * 2)
      g.fillStyle = '#7a1730'; g.fill(); g.stroke()
      return
    }
    if (m === 'smile') { g.moveTo(.3 + (f.tilt || 0), my - .04); g.quadraticCurveTo(.5 + (f.tilt || 0), my + .15, .7 + (f.tilt || 0), my - .04 - (f.tilt || 0)) }
    else if (m === 'flat') { g.moveTo(.38, my + .03); g.quadraticCurveTo(.5, my + .06, .62, my + .03) }
    else if (m === 'firm') { g.moveTo(.37, my + .02); g.quadraticCurveTo(.5, my + .09, .63, my + .02) }
    else if (m === 'smirk') { g.moveTo(.34, my + .04); g.quadraticCurveTo(.52, my + .12, .68, my - .05) }
    else { g.moveTo(.33, my + .04); g.bezierCurveTo(.41, my - .05, .45, my + .11, .5, my + .03); g.bezierCurveTo(.55, my - .05, .6, my + .11, .67, my + .02) }
    g.stroke()
  }

  const reduced = () => calm.matches
  const faceNo = stamp => stamp.vector.startsWith('face-') ? Number(stamp.vector.slice(5)) : -1
  // each face blinks on its own beat (offset from where it stands), never while motion is reduced
  const shutNow = (stamp, now = performance.now()) => !reduced() && Number.isInteger(stamp.x) &&
    (now + ((stamp.x * 7 + stamp.y * 13) % 17 + 17) % 17 * 240) % BLINK_EVERY < BLINK_MS

  function drawTrim(g, variant) {
    const sides = 3 + variant % 7
    g.fillStyle = ['#bd582a', '#447a67', '#71526e', '#cf9b43', '#3e596d'][variant % 5]
    g.strokeStyle = '#382422'
    g.lineWidth = .035
    g.beginPath()
    for (let i = 0; i < sides * 2; i++) {
      const angle = i * Math.PI / sides + variant * .17
      const radius = i % 2 ? .17 + (variant % 4) * .05 : .38
      g.lineTo(.5 + radius * Math.cos(angle), .5 + radius * Math.sin(angle))
    }
    g.closePath()
    g.fill()
    g.stroke()
    g.fillStyle = '#fff2d4'
    g.beginPath()
    g.arc(.5, .5, .065 + variant % 3 * .022, 0, Math.PI * 2)
    g.fill()
  }

  function drawMark(g, vector, shut) {
    const glyphs = { plus: '+', minus: '−', times: '×', divide: '÷', equals: '=' }
    if (vector.startsWith('face-')) drawFace(g, Number(vector.slice(5)), shut)
    else if (vector.startsWith('trim-')) drawTrim(g, Number(vector.slice(5)))
    else {
      g.fillStyle = '#573328'
      g.font = 'bold .84px system-ui'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(glyphs[vector] || '•', .5, .53)
    }
  }

  function drawDecoration(g, stamp, x, y, size) {
    const asset = drawAssets.get(stamp.key)
    g.save()
    g.translate(x, y)
    g.scale(size, size)
    if (asset?.naturalWidth) {
      const w = Math.max(...stamp.cells.map(cell => cell[0])) + 1
      const h = Math.max(...stamp.cells.map(cell => cell[1])) + 1
      g.drawImage(asset, 0, 0, w, h)
    } else {
      if (faceNo(stamp) >= 0) {   // a face fills the largest square of its stamp, centred
        const w = Math.max(...stamp.cells.map(cell => cell[0])) + 1, h = Math.max(...stamp.cells.map(cell => cell[1])) + 1, side = Math.min(w, h)
        g.translate((w - side) / 2, (h - side) / 2)
        g.scale(side, side)
      }
      drawMark(g, stamp.vector, shutNow(stamp))
    }
    g.restore()
  }

  // a pressed tile: a side wall under the lowest cells, a face, a light along the top, a soft shade at the foot
  function drawBlocks(g, cells, view) {
    const z = view.zoom, wall = Math.max(2, z * .16)
    for (const { x, y, stamp } of cells.values()) {
      if (cells.has(x + ',' + (y + 1))) continue
      g.fillStyle = color(stamp.hue, stamp.brightness - 26)
      g.fillRect(view.x + x * z, view.y + y * z + wall, z + .25, z)
    }
    for (const { x, y, stamp } of cells.values()) {
      const px = view.x + x * z, py = view.y + y * z
      g.fillStyle = stamp.pattern === 3 ? color((stamp.hue + (x + y) * 9 + 1000) % 100, stamp.brightness) : color(stamp.hue, stamp.brightness)
      g.fillRect(px, py, z + .25, z + .25)
      if (stamp.pattern === 1 || stamp.pattern === 4) {   // stripes; shimmer = one bright band that travels
        g.save(); g.beginPath(); g.rect(px, py, z, z); g.clip()
        g.strokeStyle = stamp.pattern === 1 ? color(stamp.hue, stamp.brightness + 22) : '#ffffffaa'
        g.lineWidth = z * (stamp.pattern === 1 ? .13 : .2)
        const shift = stamp.pattern === 4 ? ((reduced() ? .35 : (performance.now() / 1400 + (x + y) * .12) % 1) * 2.4 - .7) * z : 0
        for (let k = stamp.pattern === 1 ? -1 : 0; k < (stamp.pattern === 1 ? 3 : 1); k++) {
          const o = stamp.pattern === 1 ? k * z * .42 : shift
          g.beginPath(); g.moveTo(px + o - z * .1, py + z * 1.1); g.lineTo(px + o + z * .7, py - z * .1); g.stroke()
        }
        g.restore()
      } else if (stamp.pattern === 2) {
        g.fillStyle = color(stamp.hue, stamp.brightness + 24)
        for (const [dx, dy] of [[.27, .3], [.73, .3], [.5, .56], [.27, .8], [.73, .8]]) { g.beginPath(); g.arc(px + dx * z, py + dy * z, z * .075, 0, Math.PI * 2); g.fill() }
      }
      g.fillStyle = '#ffffff70'
      g.beginPath(); g.roundRect(px + z * .13, py + z * .1, z * .74, Math.max(1.5, z * .12), z * .06); g.fill()
      g.fillStyle = '#00000018'
      g.fillRect(px, py + z * .84, z, z * .16)
    }
    for (const { x, y } of cells.values()) {
      const px = view.x + x * z, py = view.y + y * z
      for (const [dx, dy, sx, sy, ex, ey] of [
        [0, -1, 0, 0, 1, 0], [-1, 0, 0, 0, 0, 1],
        [0, 1, 0, 1, 1, 1], [1, 0, 1, 0, 1, 1]
      ]) {
        const adjacent = cells.has((x + dx) + ',' + (y + dy))
        if (adjacent && (dx < 0 || dy < 0)) continue
        g.strokeStyle = adjacent ? '#2b1d1455' : '#2b1d14'
        g.lineWidth = adjacent ? .8 : Math.max(1.6, z * .07)
        g.beginPath()
        g.moveTo(px + sx * z, py + sy * z)
        g.lineTo(px + ex * z, py + ey * z)
        g.stroke()
      }
    }
  }

  function drawStamps(g, stamps, view) {
    drawBlocks(g, core.occupied({ stamps }), view)
    for (const stamp of stamps) {
      if (stamp.vector === 'block') continue
      drawDecoration(g, stamp, view.x + stamp.x * view.zoom, view.y + stamp.y * view.zoom, view.zoom)
    }
  }

  function drawGrid() {
    const z = camera.zoom
    ctx.strokeStyle = night ? '#443631' : '#e7d8b8'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = camera.x % z; x < width; x += z) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
    }
    for (let y = camera.y % z; y < height; y += z) {
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
    }
    ctx.stroke()
  }

  function preview() {
    const entry = chosen()
    return hovering && tool === 'stamp' && entry && !gesture
      ? { ...shape(entry), ...cursor(), hue, brightness, ...(pattern ? { pattern } : {}) } : null
  }

  const ease = k => 1 - Math.pow(1 - k, 3)
  // a living character: breathes, hops when it grows, waves two arms, stands on two feet
  function drawBody(body, now, popping) {
    const z = camera.zoom, calmly = reduced(), beat = calmly ? 0 : Math.sin(now / 520 + body.x0), hop = now - (hops.get(body.faces[0]) ?? -1e9)
    const lift = (calmly ? 0 : beat * z * .03) - (hop < 420 ? Math.abs(Math.sin(hop / 420 * Math.PI * 2)) * z * .28 * (1 - hop / 420) : 0)
    const cx = camera.x + (body.x0 + body.x1) / 2 * z, foot = camera.y + body.y1 * z, left = camera.x + body.x0 * z, right = camera.x + body.x1 * z
    const face = body.faces[0], armY = camera.y + Math.min(face.y + 1.1, body.y1 - .35) * z, swing = calmly ? .2 : Math.sin(now / 380 + body.x0) * .35
    const skin = color(body.hue, body.brightness + 4)
    ctx.save()
    ctx.translate(0, lift)
    ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, z * .09)
    for (const side of [-1, 1]) {   // legs first, so the body covers their tops
      const lx = cx + side * Math.min(z * .28, (right - left) * .28)
      ctx.beginPath(); ctx.moveTo(lx, foot - z * .1); ctx.lineTo(lx, foot + z * .22 - lift); ctx.stroke()
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(lx + side * z * .07, foot + z * .25 - lift, z * .15, z * .08, 0, 0, Math.PI * 2); ctx.fill()
      const sx = side < 0 ? left : right, hx = sx + side * z * .38, hy = armY - z * (.12 + (side < 0 ? swing : -swing) * .5)
      ctx.beginPath(); ctx.moveTo(sx - side * z * .05, armY); ctx.quadraticCurveTo(sx + side * z * .2, armY + z * .1, hx, hy); ctx.stroke()
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(hx, hy, z * .1, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    }
    ctx.translate(cx, foot); ctx.scale(1 + (calmly ? 0 : beat * .012), 1 - (calmly ? 0 : beat * .012)); ctx.translate(-cx, -foot)
    if (gaze) {   // the eyes turn to the finger
      const fx = camera.x + (face.x + .5) * z, fy = camera.y + (face.y + .4) * z, d = Math.hypot(gaze.x - fx, gaze.y - fy) || 1
      drawFace.look = [(gaze.x - fx) / d * Math.min(1, d / (z * 2)) * .8, (gaze.y - fy) / d * Math.min(1, d / (z * 2)) * .8]
    }
    drawStamps(ctx, body.stamps.filter(stamp => !popping.includes(stamp)), camera)
    drawFace.look = null
    ctx.restore()
  }
  // characters and shimmer blocks need frames all the time (about 30 a second), but only while they exist and are seen
  function live() {
    const need = !reduced() && !document.hidden && (living.length > 0 || state.stamps.some(stamp => stamp.pattern === 4))
    if (need && !liveRaf) { let last = 0; const tick = time => { liveRaf = 0; if (time - last > 30) { last = time; if (!raf) render() } liveRaf = requestAnimationFrame(tick) }; liveRaf = requestAnimationFrame(tick) }
    if (!need && liveRaf) { cancelAnimationFrame(liveRaf); liveRaf = 0 }
  }
  document.addEventListener('visibilitychange', () => live())
  calm.addEventListener('change', () => { live(); render() })
  function drawScaled(stamp, scale, alpha) {
    const z = camera.zoom, w = Math.max(...stamp.cells.map(cell => cell[0])) + 1, h = Math.max(...stamp.cells.map(cell => cell[1])) + 1
    const cx = camera.x + (stamp.x + w / 2) * z, cy = camera.y + (stamp.y + h / 2) * z
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.translate(-cx, -cy)
    drawStamps(ctx, [stamp], camera)
    ctx.restore()
  }

  // keep drawing frames until the last running motion (pop, fade, camera glide) has ended
  function kick(ms) {
    animUntil = Math.max(animUntil, performance.now() + ms + 34)
    if (!raf) raf = requestAnimationFrame(frame)
  }
  function frame() {
    raf = 0
    render()
    if (performance.now() < animUntil) raf = requestAnimationFrame(frame)
  }

  function render() {
    const now = performance.now()
    if (glide) {
      const k = Math.min(1, (now - glide.t) / GLIDE_MS), e = ease(k)
      for (const key of ['x', 'y', 'zoom']) camera[key] = glide.from[key] + (glide.to[key] - glide.from[key]) * e
      if (k >= 1) glide = null
      $('zoom').value = $('zoom-value').value = Math.round(camera.zoom)
    }
    const point = cursor()
    ctx.fillStyle = night ? '#211c1b' : '#fbf1dc'
    ctx.fillRect(0, 0, width, height)
    if (grid) drawGrid()
    const popping = state.stamps.filter(stamp => now - (born.get(stamp) ?? -1e9) < POP_MS)
    drawStamps(ctx, popping.length || alive.size ? state.stamps.filter(stamp => !popping.includes(stamp) && !alive.has(stamp)) : state.stamps, camera)
    for (const body of living) drawBody(body, now, popping)
    for (const stamp of popping) drawScaled(stamp, .6 + .4 * ease((now - born.get(stamp)) / POP_MS), 1)
    gone = gone.filter(item => now - item.t < FADE_MS)
    for (const item of gone) { const k = (now - item.t) / FADE_MS; drawScaled(item.stamp, 1 - .35 * k, 1 - k) }
    const ghost = preview()
    if (ghost) {
      ctx.globalAlpha = .54
      drawStamps(ctx, [ghost], camera)
      ctx.globalAlpha = 1
    }
    $('coords').textContent = point.x + ', ' + point.y
    const group = groups.find(cells => cells.some(cell => cell.x === point.x && cell.y === point.y))
    $('count').textContent = group ? group.length + ' kotak' : ''
    $('stamp-name').textContent = toolNames[tool] || chosen()?.name || 'Memuat katalog'
  }

  // faces blink: redraw only when some face opens or shuts its eyes
  setInterval(() => {
    if (document.hidden || reduced()) return
    const key = state.stamps.filter(stamp => faceNo(stamp) >= 0 && shutNow(stamp)).map(stamp => stamp.x + ',' + stamp.y).join(' ')
    if (key !== blinkKey) { blinkKey = key; render() }
  }, 60)

  function resize() {
    const rect = canvas.getBoundingClientRect()
    camera.x += (rect.width - width) / 2
    camera.y += (rect.height - height) / 2
    width = rect.width
    height = rect.height
    if (!fitted && width > 0 && height > 0) {   // first layout: a grid square a finger can hit, on any screen
      fitted = true
      camera.zoom = clamp(Math.round(Math.min(width, height) / 9), 26, 52)
      $('zoom').value = $('zoom-value').value = camera.zoom
    }
    const ratio = devicePixelRatio || 1
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    render()
  }

  function zoomTo(zoom, anchor, target = anchor, before = { ...camera }) {
    glide = null
    camera.zoom = clamp(zoom, ZOOM_MIN, ZOOM_MAX)   // fractions while pinching: no jumps
    camera.x = target.x - (anchor.x - before.x) * camera.zoom / before.zoom
    camera.y = target.y - (anchor.y - before.y) * camera.zoom / before.zoom
    $('zoom').value = $('zoom-value').value = Math.round(camera.zoom)
    render()
  }

  // buttons move the camera over GLIDE_MS instead of jumping
  function glideTo(to) {
    const from = glide ? glide.to : { ...camera }
    const next = { x: to.x ?? from.x, y: to.y ?? from.y, zoom: to.zoom ?? from.zoom }
    if (reduced()) { glide = null; Object.assign(camera, next); $('zoom').value = $('zoom-value').value = Math.round(camera.zoom); return render() }
    glide = { from: { ...camera }, to: next, t: performance.now() }
    kick(GLIDE_MS)
  }
  function zoomStep(factor) {
    const from = glide ? glide.to : camera, zoom = clamp(Math.round(from.zoom * factor), ZOOM_MIN, ZOOM_MAX), c = { x: width / 2, y: height / 2 }
    glideTo({ zoom, x: c.x - (c.x - from.x) * zoom / from.zoom, y: c.y - (c.y - from.y) * zoom / from.zoom })
  }

  function setTool(next) {
    tool = next
    for (const id of ['stamp', 'erase', 'dropper', 'pan']) $(id).setAttribute('aria-pressed', id === tool)
    canvas.toggleAttribute('data-pan', tool === 'pan')
    $('rotate').disabled = tool !== 'stamp'
    render()
  }

  function ink(nextHue, nextBrightness) {
    hue = nextHue
    brightness = nextBrightness
    $('hue').value = $('hue-value').value = hue
    $('brightness').value = $('brightness-value').value = brightness
    pots()
    shelf()
    render()
  }

  function select(index) {
    if (!entries.length) return
    active = (index + entries.length) % entries.length
    rotation = 0
    shelf()
    setTool('stamp')
  }

  function notice(message) {
    clearTimeout(noticeTimer)
    $('notice').textContent = message
    noticeTimer = setTimeout(() => { $('notice').textContent = '' }, 2700)
  }

  function readSlots() {
    try {
      const saved = JSON.parse(avatarScopedGet(SAVE_KEY, 'null'))
      if (Number.isInteger(saved?.slot) && saved.slot >= 0 && saved.slot < SLOT_COUNT &&
          Array.isArray(saved.slots) && saved.slots.length === SLOT_COUNT) {
        slot = saved.slot
        slots = saved.slots.map(value => typeof value === 'string' ? value : null)
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
    $('slot').value = slot
    state = core.restore(slots[slot])
    groups = core.groups(state)
    census()
  }

  function save() {
    slots = slots.map((value, index) => index === slot ? core.serialise(state) : value)
    return avatarScopedSet(SAVE_KEY, JSON.stringify({ slot, slots }))
  }

  // a character = a connected block group with at least one face on it; its stamps move together
  function census() {
    const faces = state.stamps.filter(stamp => faceNo(stamp) >= 0)
    living = []; alive = new Set()
    if (!faces.length) return
    for (const cells of groups) {
      const keys = new Set(cells.map(cell => cell.x + ',' + cell.y))
      const on = stamp => stamp.cells.some(([dx, dy]) => keys.has((stamp.x + dx) + ',' + (stamp.y + dy)))
      const mine = faces.filter(on)
      if (!mine.length) continue
      const stamps = state.stamps.filter(stamp => stamp.vector === 'block' ? keys.has((stamp.x + stamp.cells[0][0]) + ',' + (stamp.y + stamp.cells[0][1])) : on(stamp))
      const xs = cells.map(cell => cell.x), ys = cells.map(cell => cell.y)
      const body = { stamps, faces: mine, cells, keys, x0: Math.min(...xs), x1: Math.max(...xs) + 1, y0: Math.min(...ys), y1: Math.max(...ys) + 1, hue: (cells.find(cell => cell.stamp.vector === 'block') || cells[0]).stamp.hue, brightness: (cells.find(cell => cell.stamp.vector === 'block') || cells[0]).stamp.brightness }
      living.push(body)
      for (const stamp of stamps) alive.add(stamp)
    }
  }

  // the shared reward book (PRD-22): one badge per milestone, the first time this child reaches it
  const BADGE_KEY = 'bengkel-balok-badges'
  const BADGES = {
    balok_pertama: 'Balok pertama terpasang', petak_20: 'Bangunan 20 petak', petak_100: 'Bangunan 100 petak',
    corak_pertama: 'Balok bercorak pertama', tokoh_pertama: 'Tokoh balok pertama', tokoh_tiga: 'Tiga tokoh balok',
    tokoh_tumbuh: 'Tokoh balok bertambah besar', karya_disimpan: 'Karya pertama disimpan', karya_diunduh: 'Karya diunduh sebagai gambar'
  }
  function earned() {
    try { const list = JSON.parse(avatarScopedGet(BADGE_KEY, '[]')); return Array.isArray(list) ? list : [] } catch (error) { return [] }
  }
  function award(milestone) {
    const list = earned()
    if (!BADGES[milestone] || list.includes(milestone)) return
    avatarScopedSet(BADGE_KEY, JSON.stringify(list.concat(milestone)))
    try { if (globalThis.DuniaEmit) DuniaEmit('reward', { id: 'bengkel_' + milestone, kind: 'badge', src: 'bengkel', title: BADGES[milestone] }) } catch (error) { /* the book is optional: the build stays */ }
    notice('Lencana baru di buku koleksi: ' + BADGES[milestone])
  }
  function milestones(grew) {
    const cells = groups.reduce((n, group) => n + group.length, 0)
    if (state.stamps.length) award('balok_pertama')
    if (cells >= 20) award('petak_20')
    if (cells >= 100) award('petak_100')
    if (state.stamps.some(stamp => stamp.pattern)) award('corak_pertama')
    if (living.length) award('tokoh_pertama')
    if (living.length >= 3) award('tokoh_tiga')
    if (grew) award('tokoh_tumbuh')
  }

  function change(next) {
    if (state === next) return
    const before = living
    state = next
    groups = core.groups(state)
    census()
    // a character that just grew hops for joy
    let grew = false
    for (const body of living) { const old = before.find(b => b.faces.some(face => body.faces.includes(face))); if (old && body.cells.length > old.cells.length) { grew = true; if (!reduced()) hops.set(body.faces[0], performance.now()) } }
    live()
    if (!save()) notice('Penyimpanan perangkat tidak tersedia')
    milestones(grew)
    render()
  }

  function exportPNG() {
    const surface = document.createElement('canvas')
    surface.width = Math.round(width)
    surface.height = Math.round(height)
    const g = surface.getContext('2d')
    g.fillStyle = night ? '#211c1b' : '#fff8ec'
    g.fillRect(0, 0, width, height)
    drawStamps(g, state.stamps, camera)
    surface.toBlob(blob => {
      if (!blob) return notice('Gambar belum dapat dibuat')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'bengkel-balok.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      award('karya_diunduh')
    })
  }

  function muted() {
    return !DuniaSpeak.soundOn()   // the one shared read of the sound setting (audit A-13)
  }

  function refreshSound(off) {
    $('sound').setAttribute('aria-pressed', !off)
    $('sound').setAttribute('aria-label', off ? 'Nyalakan suara' : 'Matikan suara')
    icon($('sound'), off ? 'silent' : 'sound')
    if (audio) {
      const transition = off ? audio.suspend() : audio.resume()
      transition.catch(() => notice('Suara perangkat tidak tersedia'))
    }
  }

  function tone(frequency) {
    if (muted() || !globalThis.AudioContext) return
    audio ||= new AudioContext()
    const note = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime
    note.type = 'triangle'
    note.frequency.value = frequency
    gain.gain.setValueAtTime(.075, t)
    gain.gain.exponentialRampToValueAtTime(.001, t + .11)
    note.connect(gain).connect(audio.destination)
    note.start(t)
    note.stop(t + .12)
  }

  function pickUp() {
    const { x, y } = cursor()
    const stamp = state.stamps[core.hit(state, x, y)]
    if (!stamp) return
    const index = entries.findIndex(entry => entry.key === stamp.key)
    if (index >= 0) select(index)
    const source = chosen()
    if (source?.key === stamp.key) {
      for (let turn = 0; turn < 4; turn++) {
        rotation = turn
        if (JSON.stringify(shape(source).cells) === JSON.stringify(stamp.cells)) break
      }
    }
    ink(stamp.hue, stamp.brightness)
  }

  // one step of a finger stroke at a canvas point: place the stamp (Cap) or remove what is there (Hapus)
  function strokeAt(point) {
    const { x, y } = cellAt(point), key = x + ',' + y
    if (gesture.cell === key) return
    gesture.cell = key
    if (tool === 'stamp' && chosen()) {
      const piece = shape(chosen()), cells = piece.cells.map(([dx, dy]) => (x + dx) + ',' + (y + dy))
      if (cells.some(cell => gesture.cells.has(cell))) return   // never stack a stroke on itself
      for (const cell of cells) gesture.cells.add(cell)
      change(core.place(state, piece, x, y, hue, brightness, piece.vector === 'block' ? pattern : 0))
      if (!reduced()) { born.set(state.stamps.at(-1), performance.now()); kick(POP_MS) }
      tone(392)
    } else if (tool === 'erase') {
      const index = core.hit(state, x, y)
      if (index < 0) return
      if (!reduced()) { gone.push({ stamp: state.stamps[index], t: performance.now() }); kick(FADE_MS) }
      change(core.erase(state, x, y))
      tone(196)
    }
  }
  function strokeTo(point) {
    const from = gesture.last, steps = Math.max(1, Math.ceil(Math.hypot(point.x - from.x, point.y - from.y) / (camera.zoom / 2)))
    for (let i = 1; i <= steps; i++) strokeAt({ x: from.x + (point.x - from.x) * i / steps, y: from.y + (point.y - from.y) * i / steps })
  }
  const stroking = () => gesture?.base && (tool === 'stamp' || tool === 'erase')
  function endStroke(cancel) {
    if (!gesture?.base) return
    const base = gesture.base
    gesture.base = null
    if (cancel) { gone = []; change(base) } else if (state.stamps !== base.stamps) change(core.merge(base, state))
  }

  function position(event) {
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function pinch() {
    const [a, b] = pointers.values()
    return { anchor: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, size: Math.hypot(a.x - b.x, a.y - b.y) }
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    pointer = position(event)
    gaze = pointer
    hovering = true
    pointers.set(event.pointerId, pointer)
    canvas.setPointerCapture(event.pointerId)
    if (pointers.size === 1) {
      gesture = { start: pointer, last: pointer, moved: false, t: performance.now(), base: state, cells: new Set(), cell: '' }
      if (stroking()) strokeAt(pointer)
    }
    if (pointers.size === 2) {   // a second finger soon after the first: that was a pinch, not a placement
      endStroke(performance.now() - (gesture?.t ?? 0) < 250)
      glide = null
      gesture = { pinch: pinch(), camera: { ...camera }, moved: true }
    }
    render()
  })

  canvas.addEventListener('pointermove', event => {
    pointer = position(event)
    gaze = pointer
    hovering = true
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, pointer)
    if (pointers.size >= 2 && gesture?.pinch?.size) {
      const next = pinch()
      zoomTo(gesture.camera.zoom * next.size / gesture.pinch.size, gesture.pinch.anchor, next.anchor, gesture.camera)
    } else if (gesture?.start) {
      if (Math.hypot(pointer.x - gesture.start.x, pointer.y - gesture.start.y) > 12) gesture.moved = true
      if (stroking()) strokeTo(pointer)
      if (tool === 'pan') {
        camera.x += pointer.x - gesture.last.x
        camera.y += pointer.y - gesture.last.y
      }
      gesture.last = pointer
    }
    render()
  })

  function release(event) {
    if (!pointers.delete(event.pointerId)) return
    pointer = position(event)
    if (!pointers.size) {
      if (event.type === 'pointerup' && !gesture?.moved && tool === 'dropper') pickUp()
      endStroke(false)
      gesture = null
    }
    if (event.pointerType !== 'mouse') hovering = false
    render()
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('pointerleave', event => {
    if (!gesture && !event.relatedTarget?.closest('.sliders')) {
      hovering = false
      render()
    }
  })

  function thumbnail(entry) {
    const thumb = document.createElement('canvas')
    thumb.width = 120
    thumb.height = 92
    thumb.setAttribute('aria-hidden', 'true')
    const face = entry.vector.startsWith('face-'), zoom = Math.min((face ? 78 : 62) / entry.width, (face ? 78 : 62) / entry.height)
    // a face is shown on a block of the current colour, as it will look once placed
    drawStamps(thumb.getContext('2d'), [...(face ? [{ ...entry, key: 'unit', vector: 'block', x: 0, y: 0, hue, brightness }] : []), { ...entry, x: 0, y: 0, hue, brightness, ...(pattern && entry.vector === 'block' ? { pattern } : {}) }],
      { zoom, x: (120 - entry.width * zoom) / 2, y: (86 - entry.height * zoom) / 2 })
    return thumb
  }

  // the shelf: the active stamp with its two neighbours on each side, drawn in the current colour
  function shelf() {
    if (!entries.length) return
    $('shelf-items').replaceChildren(...[-2, -1, 0, 1, 2].map(d => {
      const index = (active + d + entries.length * 2) % entries.length, entry = entries[index]
      const button = document.createElement('button'), name = document.createElement('span')
      button.type = 'button'
      button.title = entry.name
      button.setAttribute('aria-pressed', d === 0)
      name.textContent = entry.name
      button.append(thumbnail(entry), name)
      button.onclick = () => select(index)
      return button
    }))
  }

  // paint pots: seven fixed colours; the fine sliders can still mix any other
  const POTS = [[0, 'Merah'], [8, 'Jingga'], [14, 'Kuning'], [30, 'Hijau'], [50, 'Toska'], [60, 'Biru'], [76, 'Ungu'], [90, 'Merah muda']]
  function pots() {
    $('pots').replaceChildren(...POTS.map(([h, name]) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.title = name
      button.setAttribute('aria-label', 'Warna ' + name.toLowerCase())
      button.setAttribute('aria-pressed', h === hue)
      button.style.setProperty('--pot', color(h, 0))
      button.style.setProperty('--pot-2', color(h, -26))
      button.onclick = () => ink(h, brightness)
      return button
    }))
  }

  function itemButton(text, click) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = text
    button.onclick = click
    return button
  }

  function openFolder(folder) {
    $('catalog-title').textContent = folder === null ? 'Katalog stempel' : 'Map ' + folder
    $('folders').disabled = folder === null
    const items = $('catalog-items')
    const folders = ['Wajah', '0', ...Array.from({ length: 19 }, (_, i) => String(i + 1)),
      'Puluhan', 'Tanda hitung', 'Lain-lain', 'Kustom']
    const buttons = folder === null ? folders.map(name => {
      const button = itemButton(name, () => openFolder(name)), first = name === 'Wajah' && entries.find(entry => entry.folder === name)
      if (first) button.prepend(thumbnail(first))
      return button
    }) :
      entries.filter(entry => entry.folder === folder).map(entry => {
        const button = itemButton(entry.name, () => { select(entries.indexOf(entry)); catalogue.close() })
        button.prepend(thumbnail(entry))
        return button
      })
    items.replaceChildren(...buttons)
    catalogue.scrollTop = 0
  }

  function manifestEntry(entry) {
    if (!entry || !/^[a-z0-9-]{1,64}$/.test(entry.key) ||
        typeof entry.name !== 'string' || !entry.name.trim() || typeof entry.folder !== 'string' ||
        ![entry.width, entry.height].every(n => Number.isInteger(n) && n >= 1 && n <= 10)) {
      throw new Error('Isian katalog tidak sah')
    }
    const { width: w, height: h, mask } = entry
    if (mask !== undefined && (!Array.isArray(mask) || mask.length !== h ||
        !mask.every(row => typeof row === 'string' && row.length === w && /^[01]+$/.test(row)))) {
      throw new Error('Pola stempel tidak sah')
    }
    const cells = Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)])
      .filter(([x, y]) => !mask || mask[y][x] === '1')
    if (!cells.length) throw new Error('Stempel kosong')
    if (entry.file && typeof entry.file === 'string' && /^[a-z0-9_-]+\.(svg|png|webp)$/i.test(entry.file)) {
      const image = new Image()
      image.onload = render
      image.onerror = () => notice('Gambar stempel tidak dapat dimuat')
      image.src = 'assets/bengkel-balok/' + entry.file
      drawAssets.set(entry.key, image)
      return { ...entry, vector: 'asset', cells }
    }
    if (typeof entry.vector !== 'string' || !/^(block|plus|minus|times|divide|equals|face-\d+|trim-\d+)$/.test(entry.vector)) {
      throw new Error('Gambar vektor tidak dikenal')
    }
    return { ...entry, cells }
  }

  async function loadCatalogue() {
    try {
      const response = await fetch('assets/bengkel-balok/manifest.json')
      if (!response.ok) throw new Error('Katalog ' + response.status)
      const manifest = await response.json()
      if (!Array.isArray(manifest) || !manifest.length) throw new Error('Katalog kosong')
      const next = manifest.map(manifestEntry)
      if (new Set(next.map(entry => entry.key)).size !== next.length) throw new Error('Kunci stempel berulang')
      entries = next
      select(0)
    } catch (error) {
      $('catalogue').disabled = true
      $('stamp-name').textContent = 'Katalog tidak tersedia'
      notice('Muat ulang halaman untuk membuka katalog')
      console.error(error)
    }
  }

  function pan(dx, dy) {
    const from = glide ? glide.to : camera
    glideTo({ x: from.x - dx * from.zoom, y: from.y - dy * from.zoom })
  }

  function confirmClear() {
    if (!$('clear').hasAttribute('data-confirm')) {
      $('clear').setAttribute('data-confirm', '')
      $('clear').textContent = 'Ketuk lagi'
      clearTimer = setTimeout(resetClear, 2400)
      return
    }
    clearTimeout(clearTimer)
    resetClear()
    change(core.clear(state))
  }

  function resetClear() {
    $('clear').removeAttribute('data-confirm')
    $('clear').textContent = 'Hapus semua'
  }

  function bindControls() {
    for (const el of document.querySelectorAll('[data-icon]')) icon(el, el.dataset.icon)
    for (const id of ['stamp', 'erase', 'dropper', 'pan']) $(id).onclick = () => setTool(id)
    $('rotate').onclick = () => { rotation = (rotation + 1) % 4; render() }
    $('undo').onclick = () => change(core.undo(state))
    $('prev').onclick = () => select(active - 1)
    $('next').onclick = () => select(active + 1)
    for (const [id, x, y] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) {
      $(id).onclick = () => pan(x, y)
    }
    for (const [id, factor] of [['zoom-in', 1.25], ['zoom-out', .8]]) $(id).onclick = () => zoomStep(factor)
    pots()
    $('centre').onclick = () => glideTo({ x: width / 2, y: height / 2 })
    $('grid').onclick = () => { grid = !grid; $('grid').setAttribute('aria-pressed', grid); render() }
    $('night').onclick = () => {
      night = !night
      document.documentElement.toggleAttribute('data-night', night)
      $('night').setAttribute('aria-pressed', night)
      render()
    }
    $('clear').onclick = confirmClear
    $('corak').onclick = () => { pattern = (pattern + 1) % PATTERNS.length; $('corak').textContent = 'Corak: ' + PATTERNS[pattern]; shelf(); render() }
    $('zoom').oninput = () => zoomTo(Number($('zoom').value), { x: width / 2, y: height / 2 })
    $('hue').oninput = $('brightness').oninput = () => ink(Number($('hue').value), Number($('brightness').value))
    $('catalogue').onclick = () => { openFolder(null); catalogue.showModal(); DuniaPageMute.tick() }
    $('folders').onclick = () => openFolder(null)
    $('catalog-close').onclick = () => catalogue.close()
    $('save').onclick = () => { saveDialog.showModal(); DuniaPageMute.tick() }
    $('save-close').onclick = () => saveDialog.close()
    $('save-now').onclick = () => {
      const saved = save()
      saveDialog.close()
      notice(saved ? 'Karya tersimpan' : 'Karya tidak dapat disimpan')
      if (saved && state.stamps.length) award('karya_disimpan')
    }
    $('slot').onchange = () => {
      save()
      slot = Number($('slot').value)
      state = core.restore(slots[slot])
      groups = core.groups(state)
      census(); live()
      if (!save()) notice('Penyimpanan perangkat tidak tersedia')
      render()
    }
    $('export').onclick = exportPNG
    $('sound').onclick = () => {
      const off = !muted()
      try { localStorage.setItem('dunia-emosi-sound', off ? 'off' : 'on') }
      catch (error) { notice('Setelan suara berlaku sementara') }
      refreshSound(off)
    }
    refreshSound(muted())
    addEventListener('storage', event => { if (event.key === 'dunia-emosi-sound') refreshSound(muted()) })
    for (const dialog of [catalogue, saveDialog]) dialog.addEventListener('close', () => DuniaPageMute.tick())
  }

  document.addEventListener('keydown', event => {
    if (catalogue.open || saveDialog.open || /^(INPUT|SELECT|BUTTON|A)$/.test(event.target.tagName)) return
    const direction = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[event.key]
    const shortcut = { z: 'undo', e: 'erase', g: 'grid' }[event.key.toLowerCase()]
    if (direction) {
      event.preventDefault()
      if (event.shiftKey && ['left', 'right'].includes(direction)) select(active + (direction === 'left' ? -1 : 1))
      else $(direction).click()
    } else if (shortcut && !event.ctrlKey && !event.metaKey) $(shortcut).click()
  })

  globalThis.render_game_to_text = () => JSON.stringify({
    camera, cursor: cursor(), ghost: preview(), stamps: state.stamps, active: chosen()?.key,
    name: chosen()?.name, tool, grid, night, slot, gliding: !!glide, shut: state.stamps.filter(stamp => faceNo(stamp) >= 0 && shutNow(stamp)).length,
    undo: state.history.length, alive: living.length, pattern: PATTERNS[pattern], popping: state.stamps.filter(stamp => performance.now() - (born.get(stamp) ?? -1e9) < POP_MS).length, count: groups.reduce((n, group) => n + group.length, 0)
  })

  lockGameAvatarSession()
  readSlots()
  bindControls()
  setTool('stamp')
  new ResizeObserver(resize).observe(canvas)
  live()
  loadCatalogue()
})()
