// Summarise an exported battle record file (single record or "recent battles" bundle).
//   node read-record.cjs <file.json> [recordIndex] [--log]
'use strict';
const fs = require('node:fs');
const [file, idxS] = process.argv.slice(2).filter(x => !x.startsWith('--'));
const showLog = process.argv.includes('--log');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const recs = data.records || [data];
if (idxS === undefined) {
  recs.forEach((r, i) => {
    const last = r.snapshots[r.snapshots.length - 1];
    console.log(`#${i} id=${r.id} started=${r.startedAt} node=${r.campaignId} relics=${(r.relics || []).join(',')} snapshots=${r.snapshots.length} log=${(r.history || []).length} result=${JSON.stringify(r.result)} lastTurn=${last.turn} hp=${last.players.map(p => p.hp + '/' + p.maxHp).join(' vs ')}`);
  });
  process.exit(0);
}
const r = recs[Number(idxS)];
const unit = u => u ? `${u.key}${u.state === 'ready' ? '' : '(' + u.state + (u.readyAt !== undefined ? '@' + u.readyAt : '') + ')'} ${u.atk ?? ''}/${u.hp ?? ''}` : '·';
for (const s of r.snapshots) {
  console.log(`== ${s.reason} turn ${s.turn} t=${s.now} active=${s.active} ends=${s.turnEndsAt}`);
  s.players.forEach((p, o) => {
    console.log(`  P${o} ${p.name} hp ${p.hp}/${p.maxHp} hand[${p.hand.length}] ${p.hand.map(h => h.key).join(',')}`);
    console.log(`     board ${p.board.map(unit).join(' | ')}`);
    console.log(`     deck ${p.deck.length} grave[${p.grave.length}] ${p.grave.join(',')}`);
  });
  if (s.exiled?.length) console.log('  exiled', s.exiled.map(x => x.owner + ':' + x.key).join(','));
}
const allKeys = new Set(r.snapshots.flatMap(s => s.players.flatMap(p => [...p.hand.map(h => h.key), ...p.deck, ...p.grave, ...p.board.filter(Boolean).map(b => b.key)])));
console.log('cards seen:', [...allKeys].sort().join(','));
if (showLog) for (const h of r.history) console.log(h.time, h.text);
