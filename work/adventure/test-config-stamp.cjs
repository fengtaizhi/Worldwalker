// 2026-11-30: campaign settings defaults stamp. Player starting HP is 50; settings saved in the browser under older
// defaults (no stamp, startHp 36) fall back to the new defaults; stamped saves and per-node overrides are kept.
//   node work/adventure/test-config-stamp.cjs
const assert = require('node:assert/strict');
const CFG = require('./config.js'), C = require('./campaign.js');
assert.equal(CFG.defaults().startHp, 50);
assert.equal(C.createLegacy(1, CFG.defaults()).maxHp, 50, 'a new run starts at 50');
assert.equal(CFG.normalize(CFG.fromStorage({ startHp: 36, deckMax: 60, nodes: { ash: { hp: 12 } } })).startHp, 50, 'stale save ignored');
assert.equal(CFG.normalize(CFG.fromStorage({ startHp: 36, nodes: { ash: { hp: 12 } } })).nodes.ash.hp, 12, 'node override kept');
const edited = CFG.normalize({ ...CFG.defaults(), startHp: 44 });
assert.equal(edited.defaultsStamp, CFG.STAMP, 'normalized settings are stamped');
assert.equal(CFG.normalize(CFG.fromStorage(JSON.parse(JSON.stringify(edited)))).startHp, 44, 'stamped edit kept');
assert.equal(CFG.normalize(CFG.fromStorage({})).startHp, 50, 'empty storage');
console.log('PASS campaign defaults: start HP 50; stale saves fall back; stamped edits and node overrides kept');
