const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {embeddedString}=require('../batch-playtest/player.cjs');
const R=require('./relics.js'), E=require('./relic-expansion.js');
const data=require('./relic-expansion-data.json');
Object.assign(R.DATA,data);
assert.equal(Object.keys(R.DATA).length,40);
const tests=new Set();

for(const lang of ['zh','en']){
 const source=[...fs.readFileSync(`work/desktop-dev/pages/${lang}.html`,'utf8').matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
  .find(x=>x[1].includes('const CARDS='))[1];
 const realm={module:{exports:{}}};
 vm.runInNewContext(source,realm);
 const {Game,TacticalPlan,CARDS}=realm.module.exports;
 const original=Game.prototype.resolveEffect;
 Game.prototype.resolveEffect=function(e){
  if(typeof e.test==='function')return e.test(this);
  return original.call(this,e);
 };
 R.install(Game);
 E.installBattle(Game);
 const make=(name,active=0)=>{
  tests.add(name);
  const g=new Game({bot:false});
  Object.assign(g,{active,turn:active?2:3,running:true,now:0,turnEndsAt:30,campaignId:'test'});
  for(const p of g.p){p.board.fill(null);p.deck=[];p.hand=[];p.grave=[];p.hp=30;p.maxHp=36;}
  R.attach(g,[name]);
  return g;
 };
 const card=(g,key,owner=0,state='ready',props={})=>{
  const u=g.card(owner,key),p=g.p[owner];
  const {atk,hp}=CARDS[key];
  Object.assign(u,{state,atk,hp,maxHp:hp,readyAt:10,rechargeAt:9,charges:state==='ready'?1:0,...props});
  if(['deck','hand','grave'].includes(state))p[state].push(u);
  else p.board[p.board.indexOf(null)]=u;
  return u;
 };
 const act=(g,owner,test,sourceId=0)=>g.resolveEffect({owner,sourceId,test});
 const hit=(g,a,b)=>{
  assert(g.attack(a.owner,a.id,g.ref(b.owner,b.id?b:undefined)));
  g.now=g.events[0].at;g.drain();
 };

 {
  const g=make('staggerGauge'),third=card(g,'demon',0,'deploying',{readyAt:25});
  g.resolve(card(g,'shell',0,'deploying'));g.now=2;
  g.resolve(card(g,'spark',0,'deploying'));
  assert.equal(third.readyAt,23);
 }
 {
  const g=make('deadlinePendulum'),u=card(g,'shell',0,'deploying',{readyAt:30});
  g.now=26;assert(g.useRelic(0,'deadlinePendulum',u.id));assert.equal(u.readyAt,26);
  g.endTurn();g.endTurn();assert.equal(g.turnEndsAt-g.now,26);
 }
 {
  const g=make('unalteredDial'),u=card(g,'shell',0,'deploying');
  g.resolve(u);assert.equal(u.rechargeAt,g.now);
 }
 {
  const g=make('openSlotWeight'),u=card(g,'shell',0,'hand');
  assert(g.play(0,u.id));assert.equal(u.readyAt,CARDS.shell.deploy-2);
 }
 {
  const g=make('twinDial'),a=card(g,'shell',0,'deploying'),b=card(g,'spark',0,'deploying');
  const plan=new TacticalPlan(g,0);
  assert(plan.add('useRelic',[0,'twinDial',a.id,b.id]));
  assert.equal(a.readyAt,10);assert(plan.commit().ok);assert.equal(a.readyAt,13);assert.equal(b.readyAt,7);
 }
 {
  const g=make('silentWeight');
  g.resolve(card(g,'shell',0,'deploying'));g.resolve(card(g,'spark',0,'deploying'));
  g.endTurn();assert.equal(g.p[0].bank,2);
 }
 {
  const g=make('watchBell',1),u=card(g,'spark',1);
  assert(g.attack(1,u.id,g.ref(0)));assert.equal(g.events[0].at,g.c.attackWindup+1.5);
 }
 {
  const g=make('bladeSheath'),a=card(g,'shell',0,'ready',{atk:1,hp:6}),b=card(g,'shell',1,'ready',{atk:4,hp:6});
  hit(g,a,b);assert.equal(a.hp,4);assert.equal(b.hp,5);
 }
 {
  const g=make('invertedBell'),a=card(g,'spark');
  assert(g.attack(0,a.id,g.ref(1)));card(g,'shell',1);
  g.now=g.events[0].at;g.drain();
  assert.equal(g.p[1].hp,30);assert.equal(a.rechargeAt,2);
 }
 {
  const g=make('rearstep',1),a=card(g,'spark',1),b=card(g,'shell',0,'ready',{charges:0});
  hit(g,a,b);g.endTurn();assert.equal(b.rechargeAt,7);
 }
 {
  const g=make('scarBanner'),a=card(g,'spark'),b=card(g,'spark'),c=card(g,'shell',1,'ready',{atk:0,hp:12});
  hit(g,a,c);hit(g,b,c);assert.equal(c.hp,12-a.atk-b.atk-2);
 }
 {
  const g=make('gapWhistle',1),a=card(g,'spark',1),b=card(g,'shell',0,'deploying',{readyAt:3});
  assert(g.attack(1,a.id,g.ref(0)));assert(g.useRelic(0,'gapWhistle',b.id));assert.equal(b.state,'ready');
  g.now=g.events[0].at;g.drain();assert.equal(g.p[0].hp,32);
 }
 {
  const g=make('unwornInk'),a=card(g,'spark',0,'ready',{hp:1}),b=card(g,'shell',1);
  const m=card(g,'imp',0,'deck'),top=card(g,'lantern',0,'deck'),next=card(g,'shell',0,'deck');
  hit(g,a,b);act(g,0,game=>game.sendGrave(m));
  assert(g.p[0].hand.includes(next));assert.equal(g.p[0].deck.at(-1),top);
 }
 {
  const g=make('ashTray'),m=card(g,'imp',0,'grave'),a=card(g,'spark',0,'ready',{hp:1}),b=card(g,'shell',1);
  card(g,'shell',0,'deck');act(g,0,game=>game.banish(m));hit(g,a,b);
  assert.equal(g.p[0].hp,32);assert.equal(g.p[0].hand.length,1);
 }
 {
  const g=make('nameTongs'),a=card(g,'imp',0,'deck'),b=card(g,'demon',0,'deck'),spell=card(g,'hell',0,'deploying');
  act(g,0,game=>{game.sendGrave(a);game.sendGrave(b);});assert.equal(spell.readyAt,8);
 }
 {
  const g=make('expiredLedger'),a=card(g,'demon',0,'deploying'),b=card(g,'shell',0,'deploying');
  g.endTurn();assert(g.p[0].deck.some(u=>u.id===b.id));assert(g.exiled.some(u=>u.id===a.id));
 }
 {
  const g=make('leakingCup'),a=card(g,'spark',0,'ready',{hp:1}),b=card(g,'shell',1);
  const next=card(g,'shell',0,'hand');
  hit(g,a,b);act(g,0,game=>game.damage(game.p[1],3),a.id);
  assert(g.play(0,next.id));assert.equal(next.readyAt-g.now,CARDS.shell.deploy-2);
 }
 {
  const g=make('lastBell');
  for(const k of ['imp','demon','shell'])g.sendGrave(card(g,k,0,'deck'));
  assert(g.useRelic(0,'lastBell','damage'));assert.equal(g.p[1].hp,25);
  assert(!g.useRelic(0,'lastBell','damage'));
 }
 {
  const g=make('stationTag'),a=card(g,'shell'),b=card(g,'spark',0,'hand');
  assert(g.bounce(a));assert(g.play(0,b.id,null,0));assert.equal(b.readyAt,1);
 }
 {
  const g=make('escortClasp',1),a=card(g,'shell');
  act(g,0,game=>game.bounce(a));g.endTurn();g.running=true;
  assert(g.play(0,a.id));assert.equal(a.readyAt-g.now,CARDS.shell.deploy-3);
 }
 {
  const g=make('snowNeedle'),a=card(g,'shell',0,'ready',{relicEnemyHit:true});
  assert(g.bounce(a));assert(g.play(0,a.id));g.resolve(a);assert.equal(g.p[0].hp,33);
 }
 {
  const g=make('missingDocket',1);
  for(const key of ['spark','shell','vanguard','quartermaster'])card(g,key,1,'hand');
  card(g,'shell',0,'deck');card(g,'spark',0,'deck');
  for(let i=0;i<3;i++)assert(g.play(1,g.p[1].hand[0].id));
  assert.equal(g.relicDocket.key,'quartermaster');
  assert(g.play(1,g.relicDocket.id));assert.equal(g.p[0].hand.length,2);
 }
 {
  const g=make('archiveMirror',1);card(g,'scribe');
  const u=card(g,'auroraimpact',1,'deploying'),own=card(g,'seal',0,'hand');
  g.resolve(u);g.now=2;g.drain();g.endTurn();g.running=true;
  assert(g.play(0,own.id));assert.equal(own.readyAt-g.now,Math.max(1,CARDS.seal.deploy-2));
 }
 {
  const g=make('fifthClasp'),a=card(g,'shell',0,'ready',{atk:6});
  card(g,'temperedsteelshield',0,'ready',{boundId:a.id});
  const gear=card(g,'temperedsteelblade',0,'resolving');g.resolveEffect({owner:0,key:gear.key,code:gear.key+'1',sourceId:gear.id,data:{targetId:a.id}});
  assert(g.attack(0,a.id,g.ref(1)));assert.equal(g.events[0].at,g.c.attackWindup-.75);
 }
 {
  const g=make('lockBox'),a=card(g,'shell',0,'ready',{atk:6});
  const gear=card(g,'temperedsteelshield',0,'ready',{boundId:a.id});
  g.sendGrave(a);
  assert(g.useRelic(0,'lockBox',gear.id));assert(g.play(0,gear.id));
  assert.equal(gear.readyAt,CARDS[gear.key].deploy+2);
 }
 assert.equal(tests.size,25);

 // This enemy can banish an effect's source as a cost before the effect resolves.
 const Enemies=require('../adventure/enemies.js'), baseCampaign=require('../adventure/campaign.js');
 const encounter=Enemies.profiles.time.find(([name])=>name==='失控仪轨');
 const enemyDeck=Object.entries(encounter[3]).flatMap(([key,count])=>Array(count).fill(key));
 for(let seed=1;seed<=16;seed++){
  const run=baseCampaign.create(seed);
  const g=Enemies.setup(Game,{id:encounter[0],seed,deck:run.deck,enemyDeck,hp:36,maxHp:36,enemyHp:20});
  R.attach(g,['core']);
  g.running=true;
  assert(g.requestEndTurn(0));
  for(let step=0;step<450&&!g.ended;step++)g.tick(.05);
  assert(g.ended||g.now>=22, 'enemy clock must advance past the queued effects');
 }

 if(lang==='en')continue;
 const html=fs.readFileSync(process.argv[2]||'outputs/行走异度-电脑开发版-长战役.html','utf8');
 const campaign=embeddedString(html,'const CAMPAIGN_HTML=');
 const scripts=[...campaign.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
 const vars=vm.createContext({window:{frameElement:{dataset:{mode:'campaign'}}},CARDS});
 for(const source of scripts.slice(0,3))vm.runInContext(source,vars);
 vm.runInContext(fs.readFileSync('work/desktop-dev/campaign-shop.js','utf8')+
  '\ninstallCampaignShop(Campaign,CARDS,Campaign.random);WorldwalkerRelicExpansion.installCampaign(Campaign);',vars);
 const C=vars.Campaign;
 const newRun=name=>{tests.add(name);const r=C.create(12,{});r.relics=[name];return r;};
 const enter=(r,type)=>{
  const n=r.nodes.find(n=>n.type===type);
  r.frontier=[n.id];C.enter(r,n.id);return n;
 };
 {
  const r=newRun('blankStamp');enter(r,'shop');r.gold=300;
  const items=C.stock(r),p=items[0].price;C.buy(r,0);
  assert.equal(r.gold,300-p+8);assert.equal(C.shopCardPrice(r,items[1]),items[1].price);
 }
 {
  const r=newRun('spareKey');r.relics=[];r.phase='relic';r.relicOffer=['spareKey'];
  C.claimRelic(r,'spareKey');assert.equal(C.fragments(r),1);
  enter(r,'camp');const [a,...deck]=r.deck;r.collection=['tomorrow'];
  C.edit(r,[...deck,'tomorrow'],[a]);assert.equal(C.fragments(r),2);
 }
 {
  const r=newRun('salvageList');enter(r,'battle');
  while(r.deck.length<60)r.deck.push('shell');
  C.result(r,true,20);C.claim(r,0);assert.equal(C.fragments(r),1);
 }
 {
  const r=newRun('leyLantern');enter(r,'battle');const saved=JSON.stringify(r);
  assert(C.battleSpec(r).relicOpeningDraw);assert(C.battleSpec(r).relicOpeningDraw);assert.equal(JSON.stringify(r),saved);
  C.result(r,true,20);C.claim(r,0);
  r.deck.length=30;
  r.expansionRelics.lanternBattles=100;
  enter(r,'elite');assert(C.battleSpec(r).relicOpeningDraw);
 }
 {
  const r=newRun('departureNote');enter(r,'battle');C.result(r,true,20);
  const before=r.packs.map(p=>p.id),index=r.packs.findIndex((_,i)=>C.canRerollRelicPacks(r,i));
  assert(C.rerollRelicPacks(r,index));
  assert(!before.includes(r.packs[index].id));
  assert(r.packs.every((p,i)=>i===index||p.id===before[i]));
  assert(!C.rerollRelicPacks(r,index));
  C.claim(r,0);enter(r,'elite');C.result(r,true,20);
  assert(r.packs.some((_,i)=>C.canRerollRelicPacks(r,i)));
 }
 {
  const r=newRun('departureNote');enter(r,'boss');C.result(r,true,20);
  const index=r.packs.findIndex(p=>p.enemyReward);
  const before=r.packs.slice();
  assert(C.canRerollRelicPacks(r,index));
  const eligible=C.fixedReplacement(r,index).map(p=>p.id);
  assert(C.rerollRelicPacks(r,index));
  assert(eligible.includes(r.packs[index].id));
  assert(r.packs[index].enemyReward);
  assert(r.packs.every((pack,i)=>i===index||pack===before[i]));
 }
 {
  const r=newRun('duskMarker');const a=r.nodes.find(n=>n.type==='battle'),b=r.nodes.find(n=>n.id!==a.id);
  r.frontier=[a.id,b.id];assert(C.markRelicRoute(r,a.id));C.enter(r,a.id);C.result(r,true,20);
  assert.equal(r.hp,25);assert(!r.expansionRelics.markedNode);
 }
 {
  const late=Object.keys(data).filter(key=>data[key].stageTwo);
  assert.equal(late.length,2);
  for(const chapter of [1,2]){
   const run=C.create(12,{});
   run.relics=Object.keys(vars.WorldwalkerRelics.DATA).filter(key=>!late.includes(key));
   enter(run,'chest');run.chapter=chapter;C.chest(run);
   assert.deepEqual(Array.from(run.relicOffer||[]).sort(),chapter===1?[]:late.sort());
  }
 }
 for(const key of Object.keys(data))assert(tests.has(key),key);
 tests.clear();
}
console.log('PASS 25 battle relics in both languages and six campaign relics');
