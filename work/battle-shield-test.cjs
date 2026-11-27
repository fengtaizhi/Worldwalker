const assert=require('node:assert/strict');
for(const path of ['./time-pact-turnbased/dist/engine.js','./time-pact-current-realtime/dist/engine.js']){
const {Game}=require(path);
const fresh=()=>{const g=new Game({bot:false,retaliation:false,deckTypes:['beat','beat']});g.turn=2;g.running=true;return g;};
function unit(g,o,key,atk,hp,state='ready'){const u=g.p[o].hand.find(x=>x.key===key);g.detach(u);Object.assign(u,{state,atk,hp,maxHp:hp,charges:1,readyAt:999});g.p[o].board[0]=u;return u;}
for(const state of ['ready','deploying']){const g=fresh(),a=unit(g,0,'vanguard',3,6),b=unit(g,1,'vanguard',2,5,state);assert(g.attack(0,a.id,{owner:1,id:b.id}));g.tick(2);assert.equal(a.hp,4);assert.equal(b.hp,2);}
{const g=fresh(),a=unit(g,0,'vanguard',3,2),b=unit(g,1,'vanguard',2,3);assert(g.attack(0,a.id,{owner:1,id:b.id}));g.tick(2);assert(g.p[0].grave.includes(a));assert(g.p[1].grave.includes(b));}
{const g=fresh(),a=unit(g,0,'vanguard',3,6),hp=g.p[1].hp;assert(g.attack(0,a.id,{owner:1,id:'hero'}));g.tick(2);assert.equal(a.hp,6);assert.equal(g.p[1].hp,hp-3);}
{const g=fresh();g.active=1;g.interactiveTriggers=true;const shield=g.p[0].hand.find(u=>u.key==='bulwark');assert(!g.prepareTriggerChoice());assert(g.handAbility(0,shield.id));g.interactiveTriggers=false;g.tick(1.1);assert(g.p[0].grave.some(u=>u.id===shield.id));assert.equal(g.attackLockTurn,g.turn);}
console.log('PASS '+path+': reciprocal damage, lethal trade, deploying defender, hero, shield manual activation without prompt');
}

