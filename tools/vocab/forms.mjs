// Word forms an example sentence may use for a taught word (law B3): the word itself, the inflections step 01
// folded into it, the forms the meaning-B pass marked as inflections, and regular -s/-ed/-ing/-er/-est forms.
export function regular (w) {
  const f = new Set([w])
  const cv = /[^aeiou][aeiou][^aeiouwxy]$/.test(w) && w.length <= 4
  if (/(s|x|z|ch|sh)$/.test(w)) f.add(w + 'es'); else if (/[^aeiou]y$/.test(w)) f.add(w.slice(0, -1) + 'ies'); else f.add(w + 's')
  if (/e$/.test(w)) { f.add(w + 'd'); f.add(w.slice(0, -1) + 'ing'); f.add(w + 'r'); f.add(w + 'st') }
  else if (/[^aeiou]y$/.test(w)) { f.add(w.slice(0, -1) + 'ied'); f.add(w + 'ing'); f.add(w.slice(0, -1) + 'ier'); f.add(w.slice(0, -1) + 'iest') }
  else {
    f.add(w + 'ed'); f.add(w + 'ing'); f.add(w + 'er'); f.add(w + 'est')
    if (cv) { const d = w + w.slice(-1); f.add(d + 'ed'); f.add(d + 'ing'); f.add(d + 'er'); f.add(d + 'est') }
  }
  if (/ie$/.test(w)) f.add(w.slice(0, -2) + 'ying')
  return f
}
export function inflections (w, recorded) {
  const f = regular(w)
  for (const r of recorded || []) f.add(r)
  return [...f]
}
// the form the example actually uses ('' when none): whole word, case-insensitive; "n't" / "'s" split off
export function exampleForm (ex, forms) {
  const toks = String(ex).toLowerCase().replace(/n't\b/g, ' not').replace(/'(s|re|ll|ve|d|m)\b/g, ' ').split(/[^a-z-]+/).filter(Boolean)
  const set = new Set(forms.map(s => s.toLowerCase()))
  for (const t of toks) { if (set.has(t)) return t; for (const p of t.split('-')) if (set.has(p)) return p }
  return ''
}
