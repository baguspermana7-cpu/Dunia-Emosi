// test-form-art-upright.mjs (owner 2026-12-21 photo "Mega greninja kok terbalik"): the official Mega Greninja art hangs
// upside down from its water shuriken, so on a card it read as a broken, flipped picture. The file is turned 180 degrees;
// this gate keeps it upright: the shuriken (the widest row of opaque pixels) sits in the lower half of the picture.
// Every other file in assets/Pokemon/forms was checked by eye on a contact sheet (v66.29): all upright.
import { execFileSync } from 'node:child_process'
const CASES = { 'greninja-mega': 'the water shuriken it stands on' }
let fail = 0
for (const [slug, what] of Object.entries(CASES)) {
  const out = execFileSync('python3', ['-I', '-c', `
from PIL import Image
im = Image.open('assets/Pokemon/forms/${slug}.webp').convert('RGBA'); w, h = im.size; a = im.getchannel('A').load()
rows = [sum(1 for x in range(w) if a[x, y] > 40) for y in range(h)]
y = max(range(h), key=lambda i: rows[i]); print(y, h, rows[y])`]).toString().trim().split(' ').map(Number)
  const [y, h, n] = out, ok = y > h * 0.55
  if (!ok) fail++
  console.log(`${ok ? 'ok' : 'FAIL'} ${slug}: widest row (${what}, ${n} px) at y ${y} of ${h} (${(y / h * 100).toFixed(0)} %, want the lower half)`)
}
console.log(`test-form-art-upright: ${fail ? 'FAIL' : 'PASS'}`)
process.exit(fail ? 1 : 0)
