const assert=require('node:assert/strict'),C=require('../adventure/campaign.js');
const R=require('./relics.js'),II=require('./chapter-two.js');
R.installCampaign(C);II.install(C);
const {CARDS}=require('../time-pact-simple-turnbased/dist/engine.js');
const copy=r=>JSON.parse(JSON.stringify(r));
const visit=(r,id)=>{C.enter(r,'c2-'+id);return r;};
const scene=(r,id,choice='continue')=>{visit(r,id);assert(II.finishScene(C,r,choice),id);return copy(r);};
const fight=(r,id,claim=true)=>{
 visit(r,id);
 const s=C.battleSpec(r),enemy=C.enemies.get(C.node(r.current,r));
 assert.equal(s.enemyDeck.length,30,id);
 assert(s.enemyDeck.every(k=>CARDS[k]),id);
 assert.equal(s.enemyHp,II.encounters[r.current].hp);
 assert.equal(s.enemyDeck.length,enemy.deck.length);
 C.result(r,true,Math.max(1,r.hp-4));
 if(claim){
  C.claim(r,0);
  if(r.phase==='relic')C.claimRelic(r,null);
 }else assert(II.skipAssimilation(C,r));
 return copy(r);
};
let routes=0;
const supports=(seed,...ids)=>{
 const graph=II.generateMap(seed);
 return ids.filter(Boolean).every(id=>graph.some(n=>n.id==='c2-'+id));
};
for(const first of [null,'N03','N04'])for(const second of [null,'N06','N07'])for(const result of ['sealed','shared']){
 const seed=Array.from({length:500},(_,i)=>i+1).find(n=>supports(n,first,second));
 assert(seed,'every authored story branch must be possible');
 let r=C.create(seed),c1=r.nodes.find(n=>n.type==='boss');
 r.phase='won';r.current=c1.id;r.visited=[c1.id];r.frontier=[];r.battles=1;r.hp=31;
 r.relics=['core','dream'];r.collection=['shell'];
 const before={deck:[...r.deck],hp:r.hp,gold:r.gold,relics:r.relics,collection:r.collection};
 assert(II.start(C,r));
 assert(!II.start(C,r));
 for(const [k,v] of Object.entries(before))assert.deepEqual(r[k],v,k);
 assert(r.visited.includes(c1.id));
 r=scene(r,'N01');r=fight(r,'N02',first!=='N03');
 if(first==='N03')r=scene(r,first,'decline');
 if(first==='N04')r=fight(r,first);
 r=scene(r,'N05');
 if(second==='N06'){
  r=fight(r,second,false);
  assert.equal(r.phase,'story');
  assert(II.finishScene(C,r,'spare'));
  assert.equal(r.chapterTwo.restraint,'spare');
 }else if(second)r=scene(r,second);
 r=scene(r,'N08');r=fight(r,'N09',first!=='N03');
 assert.equal(r.chapterTwo.assimilation,first!=='N03');
 visit(r,'N10');r=copy(r);
 assert.equal(r.chapterTwo.resolution,null);
 assert(II.finishScene(C,r,result));
 r=copy(r);
 assert.equal(r.phase,'won');
 assert(r.chapterTwo.complete);
 assert.equal(r.chapterTwo.resolution,result);
 assert(!II.finishScene(C,r,result==='shared'?'sealed':'shared'));
 assert(['N01','N02','N05','N08','N09','N10'].every(id=>r.visited.includes('c2-'+id)));
 routes++;
}
{
 const spine=['N01','N02','N05','N08','N09','N10'].map(id=>'c2-'+id);
 const graphs=new Set(),nodeCounts=new Set(),supplyRoutes=new Map();
 for(let seed=1;seed<=120;seed++){
  const graph=II.generateMap(seed),byId=new Map(graph.map(n=>[n.id,n]));
  assert.deepEqual(graph,II.generateMap(seed));
  for(const n of graph){
   assert(n.x>60&&n.x<1490&&n.y>60&&n.y<590);
   for(const next of n.next)assert(byId.get(next).x>n.x);
   if(n.id.includes('-supply-'))supplyRoutes.set(n.type,seed);
  }
  function checkPath(id,path=[]){
   const n=byId.get(id),now=[...path,id];
   if(!n.next.length)assert.deepEqual(now.filter(k=>spine.includes(k)),spine);
   else n.next.forEach(k=>checkPath(k,now));
  }
  checkPath(spine[0]);
  graphs.add(JSON.stringify(graph.map(n=>[n.id,n.next])));
  nodeCounts.add(graph.length);
 }
 assert(graphs.size>8);
 assert.equal(nodeCounts.size,2);
 assert.equal(supplyRoutes.size,3);
 for(const [type,seed] of supplyRoutes){
  let r=C.create(seed);
  assert(II.start(C,r,true));
  r=scene(r,'N01');r=fight(r,'N02',false);
  const id='supply-'+type;
  if(!r.frontier.includes('c2-'+id))r=scene(r,'N05');
  visit(r,id);
  if(type==='camp')C.edit(r,r.deck,r.collection);
  if(type==='shop'){assert.equal(C.stock(r).length,3);C.complete(r);}
  if(type==='chest'){
   C.chest(r);C.claim(r,0);
   if(r.phase==='relic')C.claimRelic(r,null);
   assert.deepEqual(r.chapterTwo.claimedBattles,[]);
  }
  assert.equal(r.phase,'map');
  assert(r.visited.includes('c2-'+id));
 }
}
{
 const r=C.create(12);
 assert(II.start(C,r,true));
 assert(r.chapterTwo.preview);
 scene(r,'N01');visit(r,'N02');C.result(r,false,0);
 assert.equal(r.phase,'lost');assert(!r.chapterTwo.complete);
}
console.log('PASS',routes,'story routes / endings, 120 seeds, all supply routes, reload, campaign carryover, rewards and defeat');
