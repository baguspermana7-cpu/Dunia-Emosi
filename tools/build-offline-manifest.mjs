#!/usr/bin/env node
// build-offline-manifest — PRD-23 (docs/prd/PRD-23-indikator-siap-luring-per.md). Writes
// games/data/offline-manifest.json: for every game tile on the beranda map (index.html .wmap-node#gtile-*), the files
// that game needs to open with no internet, as the browser requests them (root-relative, ?v= token kept, because the
// service worker caches by exact URL):
//   - the page the tile opens (a hub game = index.html) and every local file the page names statically: <script src>,
//     <link href> (stylesheet, preload, icon, manifest), <img src>, <source src>, <audio src>, <video src|poster>
//   - a page that loads save-engine.js also gets the modules save-engine's loader brings in (dunia-bus.js ...)
//   - the files the game asked for while it ran, from games/data/offline-runtime.json (tools/record-offline-runtime.mjs)
// A page that only wraps a game served elsewhere (an <iframe>) is left out: it cannot open offline from this cache.
// Film tiles are left out: film games have their own "Siapkan Offline" (games/film-offline.js).
//   node tools/build-offline-manifest.mjs           write the file
//   node tools/build-offline-manifest.mjs --check   exit 1 when the file differs from a fresh build (CI)
import fs from 'node:fs'
import path from 'node:path'
const ROOT = path.resolve(new URL('.', import.meta.url).pathname, '..')
const OUT = path.join(ROOT, 'games/data/offline-manifest.json')
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8')
const index = read('index.html'), gamejs = read('game.js')
const TOKEN = (index.match(/save-engine\.js\?v=([^"']+)/) || [, ''])[1]
const RUNTIME = fs.existsSync(path.join(ROOT, 'games/data/offline-runtime.json')) ? JSON.parse(read('games/data/offline-runtime.json')).games : {}

function refs (page) {
  const html = read(page).replace(/<!--[\s\S]*?-->/g, '')
  const dir = path.posix.dirname(page), out = new Set([page])
  const re = /<(script|link|img|source|audio|video)\b[^>]*?\s(src|href|poster)=["']([^"']+)["']/gi
  let m
  while ((m = re.exec(html))) {
    const [, tag, attr, raw] = m
    if (/^(https?:|data:|blob:|mailto:|#|javascript:)/i.test(raw) || raw.startsWith('//')) continue
    if (tag.toLowerCase() === 'link' && attr === 'href' && !/rel=["'](stylesheet|preload|modulepreload|icon|apple-touch-icon|manifest)["']/i.test(m[0])) continue
    const [p, q] = raw.split('?'), abs = path.posix.normalize(path.posix.join(dir, p))
    if (abs.startsWith('..') || !fs.existsSync(path.join(ROOT, abs)) || fs.statSync(path.join(ROOT, abs)).isDirectory()) continue
    out.add(abs + (q ? '?' + q : ''))
  }
  // save-engine's late loader (games/data/save-engine.js DuniaEmit): same folder and ?v= token as save-engine itself
  const se = [...out].find(u => /games\/data\/save-engine\.js/.test(u))
  if (se) {
    const lazy = (read('games/data/save-engine.js').match(/const files = \[([^\]]+)\]/) || [, ''])[1].match(/'([^']+\.js)'/g) || []
    const q = se.includes('?') ? se.slice(se.indexOf('?')) : ''
    lazy.forEach(f => { const n = f.slice(1, -1); if (fs.existsSync(path.join(ROOT, 'games/data', n))) out.add('games/data/' + n + q) })
  }
  // freeze-watchdog.js loads telemetry.js beside itself (PRD-07)
  const wd = [...out].find(u => /games\/data\/freeze-watchdog\.js/.test(u))
  if (wd) out.add(wd.replace('freeze-watchdog.js', 'telemetry.js'))
  return [...out].sort()
}

// media bytes in a folder (-1: not a folder), measured once
const FOLDER = new Map()
function folderSize (d) {
  if (FOLDER.has(d)) return FOLDER.get(d)
  let sz = -1
  const abs = path.join(ROOT, d)
  if (!d.startsWith('..') && fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
    sz = 0
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) if (e.isFile() && /\.(webp|png|jpg|svg|webm|mp3|ogg|m4a)$/.test(e.name)) sz += fs.statSync(path.join(abs, e.name)).size
  }
  FOLDER.set(d, sz)
  return sz
}
const games = {}
const tileRe = /<div class="wmap-node"[^>]*\bid="gtile-([^"]+)"[^>]*onclick="([^"]*)"/g
let t
while ((t = tileRe.exec(index))) {
  const [, id, onclick] = t
  if (/^film-/.test(id)) continue
  let nav = onclick.match(/location\.href='([^']+)'/)
  // a tile that calls a game.js function which itself leaves the hub (openGymGame -> games/gym-pokemon.html)
  const fn = !nav && onclick.match(/(\w+)\(\)\s*$/)
  if (fn) { const body = (gamejs.match(new RegExp('function ' + fn[1] + '\\s*\\([^)]*\\)\\s*\\{([\\s\\S]*?)\\n\\}')) || [, ''])[1]; const go = body.match(/location\.href\s*=\s*'(games\/[^']+)'/); if (go) nav = go }
  const page = nav ? nav[1] : 'index.html'
  const file = page.split('?')[0]
  if (!fs.existsSync(path.join(ROOT, file))) continue
  if (/<iframe\b[^>]*\ssrc=/i.test(read(file))) continue   // a wrapper around a game served elsewhere (blippi -> /game1/): cannot be offline from here
  const files = refs(file)
  // exact URLs (the worker caches by URL, query included) and bare paths (a folder taken whole skips a file already
  // listed under any query)
  const seen = new Set(files), bare = new Set(files.map(f => f.split('?')[0]))
  const put = (g, byPath) => { if (seen.has(g) || seen.has(decodeURI(g)) || (byPath && bare.has(g))) return; seen.add(g); bare.add(g.split('?')[0]); files.push(g) }
  if (page !== file) files.splice(files.indexOf(file), 1, page)   // the page as the tile opens it (its query kept)
  // the files the game asks for while it runs, recorded by tools/record-offline-runtime.mjs ({v} = the release token)
  ;(RUNTIME[id] || []).forEach(u => {
    const f = u.split('{v}').join(TOKEN), disk = path.join(ROOT, decodeURIComponent(f.split('?')[0]))
    if (!fs.existsSync(disk) || fs.statSync(disk).isDirectory()) return   // asked for but not in the tree (favicon.ico 404)
    put(f)
    // a game that picks one of a numbered family at random (deck-chair-3.webp, creatures/033.webp) may pick another
    // next time: the whole family comes along (same folder, same stem, same query)
    const [fp, fq] = f.split('?'), m = fp.match(/^(.*\/)([^/]*?)(-?\d+)?(\.(?:webp|png|jpg|svg))$/)
    if (m) {
      const stem = m[3] ? m[2] : /^\d+$/.test(m[2]) ? '' : m[2], re = stem ? new RegExp('^' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(-?\\d+)?' + m[4].replace('.', '\\.') + '$') : new RegExp('^\\d+' + m[4].replace('.', '\\.') + '$')
      fs.readdirSync(path.join(ROOT, decodeURIComponent(m[1]))).filter(n => re.test(n)).forEach(n => put(m[1] + n + (fq ? '?' + fq : '')))
    }
  })
  // a game that draws many pictures from one folder (Timmy's props: 24 of 277 in one run) picks others next time:
  // a folder with 8 or more recorded pictures comes along whole
  // (pictures and sounds: ejaan-inggris says one of 330 words)
  const MEDIA = /\.(webp|png|jpg|svg|webm|mp3|ogg|m4a)$/
  const take = d => {
    const dir = path.join(ROOT, decodeURIComponent(d)); if (!fs.existsSync(dir)) return
    fs.readdirSync(dir).filter(n => MEDIA.test(n) && fs.statSync(path.join(dir, n)).isFile()).forEach(n => put(d + n, true))
  }
  const per = {}
  ;(RUNTIME[id] || []).forEach(u => { const m = u.split('?')[0].match(/^(.*\/)[^/]+\.(?:webp|png|jpg|svg|webm|mp3|ogg|m4a)$/); if (m) per[m[1]] = (per[m[1]] || 0) + 1 })
  Object.keys(per).filter(d => per[d] >= 8).forEach(take)
  // a folder the game's own code names ('assets/db/lib/mojo-chase/props/' + name) is where it builds file names:
  // small ones (<= 1 MB) come along whole, so a part of the game the recorder did not reach still has its art
  // (bigger folders - 25 MB of train backdrops, 150 MB of monster animation - stay out; the gate lists what was missed)
  files.filter(f => /\.(js|html)$/.test(f.split('?')[0])).forEach(f => {
    const src = path.join(ROOT, decodeURIComponent(f.split('?')[0])); if (!fs.existsSync(src)) return
    const txt = fs.readFileSync(src, 'utf8'), re = /['"`]((?:\.\.\/|\.\/)*assets\/[\w./-]+\/)/g
    let m
    while ((m = re.exec(txt))) {
      for (const b of [path.posix.dirname(f.split('?')[0]), path.posix.dirname(file), '.']) {
        const d = path.posix.normalize(path.posix.join(b, m[1])), sz = folderSize(d)
        if (sz < 0) continue
        if (sz <= 1e6) take(d.endsWith('/') ? d : d + '/')
        break
      }
    }
  })
  // a data file the code loads by name (Bengkel Balok fetches 'assets/bengkel-balok/manifest.json'; without it the
  // stamp catalogue said "Katalog tidak tersedia" offline, found 2026-12-15)
  files.filter(f => /\.(js|html)$/.test(f.split('?')[0])).forEach(f => {
    const src = path.join(ROOT, decodeURIComponent(f.split('?')[0])); if (!fs.existsSync(src)) return
    const txt = fs.readFileSync(src, 'utf8'), re = /['"`]((?:\.\.\/|\.\/)*assets\/[\w./-]+\.json)['"`]/g
    let m
    while ((m = re.exec(txt))) {
      for (const b of [path.posix.dirname(f.split('?')[0]), path.posix.dirname(file), '.']) {
        const d = path.posix.normalize(path.posix.join(b, m[1]))
        if (fs.existsSync(path.join(ROOT, d))) { put(d, true); break }
      }
    }
  })
  // an atlas a data file names in full (Bengkel Balok's picture faces, games/data/bengkel-faces.js: two lossless WebP
  // atlases, 3.1 MB, too big for the whole-folder rule above; without them the B and C faces draw nothing offline)
  // PRD-97 phase 2: the accessory pictures (games/data/bengkel-accessories-sheet1.js, 100 WebP, 1.0 MB, named in full as
  // '../assets/bengkel-aksesori/<id>.webp') come the same way; their folder also holds the source strips, never loaded
  files.filter(f => /bengkel-(?:faces|accessories-sheet1)\.js$/.test(f.split('?')[0])).forEach(f => {
    const txt = fs.readFileSync(path.join(ROOT, decodeURIComponent(f.split('?')[0])), 'utf8'), re = /['"`]((?:\.\.\/)*assets\/[\w./-]+\.webp)['"`]/g
    let m
    while ((m = re.exec(txt))) { const d = path.posix.join(path.posix.dirname(file), m[1]); if (fs.existsSync(path.join(ROOT, d))) put(d, true) }
  })
  games[id] = { page, files: files.sort() }
}
// PRD-60: English Adventure has no beranda tile (it opens from G27 and G28), so no loop above reaches it. Listed here so
// "Unduh semua game" takes it too: its page, every corpus unit, every picture and every spoken key word, with the
// same ?v= token the page asks with (games/english/english-page.js warm()).
{
  const page = 'games/english-adventure.html', q = TOKEN ? '?v=' + TOKEN : '', set = new Set(refs(page))
  refs('games/english-kosakata.html').forEach(f => set.add(f)); set.add('games/english-kosakata.html')   // PRD-60 section 27: Kosakata shares the pack (same pictures and clips)
  fs.readdirSync(path.join(ROOT, 'games/data/english-corpus')).filter(n => n.endsWith('.js')).forEach(n => set.add('games/data/english-corpus/' + n + q))
  const load = (f, name) => { const w = {}; w.window = w; new Function('window', 'globalThis', read(f))(w, w); return w[name] || {} }
  Object.values(load('games/data/english-pics.js', 'EnglishPics')).forEach(v => set.add(v[0] + q))
  if (fs.existsSync(path.join(ROOT, 'games/data/english-audio.js'))) Object.values(load('games/data/english-audio.js', 'EnglishAudio')).forEach(v => set.add(v + q))
  ;(read('games/english/english-page.js').match(/'assets\/[\w./-]+\.webp'/g) || []).forEach(s => set.add(s.slice(1, -1) + q))   // topic badges named in the page code
  ;(read('games/english/english-art.js').match(/'assets\/[\w./-]+\.webp'/g) || []).forEach(s => set.add(s.slice(1, -1) + q))   // PRD-60 section 25: pictures named by the scene builder
  for (const f of set) if (!fs.existsSync(path.join(ROOT, f.split('?')[0]))) throw new Error('english: listed but not on disk: ' + f)
  games.english = { page, files: [...set].sort() }
}
const all = new Set(Object.values(games).flatMap(g => g.files.map(f => decodeURIComponent(f.split('?')[0]))))
const bytes = [...all].reduce((n, f) => n + fs.statSync(path.join(ROOT, f)).size, 0)
const json = JSON.stringify({ about: 'PRD-23: files each beranda game needs offline. Built by tools/build-offline-manifest.mjs; do not edit.', bytes, games }, null, 1) + '\n'
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''
  if (cur !== json) { console.log('offline-manifest: STALE — run node tools/build-offline-manifest.mjs'); process.exit(1) }
  console.log(`offline-manifest: fresh (${Object.keys(games).length} games)`)
} else {
  fs.writeFileSync(OUT, json)
  console.log(`offline-manifest: ${Object.keys(games).length} games, ${new Set(Object.values(games).flatMap(g => g.files)).size} distinct files`)
}
