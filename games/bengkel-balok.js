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
  const INITIAL_ZOOM = 20
  const drawAssets = new Map()
  const camera = { x: 0, y: 0, zoom: INITIAL_ZOOM }
  const pointers = new Map()
  const toolNames = { erase: 'Penghapus', dropper: 'Penetes', pan: 'Penggeser bidang' }
  let state = core.create(), entries = [], active = 0, rotation = 0
  let tool = 'stamp', hue = 12, brightness = 0, grid = true, night = false
  let pointer = null, hovering = false, gesture = null, clearTimer, noticeTimer, audio
  let slot = 0, slots = Array(SLOT_COUNT).fill(null), groups = []
  let width = 0, height = 0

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
  const color = (h, b) => 'hsl(' + Math.round(h * 3.59) + ' 69% ' + clamp(55 + b * .7, 20, 90) + '%)'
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

  function drawFace(g, variant) {
    g.fillStyle = ['#302536', '#213b3c', '#532d27'][variant % 3]
    for (const x of [.3, .7]) {
      g.beginPath()
      g.ellipse(x, .38 + (x > .5 ? (variant % 3 - 1) * .06 : 0),
        .055 + variant % 4 * .009, .09 - variant % 5 * .012, 0, 0, Math.PI * 2)
      g.fill()
    }
    g.strokeStyle = g.fillStyle
    g.lineWidth = .055
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(.32, .65)
    g.quadraticCurveTo(.5, .43 + (variant % 6) * .094, .68, .65)
    g.stroke()
  }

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

  function drawMark(g, vector) {
    const glyphs = { plus: '+', minus: '−', times: '×', divide: '÷', equals: '=' }
    if (vector.startsWith('face-')) drawFace(g, Number(vector.slice(5)))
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
    } else drawMark(g, stamp.vector)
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
      g.fillStyle = color(stamp.hue, stamp.brightness)
      g.fillRect(px, py, z + .25, z + .25)
      g.fillStyle = '#ffffff66'
      g.fillRect(px + z * .16, py + z * .12, z * .68, Math.max(1.5, z * .11))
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
      ? { ...shape(entry), ...cursor(), hue, brightness } : null
  }

  function render() {
    const point = cursor()
    ctx.fillStyle = night ? '#211c1b' : '#fbf1dc'
    ctx.fillRect(0, 0, width, height)
    if (grid) drawGrid()
    drawStamps(ctx, state.stamps, camera)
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

  function resize() {
    const rect = canvas.getBoundingClientRect()
    camera.x += (rect.width - width) / 2
    camera.y += (rect.height - height) / 2
    width = rect.width
    height = rect.height
    const ratio = devicePixelRatio || 1
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    render()
  }

  function zoomTo(zoom, anchor, target = anchor, before = { ...camera }) {
    camera.zoom = clamp(Math.round(zoom), 10, 40)
    camera.x = target.x - (anchor.x - before.x) * camera.zoom / before.zoom
    camera.y = target.y - (anchor.y - before.y) * camera.zoom / before.zoom
    $('zoom').value = camera.zoom
    $('zoom-value').value = camera.zoom
    render()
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
  }

  function save() {
    slots = slots.map((value, index) => index === slot ? core.serialise(state) : value)
    return avatarScopedSet(SAVE_KEY, JSON.stringify({ slot, slots }))
  }

  function change(next) {
    if (state === next) return
    state = next
    groups = core.groups(state)
    if (!save()) notice('Penyimpanan perangkat tidak tersedia')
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

  function tap() {
    const { x, y } = cursor()
    if (tool === 'stamp' && chosen()) {
      change(core.place(state, shape(chosen()), x, y, hue, brightness))
      tone(392)
    }
    if (tool === 'erase' && core.hit(state, x, y) >= 0) {
      change(core.erase(state, x, y))
      tone(196)
    }
    if (tool === 'dropper') {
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
    hovering = true
    pointers.set(event.pointerId, pointer)
    canvas.setPointerCapture(event.pointerId)
    if (pointers.size === 1) gesture = { start: pointer, last: pointer, moved: false }
    if (pointers.size === 2) gesture = { pinch: pinch(), camera: { ...camera }, moved: true }
    render()
  })

  canvas.addEventListener('pointermove', event => {
    pointer = position(event)
    hovering = true
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, pointer)
    if (pointers.size >= 2 && gesture?.pinch?.size) {
      const next = pinch()
      zoomTo(gesture.camera.zoom * next.size / gesture.pinch.size, gesture.pinch.anchor, next.anchor, gesture.camera)
    } else if (gesture?.start) {
      if (Math.hypot(pointer.x - gesture.start.x, pointer.y - gesture.start.y) > 5) gesture.moved = true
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
      if (event.type === 'pointerup' && !gesture?.moved && tool !== 'pan') tap()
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
    const zoom = Math.min(62 / entry.width, 62 / entry.height)
    drawStamps(thumb.getContext('2d'), [{ ...entry, x: 0, y: 0, hue, brightness }],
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
  const POTS = [[3, 'Merah bata'], [12, 'Kuning'], [27, 'Hijau'], [47, 'Toska'], [62, 'Biru'], [76, 'Ungu'], [92, 'Merah muda']]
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
    const folders = ['0', ...Array.from({ length: 19 }, (_, i) => String(i + 1)),
      'Puluhan', 'Tanda hitung', 'Lain-lain', 'Kustom']
    const buttons = folder === null ? folders.map(name => itemButton(name, () => openFolder(name))) :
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
    camera.x -= dx * camera.zoom
    camera.y -= dy * camera.zoom
    render()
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
    for (const [id, step] of [['zoom-in', 5], ['zoom-out', -5]]) $(id).onclick = () => zoomTo(camera.zoom + step, { x: width / 2, y: height / 2 })
    pots()
    $('centre').onclick = () => { camera.x = width / 2; camera.y = height / 2; render() }
    $('grid').onclick = () => { grid = !grid; $('grid').setAttribute('aria-pressed', grid); render() }
    $('night').onclick = () => {
      night = !night
      document.documentElement.toggleAttribute('data-night', night)
      $('night').setAttribute('aria-pressed', night)
      render()
    }
    $('clear').onclick = confirmClear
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
    }
    $('slot').onchange = () => {
      save()
      slot = Number($('slot').value)
      state = core.restore(slots[slot])
      groups = core.groups(state)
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
    name: chosen()?.name, tool, grid, night, slot, count: groups.reduce((n, group) => n + group.length, 0)
  })

  lockGameAvatarSession()
  readSlots()
  bindControls()
  setTool('stamp')
  new ResizeObserver(resize).observe(canvas)
  loadCatalogue()
})()
