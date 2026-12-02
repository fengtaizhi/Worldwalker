const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');

for(const lang of ['zh','en']){
 const html=fs.readFileSync('work/desktop-dev/pages/'+lang+'.html','utf8');
 const engine=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const CARDS='))[1];
 const context={module:{exports:{}}};
 vm.runInNewContext(engine,context);
 const {Game,TacticalPlan,CARDS}=context.module.exports;
 const sword='temperedsteelblade',shield='temperedsteelshield',vanguard='bloodkindlevanguard',guard='brokencragguard';
 const make=()=>{
  const g=new Game({bot:false});
  for(const player of g.p){player.board.fill(null);player.hand=[];player.deck=[];player.grave=[];}
  Object.assign(g,{active:0,turn:2,running:true,now:0});
  return g;
 };
 function card(g,key,owner,state='ready',stats={}){
  const u=g.card(owner,key),d=CARDS[key],p=g.p[owner];
  Object.assign(u,{state,hp:d.hp,maxHp:d.hp,atk:d.atk,readyAt:10,charges:1,...stats});
  if(state==='hand'||state==='deck')p[state].push(u);
  else p.board[p.board.indexOf(null)]=u;
  return u;
 }
 function settle(g){
  while(g.effects.length){
   g.now=Math.max(g.now,Math.min(...g.effects.map(e=>e.at)));
   g.drain();
   assert(g.running,'unexpected interactive pause');
  }
 }
 function arm(g,key,target,expectTarget=true){
  const spell=card(g,key,0,'hand');
  assert(g.play(0,spell.id));
  g.now=spell.readyAt;
  g.drain();
  const choice=g.choices.find(c=>c.sourceId===spell.id);
  if(expectTarget){
   assert(choice);
   assert(g.choose(0,choice.id,target.id));
   settle(g);
   assert.equal(spell.boundId,target.id);
   assert.equal(spell.state,'ready');
  }else assert.equal(g.locate(spell.id).zone,'grave');
  return spell;
 }
 {
  const g=make(),key='tacticalinsignia';
  const fighter=card(g,'shell',0,'ready',{atk:5,hp:12,maxHp:12});
  const counter=card(g,'shell',1,'ready',{atk:5,hp:24,maxHp:24});
  const weak=card(g,'shell',0,'ready',{atk:4});
  const pending=card(g,'shell',0,'deploying',{atk:8,readyAt:30});
  const spell=card(g,key,0,'hand');
  assert.equal(CARDS[key].spellType,'persistent');
  assert(g.play(0,spell.id));g.now=spell.readyAt;g.drain();
  const choice=g.choices.find(c=>c.sourceId===spell.id);
  const targets=g.choiceOptions(choice).map(x=>x.value);
  assert(targets.includes(fighter.id)&&targets.includes(counter.id));
  assert(!targets.includes(weak.id)&&!targets.includes(pending.id));
  assert(g.choose(0,choice.id,fighter.id));settle(g);
  const drawn=['spark','knot','mend'].map(k=>card(g,k,0,'deck').id);
  g.active=1;
  assert(g.attack(1,counter.id,g.ref(0,fighter)));
  g.now=g.events[0].at;g.drain();
  assert.equal(g.p[0].hand.length,0,'retaliating does not count as attacking');
  g.active=0;
  Object.assign(counter,{shield:10,shieldTurn:g.turn});
  assert(g.attack(0,fighter.id,g.ref(1,counter)));
  assert.equal(g.p[0].hand.length,0,'attack declaration alone does not draw');
  const before=counter.hp;
  g.now=g.events[0].at;g.drain();
  assert.equal(counter.hp,before,'shield prevents attack damage');
  assert.equal(g.p[0].hand.map(u=>u.id).join(','),drawn.slice(0,2).join(','));
  fighter.charges=1;
  assert(g.attack(0,fighter.id,g.ref(1,counter)));
  g.now=g.events[0].at;g.drain();
  assert.equal(g.p[0].hand.map(u=>u.id).join(','),drawn.join(','));
  g.redeploy(fighter,4);
  assert.equal(g.locate(spell.id).zone,'grave');
 }
 {
  const g=make(),fighter=card(g,'shell',1,'ready',{atk:5});
  const spell=arm(g,'tacticalinsignia',fighter);
  for(const owner of [0,1])for(const key of ['spark','knot'])card(g,key,owner,'deck');
  g.active=1;
  assert(g.attack(1,fighter.id,g.ref(0)));
  g.now=g.events[0].at;g.drain();
  assert.equal(g.p[0].hand.length,2,'the spell controller draws even on the opposing turn');
  assert.equal(g.p[1].hand.length,0);
  g.sendGrave(fighter);
  assert.equal(g.locate(spell.id).zone,'grave');
 }
 {
  const g=make(),enemy=card(g,'shell',1,'deploying',{readyAt:20}),attacker=card(g,'shell',0);
  assert.deepEqual(Array.from(g.attackTargets(0),x=>x.id),['hero']);
  assert(!g.attack(0,attacker.id,g.ref(1,enemy)));
  const oldHp=g.p[1].hp;
  assert(g.attack(0,attacker.id,g.ref(1)));
  g.now=g.events[0].at;g.drain();
  assert.equal(g.p[1].hp,oldHp-attacker.atk);
  assert.equal(enemy.hp,CARDS.shell.hp);
  attacker.charges=1;
  assert(g.attack(0,attacker.id,g.ref(1)));
  enemy.readyAt=g.now;
  g.now=g.events[0].at;g.drain();
  assert.equal(g.p[1].hp,oldHp-attacker.atk,'arrival before impact blocks a direct attack');
  assert.deepEqual(Array.from(g.attackTargets(0),x=>x.id),[enemy.id]);
  assert(!g.attackTargets(0).some(r=>r.id==='hero'));
 }
 {
  // 断章冲击 deals 7 since the 2026-11-29 neutral buff; the target gets extra HP so it survives and the +2s rule is checked.
  const tough=CARDS.shell.hp+4;
  const g=make(),pending=card(g,'shell',1,'deploying',{hp:tough,maxHp:tough});
  const fracture=card(g,'fracture',0,'deploying',{readyAt:0});
  g.drain();
  const choice=g.choices.find(c=>c.sourceId===fracture.id);
  assert(g.choiceOptions(choice).some(t=>t.value===pending.id));
  assert(g.choose(0,choice.id,pending.id));settle(g);
  assert.equal(pending.hp,tough-7);
  assert.equal(pending.readyAt,12);
  const pulse=card(g,'pulse',0,'deploying',{readyAt:g.now});
  const hp=g.p[1].hp;
  g.drain();settle(g);
  assert.equal(pending.hp,tough-7);
  assert.equal(g.p[1].hp,hp-2);
  assert.equal(g.locate(pulse.id).zone,'grave');
 }
 {
  const g=make(),pending=card(g,guard,0,'deploying',{atk:8,readyAt:20});
  assert(!g.canAbility(pending,1));
  arm(g,sword,pending,false);
  const breaker=card(g,'breaker',0);
  const persistent=card(g,sword,0,'deck');
  assert(!g.abilityTargets(breaker,2).some(x=>x.id===persistent.id),'Persistent Arms cannot be covered as instant spells');
 }
 {
  const g=make(),ally=card(g,guard,0),enemy=card(g,'shell',1,'ready',{hp:40,maxHp:40,atk:2});
  const plan=new TacticalPlan(g,0);
  const hp=g.p[0].hp;
  assert(plan.add('useAbility',[0,ally.id,1]));
  assert.equal(g.p[0].hp,hp);
  assert(plan.commit().ok);
  assert.equal(g.p[0].hp,hp-3);
  settle(g);
  assert.equal(ally.atk,5);
  assert(!g.useAbility(0,ally.id,1));
  const blade=arm(g,sword,ally);
  assert.equal(ally.shield,2);
  const defender=arm(g,shield,ally);
  assert.equal(g.attackDamage(ally,enemy),7);
  assert.equal(g.attackDamage(enemy,ally),1);
  assert.equal(ally.shield,2,'second equipment does not repeat the per-card trigger');
  assert(g.attack(0,ally.id,g.ref(1,enemy)));
  g.now=g.events[0].at;g.drain();
  assert.equal(enemy.hp,33);
  assert.equal(ally.hp,5,'temporary shield absorbs the counterattack');
  g.now+=35;
  g.drain();
  assert.equal(g.locate(blade.id).zone,'board');
  g.redeploy(ally,4);
  assert.equal(g.locate(blade.id).zone,'grave');
  assert.equal(g.locate(defender.id).zone,'grave');
 }
 {
  const g=make(),ally=card(g,vanguard,0);
  const start=g.p[0].hp;
  // Base ATK comes from the card table (燃脉先锋 is 3/5 since the 2026-11-28 full-buff pass); the effects add +3 and +2.
  const baseAtk=CARDS[vanguard].atk;
  assert(g.useAbility(0,ally.id,1));settle(g);
  assert.equal(ally.atk,baseAtk+3);
  g.damage(ally,1);
  const choice=g.choices.find(c=>c.sourceId===ally.id);
  assert(g.choose(0,choice.id,1));settle(g);
  assert.equal(g.p[0].hp,start-7);
  assert.equal(ally.atk,baseAtk+5);
  g.damage(ally,1);
  assert(!g.choices.some(c=>c.sourceId===ally.id),'reaction is once per copy per turn');
  const other=card(g,vanguard,0);
  g.damage(other,1);
  assert(g.choices.some(c=>c.sourceId===other.id),'the second copy has independent usage');
 }
 {
  const g=make(),target=card(g,'shell',0,'ready',{atk:5});
  const blade=arm(g,sword,target);
  g.sendGrave(target);
  assert.equal(g.locate(blade.id).zone,'grave');
  const replacement=card(g,'shell',0,'ready',{atk:5});
  const spell=card(g,shield,0,'deploying',{readyAt:g.now});
  g.drain();
  const choice=g.choices.find(c=>c.sourceId===spell.id);
  assert(g.choiceOptions(choice).some(o=>o.value===replacement.id));
  g.skip(0,choice.id);
  assert.equal(g.locate(spell.id).zone,'grave');
 }
 {
  const g=make(),attacker=card(g,'shell',0),target=card(g,'shell',1,'ready',{hp:1,atk:0});
  g.p[0].hp=15;
  const siphon=arm(g,'siphonblade',attacker);
  assert(g.attack(0,attacker.id,g.ref(1,target)));
  g.now=g.events[0].at;g.drain();
  assert.equal(g.p[0].hp,16,'heals from actual loss, excluding overkill');
  assert.equal(g.locate(siphon.id).zone,'grave','lifesteal spell expires above 15 HP');
 }
 {
  const g=make(),attacker=card(g,'shell',1),target=card(g,'shell',0,'ready',{hp:4,atk:0});
  g.p[0].hp=13;
  g.p[1].hp=26;
  const siphon=arm(g,'siphonblade',attacker);
  assert.equal(g.locate(siphon.id).zone,'board','the bound monster controller’s HP does not expire the spell');
  g.active=1;
  assert(g.attack(1,attacker.id,g.ref(0,target)));
  g.now=g.events[0].at;g.drain();
  assert.equal(g.p[0].hp,15,'healing goes to the controller of the equipment');
  assert.equal(g.p[1].hp,26);
  assert.equal(g.locate(siphon.id).zone,'board','exactly 15 HP does not expire the spell');
  g.p[0].hp++;
  g.clean();
  assert.equal(g.locate(siphon.id).zone,'grave');
 }
 {
  const g=make(),challenged=card(g,'shell',1,'ready',{atk:5}),other=card(g,'shell',1);
  const flag=arm(g,'challengebanner',challenged);
  assert.deepEqual(Array.from(g.attackTargets(0),r=>r.id),[challenged.id]);
  g.sendGrave(flag);
  assert.deepEqual(Array.from(g.attackTargets(0),r=>r.id),[challenged.id,other.id]);
 }
 {
  const g=make(),u=card(g,'armschampion',0),deckSpell=card(g,shield,0,'deck');
  const blade=arm(g,sword,u);
  const addEquipment=g.choices.find(c=>c.code==='armschampion1');
  assert(g.choose(0,addEquipment.id,deckSpell.id));
  settle(g);
  assert.equal(deckSpell.state,'deploying');
  assert.equal(deckSpell.readyAt-g.now,5);
  g.damage(u,8);
  g.clean();
  assert.equal(g.locate(u.id).zone,'board','lethal damage pauses cleanup for the rescue choice');
  const rescue=g.choices.find(c=>c.code==='armschampion2');
  assert.deepEqual(Array.from(g.choiceOptions(rescue),o=>o.value),[blade.id]);
  assert(g.choose(0,rescue.id,blade.id));
  assert.equal(u.hp,1);
  assert.equal(g.locate(blade.id).zone,'grave');
  g.damage(u,2);
  g.clean();
  assert.equal(g.locate(u.id).zone,'grave','a deploying weapon cannot pay the save cost');
 }
 {
  const g=make(),u=card(g,'armschampion',0);
  const blade=arm(g,sword,u);
  g.interactiveTriggers=true;
  g.damage(u,8);g.clean();g.prepareTriggerChoice();
  assert(g.triggerRequest);
  const id=g.triggerRequest.ids[0];
  assert(g.confirmTriggers(0,[]));
  assert.equal(g.locate(u.id).zone,'grave');
  assert.equal(g.locate(blade.id).zone,'grave');
 }
}
console.log('PASS both languages: combat gating, spell exceptions, Arms, lifesteal, taunt, champion search/rescue, blood payment and tactical plan');
