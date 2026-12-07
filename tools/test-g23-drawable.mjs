#!/usr/bin/env node
// Zero-emoji law for the runner question pools (games/data/g23-question-engine.js). CI 2026-12-07 failed on a bare
// 🦗 in pokemon-run: a question whose emoji the page cannot draw (no EmojiMap entry, or a 'lib:' picture, which the
// Pokémon games never use) left the emoji on screen. Run: node tools/test-g23-drawable.mjs
//   D1 on every page that uses the pools (pokemon-run: G23, pokemon-bawah-laut: G24), every picked question at every
//      level and difficulty has only drawable emoji (EmojiMap.spec(ch) not null) in its text, answer and options
//   D2 the pools stay big: at least 50 questions per pick
import fs from 'node:fs'
import vm from 'node:vm'
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const EMO = /\p{Extended_Pictographic}/gu
for (const [page, fn] of [['pokemon-run', 'G23_pickQuestions'], ['pokemon-bawah-laut', 'G24_pickQuestions']]) {
  const ctx = { location: { pathname: '/games/' + page + '.html' }, console, Math }
  ctx.window = ctx
  vm.createContext(ctx)
  for (const f of ['emoji-map.js', 'ui-sprites.js', 'g23-question-engine.js']) vm.runInContext(fs.readFileSync('games/data/' + f, 'utf8'), ctx)
  const M = ctx.EmojiMap, bad = new Set()
  let smallest = 1e9
  for (const diff of ['easy', 'medium', 'hard']) for (let level = 1; level <= 40; level++) {
    const qs = ctx[fn](level, diff)
    smallest = Math.min(smallest, qs.length)
    for (const q of qs) for (const t of [q.q, q.ans, ...(q.wrong || [])]) for (const e of String(t).match(EMO) || []) if (!M.spec(e)) bad.add(e)
  }
  ok(!bad.size, `D1 ${page}: emoji the page cannot draw in a picked question: ${bad.size} ${[...bad].join(' ')}`)
  ok(smallest >= 50, `D2 ${page}: smallest pick ${smallest} questions (want >= 50)`)
}
console.log(`test-g23-drawable: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
