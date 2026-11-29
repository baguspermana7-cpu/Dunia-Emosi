#!/usr/bin/env node
// qa-g27-pics — every picture G27 (Spelling Adventure) shows, resolved through SpellingData.picPath:
//   (a) shortest side < 128 px   -> upscaled 3-5x in the 200 px word box, blurry (PRD-58 B-01)
//   (b) opaque pixels touching the left, right or bottom edge of the canvas -> the sprite was cut by its crop box
//       (PRD-58 G-01, G-03). The top edge is not checked here: a tall object may legitimately reach it.
//   (c) flat cut: the sprite crops carry a transparent margin, so a cut sprite does NOT touch the canvas edge and (b)
//       cannot see it. A cut leaves a straight opaque run on the side of the opaque bounding box; a natural outline
//       is curved and, on this art, finished with a dark outline. Flag a side (left/right/top/bottom) when that run is
//       >= 10 px and >= 30% of the side, fewer than half of its pixels are dark (an outlined flat base is a real
//       object, not a cut), and the bounding box sits within 8 px of the canvas edge.
// Static, no browser. Reads pixels with sharp (repo node_modules, then the parent folder's), else python3 PIL.
// Usage: node tools/qa-g27-pics.mjs [--min-side=128] [--alpha=128]    Exit 1 when any rule has a hit.
import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { execFileSync } from 'child_process'

const arg = (k, d) => { const m = process.argv.find(a => a.startsWith('--' + k + '=')); return m ? Number(m.split('=')[1]) : d }
const MIN_SIDE = arg('min-side', 128)
const ALPHA = arg('alpha', 128)
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const data = createRequire(import.meta.url)(path.join(root, 'games/data/spelling-data.js'))
const files = [...new Set(data.WORDS.map(x => data.picPath(x)))].sort()

let sharp = null
for (const base of [root, path.dirname(root)]) {
  try { sharp = createRequire(path.join(base, 'package.json'))('sharp'); break } catch (e) { /* try next */ }
}

const RUN_MIN = 10, RUN_FRAC = 0.30, NEAR = 8, DARK = 100, DARK_FRAC = 0.5
// -> {w, h, left, right, bottom, cut}: opaque (alpha >= ALPHA) pixel counts on the three canvas edges, and `cut` =
// the sides of the opaque bounding box that hold a straight run (rule c)
function analyse (w, h, a, lum) {
  let left = 0, right = 0, bottom = 0, x0 = w, x1 = -1, y0 = h, y1 = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a(x, y)) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
    if (x === 0) left++; if (x === w - 1) right++; if (y === h - 1) bottom++
  }
  const cut = []
  if (x1 >= 0) {
    // longest opaque run along the line, and the share of the line's opaque pixels that are dark outline
    const run = (n, at, lm) => {
      let best = 0, cur = 0, op = 0, dk = 0
      for (let i = 0; i < n; i++) { if (at(i)) { cur++; op++; if (lm(i) < DARK) dk++ } else cur = 0; if (cur > best) best = cur }
      return { best, dark: op ? dk / op : 1 }
    }
    const sides = [
      ['left', x0 < NEAR, h, y => a(x0, y), y => lum(x0, y), y1 - y0 + 1],
      ['right', w - 1 - x1 < NEAR, h, y => a(x1, y), y => lum(x1, y), y1 - y0 + 1],
      ['top', y0 < NEAR, w, x => a(x, y0), x => lum(x, y0), x1 - x0 + 1],
      ['bottom', h - 1 - y1 < NEAR, w, x => a(x, y1), x => lum(x, y1), x1 - x0 + 1]]
    for (const [name, near, n, at, lm, span] of sides) {
      if (!near) continue
      const r = run(n, at, lm)
      if (r.best >= RUN_MIN && r.best >= RUN_FRAC * span && r.dark < DARK_FRAC) cut.push(`${name}${r.best}`)
    }
  }
  return { w, h, left, right, bottom, cut }
}
async function probeSharp (f) {
  const { data: px, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const o = (x, y) => (y * info.width + x) * 4
  return analyse(info.width, info.height, (x, y) => px[o(x, y) + 3] >= ALPHA, (x, y) => (px[o(x, y)] + px[o(x, y) + 1] + px[o(x, y) + 2]) / 3)
}
function probePil (list) {   // fallback: PIL prints each file's alpha plane (base64), analyse() reads it like sharp's
  const py = 'import sys,json,base64\nfrom PIL import Image\no={}\nfor f in sys.argv[1:]:\n im=Image.open(f).convert("RGBA")\n' +
    ' o[f]=dict(w=im.width,h=im.height,a=base64.b64encode(im.getchannel("A").tobytes()).decode(),l=base64.b64encode(im.convert("L").tobytes()).decode())\nprint(json.dumps(o))'
  const r = JSON.parse(execFileSync('python3', ['-c', py, ...list], { encoding: 'utf8', maxBuffer: 1 << 28 }))
  const out = {}
  for (const f of list) { const { w, h, a, l } = r[f], b = Buffer.from(a, 'base64'), g = Buffer.from(l, 'base64'); out[f] = analyse(w, h, (x, y) => b[y * w + x] >= ALPHA, (x, y) => g[y * w + x]) }
  return out
}

const missing = [], small = [], edge = [], flat = []
const abs = f => path.join(root, f)
const present = files.filter(f => fs.existsSync(abs(f)) || (missing.push(f), false))
let info = {}
if (sharp) for (const f of present) info[f] = await probeSharp(abs(f))
else { const r = probePil(present.map(abs)); for (const f of present) info[f] = r[abs(f)] }

for (const f of present) {
  const i = info[f]
  if (Math.min(i.w, i.h) < MIN_SIDE) small.push(`${f}  ${i.w}x${i.h}`)
  if (i.left || i.right || i.bottom) edge.push(`${f}  ${i.w}x${i.h}  L${i.left} R${i.right} B${i.bottom}`)
  if (i.cut.length) flat.push(`${f}  ${i.w}x${i.h}  ${i.cut.join(' ')}`)
}
console.log(`reader: ${sharp ? 'sharp' : 'python3 PIL'}   pictures: ${files.length} unique (${data.WORDS.length} words)   alpha>=${ALPHA}`)
const rule = (name, list) => {
  console.log(`\n${name}: ${list.length}`)
  for (const l of list) console.log('  ' + l)
}
rule(`(missing) file does not exist`, missing)
rule(`(a) shortest side < ${MIN_SIDE} px`, small)
rule(`(b) opaque pixels on left/right/bottom edge`, edge)
rule(`(c) flat straight cut on the sprite's outline (run px)`, flat)
const bad = missing.length + small.length + edge.length + flat.length
console.log(`\n${bad ? 'FAIL' : 'PASS'}  missing=${missing.length} (a)=${small.length} (b)=${edge.length} (c)=${flat.length}`)
process.exit(bad ? 1 : 0)
