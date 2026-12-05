#!/usr/bin/env node
// PRD-63 E3: the number of image files over 1 MB may only fall. Nothing is deleted or converted here; this only counts.
// To add a heavy image, first shrink or remove one elsewhere, or raise BASELINE in the same commit with the reason here.
//   2026-12-05 baseline 75 (.png .webp .jpg .jpeg .gif over 1 MiB; node_modules, .git, .hallmark and .claude worktrees skipped).
// Run: node tools/test-heavy-image-ratchet.mjs   (--baseline N overrides the constant, to prove the check can fail)
import { execFileSync } from 'node:child_process'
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
// only files git tracks: an untracked scratch image on a developer machine is not shipped and must not fail the ratchet
const walk = () => {
  for (const file of execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
    if (!file || SKIP.has(file.split('/')[0]) || !EXT.has(path.extname(file).toLowerCase())) continue
    let size = 0
    try { size = fs.statSync(path.join(root, file)).size } catch { continue }
    if (size > LIMIT) found.push({ file, size })
  }
}
walk()
found.sort((a, b) => b.size - a.size || a.file.localeCompare(b.file))
const total = found.reduce((s, f) => s + f.size, 0)
console.log(`heavy-image-ratchet: ${found.length} image files over 1 MB, ${(total / 1048576).toFixed(1)} MB together (baseline ${baseline}${found.length < baseline ? ', lower it to ' + found.length : ''})`)
for (const f of found.slice(0, 10)) console.log(`  ${(f.size / 1048576).toFixed(2).padStart(6)} MB  ${f.file}`)
if (found.length > baseline) { console.error(`FAIL heavy-image-ratchet: ${found.length} heavy images, baseline ${baseline}. Shrink ${found.length - baseline} or justify a new baseline in this file.`); process.exit(1) }
