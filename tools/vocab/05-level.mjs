// PRD-66B step 05: level 1-10 from the frequency rank among PASSED words (PRD-66 §5.3: 1 = 1-500, 2 = -1,000,
// 3 = -2,000, 4 = -3,500, 5 = -5,500, 6 = -8,000, 7 = -11,000, 8 = -14,000, 9 = -17,000, 10 = -20,000).
// Ranking passed words (not candidates) keeps every level full: a word held back for a hand check does not
// leave a hole. Words above the stage's top level (VOCAB_MAX_LEVEL) wait for the next stage.
// Output: $VOCAB_WORK/leveled.json
import { readJSON, writeJSON, work, levelOfRank, MAX_LEVEL } from './lib.mjs'

const passed = readJSON(work('passed.json')).sort((a, b) => a.rank0 - b.rank0)
// frozen words (shipped in an earlier stage, lib.mjs frozenWords) keep their rank and level; new words follow them
const frozen = passed.filter(p => p.frozen).sort((a, b) => a.rank - b.rank), fresh = passed.filter(p => !p.frozen)
const out = frozen.slice()
fresh.forEach((p, i) => { const rank = frozen.length + i + 1, level = levelOfRank(rank); if (level && level <= MAX_LEVEL) out.push({ ...p, rank, level }) })
writeJSON(work('leveled.json'), out)
const per = {}; for (const o of out) per[o.level] = (per[o.level] || 0) + 1
console.log(`levelled ${out.length} of ${passed.length} passed (stage levels 1..${MAX_LEVEL}):`, JSON.stringify(per))
