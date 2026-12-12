// Gate: the vendored FastNoiseLite is the pinned file, loads as an ES module in node, and is deterministic.
// Red first: a changed byte fails the pin; a wrong seed path fails determinism.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const FILE = path.join(ROOT, 'games/vendor/fastnoiselite/FastNoiseLite.js')
const PIN = '5429dd4a9ca8bd7aaabd167157e058304efb75f237094d1ea3fd87464215aa65'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }

const buf = readFileSync(FILE)
ok(createHash('sha256').update(buf).digest('hex') === PIN, 'sha256 pin')
ok(!/\beval\s*\(|new Function\s*\(|\bfetch\s*\(|XMLHttpRequest/.test(buf.toString()), 'no eval/network in vendored file')

const { default: FNL } = await import(pathToFileURL(FILE).href)
function grid (seed, type) {
  const n = new FNL(seed); n.SetNoiseType(type); n.SetFrequency(0.05)
  const out = []
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) out.push(n.GetNoise(x, y))
  return out
}
const a = grid(1337, FNL.NoiseType.OpenSimplex2), b = grid(1337, FNL.NoiseType.OpenSimplex2), c = grid(7, FNL.NoiseType.OpenSimplex2)
ok(a.every((v, i) => v === b[i]), 'same seed = same values')
ok(a.some((v, i) => v !== c[i]), 'other seed = other values')
ok(a.every(v => v >= -1 && v <= 1), 'values in [-1, 1]')
const cell = grid(3, FNL.NoiseType.Cellular)
ok(cell.every(Number.isFinite), 'cellular finite')
console.log(`fastnoiselite: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
