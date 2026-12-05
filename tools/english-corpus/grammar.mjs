/* PRD-60 corpus grammar: everything a template may need to stay grammatical.
 * Nothing here guesses: a form that does not exist (plural of a mass noun, "a" before
 * a mass noun, an unknown slot) THROWS, so a bad template stops the build instead of
 * shipping an odd sentence. */

const AN_EXC = /^(hour|honest|honor|heir|x-?ray|mri|sms|fm\b)/i
const A_EXC = /^(uni|use|usu|eu|one|once|uti|ura|uro)/i
export function art (word) {
  if (AN_EXC.test(word)) return 'an'
  if (A_EXC.test(word)) return 'a'
  return /^[aeiou]/i.test(word) ? 'an' : 'a'
}

const PL_IRR = { man: 'men', woman: 'women', child: 'children', foot: 'feet', tooth: 'teeth', person: 'people',
  fish: 'fish', sheep: 'sheep', mouse: 'mice', leaf: 'leaves', knife: 'knives', shelf: 'shelves', wife: 'wives',
  potato: 'potatoes', tomato: 'tomatoes', mango: 'mangoes', hero: 'heroes', bus: 'buses', glass: 'glasses',
  dress: 'dresses', class: 'classes', box: 'boxes', watch: 'watches', brush: 'brushes', sandwich: 'sandwiches',
  address: 'addresses', lunch: 'lunches', bench: 'benches', wish: 'wishes', dish: 'dishes', tax: 'taxes',
  glasses: 'glasses', jeans: 'jeans', scissors: 'scissors', pants: 'pants', shorts: 'shorts' }
export function plural (w) {
  const parts = w.split(' '), last = parts.pop()
  let p
  if (PL_IRR[last]) p = PL_IRR[last]
  else if (/[^aeiou]y$/.test(last)) p = last.slice(0, -1) + 'ies'
  else if (/(s|x|z|ch|sh)$/.test(last)) p = last + 'es'
  else p = last + 's'
  return parts.concat(p).join(' ')
}

const V3_IRR = { have: 'has', be: 'is', do: 'does', go: 'goes' }
export function thirdS (v) {
  if (V3_IRR[v]) return V3_IRR[v]
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies'
  if (/(s|x|z|ch|sh|o)$/.test(v)) return v + 'es'
  return v + 's'
}
const NO_DOUBLE = new Set(['open', 'visit', 'listen', 'happen', 'offer', 'enter', 'order', 'answer'])
export function gerund (v) {
  if (v === 'be') return 'being'
  if (/ie$/.test(v)) return v.slice(0, -2) + 'ying'
  if (/[^e]e$/.test(v) && !/(ee|oe|ye)$/.test(v)) return v.slice(0, -1) + 'ing'
  if (!NO_DOUBLE.has(v) && /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(v)) return v + v.slice(-1) + 'ing'
  return v + 'ing'
}
export function pastRegular (v) {
  if (/e$/.test(v)) return v + 'd'
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied'
  if (!NO_DOUBLE.has(v) && /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(v)) return v + v.slice(-1) + 'ed'
  return v + 'ed'
}

/* ── entries from compact strings ──────────────────────────────────────── */
const parts = (s) => s.split('|')
const flagsOf = (f = '') => ({ k: f.includes('k'), a: f.includes('a'), m: f.includes('m'), c: f.includes('c'), tg: f.replace(/[^0-9]/g, '') })
/* noun  'cat|kucing|ekor|k'   en|id|classifier|flags|irregular plural */
export function N (s) {
  const [en, id, cl, f, pl] = parts(s)
  const fl = flagsOf(f)
  return { kind: 'n', en, id, cl: cl || (fl.m ? '' : 'buah'), mass: fl.m, pl: pl || null, k: fl.k, a: fl.a, c: fl.c, tg: fl.tg }
}
/* adjective 'red|merah|k' */
export function A (s) { const [en, id, f] = parts(s); const fl = flagsOf(f); return { kind: 'a', en, id, k: fl.k, a: fl.a, c: fl.c, tg: fl.tg } }
/* verb 'eat|ate|makan|k|eating' — past empty = regular */
const IRREGULAR = new Set(('be begin bring build buy catch choose come cut do draw drink drive eat fall feel find fly forget get give go have hear hit hold keep know leave lend lose make meet pay put read ride run say see sell send shake show shut sing sit sleep speak spend stand sweep swim take teach tell think throw understand wake wear win write').split(' '))
export function V (s) {
  const [en, past, id, f, ing] = parts(s); const fl = flagsOf(f)
  const [head, ...rest] = en.split(' '), tail = rest.length ? ' ' + rest.join(' ') : ''
  if (!past && IRREGULAR.has(head)) throw new Error(`irregular verb "${head}" needs an explicit past form`)
  return { kind: 'v', en, past: past || pastRegular(head) + tail, ing: ing || gerund(head) + tail, id, k: fl.k, a: fl.a, c: fl.c, tg: fl.tg }
}
const thirdPhrase = (en) => { const [h, ...r] = en.split(' '); return [thirdS(h), ...r].join(' ') }
/* plain phrase 'every day|setiap hari|k' */
export function X (s) { const [en, id, f] = parts(s); const fl = flagsOf(f); return { kind: 'x', en, id, k: fl.k, a: fl.a, c: fl.c, tg: fl.tg } }
/* number 'three|tiga' */
export function Q (s) { const [en, id] = parts(s); return { kind: 'q', en, id, k: true, a: false } }

const PRON = {
  I: { be: 'am', was: 'was', have: 'have', do: 'do', poss: 'my', obj: 'me', iPoss: 'saya', iObj: 'saya', agr: 'i' },
  you: { be: 'are', was: 'were', have: 'have', do: 'do', poss: 'your', obj: 'you', iPoss: 'kamu', iObj: 'kamu', agr: 'pl' },
  we: { be: 'are', was: 'were', have: 'have', do: 'do', poss: 'our', obj: 'us', iPoss: 'kami', iObj: 'kami', agr: 'pl' },
  they: { be: 'are', was: 'were', have: 'have', do: 'do', poss: 'their', obj: 'them', iPoss: 'mereka', iObj: 'mereka', agr: 'pl' },
  he: { be: 'is', was: 'was', have: 'has', do: 'does', poss: 'his', obj: 'him', iPoss: 'dia', iObj: 'dia', agr: 's3' },
  she: { be: 'is', was: 'was', have: 'has', do: 'does', poss: 'her', obj: 'her', iPoss: 'dia', iObj: 'dia', agr: 's3' }
}
const PRON_ID = { I: 'saya', you: 'kamu', we: 'kami', they: 'mereka', he: 'dia', she: 'dia' }
/* subject 'I' | 'Dina' (3rd person name) | 'my mother|ibu saya' (3rd person phrase) | 'the doctor|dokter itu' */
export function S (s) {
  const [en, id, f] = parts(s); const fl = flagsOf(f)
  if (PRON[en] && !id) return { kind: 's', en, id: PRON_ID[en], ...PRON[en], k: true, a: false, c: false }
  if (PRON[en]) return { kind: 's', en, id, ...PRON[en], k: fl.k, a: fl.a }
  const poss = en.endsWith('s') ? en + "'" : en + "'s"
  return { kind: 's', en, id: id || en, be: 'is', was: 'was', have: 'has', do: 'does', poss, obj: en, iPoss: id || en, iObj: id || en, agr: 's3', k: fl.k, a: fl.a }
}

/* ── Indonesian helpers ────────────────────────────────────────────────── */
const classifier = (cl) => 'se' + cl
const redup = (id) => { const w = id.split(' '); w[0] = w[0] + '-' + w[0]; return w.join(' ') }

function nounEn (n, form, adj, qty) {
  const a = adj ? adj.en + ' ' : ''
  switch (form) {
    case '': return a + n.en
    case 'a':
      if (n.mass) throw new Error(`"a" form of mass noun: ${n.en}`)
      return art(a + n.en) + ' ' + a + n.en
    case 'the': return 'the ' + a + n.en
    case 'pl':
      if (n.mass) throw new Error(`plural of mass noun: ${n.en}`)
      return a + (n.pl || plural(n.en))
    case 'q':
      if (n.mass) throw new Error(`quantity of mass noun: ${n.en}`)
      if (!qty) throw new Error('q form needs a {N} slot')
      return qty.en + ' ' + a + (n.pl || plural(n.en))
    case 'some': return 'some ' + a + (n.mass ? n.en : (n.pl || plural(n.en)))
    case 'any': return 'any ' + a + (n.mass ? n.en : (n.pl || plural(n.en)))
    case 'gen': return a + (n.mass ? n.en : (n.pl || plural(n.en)))
    default: throw new Error('unknown noun form ' + form)
  }
}
function nounId (n, form, adj, qty) {
  const a = adj ? ' ' + adj.id : ''
  switch (form) {
    case '': return n.id + a
    case 'a':
      if (!n.cl) throw new Error(`no classifier for ${n.en}`)
      return classifier(n.cl) + ' ' + n.id + a
    case 'the': return n.id + a + ' itu'
    case 'pl': return redup(n.id) + a
    case 'q':
      if (!n.cl) throw new Error(`no classifier for ${n.en}`)
      return [qty.id, n.cl === '-' ? '' : n.cl, n.id].filter(Boolean).join(' ') + a
    case 'some': return (n.mass ? 'sedikit ' : 'beberapa ') + n.id + a
    case 'any': case 'gen': return n.id + a
    default: throw new Error('unknown noun form ' + form)
  }
}

/* ── template expansion ────────────────────────────────────────────────── */
const SLOT = /\{(\w+)(?::([\w+]*))?\}/g
const SUBJ_WORDS = new Set(['be', 'was', 'have', 'do', 'poss', 'obj'])
export function render (tpl, vals, lang) {
  const S0 = vals.S
  return tpl.replace(SLOT, (m, name, form = '') => {
    if (SUBJ_WORDS.has(name)) {
      if (!S0) throw new Error(`{${name}} without a subject slot S in: ${tpl}`)
      if (lang === 'id') return name === 'poss' ? S0.iPoss : name === 'obj' ? S0.iObj : ''
      return S0[name]
    }
    const v = vals[name]
    if (!v) throw new Error(`unknown slot {${name}} in: ${tpl}`)
    if (v.kind === 's') {
      if (form === 'poss') return lang === 'id' ? v.iPoss : v.poss
      if (form === 'obj') return lang === 'id' ? v.iObj : v.obj
      return lang === 'id' ? v.id : v.en
    }
    if (v.kind === 'n') {
      const [base, adjName] = form.split('+')
      const adj = adjName ? vals[adjName] : null
      if (adjName && !adj) throw new Error(`unknown adjective slot ${adjName} in: ${tpl}`)
      return lang === 'id' ? nounId(v, base, adj, vals.N) : nounEn(v, base, adj, vals.N)
    }
    if (v.kind === 'v') {
      if (lang === 'id') return v.id
      if (form === 'b') return v.en
      if (form === 'g') return v.ing
      if (form === 'p') return v.past
      if (form === 's3') return thirdPhrase(v.en)
      if (!S0) throw new Error(`{${name}} agreeing verb without subject in: ${tpl}`)
      return S0.agr === 's3' ? thirdPhrase(v.en) : v.en
    }
    return lang === 'id' ? v.id : v.en
  })
}
export function tidy (s) {
  return s.replace(/\s+/g, ' ').replace(/\s+([.,!?;:])/g, '$1').trim().replace(/^./, (c) => c.toUpperCase())
    .replace(/([.!?] )([a-z])/g, (m, a, c) => a + c.toUpperCase())   // a new sentence starts with a capital ("Look! he is" was built)
}

/* the word a slot contributes to the English sentence, for the key word */
const PARTICLE = new Set(['up', 'out', 'on', 'off', 'in', 'down', 'away', 'back', 'past', 'to'])
export function slotWord (v, form, vals) {
  if (v.kind === 'n') {
    const base = (form || '').split('+')[0]
    return (base === 'pl' || base === 'q' || ((base === 'some' || base === 'any' || base === 'gen') && !v.mass)) ? (v.pl || plural(v.en)).split(' ').pop() : v.en.split(' ').pop()
  }
  if (v.kind === 'v') {
    if (form === 'g') return v.ing.split(' ').filter((w) => !PARTICLE.has(w)).pop()
    if (form === 'p') return v.past.split(' ').filter((w) => !PARTICLE.has(w)).pop()
    if (form === 'b') return v.en.split(' ').filter((w) => !PARTICLE.has(w)).pop()
    return (vals.S && vals.S.agr === 's3' ? thirdPhrase(v.en) : v.en).split(' ').filter((w) => !PARTICLE.has(w)).pop()
  }
  return v.en.split(' ').pop()
}
