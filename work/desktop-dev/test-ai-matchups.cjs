const assert=require('node:assert/strict');
const {loadPlayer}=require('../batch-playtest/player.cjs');
const {Game,CARDS,campaign:C,rules}=loadPlayer('outputs/行走异度-玩家版.html');
const presets=require('../adventure/duel-presets.json');
const excluded=new Set(Object.keys(CARDS).filter(key=>['arms','warband'].includes(CARDS[key].faction)));
for(const [name,counts] of Object.entries(presets)){
 assert.equal(Object.values(counts).reduce((sum,count)=>sum+count,0),30,name);
 assert(Object.keys(counts).every(key=>CARDS[key]&&counts[key]<=6),name);
}
assert(Object.values(C.POOLS).flat().every(key=>!excluded.has(key)));
for(const profiles of Object.values(C.enemies.profiles)){
 for(const [name,,,counts] of profiles){
  assert.equal(Object.values(counts).reduce((sum,count)=>sum+count,0),30,name);
  assert(Object.keys(counts).every(key=>CARDS[key]&&!excluded.has(key)),name);
 }
}
const old=C.create(42);
old.deck[0]='armschampion';
old.collection.push('siphonblade');
old.packs=[{cards:['armschampion','spark']}];
old.shop=[{cards:['brokencragguard','spark']}];
C.restrictChapterOne(old);
assert.equal(old.deck.length,30);
assert.deepEqual(Array.from(old.reservedChapterCards),['armschampion','siphonblade']);
assert([...old.deck,...old.collection,...old.packs[0].cards,...old.shop[0].cards].every(key=>!excluded.has(key)));
C.restrictChapterOne(old);
assert.equal(old.reservedChapterCards.length,2);

function run(game){
 game.running=true;
 for(let i=0;i<6200&&!game.ended;i++)game.tick(.05);
 assert(game.ended&&game.p.every(p=>Number.isFinite(p.hp)),'AI match did not complete');
 return game.p.map(p=>Math.max(0,p.hp));
}
const duel={};
for(const opponent of Object.keys(presets).filter(key=>key!=='warband')){
 const stats=duel[opponent]={win:0,lose:0,draw:0,burn:0,bindings:0,championSearch:0,championRescue:0};
 for(let seed=1;seed<=12;seed++)for(const side of [0,1]){
  const deckTypes=side===0?['warband',opponent]:[opponent,'warband'];
  const g=new Game({...rules,deckTypes,seed,aiVsAi:true,fixedOpening:false});
  const original=g.resolveEffect;
  g.resolveEffect=function(e){
   const result=original.call(this,e);
   if(e.owner===side){
    if(['bloodkindlevanguard1','brokencragguard1'].includes(e.code))stats.burn++;
    if(this.sourceOnField(e.sourceId)?.boundId&&excluded.has(e.key)&&CARDS[e.key].kind==='spell')stats.bindings++;
    if(e.code==='armschampion1')stats.championSearch++;
   }
   return result;
  };
  const [a,b]=run(g);
  const delta=(a-b)*(side===0?1:-1);
  stats[delta>0?'win':delta<0?'lose':'draw']++;
  stats.championRescue+=g.history.filter(x=>x.text.includes('武装冠军将武装送墓')).length;
 }
}
const opening={};
for(let seed=1;seed<=90;seed++){
 const r=C.create(seed);
 const n=r.nodes[0];
 C.enter(r,n.id);
 const spec=C.battleSpec(r,rules);
 assert.equal(spec.enemyDeck.length,30,n.faction);
 assert(spec.enemyDeck.every(k=>!excluded.has(k)));
 if(n.faction==='spellcontrol')assert.equal(spec.enemyDeck.filter(k=>k==='siegewalker').length,1);
 C.rewards(r).forEach(pack=>assert(pack.cards.every(k=>!excluded.has(k))));
 const g=C.enemies.setup(Game,spec,true),[a,b]=run(g);
 const s=opening[n.faction]??={win:0,lose:0,draw:0};
 s[a>b?'win':a<b?'lose':'draw']++;
}
console.log(JSON.stringify({duel,opening},null,2));
