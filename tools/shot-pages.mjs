// Screenshot pages at phone and desktop size. Usage: QA_BASE=http://127.0.0.1:8089 node tools/shot-pages.mjs out-dir page.html[#hash] ...
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8089'
const [out, ...pages] = process.argv.slice(2)
const { default: puppeteer } = await import('puppeteer')
const { mkdirSync } = await import('node:fs')
mkdirSync(out, { recursive: true })
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
try {
  for (const p of pages) {
    for (const [w, h, tag] of [[390, 844, 'p'], [1280, 800, 'd']]) {
      const pg = await b.newPage()
      await pg.setViewport({ width: w, height: h, deviceScaleFactor: 1 })
      await pg.goto(`${BASE}/games/${p}`, { waitUntil: 'networkidle2', timeout: 30000 })
      await new Promise(r => setTimeout(r, 1500))
      const name = p.replace(/[^a-z0-9]+/gi, '_')
      await pg.screenshot({ path: `${out}/${name}-${tag}.png`, fullPage: false })
      await pg.close()
    }
    console.log('shot', p)
  }
} finally { await b.close() }
