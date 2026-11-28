const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {embeddedString} = require('../batch-playtest/player.cjs');

const html = fs.readFileSync(process.argv[2]||'outputs/行走异度-电脑开发版-长战役.html','utf8');
const campaign = embeddedString(html,'const CAMPAIGN_HTML=');
const scripts = [...campaign.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
const recipes = Object.fromEntries(['ember','snowline','shadow-arms','weave-neutral','orbit','tide'].flatMap(file =>
 JSON.parse(fs.readFileSync(`work/fixed-packs-${file}.json`,'utf8').replace(/^\uFEFF/,'')).map(recipe=>[recipe.id,recipe])));
const locale = vm.runInNewContext(scripts[3].slice(0,scripts[3].indexOf(';(function'))+';CAMPAIGN_EN');
assert(Object.values(recipes).every(pack=>locale[pack.name]&&locale[pack.name]!==pack.name));

const weapons = new Set(Object.keys(recipes).filter(id=>id.startsWith('arms_')));
const orbits = new Set(Object.keys(recipes).filter(id=>id.startsWith('orbit_')));
const tides = new Set(Object.keys(recipes).filter(id=>id.startsWith('tide_')));
function load(mode) {
 const realm = vm.createContext({window:{frameElement:{dataset:{mode}}}});
 for (const script of scripts.slice(0,3)) vm.runInContext(script,realm);
 return realm;
}
const chapter = load('campaign');
const endless = load('endless');
const seen = {first:new Set(),second:new Set(),endless:new Set()};
const capSeen = new Set();
const related = {time:'ember',beat:'snowline',spellcontrol:'shadow',warband:'arms',orbit:'orbit',tide:'tide'};
const groupFor = new Map([
 ...require('../fixed-packs-orbit.json').map(pack=>[pack.id,'orbit']),
 ...require('../fixed-packs-tide.json').map(pack=>[pack.id,'tide']),
 ...require('../fixed-packs-ember.json').map(pack=>[pack.id,'ember']),
 ...require('../fixed-packs-snowline.json').map(pack=>[pack.id,'snowline']),
 ...require('../fixed-packs-shadow-arms.json').map(pack=>[pack.id,weapons.has(pack.id)?'arms':'shadow'])
]);
const enemyFactions=new Set();
function fight(realm,run,nodeId,stage) {
 const C = realm.Campaign;
 run.frontier = [nodeId];
 C.enter(run,nodeId);
 const before = JSON.stringify(run);
 const repeat = JSON.parse(before);
 C.result(run,true,run.hp);
 C.result(repeat,true,repeat.hp);
 assert.equal(JSON.stringify(run.packs),JSON.stringify(repeat.packs),'Reward RNG must survive reload');
 assert.equal(run.packs.length,6);
 const faction=C.node(nodeId,run).faction;
 enemyFactions.add(faction);
 assert.equal(groupFor.get(run.packs[0].id),related[faction],nodeId);
 assert.equal(run.packs.filter(pack=>pack.enemyReward).length,1);
 assert.equal(run.packs[0].enemyReward,true);
 assert.equal(new Set(run.packs.map(p=>p.id)).size,6);
 for (const pack of run.packs) {
  const recipe=recipes[pack.id];
  assert.equal(pack.name,recipe.name);
  assert.deepEqual(Array.from(pack.cards),recipe.cards);
  if(recipe.requiresFullDeck){
   assert(run.deck.length+pack.cards.length>=C.settings(run).deckMax);
   capSeen.add(pack.id);
  }
  if(stage==='first') assert(!weapons.has(pack.id)&&!orbits.has(pack.id)&&!tides.has(pack.id),'chapter one offered '+pack.id);
  if(run.battles===1&&stage==='endless') assert.equal(recipe.tier,'早期');
  seen[stage].add(pack.id);
 }
 const selected=Array.from(run.packs[0].cards);
 const oldDeck=run.deck.length, oldCollection=run.collection.length;
 C.claim(run,0);
 assert.equal(run.deck.length+run.collection.length,oldDeck+oldCollection+6);
 const added=[...run.deck.slice(oldDeck),...run.collection.slice(oldCollection)];
 assert.deepEqual(added,selected);
 assert.notEqual(run.phase,'relic');
}

function prepareFullDeck(C,run,seed){
 if(seed%2===0)return;
 const threshold=C.settings(run).deckMax-6;
 const original=[...run.deck];
 for(let j=0;run.deck.length<threshold;j++)run.deck.push(original[j%original.length]);
}
for(let seed=1;seed<=80;seed++) {
 const C=chapter.Campaign, settings={packSize:2,packChoices:6,nodes:{}};
 const base=C.create(seed,settings);
 prepareFullDeck(C,base,seed);
 for(const node of base.nodes.filter(n=>['battle','elite','boss'].includes(n.type))) {
  const clone=JSON.parse(JSON.stringify(base));
  clone.settings.nodes[node.id]={cards:3};
  fight(chapter,clone,node.id,'first');
 }
 const second=C.create(seed,settings);
 assert(chapter.WorldwalkerChapterTwo.start(C,second,true));
 prepareFullDeck(C,second,seed);
 for(const node of second.nodes.filter(n=>n.chapter===2&&['battle','elite','boss'].includes(n.type))) {
  fight(chapter,JSON.parse(JSON.stringify(second)),node.id,'second');
 }
 const E=endless.Campaign, run=E.create(seed,settings);
 prepareFullDeck(E,run,seed);
 for(let wave=1;wave<=6;wave++){
  if(E.node(run.frontier[0],run).type==='camp'){
   E.enter(run,run.frontier[0]);E.edit(run,run.deck,run.collection);
  }
  fight(endless,run,run.frontier[0],'endless');
 }
}
assert([...weapons].every(id=>seen.second.has(id)&&seen.endless.has(id)));
assert([...orbits].every(id=>seen.second.has(id)&&seen.endless.has(id)),'orbit packs must open in chapter two and endless');
assert([...tides].every(id=>seen.second.has(id)&&seen.endless.has(id)),'tide packs must open in chapter two and endless');
assert(Object.keys(related).every(faction=>enemyFactions.has(faction)));
const coverageBatch=['understudy','offbeat','balanceinscription','hasteinscription','vigorinscription','edgeinscription','wayfarer','deckindex','finalverdict'];
for(const key of coverageBatch){
 assert(Object.values(seen).every(packs=>[...packs].some(id=>recipes[id].cards.includes(key))),key+' must be reachable in every campaign mode');
}
for(const id of ['ember_index_of_ashes','snow_last_convoy','snow_iron_blood_watch','neutral_understudy_relay',
 'neutral_splitbeat_breach','neutral_final_watch','neutral_dual_tempo_marks','neutral_edge_at_crossing','neutral_wayfarer_return']){
 assert(Object.values(seen).every(packs=>packs.has(id)),id+' must be reachable in every campaign mode');
}
assert(Object.values(recipes).filter(p=>p.requiresFullDeck).every(p=>capSeen.has(p.id)));
const C=chapter.Campaign, chest=C.create(12,{packSize:2,packChoices:3});
const cache=chest.nodes.find(n=>n.type==='chest');
assert(cache);
chest.frontier=[cache.id];C.enter(chest,cache.id);
const old=JSON.parse(JSON.stringify(chest));
const gold=chest.gold, deck=JSON.stringify(chest.deck);
C.chest(chest);
assert.equal(chest.phase,'relic');
assert.equal(chest.packs,null);
assert.equal(chest.gold,gold);
assert.equal(JSON.stringify(chest.deck),deck);
assert.equal(new Set(chest.relicOffer).size,3);
const reward=chest.relicOffer[0];
C.claimRelic(chest,reward);
assert.equal(chest.phase,'map');
assert(chest.relics.includes(reward));
assert.throws(()=>C.claimRelic(chest,reward));
old.phase='reward';
old.packs=C.rewards(old);
C.refreshRelicRewards(old);
assert.equal(old.phase,'relic');
assert.equal(old.packs,null);
const saved=JSON.stringify(old);
C.refreshRelicRewards(old);
assert.equal(JSON.stringify(old),saved);
const full=C.create(12,{});
full.frontier=[cache.id];C.enter(full,cache.id);
full.relics=Object.keys(chapter.WorldwalkerRelics.DATA);
C.chest(full);
assert.equal(full.phase,'map');
assert.equal(full.packs,null);
assert(full.visited.includes(cache.id));
const legacy=C.create(12,{});
const battle=legacy.nodes.find(n=>n.type==='battle');
legacy.current=battle.id;
legacy.phase='reward';
legacy.packs=C.rewards(legacy);
C.refreshPendingRewards(legacy);
assert(legacy.packs.every(p=>recipes[p.id]&&p.cards.length===6));
console.log('PASS fixed battle packs without relics, relic-only chests, saved rewards, exhausted relic pool and overflow');
