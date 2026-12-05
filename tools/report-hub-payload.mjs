#!/usr/bin/env node
// PRD-63 E8: what the hub (index.html) downloads as script. Report only, always exits 0.
// Lists every <script src> in index.html (the ?v= token stripped), adds up the file sizes in bytes, and splits them into
// defer/async (does not block parsing) and blocking. Remote and missing files are listed apart and not summed.
// Run: node tools/report-hub-payload.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '')
const scripts = []
const remote = []
const missing = []
for (const m of html.matchAll(/<script\b([^>]*)>/gi)) {
  const attrs = m[1]
  const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs)
  if (!src) continue
  const url = src[1].split('?')[0].split('#')[0]
  const mode = /\bdefer\b/i.test(attrs) ? 'defer' : /\basync\b/i.test(attrs) ? 'async' : /\btype\s*=\s*["']module["']/i.test(attrs) ? 'defer' : 'blocking'
  if (/^(?:https?:)?\/\//i.test(url)) { remote.push(url); continue }
  const file = path.join(root, url.replace(/^\//, ''))
  if (!fs.existsSync(file)) { missing.push(url); continue }
  scripts.push({ url, mode, size: fs.statSync(file).size })
}
const sum = list => list.reduce((s, x) => s + x.size, 0)
const kb = n => (n / 1024).toFixed(1) + ' KB'
const nonBlocking = scripts.filter(s => s.mode !== 'blocking')
const blocking = scripts.filter(s => s.mode === 'blocking')
console.log(`hub payload (index.html): ${scripts.length} local scripts, ${sum(scripts)} bytes (${kb(sum(scripts))})`)
console.log(`  defer/async: ${nonBlocking.length} scripts, ${sum(nonBlocking)} bytes (${kb(sum(nonBlocking))})`)
console.log(`  blocking:    ${blocking.length} scripts, ${sum(blocking)} bytes (${kb(sum(blocking))})`)
if (remote.length) console.log(`  remote (not summed): ${remote.join(', ')}`)
if (missing.length) console.log(`  missing on disk (not summed): ${missing.join(', ')}`)
console.log('10 largest:')
for (const s of [...scripts].sort((a, b) => b.size - a.size).slice(0, 10)) console.log(`  ${String(s.size).padStart(9)} bytes  ${s.mode.padEnd(8)} ${s.url}`)
