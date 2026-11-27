const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

for (const locale of ['zh', 'en']) {
 const html = fs.readFileSync('work/desktop-dev/pages/'+locale+'.html','utf8');
 const script = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(x=>x[1].includes('const CARDS='))[1];
 const context = {module:{exports:{}}};
 vm.runInNewContext(script,context);
 const {Game, TacticalPlan} = context.module.exports;
 const game=active=>{
  const g=new Game({bot:false,startingPlayer:active,drawInterval:30,fixedOpening:false});
  Object.assign(g,{active,turn:2,now:0,turnEndsAt:3,running:true,autoRoundPause:false});
  for(const p of g.p){p.board.fill(null);p.hand=[];p.deck=[];}
  return g;
 };
 function unit(g,owner,slot,key='shell'){
  const u=g.card(owner,key);
  Object.assign(u,{state:'ready',hp:2,maxHp:3,atk:4,charges:1});
  g.p[owner].board[slot]=u;
  return u;
 }
 function advance(g,time){while(g.now<time-1e-8)g.tick(.05);}
 for(const active of [0,1]){
  const g=game(active),owner=1-active;
  const protectedUnit=unit(g,owner,0);
  const normalEnemy=unit(g,owner,1);
  const normalOwn=unit(g,active,0);
  const ownRedeployment=unit(g,active,1);
  assert(g.redeploy(protectedUnit,5));
  assert(g.redeploy(ownRedeployment,8));
  for(const u of [normalEnemy,normalOwn])Object.assign(u,{state:'deploying',readyAt:10});
  assert(g.keepsRedeployment(protectedUnit));
  assert(!g.risksTurnEndBanishment(protectedUnit));
  assert(g.risksTurnEndBanishment(normalEnemy)&&g.risksTurnEndBanishment(ownRedeployment));
  assert.equal(protectedUnit.charges,0);
  const plan=new TacticalPlan(g,active);
  assert(plan.preview.keepsRedeployment(plan.preview.locate(protectedUnit.id).u));
  g.running=true;
  advance(g,3);
  assert.equal(g.active,owner);
  assert(g.field().includes(protectedUnit));
  for(const u of [normalEnemy,normalOwn,ownRedeployment])assert(g.exiled.some(x=>x.id===u.id));
  assert(!g.exiled.some(x=>x.id===protectedUnit.id));
  assert(Math.abs(g.remaining(protectedUnit)-5)<1e-8);
  advance(g,7.95);
  assert.equal(protectedUnit.state,'deploying');
  advance(g,8);
  assert.equal(protectedUnit.state,'ready');
  assert.equal(protectedUnit.atk,4);
  assert.equal(protectedUnit.hp,2);
 }
 {
  const g=game(0),u=unit(g,1,0);
  assert(g.redeploy(u,35));
  assert(g.requestEndTurn(0));
  assert(g.field().includes(u));
  assert(!g.keepsRedeployment(u));
  assert(g.risksTurnEndBanishment(u));
  advance(g,30);
  assert(g.exiled.some(x=>x.id===u.id));
 }
 {
  const g=game(0),scribe=unit(g,0,0,'scribe'),target=unit(g,1,0,'shell');
  g.activate(scribe,'scribe1',{targetId:target.id});
  advance(g,g.c.responseWindow);
  assert(g.keepsRedeployment(target));
  g.endTurn();
  assert(g.field().includes(target));
  const arrivesAt=target.readyAt;
  advance(g,arrivesAt);
  assert.equal(target.state,'ready');
 }
 {
  const g=game(0),u=unit(g,1,0,'vanguard');
  assert(g.redeploy(u,5));
  assert(g.bounce(u));
  assert(g.deployBeat(1,u.id,0));
  assert(!g.keepsRedeployment(u));
  g.endTurn();
  assert(g.exiled.some(x=>x.id===u.id),'a fresh placement of the same card is not protected');
 }
}
console.log('PASS both languages: foreign-turn redeployment survives one boundary, freezes, and resumes; ordinary and overdue placements still banish.');

