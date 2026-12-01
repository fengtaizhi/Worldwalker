// Checks the deck JSON blocks in the DeepSeek counter-building draft against the card table and the brief's rules.
//   WW_HTML=<build> node ds-counterbuild-check.cjs <draft.md>
'use strict';
const fs = require('node:fs');
const J = require('./judgecore.cjs');
const { C, W, CARDS } = J;
const md = fs.readFileSync(process.argv[2], 'utf8');
const enc = new Map();
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const run = C.create(seed); run.phase = 'won'; if (!W.start(C, run)) continue;
  for (const n of run.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type))) {
    const id = n.encounterId || n.id;
    if (!enc.has(id)) { const rc = JSON.parse(JSON.stringify(run)); rc.current = n.id; rc.phase = 'battle'; try { enc.set(id, C.battleSpec(rc)); } catch {} }
  }
}
// Faction of an encounter = most common faction in its current deck.
const FAMILY = { spellchronicle: 'chronicle', arms: 'warband' }; // 树影 and 赤脉/武装 are one family each
const facOf = k => { const f = CARDS[k]?.faction || 'ember'; return FAMILY[f] || f; };
const mainFaction = deck => { const m = {}; for (const k of deck) if (facOf(k) !== 'neutral') m[facOf(k)] = (m[facOf(k)] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0]; };
const blocks = [...md.matchAll(/```json\s*([\s\S]*?)```/g)].map(m => { try { return JSON.parse(m[1]); } catch (e) { return { parseError: e.message, raw: m[1].slice(0, 80) }; } });
let ok = 0;
for (const b of blocks) {
  if (b.parseError) { console.log('JSON error', b.parseError, b.raw); continue; }
  if (!b.deck) continue;
  const probs = [];
  const spec = enc.get(b.id);
  if (!spec) probs.push('unknown encounter id');
  const total = Object.values(b.deck).reduce((a, n) => a + n, 0);
  if (total < 30 || total > 60) probs.push('total ' + total);
  for (const [k, n] of Object.entries(b.deck)) {
    if (!CARDS[k]) probs.push('unknown card ' + k);
    else { if (CARDS[k].unique && n > 1) probs.push('unique ×' + n + ' ' + k); if (n > 4) probs.push(k + ' ×' + n); }
  }
  const main = spec ? mainFaction(spec.enemyDeck || []) : null;
  if (main) {
    const own = Object.entries(b.deck).filter(([k]) => facOf(k) === main).reduce((a, [, n]) => a + n, 0);
    const neutral = Object.entries(b.deck).filter(([k]) => facOf(k) === 'neutral').reduce((a, [, n]) => a + n, 0);
    if (own < 0.6 * (total - neutral)) probs.push(`own faction ${main} ${own}/${total - neutral}`);
  }
  if (!probs.length) ok++;
  console.log(b.id, probs.length ? 'PROBLEMS: ' + probs.join('; ') : 'ok');
}
console.log('decks', blocks.filter(b => b.deck).length, 'ok', ok, 'encounters', enc.size);
