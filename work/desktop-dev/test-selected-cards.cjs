const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

for (const locale of ['zh', 'en']) {
 const html = fs.readFileSync('work/desktop-dev/pages/'+locale+'.html','utf8');
 const source = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x=>x[1].includes('const CARDS='))[1];
 const context = {module:{exports:{}}};
 vm.runInNewContext(source,context);
 const {Game,CARDS,TacticalPlan}=context.module.exports;
 const deckSize = 9;
 const create = (options={})=>{
  const g=new Game({bot:false,startingPlayer:0,...options});
  Object.assign(g,{active:0,turn:2,now:0,turnEndsAt:30,running:true,interactiveOrdering:false,autoRoundPause:false});
  for(const p of g.p){p.board.fill(null);p.deck=[];p.hand=[];p.grave=[];p.nextDraw=999;}
  g.setSelectedOpening(9,[9,8]);
  return g;
 };
 const add=(g,key,zone='board',owner=0,slot)=>{
  const u=g.card(owner,key),d=g.c.cards[key],p=g.p[owner];
  Object.assign(u,{state:zone==='board'?'ready':zone,atk:d.atk,hp:d.hp,maxHp:d.hp,charges:1,rechargeAt:999});
  if(zone==='board')p.board[slot??p.board.indexOf(null)]=u;
  else if(zone==='exiled')g.exiled.push(u);
  else p[zone].push(u);
  return u;
 };
 const names=cards=>Array.from(cards,x=>x.key);
 const advance=(g,now)=>{while(g.now<now-1e-8&&g.running)g.tick(.05);};
 const resolve=(g,u)=>{u.state='deploying';u.readyAt=g.now;g.drain();};
 const play=(g,key)=>{const u=add(g,key,'hand');assert(g.play(0,u.id));advance(g,u.readyAt);return u;};
 const pick=(g,key,value)=>{
  const c=g.choices.find(x=>x.code===key);
  assert(c,locale+' '+key+' missing: '+JSON.stringify(g.choices)+' '+JSON.stringify(g.history.slice(-5)));
  assert(g.choose(c.owner,c.id,value?.id??value),locale+' failed '+key);
  return c;
 };
 const settle=g=>{for(let i=0;g.effects.length&&i<8;i++)advance(g,Math.max(...g.effects.map(e=>e.at)));};
 assert.equal(CARDS.avalanche.deploy,12);
 assert.equal(CARDS.fullsupport.duration,15);
 assert.equal(CARDS.deckindex.duration,15);
 assert.equal(CARDS.borrowedshape.duration,14);
 {
  const g=create(), enemy=add(g,'shell','board',1), deck=add(g,'spark','deck',1);
  g.active=1;
  const own=add(g,'shell');
  assert(g.attack(1,enemy.id,g.ref(0,own)));
  advance(g,1.5);
  g.active=0;
  play(g,'warhunt');
  pick(g,'warhunt1',enemy);
  settle(g);
  assert.deepEqual(names(g.p[1].deck),['spark','shell']);
  assert.equal(g.p[1].deck[0],deck);
 }
 {
  const g=create();
  const injured=add(g,'demon'), foe=add(g,'shell','board',1), healthy=add(g,'demon','board',1);
  injured.hp--;foe.hp--;
  const pending=add(g,'shell');pending.state='deploying';pending.readyAt=99;pending.hp--;
  play(g,'sinkline');settle(g);
  assert.equal(g.locate(injured.id).zone,'grave');
  assert.equal(g.locate(foe.id).zone,'grave');
  assert(g.field().includes(healthy)&&g.field().includes(pending));
 }
 {
  const g=create();
  const own=add(g,'shell');
  const attacker=add(g,'spark','board',1);attacker.hp=1;
  play(g,'nailedroad');settle(g);g.endTurn();
  assert(g.attack(1,attacker.id,g.ref(0,own)));
  const hitAt=g.events[0].at;
  advance(g,hitAt);
  assert.equal(g.locate(attacker.id).zone,'grave');
  assert.equal(own.hp,own.maxHp);
  assert.equal(g.combatHits.length,0);
  g.endTurn();assert.equal(g.selectedRoads.length,0);
 }
 {
  const g=create();
  const deck=['shell','spark','demon','imp','medic','vanguard'].map(k=>add(g,k,'deck'));
  const logistics=play(g,'fullsupport');
  pick(g,'fullsupport1',deck[1]);settle(g);
  assert.deepEqual(names(g.p[0].deck),['medic','vanguard','shell','demon','imp']);
  const plan=new TacticalPlan(g,0);
  assert(plan.add('useAbility',[0,logistics.id,2]));
  assert(!g.choices.length);
  assert(plan.preview.choices.some(x=>x.code==='fullsupport2'));
  g.running=true;
  assert(g.useAbility(0,logistics.id,2));
  pick(g,'fullsupport2',deck[4]);settle(g);
  assert(!g.canAbility(logistics,2));
  assert(g.p[0].hand.includes(deck[4]));
 }
 {
  const g=create(), a=add(g,'imp','deck'),b=add(g,'shell','deck');
  add(g,'demon','deck');
  play(g,'leafcourier');pick(g,'leafcourier1',b);settle(g);
  assert.deepEqual(names(g.p[0].deck),['shell','demon','imp']);
  assert.equal(g.p[0].deck.at(-1),a);
 }
 {
  const g=create(),a=add(g,'unansweredseat','deck'),copy=add(g,'unansweredseat','deck'),
   b=add(g,'slopesurveyor','deck'),w=add(g,'demon','deck'),z=add(g,'spark','deck');
  play(g,'fullsortie');
  pick(g,'fullsortie1',a);
  assert(!g.choiceOptions(g.choices.find(c=>c.code==='fullsortie1')).some(x=>x.value===copy.id||x.value===w.id));
  pick(g,'fullsortie1',b);settle(g);
  assert.equal(a.readyAt,g.now+3);assert.equal(b.readyAt,a.readyAt);
  assert.deepEqual(names(g.p[0].deck),['unansweredseat','demon','spark']);
  assert.equal(g.p[0].deck.at(-1),z);
  g.setSelectedOpening(deckSize,[8,9]);
  play(g,'fullsortie');assert(!g.choices.some(c=>c.code==='fullsortie1'));
 }
 {
  const g=create(), ally=add(g,'shell','board',0,2),enemy=add(g,'demon','board',1,2),
   other=add(g,'spark','board',1,3),pending=add(g,'shell','board',1,4);
  pending.state='deploying';pending.readyAt=80;
  play(g,'leaveposition');pick(g,'leaveposition1',ally);settle(g);
  assert(g.p[0].hand.includes(ally)&&g.p[1].hand.includes(enemy)&&g.field().includes(other));
  g.c.handLimit=3;
  for(let i=0;i<3;i++)add(g,'spark','hand',1);
  play(g,'avalanche');settle(g);
  assert(g.p[1].hand.includes(other)&&g.p[1].hand.length===5);
  assert(g.field().includes(pending));
 }
 {
  const g=create();
  const seat=add(g,'unansweredseat','deck'),wit=add(g,'misnamedwitness','deck'),same=add(g,'misnamedwitness','deck');
  const arrive=()=>{const card=add(g,'namescribe');resolve(g,card);return card;};
  const back=add(g,'reverseseating','deck'),verse=add(g,'finalverse','deck'),invite=add(g,'emptyinvitation','deck');
  const scribe=arrive();
  pick(g,'namescribe1',invite);settle(g);
  assert(g.p[0].hand.includes(invite));
  const chant=add(g,'lingeringchant');resolve(g,chant);
  assert(g.play(0,invite.id));advance(g,invite.readyAt);
  pick(g,'emptyinvitation1',wit);
  const more=g.choices.find(c=>c.code==='emptyinvitation1');
  assert(!g.choiceOptions(more).some(x=>x.value===same.id));
  pick(g,'emptyinvitation1',seat);settle(g);
  assert.equal(g.p[1].hp,g.c.startHealth-8);
  pick(g,'unansweredseat1',back);
  pick(g,'misnamedwitness1',verse);
  settle(g);
  assert.deepEqual(names(g.exiled),['unansweredseat','misnamedwitness']);
  assert(g.p[0].hand.includes(verse)&&g.p[0].hand.includes(back));
  assert(g.play(0,back.id));advance(g,back.readyAt);
  pick(g,'reverseseating1',seat);pick(g,'reverseseating1',wit);settle(g);
  assert.equal(g.exiled.length,0);
  assert.equal(g.locate(seat.id).u.readyAt,g.now+5);
  assert.equal(g.locate(wit.id).u.readyAt,g.now+7);
  assert(g.play(0,verse.id));advance(g,verse.readyAt);
  pick(g,'finalverse1',scribe);
  if(g.choices.some(c=>c.code==='finalverse1'))pick(g,'finalverse1',-1);
  settle(g);
  assert.equal(g.p[1].hp,g.c.startHealth-21);
  const exiledSpell=add(g,'emptyinvitation','exiled');
  advance(g,chant.durationEndsAt);
  pick(g,'lingeringchant2',exiledSpell);settle(g);
  assert(!g.exiled.includes(exiledSpell)&&g.p[0].deck[0]===exiledSpell);
 }
 {
  const g=create(),guard=add(g,'thresholdkeeper'),ally=add(g,'demon'),cost=add(g,'hell','grave'),
   foe=add(g,'shell','board',1);
  assert(g.useAbility(0,guard.id,1));
  pick(g,'thresholdkeeper1',cost);pick(g,'thresholdkeeper1',ally);settle(g);
  // Base stats come from the card table (横在门槛的人 is 2/8 since the 2026-11-28 full-buff pass).
  const base=g.c.cards.thresholdkeeper;
  assert.equal(guard.atk,base.atk);assert.equal(guard.hp,base.hp);
  const hp=ally.hp;
  g.damage(ally,2);
  assert.equal(ally.hp,hp);assert.equal(guard.hp,base.hp-2);
  g.battleDamage(ally,1,foe);
  assert.equal(ally.hp,hp);assert.equal(guard.hp,base.hp-3);
  assert(g.attack(0,ally.id,g.ref(1,foe)));
  assert.equal(g.events[0].source.id,ally.id);
  g.sendGrave(guard);
  g.damage(ally,1);
  assert.equal(ally.hp,hp-1);
 }
 {
  const g=create(),readyEnemy=add(g,'shell','board',1),pendingEnemy=add(g,'shell','board',1);
  pendingEnemy.state='deploying';pendingEnemy.readyAt=60;
  play(g,'gale');settle(g);
  assert.equal(readyEnemy.hp,readyEnemy.maxHp-3); // 3 since the 2026-11-29 neutral buff (was 1)
  assert.equal(pendingEnemy.hp,pendingEnemy.maxHp);
 }
 {
  const g=create(),own=add(g,'shell'),foe=add(g,'shell','board',1);
  play(g,'winter');settle(g);
  const windup=g.c.attackWindup;
  assert(g.attack(0,own.id,g.ref(1,foe)));
  assert(Math.abs(g.events[0].at-g.now-windup-5)<1e-6);
  advance(g,g.events[0].at+.1);
  g.endTurn();
  foe.charges=1;
  assert(g.attack(1,foe.id,g.ref(0,own)));
  assert(Math.abs(g.events[0].at-g.now-windup-10)<1e-6);
  advance(g,g.events[0].at+.1);
  g.endTurn();
  assert.equal(g.selectedWinter,undefined);
 }
 {
  const g=create(), enemy=add(g,'shell','board',1);
  ['imp','demon','hell'].forEach(k=>add(g,k,'exiled'));
  play(g,'lastchair');pick(g,'lastchair1',-103);pick(g,'lastchair1',enemy);settle(g);
  assert(g.p[1].hand.includes(enemy));assert(!g.selectedSlotOpen(0,3));
  const ally=add(g,'shell','hand');assert(!g.play(0,ally.id,null,3));
  g.endTurn();assert(g.selectedSlotOpen(0,3));
 }
 {
  const g=create(), host=add(g,'demon'), one=add(g,'imp','exiled'), copy=add(g,'imp','exiled'),
   two=add(g,'hell','exiled'), three=add(g,'sacrifice','exiled'),four=add(g,'rebirth','exiled'),five=add(g,'reignite','exiled');
  ['shell','spark'].forEach(k=>add(g,k,'deck'));
  play(g,'keepbreath');pick(g,'keepbreath1',host);pick(g,'keepbreath1',one);
  assert(!g.choiceOptions(g.choices.find(c=>c.code==='keepbreath1')).some(x=>x.value===copy.id));
  for(const card of [two,three,four,five])pick(g,'keepbreath1',card);
  settle(g);
  assert(g.p[0].hand.includes(host));assert.equal(g.p[0].hand.length,3);assert.equal(g.exiled.length,1);
  const hp=g.p[1].hp;g.activate(host,'demon1',{damage:10});settle(g);assert.equal(g.p[1].hp,hp);
  g.damage(g.p[1],2);assert.equal(g.p[1].hp,hp-2);
 }
 {
  const g=create(), avalanche=add(g,'avalanche','deck');
  const scout=play(g,'slopesurveyor');pick(g,'slopesurveyor1',avalanche);settle(g);
  assert(g.play(0,avalanche.id));const before=avalanche.readyAt;
  g.bounce(scout);
  pick(g,'slopesurveyor2',avalanche);settle(g);
  assert.equal(avalanche.readyAt,before-5);
  const picks=['vanguard','medic','breaker'].map(k=>add(g,k,'deck'));
  play(g,'rallyhorn');for(const x of picks)pick(g,'rallyhorn1',x);settle(g);
  assert.equal(picks[2].readyAt,g.now+CARDS.breaker.deploy-4);
 }
 {
  const g=create(), roll=play(g,'casualtyroll'), medic=add(g,'slopesurveyor');
  const hp=g.p[0].hp-4;g.p[0].hp=hp;
  medic.hp--;
  assert(g.bounce(medic));pick(g,'casualtyroll1',medic);settle(g);
  add(g,'spark','deck');
  assert(g.play(0,medic.id));advance(g,medic.readyAt);
  assert.equal(g.p[0].hp,hp+2);
  assert(g.p[0].hand.some(x=>x.key==='spark'));assert(g.field().includes(roll));
 }
 {
  const g=create(), a=add(g,'shell','deck'),b=add(g,'spark','deck'),c=add(g,'demon','deck');
  const f=play(g,'fate');pick(g,'fate1',c);settle(g);
  g.draw(0);
  assert(g.p[0].hand.includes(a)&&!g.p[0].hand.includes(c),'effect draw does not consume Fate');
  g.p[0].nextDraw=g.now+.05;advance(g,g.now+.05);
  assert(g.p[0].hand.includes(b)&&g.p[0].hand.includes(c));
  assert(!f.selectedFate);
  const g2=create(), z=add(g2,'spark','deck');
  const f2=play(g2,'fate');pick(g2,'fate1',z);settle(g2);g2.sendGrave(f2);
  assert(!f2.selectedFate);
 }
 {
  const g=create(), hand=add(g,'shell','hand'), deck=['spark','demon','medic','vanguard'].map(k=>add(g,k,'deck'));
  g.random=()=>.99; // Keep the shuffled entity at the bottom to force all four mills.
  play(g,'deckindex');pick(g,'deckindex1',hand);settle(g);
  assert.deepEqual(names(g.p[0].grave),names(deck));
  assert(g.p[0].hand.includes(hand));assert.equal(g.p[0].deck.length,0);
 }
 {
  const g=create(), scout=add(g,'slopesurveyor'), a=add(g,'slopesurveyor','deck'),
   b=add(g,'demon','deck'),c=add(g,'shell','deck');
  play(g,'lastsupply');
  const opts=g.choiceOptions(g.choices.find(x=>x.code==='lastsupply1'));
  assert(!opts.some(x=>x.value===a.id)&&opts.some(x=>x.value===b.id));
  pick(g,'lastsupply1',b);settle(g);
  assert(g.p[0].hand.includes(b));
  assert.deepEqual(names(g.p[0].deck),['slopesurveyor','shell']);
  assert(g.field().includes(scout)&&c===g.p[0].deck[1]);
 }
 {
  const g=create(), u=add(g,'demon');u.state='deploying';u.readyAt=24;u.charges=0;
  const form=play(g,'borrowedshape');pick(g,'borrowedshape1',u);settle(g);
  assert.equal(u.readyAt,g.now+1);
  advance(g,u.readyAt);
  assert.equal(u.charges,0);
  g.sendGrave(form);assert(g.p[0].hand.includes(u));
 }
}
console.log('25 selected card definitions and their key rules checked in both languages.');

