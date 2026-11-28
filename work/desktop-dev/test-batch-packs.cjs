const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { embeddedString } = require('../batch-playtest/player.cjs');

const html = fs.readFileSync(process.argv[2], 'utf8');
const campaign = embeddedString(html, 'const CAMPAIGN_HTML=');
const scripts = [...campaign.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const realm = vm.createContext({ window: { frameElement: { dataset: { mode: 'campaign' } } } });
for (const script of scripts.slice(0, 3)) vm.runInContext(script, realm);
const C = realm.Campaign;

assert(C.POOLS.weave.includes('lineweaver'), 'lineweaver missing from POOLS.weave');

const first = C.create(1, {});
const firstBoss = first.nodes.find(n => n.type === 'boss' && (n.chapter || 1) === 1);
first.chapter = 1;
first.current = firstBoss.id;
first.phase = 'battle';
first.packs = [{ id: 'dummy' }];
const ch1 = C.fixedReplacement(first, 0).map(p => p.id);
assert(!ch1.some(id => id.startsWith('arms_') || id.startsWith('tide_')), 'late pack in chapter 1: ' + ch1.join(','));
for (const id of ['ember_fire_from_ashes', 'snow_frozen_line', 'neutral_empty_board', 'weave_parallel_lines'])
  assert(ch1.includes(id), id + ' missing from chapter 1');

const second = C.create(2, {});
realm.WorldwalkerChapterTwo.start(C, second, true);
const secondBoss = second.nodes.find(n => n.id === 'c2-N09');
second.chapter = 2;
second.current = secondBoss.id;
second.phase = 'battle';
second.packs = [{ id: 'dummy' }];
const ch2 = C.fixedReplacement(second, 0).map(p => p.id);
for (const id of ['arms_unquenched_blade', 'arms_blood_tax', 'weave_parallel_lines',
  'tide_first_reading', 'tide_ebb_watch', 'tide_full_call', 'tide_verdict'])
  assert(ch2.includes(id), id + ' missing from chapter 2');

console.log('batch packs ok: ch1', ch1.length, 'ch2', ch2.length);
