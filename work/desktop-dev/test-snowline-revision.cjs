const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const lang of ['zh','en']){
 const html=fs.readFileSync('work/desktop-dev/pages/'+lang+'.html','utf8');
 const source=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x=>x[1].includes('const CARDS='))[1];
 const context={module:{exports:{}}};vm.runInNewContext(source,context);
 const {Game,TacticalPlan,CARDS}=context.module.exports;
 assert.equal(CARDS.breaker.deploy,25);
 assert.equal(CARDS.command.duration,15);
 assert.equal(CARDS.command.spellType,'persistent');
 assert.equal(CARDS.relief.spellType,'instant');
 const newGame=()=>{
  const g=new Game({bot:false});g.running=true;
  for(const p of g.p){p.board.fill(null);p.deck=[];p.hand=[];p.grave=[];}
  return g;
 };
 const add=(g,zone,key,owner=0)=>{
  const u=g.card(owner,key),d=g.c.cards[key],p=g.p[owner];
  Object.assign(u,{state:zone==='board'?'ready':zone,atk:d.atk,hp:d.hp,maxHp:d.hp});
  if(zone==='board')p.board[p.board.indexOf(null)]=u;else p[zone].push(u);
  return u;
 };
 const resolveQueue=g=>{while(g.effects.length){const e=g.effects.shift();g.resolveEffect(e);}g.clean();};
 {
  const g=newGame();
  Object.assign(g,{active:0,turn:2,turnEndsAt:30});
  const breaker=add(g,'board','breaker'),scout=add(g,'board','vanguard');
  const mandate=add(g,'deck','snowlinemandate'),orders=add(g,'grave','relief');
  const courier=add(g,'hand','snowlinecourier'),sameName=add(g,'hand','vanguard');
  const command=add(g,'hand','command'),veteran=add(g,'deck','veteran');
  for(let i=0;i<6;i++)add(g,'deck','fracture');
  for(const key of ['vanguard','relayrider','bulwark','medic'])add(g,'deck',key);
  const slot=g.p[0].board.indexOf(scout);
  const advance=until=>{while(g.now+1e-8<until)g.tick(.05);};
  const pick=(code,target,hand)=>{
   const choice=g.choices.find(c=>c.code===code);
   assert(choice,code+' @ '+g.now+' '+JSON.stringify(g.choices)+' '+JSON.stringify(g.history.slice(-8)));
   const option=g.choiceOptions(choice).find(x=>x.targetId===target.id&&(!hand||x.handId===hand.id));
   assert(option,code+' target');
   assert(g.choose(0,choice.id,option.value));
  };
  assert(g.play(0,command.id));
  assert(g.useAbility(0,breaker.id,2,mandate.id));
  advance(4);
  const choice=g.choices.find(c=>c.code==='snowlinemandate1');
  assert(choice);
  assert(!g.choiceOptions(choice).some(x=>x.targetId===scout.id&&x.handId===sameName.id));
  pick('snowlinemandate1',scout,courier);
  advance(5);
  assert.equal(g.p[0].board[slot],courier);
  assert.equal(courier.readyAt,7);
  advance(7);
  pick('snowlinecourier1',orders);
  advance(8);
  assert(g.p[0].deck.includes(orders));
  assert(g.useAbility(0,breaker.id,2,orders.id));
  advance(11);
  pick('relief1',courier,veteran);
  advance(12);
  assert.equal(g.p[0].board[slot],veteran);
  assert(g.p[0].hand.includes(courier));
  pick('snowlinecourier2',command);
  advance(13);
  assert.equal(command.readyAt,18);
  advance(18);
  assert.equal(command.state,'ready');
  assert.equal(g.turn,2);
  assert(!g.canUse(courier,1,'name')&&!g.canUse(courier,2,'name'));
  assert(!g.canUse(mandate,1,'name'));
 }
 {
  const g=newGame(),imp=add(g,'hand','imp'),scout=add(g,'hand','vanguard'),enemy=add(g,'board','shell',1);
  assert(g.play(0,imp.id));
  assert(g.play(0,scout.id));
  assert(g.effects.some(e=>e.sourceId===imp.id&&e.code==='imp1'),'explicit on-placement trigger still fires');
  assert(!g.canAbility(scout,3),'active monster ability is blocked until arrival');
  g.now=scout.readyAt;g.drain();resolveQueue(g);
  assert(g.canAbility(scout,3));
  assert(g.abilityTargets(scout,3).some(t=>t.id===enemy.id));
 }
 {
  const g=newGame(),ally=add(g,'board','spark'),enemy=add(g,'board','spark',1);
  const pending=add(g,'board','spark');pending.state='deploying';pending.readyAt=100;
  function cast(key,target){
   const spell=add(g,'hand',key);
   assert(g.play(0,spell.id));
   g.now=spell.readyAt;g.drain();
   const choice=g.choices.find(x=>x.sourceId===spell.id);
   assert.deepEqual(Array.from(g.choiceOptions(choice),x=>x.value).sort(),[ally.id,enemy.id].sort());
   assert(g.choose(0,choice.id,target.id));resolveQueue(g);
   assert.equal(g.locate(spell.id).zone,'grave');
  }
  cast('balanceinscription',ally);
  assert.equal(ally.atk,CARDS.spark.atk+3);
  assert.equal(ally.hp,CARDS.spark.hp+3);
  cast('vigorinscription',enemy);
  assert.equal(enemy.maxHp,CARDS.spark.hp+5);
  cast('edgeinscription',ally);
  assert.equal(ally.atk,CARDS.spark.atk+8);
  ally.rechargeAt=g.now+6;
  cast('hasteinscription',ally);
  assert.equal(ally.rechargeAt,g.now);
  assert.equal(g.attackInterval(ally),g.c.attackCooldown-1);
  g.turn=2;ally.charges=1;
  assert(g.attack(0,ally.id,{owner:1,id:enemy.id}));
  assert.equal(ally.rechargeAt,g.now+g.c.attackCooldown-1);
  g.bounce(ally);
  assert.equal(g.attackInterval(ally),g.c.attackCooldown);
 }
 {
  const g=newGame(),b=add(g,'hand','breaker'),spell=add(g,'deck','ritual'),persistent=add(g,'deck','command');
  assert(g.play(0,b.id,null,0));
  assert(!g.choices.some(x=>x.code==='breaker1'));
  assert(!g.canAbility(b,2));
  assert(!g.useAbility(0,b.id,2,spell.id));
  assert.equal(g.abilityTargets(b,2).length,0);
  g.now=b.readyAt;g.drain();
  assert.deepEqual(Array.from(g.abilityTargets(b,2),x=>x.id),[spell.id]);
  assert(g.useAbility(0,b.id,2,spell.id));resolveQueue(g);
  assert.equal(g.locate(spell.id).zone,'coveredSpells');
  assert(!g.field().includes(spell));
  const ui=html.slice(html.indexOf('function coveredStackMarkup('),html.indexOf('function renderPreview(){'));
  vm.runInNewContext(ui,context);
  const own=context.coveredMaterialMarkup(g,b,0,lang==='en',String,x=>x+'s');
  assert(own.includes(CARDS.ritual.name)&&own.includes(CARDS.ritual.text));
  assert(own.includes(g.remaining(spell)+'s'));
  assert.equal(context.coveredMaterialMarkup(g,b,1,lang==='en',String,String),'');
  assert(context.coveredStackMarkup(g,b,lang==='en').includes('covered-stack'));
  assert(g.redeploy(b,10));
  assert(!g.canAbility(b,2));
  g.endTurn();
  assert.equal(g.locate(spell.id).zone,'coveredSpells');
  assert(g.exiled.some(x=>x.id===b.id));
  g.now=spell.readyAt;g.drain();resolveQueue(g);
  assert.equal(g.locate(spell.id).zone,'grave');
  assert.equal(context.coveredStackMarkup(g,b,lang==='en'),'');
  assert(g.p[0].deck.includes(persistent));
 }
 {
  const g=newGame(),b=add(g,'board','breaker');
  const first=add(g,'deck','pulse'),second=add(g,'deck','mend');
  g.active=1;
  const turn=g.turn;
  assert(g.useAbility(0,b.id,2,first.id));resolveQueue(g);
  assert(!g.canAbility(b,2));
  g.now=first.readyAt;g.drain();resolveQueue(g);
  assert(g.useAbility(0,b.id,2,second.id));resolveQueue(g);
  assert.equal(g.turn,turn);
  assert.equal(g.coveredBy(b).id,second.id);
 }
 {
  const g=newGame(),b=add(g,'board','breaker'),enemy=add(g,'board','spark',1),other=add(g,'board','spark');
  const enemySpell=add(g,'board','command',1);
  b.state='deploying';
  g.resolve(b);
  const choice=g.choices.find(x=>x.code==='breaker1');
  assert(choice.data.required);
  assert.deepEqual(Array.from(g.choiceOptions(choice),x=>x.value),[enemy.id,enemySpell.id]);
  assert(!g.choose(0,choice.id,other.id));
  assert(g.choose(0,choice.id,enemySpell.id));resolveQueue(g);
  assert.equal(g.locate(b.id).zone,'board');
  assert.equal(g.locate(enemy.id).zone,'board');
  assert.equal(g.locate(other.id).zone,'board');
  assert.equal(g.locate(enemySpell.id).zone,'grave');
  b.state='deploying';g.resolve(b);
  assert(g.choose(0,g.choices.find(x=>x.code==='breaker1').id,enemy.id));resolveQueue(g);
  assert.equal(g.locate(enemy.id).zone,'grave');
  const spell=add(g,'deck','auroraimpact');
  g.active=1;
  assert(g.canAbility(b,2));
  assert(g.useAbility(0,b.id,2,spell.id));resolveQueue(g);
  assert.equal(g.locate(spell.id).zone,'coveredSpells');
  const pending=add(g,'board','shell',1);pending.state='deploying';pending.readyAt=100;
  const ready=add(g,'board','spark',1),persistent=add(g,'board','command',1);
  g.now=spell.readyAt;g.drain();resolveQueue(g);
  assert.equal(g.locate(spell.id).zone,'grave');
  assert.equal(g.locate(ready.id).zone,'grave');
  assert.equal(pending.hp,CARDS.shell.hp);
  assert.equal(other.hp,CARDS.spark.hp);
  assert.equal(g.locate(persistent.id).zone,'board');
 }
 {
  const g=newGame(),spell=add(g,'hand','auroraimpact'),enemy=add(g,'board','shell',1);
  assert(g.play(0,spell.id));
  // 2026-11-29 neutral buff: 极光冲击 deploys in 8s (was 15s) and deals 4 (was 3).
  assert.equal(spell.readyAt-g.now,CARDS.auroraimpact.deploy*g.c.deployScale);
  assert.equal(CARDS.auroraimpact.deploy,8);
  g.now=spell.readyAt;g.drain();resolveQueue(g);
  assert.equal(enemy.hp,CARDS.shell.hp-4);
  assert.equal(g.locate(spell.id).zone,'grave');
 }
 {
  const g=newGame(),patrol=add(g,'board','patrol'),pending=add(g,'hand','shell',1);
  g.active=1;
  assert(g.play(1,pending.id));
  const choose=(code,target)=>{
   const choice=g.choices.find(x=>x.code===code);
   assert(choice,code);
   assert(g.choose(0,choice.id,target.id));resolveQueue(g);
  };
  choose('patrol2',pending);
  assert.equal(pending.readyAt,CARDS.shell.deploy+5);
  const ready=add(g,'board','filament',1);
  g.bounce(patrol);
  choose('patrol3',pending);
  assert.equal(pending.readyAt,CARDS.shell.deploy+10);
  const scribe=add(g,'board','scribe');
  scribe.state='deploying';g.resolve(scribe);
  const choice=g.choices.find(x=>x.code==='scribe1');
  assert.deepEqual(Array.from(g.choiceOptions(choice),x=>x.value),[ready.id]);
  choose('scribe1',ready);
  assert.equal(ready.state,'deploying');
  assert.equal(ready.readyAt-g.now,CARDS.filament.deploy);
  const rewinder=add(g,'board','rewinder'),target=add(g,'board','spark',1);
  g.active=0;
  const option=g.abilityTargets(rewinder,1).find(x=>x.costId===scribe.id&&x.targetId===target.id);
  assert(g.useAbility(0,rewinder.id,1,option.id));resolveQueue(g);
  assert.equal(target.state,'deploying');
  assert.equal(target.readyAt-g.now,15);
 }
 {
  const g=newGame(),center=add(g,'hand','command');
  assert(g.play(0,center.id,null,0));
  for(let i=0;i<3;i++)g.bounce(add(g,'board','spark'));
  assert.equal(center.readyAt,15);
  g.now=15;g.drain();
  assert.equal(center.state,'ready');assert.equal(center.durationEndsAt,30);
  for(const now of [20,25,30]){
   const target=add(g,'deck','breaker');
   g.now=now;g.drain();
   const pulse=g.choices.find(c=>c.code==='command2');
   assert(pulse,'pulse at '+now);
   assert(g.choose(0,pulse.id,target.id));resolveQueue(g);
   assert(g.p[0].hand.includes(target));
  }
  assert.equal(g.locate(center.id).zone,'grave');
 }
 {
  const g=newGame(),horn=add(g,'hand','relief'),a=add(g,'board','breaker'),b=add(g,'deck','vanguard');
  add(g,'hand','medic');
  g.p[0].board[1]=a;g.p[0].board[0]=null;
  assert(g.play(0,horn.id,null,0));
  g.now=2;g.drain();
  const c=g.choices.find(x=>x.code==='relief1');
  assert(c);
  assert(g.choiceOptions(c).every(x=>x.handId===b.id));
  assert(g.choose(0,c.id,g.choiceOptions(c)[0].value));resolveQueue(g);
  assert(g.p[0].hand.includes(a));assert.equal(g.p[0].board[1],b);
  assert.equal(b.readyAt,2+Math.max(1,CARDS.vanguard.deploy-2));
  assert.equal(g.locate(horn.id).zone,'grave');
 }
}
console.log('PASS Snowline revised rules in both generated engines');
