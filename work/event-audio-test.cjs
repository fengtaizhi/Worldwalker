const assert=require('node:assert/strict');
const {Game,OpeningDemo,TacticalPlan}=require('./time-pact-turnbased/dist/engine.js');
const d=new OpeningDemo(),receipts=[];let cursor=0;
while(!d.done){d.advance(.05);for(const e of d.game.feedbackEvents.filter(e=>e.id>cursor))receipts.push(e);cursor=d.game.feedbackSeq;}
assert.equal(d.damage,53);assert.equal(receipts.filter(e=>e.type==='damage').reduce((n,e)=>n+e.power,0),53);
for(const type of ['damage','place','activate','resolve','grave','banish','draw','search','delay','finish'])assert(receipts.some(e=>e.type===type),type);
const g=new Game({bot:false});g.running=true;const imp=g.p[0].hand.find(u=>u.key==='imp');const old=g.feedbackSeq;
const plan=new TacticalPlan(g,0);assert(plan.add('play',[0,imp.id]));assert.equal(g.feedbackSeq,old);assert(plan.commit().ok);assert(g.feedbackEvents.some(e=>e.type==='place'));
g.resolve(g.sourceOnField(imp.id));assert(g.feedbackEvents.some(e=>e.type==='arrive'));
const end=g.feedbackSeq;g.damage(g.p[1],0);assert.equal(g.feedbackSeq,end);
g.p[0].hp-=3;g.resolveEffect({owner:0,code:'echo2',key:'echo',data:{}});assert(g.feedbackEvents.some(e=>e.type==='heal'&&e.power===2));
g.battleDamage(g.p[1],2);assert.equal(g.feedbackEvents.at(-1).battle,true);
for(let i=0;i<200;i++)g.feedback('draw');assert.equal(g.feedbackEvents.length,128);
console.log('PASS 53 damage audio receipts, event types, tactical preview isolation, healing, battle tagging, zero damage and bounded buffer');
