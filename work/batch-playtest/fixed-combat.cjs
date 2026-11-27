const assert=require('node:assert/strict');
const {loadPlayer}=require('./player.cjs');
const basePolicy=require('./learned-policy.cjs');
const presets=require('../adventure/duel-presets.json');
const {installTelemetry}=require('./telemetry.cjs');
const {composition}=require('./draft.cjs');
const factions=['weave','time','beat','spellcontrol'];
const factionNames={weave:'魔网',time:'烬契',beat:'雪线',spellcontrol:'树影'};
function variant(base,changes){const counts={...base};for(const[key,n]of Object.entries(changes))counts[key]=(counts[key]||0)+n;
 assert(Object.values(counts).every(n=>n>=0));assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),30);return counts;}
const decks={
 weave:[presets.weave,variant(presets.weave,{weaveloom:-2,weaveseed:-1,spark:1,shell:1,fracture:1}),variant(presets.weave,{spark:-1,filament:-1,pulse:-1,knot:1,mend:1,weaveseed:1})],
 time:[presets.time,variant(presets.time,{imp:-1,cinderkeeper:-1,ember:-1,fracture:3}),variant(presets.time,{imp:-1,cinderkeeper:-1,ember:-1,reignite:1,ashharvester:1,guard:1})],
 beat:[presets.beat,variant(presets.beat,{veteran:-2,relayrider:-1,bulwark:1,medic:1,rearguard:1}),variant(presets.beat,{auroraimpact:-2,snowdispatch:-1,offbeat:1,fracture:1,relief:1})],
 spellcontrol:[presets.spellcontrol,variant(presets.spellcontrol,{siegewalker:-2,auroraimpact:-1,patrol:1,recorder:1,fracture:1}),presets.control]
};
const flatten=counts=>Object.entries(counts).flatMap(([key,count])=>Array(count).fill(key));
function featureNames(cards){return[...basePolicy.names.filter(key=>key.startsWith('combat.')||key.startsWith('attack.')),
 ...Object.keys(cards).map(key=>'play.'+key),...Object.keys(cards).map(key=>'target.'+key),
 'play.pending','play.grave','play.exiled','target.attack','target.health','target.missingHealth','target.deploy',
 'target.enemy','target.pending','target.grave','target.exiled','target.hand','mill.attack','mill.health','mill.deploy'];}
function installPolicy(Game){
 const models=basePolicy.installLearnedPolicy(Game),byGame=new WeakMap();
 const p=Game.prototype,plan=p.aiPlan,choose=p.choose,use=p.useAbility,mill=p.aiMillScore;
 const w=(game,key)=>byGame.get(game)?.[key]||0;
 function targetScore(game,id,owner){
  const loc=game.locate(id),u=loc?.u||game.sourceOnField(id);if(!u)return 0;
  const d=game.c.cards[u.key];
  return w(game,'target.'+u.key)+w(game,'target.attack')*(u.atk||d.atk||0)/5
   +w(game,'target.health')*(u.hp||d.hp||0)/5+w(game,'target.missingHealth')*Math.max(0,(u.maxHp||0)-(u.hp||0))/5
   +w(game,'target.deploy')*d.deploy/10+w(game,'target.enemy')*Number(u.owner!==owner)
   +w(game,'target.pending')*Number(u.state==='deploying')+w(game,'target.grave')*Number(loc?.zone==='grave')
   +w(game,'target.exiled')*Number(loc?.zone==='exiled')+w(game,'target.hand')*Number(loc?.zone==='hand');
 }
 function manual(game,fn){const previous=game.c.aiVsAi;game.c.aiVsAi=false;try{return fn();}finally{game.c.aiVsAi=previous;}}
 p.aiPlan=function(owner,key){const result=plan.call(this,owner,key);
  if(owner!==0||!byGame.has(this)||result.score<=-50)return result;
  return{...result,score:result.score+w(this,'play.'+key)
   +w(this,'play.pending')*this.p[0].board.filter(u=>u?.state==='deploying').length/6
   +w(this,'play.grave')*this.p[0].grave.length/10+w(this,'play.exiled')*this.exiled.filter(u=>u.owner===0).length/10};};
 p.aiMillScore=function(owner,u){const score=mill.call(this,owner,u);if(owner!==0||!byGame.has(this))return score;
  const d=this.c.cards[u.key];return score+w(this,'target.'+u.key)+w(this,'mill.attack')*(d.atk||0)/5
   +w(this,'mill.health')*(d.hp||0)/5+w(this,'mill.deploy')*d.deploy/10;};
 p.choose=function(owner,id,value){
  if(owner!==0||!byGame.has(this))return choose.call(this,owner,id,value);
  const choice=this.choices.find(c=>c.owner===owner&&c.id===id);
  if(!choice)return choose.call(this,owner,id,value);
  const options=this.choiceOptions(choice),delta=option=>targetScore(this,option.targetId??option.value,owner)+targetScore(this,option.handId,owner);
  if(options.some(option=>Math.abs(delta(option))>1e-9)){
   const ranked=this.aiPick(options,option=>Number(option.value===value)+delta(option));
   if(ranked)value=ranked.x.value;
   return manual(this,()=>choose.call(this,owner,id,value));
  }
  return choose.call(this,owner,id,value);
 };
 p.useAbility=function(owner,id,n,target){
  if(owner!==0||!byGame.has(this))return use.call(this,owner,id,n,target);
  const u=this.sourceOnField(id),options=this.abilityTargets(u,n);
  if(options.some(option=>Math.abs(targetScore(this,option.id,owner))>1e-9)){
   const ranked=this.aiPick(options,option=>Number(option.id===target)+targetScore(this,option.id,owner));
   if(ranked)target=ranked.x.id;
   return manual(this,()=>use.call(this,owner,id,n,target));
  }
  return use.call(this,owner,id,n,target);
 };
 return{set(game,weights){models.set(game,weights);byGame.set(game,weights);}};
}
function createExperiment(html,experiment){
 const source=loadPlayer(html),{Game,CARDS,campaign:C,rules,relics}=source;
 const models=installPolicy(Game),telemetry=installTelemetry(Game),faction=experiment.faction;
 assert(factions.includes(faction));
 const effective=source.config(rules);
 for(const list of Object.values(decks))for(const counts of list){assert.equal(flatten(counts).length,30);assert(Object.keys(counts).every(key=>CARDS[key]));}
 function episode(seed,weights,{detailed=false,trace=false,label='trained'}={}){
  const slot=seed%18,variant=Math.floor(slot/6),opponent=['time','beat','spellcontrol'][Math.floor(slot/2)%3],startingPlayer=slot%2;
  const round=Math.floor(seed/18),enemyIndex=(round+variant*2+startingPlayer)%6;
  const profile=C.enemies.profiles[opponent][enemyIndex];
  const node={id:'fixed-'+opponent+'-'+enemyIndex,name:profile[0],faction:opponent,type:enemyIndex>=3?'elite':'battle',depth:3};
  const hp=[36,24,16][(round+Math.floor(slot/2))%3],enemyHp=enemyIndex>=3?34:28;
  const spec={id:'fixed-'+faction,seed,deck:flatten(decks[faction][variant]),enemyDeck:C.enemies.get(node).deck,
   hp,maxHp:36,enemyHp,rules:{...rules,startingPlayer}};
  const g=relics.attach(C.enemies.setup(Game,spec,true),[]);
  if(weights)models.set(g,weights);
  g.interactiveOrdering=true;g.interactiveTriggers=true;
  if(detailed)telemetry.start(g,[spec.deck,spec.enemyDeck],trace);
  g.running=true;
  for(let step=0;step<Math.ceil(g.c.matchSeconds/.05)+20&&!g.ended;step++)g.tick(.05);
  assert(g.ended&&g.p.every(player=>Number.isFinite(player.hp)),'fixed-deck battle stalled');
  const ownHp=Math.max(0,g.p[0].hp),foeHp=Math.max(0,g.p[1].hp);
  const win=ownHp>0&&(foeHp===0||ownHp>foeHp),draw=ownHp===foeHp;
  const result={policy:label,seed,outcome:win?'won':'lost',hp:ownHp,wins:Number(win),battles:1,reachedBoss:false,
   faction,variant,opponent,startingPlayer,enemyProfile:profile[0],enemyHp:foeHp,seconds:g.now,draw};
  const data={runs:[{...result,deckSize:30,relics:[],deck:spec.deck,route:[]}],battles:[],cards:[],combos:[],choices:[]};
  let traceData;
  if(detailed){
   const key={battleId:[label,faction,seed].join(':'),policy:label,seed,nodeId:node.id,encounter:factionNames[faction]+'配比'+(variant+1)+' 对 '+profile[0],faction:opponent,stage:'fixed'};
   data.battles.push({...key,result:draw?'draw':win?'win':'loss',finish:g.p.some(p=>p.hp<=0)?'ko':'timeout',seconds:g.now,
    hpStart:hp,hpEnd:ownHp,enemyHpStart:enemyHp,enemyHpEnd:foeHp,deckSize:30,enemyDeckSize:30,relics:[],deckFactions:composition(CARDS,spec.deck)});
   const stats=telemetry.finish(g);data.cards=stats.cards.map(row=>({...key,win,...row}));data.combos=stats.combos.map(row=>({...key,win,...row}));
   if(trace)traceData={spec,events:stats.trace,engineLog:g.history};
  }
  return{result,reward:draw?0:win?100:-100,data,trace:traceData};
 }
 return{source,effective,episode};
}
module.exports={factions,factionNames,decks,featureNames,createExperiment,installPolicy};
