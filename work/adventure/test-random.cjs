const assert=require('node:assert/strict'),C=require('./campaign.js');
assert.deepEqual(C.create(42).nodes,C.create(42).nodes);assert.notDeepEqual(C.create(42).nodes,C.create(43).nodes);
const signatures=new Set(),starts=new Set(),bosses=new Set();
for(let seed=1;seed<=150;seed++){
 const r=C.create(seed),ns=r.nodes;assert(ns.length>=18&&ns.length<=26);assert.equal(new Set(ns.map(n=>n.id)).size,ns.length);assert.equal(ns.filter(n=>n.type==='boss').length,1);starts.add(ns[0].faction);bosses.add(ns.at(-1).faction);
 assert.equal(new Set(ns.filter(n=>['battle','elite','boss'].includes(n.type)).map(n=>n.faction)).size,3);
 const reached=new Set(r.frontier);for(const n of ns){assert(reached.has(n.id),'every node reachable');assert(n.x>30&&n.x<1520&&n.y>60&&n.y<570);if(n.depth<9)assert(n.next.length);for(const id of n.next){const next=C.node(id,r);assert.equal(next.depth,n.depth+1);assert(next.x>n.x);reached.add(id);}}
 function paths(id,camp=false,rest=false){const n=C.node(id,r);camp||=n.type==='camp';rest||=n.type==='rest';if(n.type==='boss'){assert(camp&&rest,'each route includes camp and rest');return;}for(const next of n.next)paths(next,camp,rest);}paths(r.frontier[0]);
 signatures.add(ns.map(n=>n.type+':'+n.faction+':'+n.next.join()).join('|'));
 const original=JSON.stringify(ns);let steps=0;while(r.phase!=='won'){const id=r.frontier[seed%r.frontier.length];C.enter(r,id);switch(r.phase){case'battle':C.result(r,true,r.hp);C.claim(r,0);break;case'camp':C.edit(r,r.deck,r.collection);break;case'rest':C.rest(r);break;case'chest':C.chest(r);C.claim(r,0);break;case'shop':C.stock(r);C.complete(r);break;}assert(++steps<=10);}assert.equal(steps,10);assert.equal(JSON.stringify(JSON.parse(JSON.stringify(r)).nodes),original);}
assert.equal(starts.size,3);assert.equal(bosses.size,3);assert(signatures.size>140);
const legacy=C.createLegacy(42);assert.equal(C.node('ash',legacy).name,'灰烬初醒');
console.log('PASS 150 seeds: deterministic saves, varied geography/branches/factions, reachable nodes, no dead ends, camp/rest on every route, complete chapter and legacy support');
