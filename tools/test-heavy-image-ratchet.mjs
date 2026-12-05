#!/usr/bin/env node
// PRD-63 E3: the number of image files over 1 MB may only fall. Nothing is deleted or converted here; this only counts.
// To add a heavy image, first shrink or remove one elsewhere, or raise BASELINE in the same commit with the reason here.
//   2026-12-05 baseline 75 (.png .webp .jpg .jpeg .gif over 1 MiB; node_modules, .git, .hallmark and .claude worktrees skipped).
// Run: node tools/test-heavy-image-ratchet.mjs   (--baseline N overrides the constant, to prove the check can fail)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const BASELINE = 75
const LIMIT = 1024 * 1024
const EXT = new Set(['.png', '.webp', '.jpg', '.jpeg', '.gif'])
const SKIP = new Set(['node_modules', '.git', '.hallmark', '.claude'])
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const flag = process.argv.indexOf('--baseline')
const baseline = flag > 0 ? Number(process.argv[flag + 1]) : BASELINE
if (!Number.isInteger(baseline) || baseline < 0) { console.error('FAIL heavy-image-ratchet: --baseline needs a whole number'); process.exit(1) }
const found = []
const walk = dir => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(path.join(dir, e.name)); continue }
    if (!e.isFile() || !EXT.has(path.extname(e.name).toLowerCase())) continue
    const p = path.join(dir, e.name)
    const size = fs.statSync(p).size
    if (size > LIMIT) found.push({ file: path.relative(root, p), size })
  }
}
walk(root)
found.sort((a, b) => b.size - a.size || a.file.localeCompare(b.file))
const total = found.reduce((s, f) => s + f.size, 0)
console.log(`heavy-image-ratchet: ${found.length} image files over 1 MB, ${(total / 1048576).toFixed(1)} MB together (baseline ${baseline}${found.length < baseline ? ', lower it to ' + found.length : ''})`)
for (const f of found.slice(0, 10)) console.log(`  ${(f.size / 1048576).toFixed(2).padStart(6)} MB  ${f.file}`)
if (found.length > baseline) { console.error(`FAIL heavy-image-ratchet: ${found.length} heavy images, baseline ${baseline}. Shrink ${found.length - baseline} or justify a new baseline in this file.`); process.exit(1) }
