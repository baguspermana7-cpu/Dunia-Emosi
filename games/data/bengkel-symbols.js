// games/data/bengkel-symbols.js: the "Angka & Simbol" category of the Accessories Library (PRD-101): the digits 0-9 and
// the signs . + - x ÷ ^ √ = < > and infinity, as thick round-ended vector glyphs. Registered with
// BengkelAccessories.register(); the editor, layers, size, turn, save and the hands need no change.
//
// Each glyph is a SKELETON (a centre line) stroked with round caps and joins, drawn in two passes so the ink edge is
// one outline with no seam where strokes cross: pass 1 strokes the skeleton wider in ink (#2b1d14), pass 2 strokes it
// in the accessory's own colour. There is no white anywhere on the edge. Stroke widths scale with the shape, so a 1000 %
// glyph is as crisp as a 100 % one. Skeleton points are in a unit box (-1..1, y down) mapped inside the item box with
// half a stroke and the outline of room, so a round end never leaves the box.
//
// face: where the standard face (eyes at .5 +- .2, y .38 of its own unit box) sits on the glyph when a child gives the
// shape a custom face: its centre (x, y) in cells from the item centre and its side s in cells.
;(function () {
  'use strict'
  if (!globalThis.BengkelAccessories) return
  const INK = '#2b1d14'
  const TAU = Math.PI * 2
  const PALETTE = ['#e63946', '#f4a261', '#f4c430', '#2a9d8f', '#1e7a3c', '#2563eb']   // the digits cycle the game's colours
  const SIGN = '#c2410c'
  const SW = .17, OL = .045   // the digits' stroke and the ink outline, in cells; the outline is kept inside the item box

  // skeleton commands: M x y, L x y, C x1 y1 x2 y2 x y, E cx cy rx ry (a whole ellipse)
  const M = (x, y) => ['M', x, y], L = (x, y) => ['L', x, y], C = (...p) => ['C', ...p], E = (...p) => ['E', ...p]
  const lemniscate = () => {   // two loops crossing in the middle, y stretched so the loops reach +-1
    const list = [M(1, 0)]
    for (let i = 1; i <= 96; i++) { const t = i / 96 * TAU, d = 1 + Math.sin(t) ** 2; list.push(L(Math.cos(t) / d, Math.sin(t) * Math.cos(t) / d * 2.83)) }
    return list
  }

  const G = [
    { id: 'sym-1', name: 'Angka satu', color: PALETTE[0], w: .62, h: 1, face: { x: .02, y: -.08, s: .5 }, strokes: [[M(-1, -.45), L(.35, -1), L(.35, 1)], [M(-.95, 1), L(1, 1)]] },
    { id: 'sym-2', name: 'Angka dua', color: PALETTE[1], w: .78, h: 1, face: { x: 0, y: -.16, s: .54 }, strokes: [[M(-.95, -.45), C(-.95, -1.1, .95, -1.1, .95, -.4), C(.95, .2, -.95, .4, -.95, 1), L(.95, 1)]] },
    { id: 'sym-3', name: 'Angka tiga', color: PALETTE[2], w: .78, h: 1, face: { x: .02, y: -.02, s: .58 }, strokes: [[M(-.9, -.7), C(-.55, -1.12, .9, -1.1, .9, -.45), C(.9, -.05, .35, 0, -.15, 0)], [M(-.15, 0), C(.5, 0, 1, .15, 1, .55), C(1, 1.1, -.75, 1.1, -.95, .65)]] },
    { id: 'sym-4', name: 'Angka empat', color: PALETTE[3], w: .78, h: 1, face: { x: -.03, y: -.1, s: .44 }, strokes: [[M(.45, -1), L(-1, .45), L(1, .45)], [M(.45, -1), L(.45, 1)]] },
    { id: 'sym-5', name: 'Angka lima', color: PALETTE[4], w: .78, h: 1, face: { x: .02, y: .12, s: .56 }, strokes: [[M(.9, -1), L(-.65, -1), L(-.85, -.1), C(-.35, -.35, .95, -.25, .95, .45), C(.95, 1.1, -.5, 1.2, -1, .7)]] },
    { id: 'sym-6', name: 'Angka enam', color: PALETTE[5], w: .78, h: 1, face: { x: 0, y: .14, s: .56 }, strokes: [[E(0, .38, .95, .62)], [M(-.95, .38), C(-.95, -.4, -.4, -1, .8, -1)]] },
    { id: 'sym-7', name: 'Angka tujuh', color: PALETTE[0], w: .78, h: 1, face: { x: .04, y: -.2, s: .46 }, strokes: [[M(-.95, -1), L(.95, -1), L(-.4, 1)]] },
    { id: 'sym-8', name: 'Angka delapan', color: PALETTE[1], w: .78, h: 1, face: { x: 0, y: .14, s: .5 }, strokes: [[E(0, -.5, .75, .5)], [E(0, .5, .92, .5)]] },
    { id: 'sym-9', name: 'Angka sembilan', color: PALETTE[2], w: .78, h: 1, face: { x: 0, y: -.14, s: .56 }, strokes: [[E(0, -.38, .95, .62)], [M(.95, -.38), C(.95, .4, .4, 1, -.8, 1)]] },
    { id: 'sym-0', name: 'Angka nol', color: PALETTE[3], w: .78, h: 1, face: { x: 0, y: -.02, s: .58 }, strokes: [[E(0, 0, 1, 1)]] },
    { id: 'sym-plus', name: 'Tanda tambah', color: SIGN, sw: .22, w: .9, h: .9, face: { x: 0, y: 0, s: .5 }, strokes: [[M(-1, 0), L(1, 0)], [M(0, -1), L(0, 1)]] },
    { id: 'sym-minus', name: 'Tanda kurang', color: SIGN, w: .9, h: .33, sw: .24, face: { x: 0, y: 0, s: .46 }, strokes: [[M(-1, 0), L(1, 0)]] },
    { id: 'sym-times', name: 'Tanda kali', color: SIGN, sw: .22, w: .9, h: .9, face: { x: 0, y: 0, s: .5 }, strokes: [[M(-1, -1), L(1, 1)], [M(1, -1), L(-1, 1)]] },
    { id: 'sym-divide', name: 'Tanda bagi', color: SIGN, sw: .22, w: .9, h: .9, face: { x: 0, y: 0, s: .46 }, strokes: [[M(-1, 0), L(1, 0)]], dots: [[0, -.29, .1], [0, .29, .1]] },
    { id: 'sym-equals', name: 'Tanda sama dengan', color: SIGN, sw: .22, w: .9, h: .74, face: { x: 0, y: 0, s: .46 }, strokes: [[M(-1, -1), L(1, -1)], [M(-1, 1), L(1, 1)]] },
    { id: 'sym-less', name: 'Lebih kecil dari', color: SIGN, sw: .22, w: .66, h: .9, face: { x: .08, y: 0, s: .4 }, strokes: [[M(1, -1), L(-1, 0), L(1, 1)]] },
    { id: 'sym-greater', name: 'Lebih besar dari', color: SIGN, sw: .22, w: .66, h: .9, face: { x: -.08, y: 0, s: .4 }, strokes: [[M(-1, -1), L(1, 0), L(-1, 1)]] },
    { id: 'sym-dot', name: 'Titik', color: SIGN, sw: .22, w: .44, h: .44, face: { x: 0, y: 0, s: .4 }, strokes: [], dots: [[0, 0, .175]] },
    { id: 'sym-caret', name: 'Pangkat (tanda topi)', color: SIGN, sw: .22, w: .8, h: .5, face: { x: 0, y: .08, s: .36 }, strokes: [[M(-1, 1), L(0, -1), L(1, 1)]] },
    { id: 'sym-root', name: 'Akar kuadrat', color: SIGN, sw: .22, w: .9, h: 1, face: { x: .12, y: 0, s: .46 }, strokes: [[M(-1, .15), L(-.75, .05), L(-.4, 1), L(.15, -1), L(1, -1)]] },
    { id: 'sym-infinity', name: 'Tak terhingga', color: SIGN, sw: .17, w: 1.2, h: .66, face: { x: 0, y: 0, s: .4 }, strokes: [lemniscate()] }
  ]

  function trace(g, spec, k) {   // the skeleton as one path, in px, centred on 0,0
    const sw = spec.sw || SW, room = sw / 2 + OL, ax = (spec.w / 2 - room) * k, ay = (spec.h / 2 - room) * k
    g.beginPath()
    for (const stroke of spec.strokes) {
      for (const [op, ...p] of stroke) {
        if (op === 'M') g.moveTo(p[0] * ax, p[1] * ay)
        else if (op === 'L') g.lineTo(p[0] * ax, p[1] * ay)
        else if (op === 'C') g.bezierCurveTo(p[0] * ax, p[1] * ay, p[2] * ax, p[3] * ay, p[4] * ax, p[5] * ay)
        else { g.moveTo((p[0] + p[2]) * ax, p[1] * ay); g.ellipse(p[0] * ax, p[1] * ay, p[2] * ax, p[3] * ay, 0, 0, TAU) }
      }
    }
  }
  function draw(spec) {
    return (g, w, h, color) => {
      const k = h / spec.h, sw = (spec.sw || SW) * k, ol = Math.max(1.5, OL * k)
      g.save()
      g.lineCap = g.lineJoin = 'round'
      for (const pass of [0, 1]) {
        g.strokeStyle = g.fillStyle = pass ? color : INK
        g.lineWidth = sw + (pass ? 0 : 2 * ol)
        trace(g, spec, k); g.stroke()
        for (const [x, y, r] of spec.dots || []) { g.beginPath(); g.arc(x * k, y * k, r * k + (pass ? 0 : ol), 0, TAU); g.fill() }
      }
      g.restore()
    }
  }

  globalThis.BengkelAccessories.register({
    id: 'angka-simbol',
    name: 'Angka & Simbol',
    items: G.map(spec => ({ id: spec.id, name: spec.name, color: spec.color, w: spec.w, h: spec.h, face: spec.face, draw: draw(spec) }))
  })
})()
