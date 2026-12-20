// games/data/bengkel-accessories.js: the Accessories Library of Bengkel Balok (PRD-97, owner 2026-12-20).
// A registry of categories, each a list of items. Phase 1 ships one category, the 12 basic shapes. Later categories
// (gitar, topi, kacamata, mahkota, sayap, sepatu, ...) are added with register() and need no editor change.
//
// An item is { id, name, color, w, h } plus ONE way to draw it, centred on 0,0 in a w x h box (canvas px):
//   path(ctx, w, h)          builds a path only; the editor fills it with the accessory's own colour and outlines it
//   draw(ctx, w, h, color)   draws everything itself (a picture made of several parts)
//   src: 'url'               an image; drawn with drawImage once loaded (the owner's asset files, later)
// w, h = the default size in cells. color = the default '#rrggbb'; each placed accessory keeps its own colour.
;(function () {
  'use strict'
  if (globalThis.BengkelAccessories) return

  // a path built in a unit box (-1..1) and scaled to w x h; the transform is undone before the caller strokes it,
  // so the outline keeps its width
  function unit(ctx, w, h, build) {
    ctx.save(); ctx.scale(w / 2, h / 2); ctx.beginPath(); build(ctx); ctx.restore()
  }
  function polygon(points) {
    return (ctx, w, h) => unit(ctx, w, h, c => { points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath() })
  }
  function regular(n, start) {
    const points = []
    for (let i = 0; i < n; i++) { const a = start + i * 2 * Math.PI / n; points.push([Math.cos(a), Math.sin(a)]) }
    return polygon(points)
  }
  function star(points, inner) {
    const list = []
    for (let i = 0; i < points * 2; i++) {
      const a = -Math.PI / 2 + i * Math.PI / points, r = i % 2 ? inner : 1
      list.push([r * Math.cos(a), r * Math.sin(a)])
    }
    return polygon(list)
  }
  // crescent: the outer circle (r 1) minus an inner circle (r .85) moved .45 to the right, drawn as two arcs
  const CR = { r: .85, d: .45 }
  CR.x = (CR.d * CR.d + 1 - CR.r * CR.r) / (2 * CR.d)
  CR.a = Math.atan2(Math.sqrt(1 - CR.x * CR.x), CR.x)
  CR.b = Math.atan2(Math.sqrt(1 - CR.x * CR.x), CR.x - CR.d)

  const SHAPES = [
    { id: 'circle', name: 'Lingkaran', color: '#e63946', w: 1, h: 1, path: (ctx, w, h) => { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2) } },
    { id: 'triangle', name: 'Segitiga', color: '#f4a261', w: 1, h: 1, path: polygon([[0, -1], [1, 1], [-1, 1]]) },
    { id: 'square', name: 'Persegi', color: '#f4c430', w: 1, h: 1, path: polygon([[-1, -1], [1, -1], [1, 1], [-1, 1]]) },
    { id: 'rectangle', name: 'Persegi panjang', color: '#2a9d8f', w: 1.6, h: 1, path: polygon([[-1, -1], [1, -1], [1, 1], [-1, 1]]) },
    { id: 'star', name: 'Bintang', color: '#f4c430', w: 1.1, h: 1.1, path: star(5, .45) },
    { id: 'oval', name: 'Oval', color: '#1e7a3c', w: 1.4, h: .9, path: (ctx, w, h) => { ctx.beginPath(); ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2) } },
    { id: 'diamond', name: 'Belah ketupat', color: '#c2410c', w: 1, h: 1.2, path: polygon([[0, -1], [1, 0], [0, 1], [-1, 0]]) },
    { id: 'pentagon', name: 'Segi lima', color: '#2563eb', w: 1, h: 1, path: regular(5, -Math.PI / 2) },
    { id: 'hexagon', name: 'Segi enam', color: '#0f766e', w: 1, h: 1, path: regular(6, 0) },
    { id: 'heart', name: 'Hati', color: '#e11d48', w: 1, h: 1, path: (ctx, w, h) => unit(ctx, w, h, c => {
      c.moveTo(0, .95); c.bezierCurveTo(-1.35, .05, -1.05, -1.15, 0, -.45); c.bezierCurveTo(1.05, -1.15, 1.35, .05, 0, .95); c.closePath()
    }) },
    { id: 'crescent', name: 'Bulan sabit', color: '#eab308', w: 1, h: 1, path: (ctx, w, h) => unit(ctx, w, h, c => {
      c.arc(0, 0, 1, CR.a, 2 * Math.PI - CR.a); c.arc(CR.d, 0, CR.r, -CR.b, CR.b, true); c.closePath()
    }) },
    { id: 'semicircle', name: 'Setengah lingkaran', color: '#dc2626', w: 1.2, h: .6, path: (ctx, w, h) => {
      ctx.beginPath(); ctx.ellipse(0, h / 2, w / 2, h, 0, Math.PI, 2 * Math.PI); ctx.closePath()
    } }
  ]

  const categories = [{ id: 'shapes', name: 'Bentuk dasar', items: SHAPES }]
  const valid = item => item && typeof item.id === 'string' && /^[a-z0-9-]{1,40}$/.test(item.id) && typeof item.name === 'string' &&
    (typeof item.path === 'function' || typeof item.draw === 'function' || typeof item.src === 'string')

  globalThis.BengkelAccessories = {
    categories: () => categories.map(c => ({ id: c.id, name: c.name })),
    items: id => (categories.find(c => c.id === id)?.items || []).slice(),
    get: id => { for (const c of categories) { const item = c.items.find(i => i.id === id); if (item) return item } return null },
    // add a category (or more items to one with the same id). Items need an id, a name and path, draw or src.
    register(category) {
      if (!category || typeof category.id !== 'string' || !Array.isArray(category.items)) return false
      const items = category.items.filter(valid).map(item => ({ color: '#c2410c', w: 1, h: 1, ...item }))
      const old = categories.find(c => c.id === category.id)
      if (old) old.items = old.items.filter(i => !items.some(n => n.id === i.id)).concat(items)
      else categories.push({ id: category.id, name: String(category.name || category.id), items })
      return true
    }
  }
})()
