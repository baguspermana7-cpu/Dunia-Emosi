#!/usr/bin/env node
// PRD-63 63D D5: parent dashboard insight blocks. Pure node: learning-log.js + dash-insight.js run against a fake
// window, a fake localStorage and a hand-built 5-week log. `--mutate` shifts one day key by 8 days: law 1 must fail.
// Usage: node tools/test-prd63d-dash.mjs [--mutate]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
const MUTATE = process.argv.includes('--mutate')

// "today" = 2026-12-05 12:00 local. Date.now is pinned; the code under test reads it for every window.
const NOW = new Date(2026, 11, 5, 12).getTime()
Date.now = () => NOW
const dk = back => { const d = new Date(NOW - back * 864e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) }

// Hand-built log. Week buckets (7 days ending today), oldest first:
//   w0 11-08..11-14: 3/3 + 2/1 -> 5 answers 4 right      w1 11-15..11-21: nothing -> rate null
//   w2 11-22..11-28: 5/2                                  w3 11-29..12-05: 6/4 + 4/4 -> 10 answers 8 right
//   11-03 (5th week, outside weeks(4)): 9/9, must not count.
const days = {}
days[dk(0)] = { 'kuis|matematika|add-1': [6, 4, 0, 0] }          // 12-05
days[dk(4)] = { 'kuis|matematika|kurang': [4, 4, 0, 0] }         // 12-01
days[dk(10)] = { 'kuis|matematika|add-1': [5, 2, 0, 0] }         // 11-25
days[dk(21)] = { 'kuis|matematika|add-1': [3, 3, 0, 0] }         // 11-14
days[dk(25)] = { 'kuis|matematika|add-1': [2, 1, 0, 0] }         // 11-10
days[dk(32)] = { 'kuis|matematika|kali-x': [9, 9, 0, 0] }        // 11-03
if (MUTATE) { days[dk(2)] = days[dk(10)]; delete days[dk(10)] }   // 11-25 -> 12-03: w2 loses 5, w3 gains 5

const recent = []
for (let i = 0; i < 25; i++) recent.push([NOW - (25 - i) * 1000, 'kuis', 'matematika', i % 2 ? 'add-1' : 'kurang', 'q' + i, i % 5 === 0, 1, null, null])

const store = { 'dunia-learn-log': JSON.stringify({ v: 1, days, recent }) }
const localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) } }

// Fake review queue: today = day 20000; 3 items due (<= 20000), 2 not.
const items = {
  a: { d: 'matematika', a: 7, b: 5, op: '+', step: 0, due: 19999, shown: -1 },
  b: { d: 'matematika', a: 9, b: 4, op: '-', step: 0, due: 20000, shown: -1 },
  c: { d: 'matematika', a: 3, b: 6, op: 'x', step: 1, due: 19990, shown: -1 },
  d: { d: 'matematika', a: 8, b: 8, op: '+', step: 0, due: 20001, shown: -1 },
  e: { d: 'matematika', a: 1, b: 2, op: '+', step: 2, due: 20009, shown: -1 }
}
const DuniaReview = { _today: () => 20000, items: () => items, due: () => Object.keys(items).filter(k => items[k].due <= 20000) }
const expectedDue = Object.values(items).filter(it => it.due <= 20000).length

// --- minimal DOM so render() can run (createElement / textContent only) ---
class N {
  constructor (tag) { this.tag = tag; this.children = []; this.style = {}; this.className = ''; this.id = ''; this._text = ''; this.parentNode = null }
  set textContent (v) { this._text = String(v); this.children = [] }
  get textContent () { return this._text + this.children.map(c => c.textContent).join('') }
  appendChild (c) { c.parentNode = this; this.children.push(c); return c }
  removeChild (c) { this.children = this.children.filter(x => x !== c); c.parentNode = null; return c }
  insertBefore (c, ref) { c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c }
  get firstChild () { return this.children[0] || null }
  get nextSibling () { if (!this.parentNode) return null; const s = this.parentNode.children; return s[s.indexOf(this) + 1] || null }
}
const root = new N('div'), learn = new N('div'); learn.id = 'dash-learn'; root.appendChild(learn)
const head = new N('head')
const all = () => { const out = []; (function w (n) { out.push(n); n.children.forEach(w) })(root); head.children.forEach(c => out.push(c)); return out }
const document = { createElement: t => new N(t), head, getElementById: id => all().find(n => n.id === id) || null }

const win = { DuniaReview, document }
const run = f => new Function('window', 'document', 'localStorage', src(f))(win, document, localStorage)
run('games/data/learning-log.js')
run('games/hub/dash-insight.js')

let fail = 0
const law = (name, cond, detail) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + detail)); if (!cond) fail++ }

// 1. weeks(4)
const ws = win.LearningLog.weeks(4)
const got = ws.map(w => w.answers + '/' + w.right).join(' ')
const want = '5/4 0/0 5/2 10/8'
law('1 weeks(4) = [5/4, 0/0, 5/2, 10/8] oldest first', got === want && ws.length === 4, `got "${got}" want "${want}"`)
law('1 empty week has rate null, others rate = right/answers', ws[1].rate === null && ws[0].rate === 0.8 && ws[2].rate === 0.4 && ws[3].rate === 0.8, JSON.stringify(ws.map(w => w.rate)))
law('1 week starts are oldest first', ws[0].from === '2026-11-08' && ws[3].from === '2026-11-29', ws.map(w => w.from).join(','))

const m = win.DashInsight.model()
// 2. wrong
const nums = m.wrong.map(r => +r.item.slice(1))
law('2 wrong has at most 10 rows (here exactly 10)', m.wrong.length <= 10 && m.wrong.length === 10, 'length ' + m.wrong.length)
law('2 wrong rows are the wrong ones, newest first', JSON.stringify(nums) === JSON.stringify([24, 23, 22, 21, 19, 18, 17, 16, 14, 13]), JSON.stringify(nums))
law('2 wrong rows carry a skill label and game', m.wrong.every(r => r.skill && r.game === 'kuis'), JSON.stringify(m.wrong[0]))
// 3. never
law('3 never lists a catalog skill with no answers (Membaca jam)', m.never.includes('Membaca jam'), JSON.stringify(m.never))
law('3 never omits skills with answers (Penjumlahan, Pengurangan, Perkalian)', !['Penjumlahan', 'Pengurangan', 'Perkalian'].some(s => m.never.includes(s)), JSON.stringify(m.never))
law('3 never has no duplicate labels', new Set(m.never).size === m.never.length, JSON.stringify(m.never))
// 4. due
law(`4 due = ${expectedDue} items with due <= today`, m.due === expectedDue && m.dueItems.length === expectedDue && m.dueItems.includes('7 + 5'), JSON.stringify({ due: m.due, dueItems: m.dueItems }))
// render
win.DashInsight.render()
const host = document.getElementById('dash-insight')
const txt = host ? host.textContent : ''
law('render: host right after #dash-learn, 4 blocks, texts present', !!host && learn.nextSibling === host && host.children.length === 4 && /Tren 4 minggu/.test(txt) && /80% \(8 dari 10\)/.test(txt) && /belum ada/.test(txt) && /Membaca jam/.test(txt), 'text: ' + txt.slice(0, 120))
win.DashInsight.render()
law('render twice does not stack blocks', all().filter(n => n.id === 'dash-insight').length === 1 && host.children.length === 4, 'blocks ' + host.children.length)

console.log(fail ? `FAIL: ${fail} law(s) failed${MUTATE ? ' (expected under --mutate)' : ''}` : 'ALL LAWS PASS')
process.exit(fail ? 1 : 0)
