const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {embeddedString}=require('../batch-playtest/player.cjs');

const html=fs.readFileSync(process.argv[2],'utf8');
const campaign=embeddedString(html,'const CAMPAIGN_HTML=');
const scripts=[...campaign.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
const realm=vm.createContext({window:{frameElement:{dataset:{mode:'campaign'}}}});
for(const script of scripts.slice(0,3))vm.runInContext(script,realm);
const C=realm.Campaign;
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'campaign-map-view.js'),'utf8'),realm);
const reach=(graph,id,filter=()=>true)=>{
 const seen=new Set(),queue=[id];
 for(const key of queue){
  if(seen.has(key))continue;
  const node=graph.get(key);
  assert(node,`Missing route destination ${key}`);
  if(!filter(node))continue;
  seen.add(key);
  queue.push(...node.next);
 }
 return seen;
};

const placements=new Set(),secondPlacements=new Set();
const eventCounts=[new Set(),new Set()];
function checkEvents(nodes,chapter){
 const events=nodes.filter(node=>node.type==='routeEvent');
 assert(events.length>=4&&events.length<=8);
 assert.equal(new Set(events.map(node=>node.routeEvent)).size,events.length);
 eventCounts[chapter-1].add(events.length);
}
function checkLayout(nodes,seed){
 const views=realm.spreadCampaignWaypoints(nodes,seed);
 assert.equal(JSON.stringify(views),JSON.stringify(realm.spreadCampaignWaypoints(nodes,seed)));
 assert(Math.max(...views.map(n=>n.y))-Math.min(...views.map(n=>n.y))>=1200);
 const byId=new Map(views.map(n=>[n.id,n]));
 const gaps=[];
 for(const [i,node] of views.entries()){
  for(const other of views.slice(0,i)){
   const min=(node.type==='trail'?22:54)+(other.type==='trail'?22:54);
   assert(Math.hypot(node.x-other.x,node.y-other.y)>=min,`Overlapping marks: ${node.id}, ${other.id}, seed ${seed}`);
  }
  for(const next of node.next){
   const gap=byId.get(next).x-node.x;
   assert(gap>0);
   gaps.push(gap);
  }
 }
 assert(Math.max(...gaps)-Math.min(...gaps)>150);
}
function checkCampOptions(graph){
 for(const camp of graph.values()){
  if(camp.type!=='camp')continue;
  for(const approach of graph.values()){
   if(approach.depth!==camp.depth-4||approach.type==='trail')continue;
   assert(reach(graph,approach.id).has(camp.id),`No way to ${camp.id} from ${approach.id}`);
  }
 }
}
for(let seed=1;seed<=200;seed++){
 const run=C.create(seed,{});
 const map=new Map(run.nodes.map(node=>[node.id,node]));
 const reached=reach(map,run.frontier[0]);
 assert.equal(reached.size,map.size);
 assert.equal(JSON.stringify(run.nodes),JSON.stringify(C.create(seed,{}).nodes));
 const camps=run.nodes.filter(node=>node.type==='camp');
 assert(camps.length>=4&&camps.length<=5);
 checkEvents(run.nodes,1);
 checkCampOptions(map);
 checkLayout(run.nodes,seed);
 placements.add(camps.map(n=>n.id).join(','));
 const boss=run.nodes.find(n=>n.type==='boss');
 for(const node of map.values()){
  assert(reach(map,node.id).has(boss.id));
  for(const destination of node.next){
   const next=map.get(destination);
   assert(next.x>node.x,`Backward link ${node.id} -> ${next.id}`);
  }
 }
 assert(reach(map,run.frontier[0],n=>n.type!=='camp').has(boss.id));
 const trail=run.nodes.find(n=>n.type==='routeEvent');
 run.gold=999;run.hp=run.maxHp;run.reassemblyFragments=5;
 run.collection=['tomorrow'];run.deck.push('spark');
 run.frontier=[trail.id];
 C.enter(run,trail.id);
 assert.equal(run.phase,'routeEvent');
 assert(!C.routeEvents.choose(run,'skip'));
 const routeEvent=C.routeEvents.events[trail.routeEvent];
 const choiceIndex=routeEvent.choices.findIndex(choice=>C.routeEvents.canChoose(run,choice));
 assert(choiceIndex>=0,`No available choice for ${trail.routeEvent}`);
 const choice=routeEvent.choices[choiceIndex];
 const out=choice.remove||choice.copy||choice.swap?run.deck[0]:undefined;
 const incoming=choice.sell||choice.swap?run.collection.find(key=>key!==out):undefined;
 const trimmed=choice.trim?run.deck.slice(0,C.routeEvents.trimCount(run)):undefined;
 assert(C.routeEvents.choose(run,choiceIndex,out,incoming,trimmed));
 assert.equal(run.phase,'map');
 assert(run.visited.includes(trail.id)&&run.frontier.length>=2);
 const second=C.create(seed,{});
 realm.WorldwalkerChapterTwo.start(C,second,true);
 const chapterTwo=new Map(second.nodes.filter(n=>n.chapter===2).map(n=>[n.id,n]));
 assert.equal(new Set([...chapterTwo.values()].map(n=>n.depth)).size,30);
 const secondCamps=[...chapterTwo.values()].filter(n=>n.type==='camp');
 assert(secondCamps.length>=4&&secondCamps.length<=5);
 checkCampOptions(chapterTwo);
 checkLayout([...chapterTwo.values()],seed^0x30ad6b09);
 secondPlacements.add(secondCamps.map(n=>n.id).join(','));
 assert.equal(reach(chapterTwo,'c2-N01').size,chapterTwo.size);
 assert(reach(chapterTwo,'c2-N01',n=>n.type!=='camp').has('c2-N09'));
 checkEvents([...chapterTwo.values()],2);
 for(const checkpoint of ['c2-N02','c2-N05','c2-N08','c2-N09'])
  assert(!reach(chapterTwo,'c2-N01',n=>n.id!==checkpoint).has('c2-N10'),`Bypassed ${checkpoint}`);
 for(const n of chapterTwo.values())for(const id of n.next)assert(chapterTwo.get(id).x>n.x,`Backward link ${n.id} -> ${id}, seed ${seed}`);
}
for(const id of Object.keys(C.routeEvents.events)){
 const probe=C.create(1,{});
 const node=probe.nodes.find(n=>n.type==='routeEvent');
 node.routeEvent=id;
 probe.current=node.id;
 probe.phase='routeEvent';
 probe.visited=probe.visited.filter(x=>x!==node.id);
 assert(!C.routeEvents.choose(probe,'skip'),`Skip accepted for ${id}`);
}
const stuck=C.create(1,{});
const stuckNode=stuck.nodes.find(n=>n.type==='routeEvent');
stuckNode.routeEvent='dispatch';
stuck.current=stuckNode.id;
stuck.phase='routeEvent';
stuck.visited=stuck.visited.filter(x=>x!==stuckNode.id);
stuck.gold=0;
assert(!C.routeEvents.anyChoice(stuck,C.routeEvents.events.dispatch));
assert(C.routeEvents.choose(stuck,'fallback'));
assert.equal(stuck.phase,'map');
const burnRun=C.create(43,{});
burnRun.collection=[...Array(24).fill('spark'),'tomorrow'];
const cost=C.burnRebuildCost(burnRun);
assert.equal(cost,13);
const offered=Array(cost).fill('spark');
const reserve=C.reserveAfterBurn(burnRun,cost,offered);
const snapshot=JSON.stringify(burnRun);
assert.throws(()=>C.editByBurn(burnRun,burnRun.deck,reserve,cost,offered));
assert.throws(()=>C.reserveAfterBurn(burnRun,cost,Array(cost).fill('tomorrow')));
const rebuilt=[...burnRun.deck];
const old=rebuilt[0];
rebuilt[0]='tomorrow';
const nextCollection=reserve.filter(card=>card!=='tomorrow').concat(old);
assert.throws(()=>C.editByBurn(burnRun,rebuilt,burnRun.collection,cost,offered));
assert.equal(JSON.stringify(burnRun),snapshot);
C.editByBurn(burnRun,rebuilt,nextCollection,cost,offered);
assert.equal(burnRun.deck[0],'tomorrow');
assert.equal(burnRun.collection.length,12);
// 2026-12-02: repeatable. Below 16 collection cards it is unavailable; at 16 again it can be used in the same chapter.
assert(!C.canBurnRebuild(burnRun));
burnRun.collection.push(...Array(16).fill('spark'));
assert(C.canBurnRebuild(JSON.parse(JSON.stringify(burnRun))));
realm.WorldwalkerChapterTwo.start(C,burnRun,true);
assert.equal(burnRun.chapter,2);
assert(C.canBurnRebuild(burnRun));

assert(placements.size>100);
assert(secondPlacements.size>100);
for(const counts of eventCounts)assert.deepEqual([...counts].sort(),[4,5,6,7,8]);

function enterEvent(id){
 const run=Array.from({length:25},(_,i)=>C.create(i+1,{})).find(run=>run.nodes.some(node=>node.routeEvent===id));
 const node=run.nodes.find(node=>node.routeEvent===id);
 run.frontier=[node.id];
 C.enter(run,node.id);
 return run;
}
const toll=enterEvent('manifest');
toll.gold=17;
assert(!C.routeEvents.choose(toll,'0'));
assert.equal(toll.gold,17);
toll.gold=18;
assert(C.routeEvents.choose(toll,'0'));
assert.equal(C.fragments(toll),1);
assert.equal(toll.gold,0);
const ember=enterEvent('ember');
ember.hp=3;ember.gold=0;
assert(!C.routeEvents.choose(ember,'0'));
ember.hp=4;
assert(C.routeEvents.choose(ember,'0'));
assert.equal(ember.hp,1);
assert.equal(ember.gold,22);
const dispatch=enterEvent('dispatch');
dispatch.gold=12;
const deckBefore=JSON.stringify(dispatch.deck);
assert(C.routeEvents.choose(dispatch,'1'));
assert.equal(dispatch.collection.at(-1),'offbeat');
assert.equal(JSON.stringify(dispatch.deck),deckBefore);
const loom=enterEvent('loom');
loom.gold=16;
loom.collection.push('tomorrow');
const out=loom.deck[0],size=loom.deck.length;
assert(!C.routeEvents.choose(loom,'0',out,out));
assert(C.routeEvents.choose(loom,'0',out,'tomorrow'));
assert.equal(loom.deck[0],'tomorrow');
assert.equal(loom.deck.length,size);
assert.equal(loom.collection[0],out);
const ferry=enterEvent('ferryman');
assert(!C.routeEvents.choose(ferry,'0'));
ferry.reassemblyFragments=1;
const initialGold=ferry.gold;
assert(C.routeEvents.choose(ferry,'0'));
assert.equal(ferry.gold,initialGold+28);
assert.equal(C.fragments(ferry),0);
const rubbing=enterEvent('rubbing');
rubbing.gold=24;
assert(C.routeEvents.choose(rubbing,'0',rubbing.deck[0]));
assert.equal(rubbing.collection.at(-1),rubbing.deck[0]);
const inventory=enterEvent('inventory');
assert(!C.routeEvents.choose(inventory,'0',inventory.deck[0]));
inventory.deck.push('spark');
assert(C.routeEvents.choose(inventory,'0','spark'));
assert.equal(inventory.deck.length,C.settings(inventory).deckMin);
const husk=enterEvent('husk');
assert(C.routeEvents.choose(husk,'1'));
assert.equal(husk.deck.at(-1),'shell');

function advanceBattle(run,hp=run.hp){
 const node=run.nodes.find(n=>n.type==='battle'&&!run.visited.includes(n.id));
 run.frontier=[node.id];
 C.enter(run,node.id);
 C.result(run,true,hp);
 C.complete(run);
}
const supply=enterEvent('supply');
supply.gold=16;
assert(C.routeEvents.choose(supply,'0'));
assert.equal(supply.gold,0);
advanceBattle(supply);
assert.equal(supply.routePromises[0].remaining,1);
const firstGold=supply.gold;
advanceBattle(supply);
assert.equal(supply.gold,firstGold+C.settings(supply).battleGold+40);
assert.equal(supply.routePromises.length,0);
const pledge=enterEvent('pledge');
pledge.deck.push('tomorrow');
assert(C.routeEvents.choose(pledge,'0','tomorrow'));
assert(!pledge.deck.includes('tomorrow'));
advanceBattle(pledge);
assert(pledge.deck.includes('tomorrow'));
assert(pledge.collection.includes('tomorrow'));
const medicine=enterEvent('medicine');
assert(C.routeEvents.choose(medicine,'1'));
medicine.relics=['core'];
advanceBattle(medicine,medicine.maxHp/2);
assert.equal(medicine.hp,medicine.maxHp/2+13);
assert.equal(medicine.routePromises.length,0);
const delivery=enterEvent('waypoint');
assert(C.routeEvents.choose(delivery,'0'));
const camp=delivery.nodes.find(n=>n.type==='camp');
delivery.frontier=[camp.id];
C.enter(delivery,camp.id);
assert.equal(C.fragments(delivery),2);
assert.equal(delivery.routePromises.length,0);
const tollGate=enterEvent('toll');
tollGate.hp=2;tollGate.gold=0;
assert(!C.routeEvents.choose(tollGate,'skip'));
assert(!C.routeEvents.choose(tollGate,'0'));
assert(C.routeEvents.choose(tollGate,'1'));
assert.equal(tollGate.hp,1);
const scale=enterEvent('scale');
scale.deck.push('tomorrow');
assert(!C.routeEvents.choose(scale,'0',null,null,['missing']));
assert(!C.routeEvents.choose(scale,'0',null,null,['spark','tomorrow']));
assert(C.routeEvents.choose(scale,'0',null,null,['tomorrow']));
assert.equal(scale.deck.length,30);
assert.equal(C.fragments(scale),1);
const exchange=enterEvent('scale');
exchange.collection=['tomorrow'];
const salesGold=exchange.gold;
assert(!C.routeEvents.choose(exchange,'1',null,'spark'));
assert(C.routeEvents.choose(exchange,'1',null,'tomorrow'));
assert.equal(exchange.gold,salesGold+16);
const wagon=enterEvent('wagon');
wagon.hp=6;
assert(C.routeEvents.choose(wagon,'0'));
assert.equal(wagon.hp,3);
const troops=enterEvent('troops');
assert(C.routeEvents.choose(troops,'0'));
assert(troops.deck.includes('siegewalker'));
assert.equal(troops.routePromises[0].kind,'debt');
const hour=enterEvent('hourPrice');
hour.gold=100;
assert(!C.routeEvents.choose(hour,'skip'));
assert(C.routeEvents.choose(hour,'1'));
assert.equal(hour.gold,0);
assert.equal(C.fragments(hour),1);

for(const lang of ['zh','en']){
 const page=fs.readFileSync(`work/desktop-dev/pages/${lang}.html`,'utf8');
 const engine=[...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const CARDS='))[1];
 const ctx={module:{exports:{}}};
 vm.runInNewContext(engine,ctx);
 const {Game,TacticalPlan}=ctx.module.exports;
 for(const startingPlayer of [0,1]){
  const staged=C.create(17,{});
  staged.routePromises=['sundown','sundown','patrol','debt','debt'].map(kind=>({kind}));
  C.enter(staged,staged.frontier[0]);
  const g=C.enemies.setup(Game,C.battleSpec(staged,{turnSeconds:30,startingPlayer}));
  const note=g.p[0].hand.find(card=>card.key==='routePromissoryNote');
  assert(note);
  assert.equal(g.p[0].hand.filter(card=>card.key==='routePromissoryNote').length,2);
  assert.equal(g.p[0].hand.length,g.c.startHand);
  const draft=new TacticalPlan(g,0);
  assert(!draft.add('play',[0,note.id,null,0]));
  g.running=true;
  if(startingPlayer===1){
   assert.equal(g.p[1].hand.length,g.c.startHand+1);
   g.requestEndTurn(1);
  }
  assert.equal(g.active,0);
  assert.equal(g.turnEndsAt-g.now,20);
  assert(!g.play(0,note.id,null,0));
  g.requestEndTurn(0);
  assert(!g.locate(note.id));
  assert.equal(g.p[1].hand.length,g.c.startHand+1);
  C.result(staged,true,30);
  assert.equal(staged.routePromises.length,0);
 }
}

const existing=C.create(17,{});
existing.crossRoutesVersion=2;
existing.nodes=existing.nodes.filter(node=>node.type!=='routeEvent');
for(const node of existing.nodes)node.next=node.next.filter(id=>!id.startsWith('trail_'));
existing.visited=['route_0_0','route_1_2','route_2_2'];
existing.current='route_2_2';
existing.phase='map';
existing.frontier=['route_3_2'];
existing.hp=18;
const deck=JSON.stringify(existing.deck);
C.prepareCampaignRoutes(existing);
assert.deepEqual(existing.visited,['route_0_0','route_1_2','route_2_2']);
assert.equal(existing.hp,18);
assert.equal(JSON.stringify(existing.deck),deck);
assert(existing.frontier.length&&existing.frontier.every(id=>C.node(id,existing)));
const migrated=JSON.stringify(existing);
C.prepareCampaignRoutes(existing);
assert.equal(JSON.stringify(existing),migrated);
console.log('PASS 200 seeds in each chapter: 4–8 unique route events, all event types, optional camps and preserved progress');
