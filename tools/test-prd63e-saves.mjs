// PRD-63 63E E7: four global save keys (mp_best, train-stickers, train-badges, dunia-tour-save-v1) are per child.
// Pure node. Usage: node tools/test-prd63e-saves.mjs [--ref <git-ref>]
//   --ref HEAD  runs law 1 (static) against the committed files of that ref; laws 2-3 always use the working tree
//   save-engine.js, so with --ref only law 1 is judged (exit code follows it).
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const refIdx = process.argv.indexOf('--ref')
const ref = refIdx > 0 ? process.argv[refIdx + 1] : null
const FILES = ['games/kuis-matematika.html', 'games/obstacle-engine.js', 'games/balapan-kereta.html',
  'games/reward-gallery.js', 'games/data/reward-book.js', 'games/data/battle-modes.js']
const KEYS = ['mp_best', 'train-stickers', 'train-badges', 'dunia-tour-save-v1']
const src = f => ref ? execFileSync('git', ['show', `${ref}:${f}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 })
  : readFileSync(join(root, f), 'utf8')

let failed = 0
const fail = m => { failed++; console.log('FAIL ' + m) }
const ok = m => console.log('ok   ' + m)

// ── Law 1: static ─────────────────────────────────────────────────────────────
const direct = new RegExp(String.raw`localStorage\.(?:get|set|remove)Item\(\s*['"](${KEYS.join('|')})['"]`)
const guarded = /avatarScoped(?:Get|Set|Remove)\s*\?/
const bad = []
const allowed = []
for (const f of FILES) {
  src(f).split('\n').forEach((line, i) => {
    const m = direct.exec(line)
    if (!m) return
    const where = `${f}:${i + 1} [${m[1]}]`
    if (guarded.test(line)) allowed.push(`${where} guarded fallback (avatarScopedX ? avatarScopedX(..) : localStorage..)`)
    else bad.push(where + '  ' + line.trim().slice(0, 110))
  })
}
console.log(`law 1 (${ref ? 'ref ' + ref : 'working tree'}): ${bad.length} direct site(s), ${allowed.length} allowed`)
allowed.forEach(a => console.log('  allowed ' + a))
bad.forEach(b => console.log('  DIRECT  ' + b))
if (bad.length) fail('law 1: direct localStorage use of a per-child key remains')
else ok('law 1: no unguarded direct use of the four keys')

if (!ref) {
  // ── Laws 2-3: behaviour of the real save-engine.js ───────────────────────────
  const mkStore = () => {
    const m = new Map()
    return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)) }, removeItem: k => { m.delete(k) },
      has: k => m.has(k), _m: m }
  }
  const boot = () => {
    const ls = mkStore(), win = {}
    new Function('window', 'localStorage', 'sessionStorage', 'document', src('games/data/save-engine.js'))(win, ls, mkStore(), { addEventListener() {}, createElement() { return {} } })
    ls.setItem('dunia-players', JSON.stringify([{ animal: '🦁' }, { animal: '🐰' }]))
    const pick = i => ls.setItem('dunia-active-slot', JSON.stringify([i, 1]))
    return { ls, win, pick }
  }

  // law 2: per-child isolation
  {
    const { win, pick } = boot()
    pick(0) // lion = child A
    win.avatarScopedSet('train-stickers', JSON.stringify(['star-a']))
    pick(1) // rabbit = child B
    const b = win.avatarScopedGet('train-stickers')
    if (b === null) ok('law 2: child B does not see A value (read null)'); else fail('law 2: B read ' + b)
    pick(0)
    const a = win.avatarScopedGet('train-stickers')
    if (a === '["star-a"]') ok('law 2: back on A, value intact ' + a); else fail('law 2: A read ' + a)
  }

  // law 3: migration of the legacy global value
  {
    const { ls, win, pick } = boot()
    ls.setItem('mp_best', '42')
    pick(0)
    const first = win.avatarScopedGet('mp_best')
    const avKey = 'dunia-avatar-lion-mp_best'
    if (first === '42' && ls.getItem(avKey) === '42' && !ls.has('mp_best')) ok(`law 3: first read "42", ${avKey}="42", global key gone`)
    else fail(`law 3: first=${first} avatar=${ls.getItem(avKey)} globalPresent=${ls.has('mp_best')}`)
    pick(1)
    const b = win.avatarScopedGet('mp_best', 0)
    if (b === 0) ok('law 3: child B reads the fallback (0)'); else fail('law 3: B read ' + b)
  }
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
process.exit(failed ? 1 : 0)
