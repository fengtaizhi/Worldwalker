// node tools/contest/batch.cjs <from> <to> : runs claude-runner over seeds and prints a summary line per seed.
const { run } = require('./claude-runner.cjs');
const from = Number(process.argv[2] || 1), to = Number(process.argv[3] || 10);
let cleared = 0;
const only = process.argv[4] ? process.argv[4].split(',').map(Number) : null;
for (let s = from; s <= to; s++) {
  if (only && !only.includes(s)) continue;
  const r = run(s);
  if (r.cleared) cleared++;
  console.log(s, r.cleared ? 'CLEAR' : 'fail ', 'ch' + r.chapter, 'battles', r.stats.wins + '/' + r.stats.battles, 'hp', r.hp + '/' + r.maxHp, 'deck', r.deck.length, 'score', r.deckScore);
}
console.log('cleared', cleared, '/', to - from + 1);
